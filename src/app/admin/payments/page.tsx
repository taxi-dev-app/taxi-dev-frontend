'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/axios';
import {
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Download,
  RefreshCw,
  ChevronDown,
  Banknote,
  Smartphone,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  ReceiptText,
  Play,
  Loader2,
  Check,
  QrCode,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

// ─── Types & Mock Data for KHQR Workflow ──────────────────────────────────────

export interface KhqrVerification {
  id: string;
  passenger: string;
  driver: string;
  amount: number;
  ride: string;
  step: number; // 0: Idle/Pending, 1: Querying, 2: Monitoring, 3: Confirming, 4: Completed
  status: 'Pending' | 'Verifying' | 'Completed' | 'Failed';
  attempts: number;
  errorMessage?: string;
  isRefreshing?: boolean;
}

const INITIAL_KHQR_VERIFICATIONS: KhqrVerification[] = [
  { id: 'KHQR-220', passenger: 'Dara Sou', driver: 'Chantha Ros', amount: 8.50, ride: 'R-1035', step: 0, status: 'Pending', attempts: 0 }
];

// ─── Mock Data ────────────────────────────────────────────────────────────────


const PAYMENT_KPIS = [
  {
    id: 'gross-revenue',
    label: 'Gross Revenue',
    value: '$98,420.80',
    trend: 'up',
    trendValue: '+14.2%',
    icon: Banknote,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
  },
  {
    id: 'total-txns',
    label: 'Total Transactions',
    value: '3,841',
    trend: 'up',
    trendValue: '+9.8%',
    icon: ReceiptText,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
    cardBg: 'bg-gradient-to-br from-white to-sky-50/40 dark:from-[#020e1c] dark:to-[#02060f]',
  },
  {
    id: 'success-rate',
    label: 'Success Rate',
    value: '96.3%',
    trend: 'up',
    trendValue: '+1.2%',
    icon: ShieldCheck,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
    cardBg: 'bg-gradient-to-br from-white to-violet-50/40 dark:from-[#0d0520] dark:to-[#02060f]',
  },
  {
    id: 'failed',
    label: 'Failed Payments',
    value: '142',
    trend: 'down',
    trendValue: '-18 today',
    icon: AlertTriangle,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    cardBg: 'bg-gradient-to-br from-white to-rose-50/40 dark:from-[#1a0306] dark:to-[#02060f]',
  },
];

const REVENUE_TREND = [
  { day: 'May 23', revenue: 11200, failed: 320 },
  { day: 'May 24', revenue: 13800, failed: 210 },
  { day: 'May 25', revenue: 15400, failed: 480 },
  { day: 'May 26', revenue: 12900, failed: 390 },
  { day: 'May 27', revenue: 16700, failed: 270 },
  { day: 'May 28', revenue: 14800, failed: 190 },
  { day: 'May 29', revenue: 13620, failed: 142 },
];

const METHOD_BREAKDOWN = [
  { name: 'KHQR', value: 58, color: '#76e026' },
  { name: 'ABA Pay', value: 22, color: '#38bdf8' },
  { name: 'Wing', value: 12, color: '#a78bfa' },
  { name: 'Cash', value: 8, color: '#fb923c' },
];

const METHOD_STATS = [
  { method: 'KHQR', icon: Smartphone, txns: 2228, revenue: '$57,084', rate: '97.1%', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { method: 'ABA Pay', icon: CreditCard, txns: 845, revenue: '$21,652', rate: '95.8%', color: 'text-sky-400', bg: 'bg-sky-400/10' },
  { method: 'Wing', icon: Smartphone, txns: 461, revenue: '$11,809', rate: '94.6%', color: 'text-violet-400', bg: 'bg-violet-400/10' },
  { method: 'Cash', icon: Banknote, txns: 307, revenue: '$7,875', rate: '100%', color: 'text-orange-400', bg: 'bg-orange-400/10' },
];

const ALL_PAYMENTS = [
  { id: 'KHQR-210', passenger: 'Alice Johnson', driver: 'Nina Grace', amount: '$14.20', method: 'KHQR', ride: 'R-1001', status: 'Completed', date: '2026-05-29', time: '09:12 AM' },
  { id: 'KHQR-215', passenger: 'Mason R.', driver: 'John Doe', amount: '$7.95', method: 'KHQR', ride: 'R-1008', status: 'Failed', date: '2026-05-29', time: '08:55 AM' },
  { id: 'ABA-302', passenger: 'Charlie G.', driver: 'Emily Davis', amount: '$22.40', method: 'ABA Pay', ride: 'R-1012', status: 'Completed', date: '2026-05-29', time: '08:31 AM' },
  { id: 'WING-088', passenger: 'Diana M.', driver: 'Sarah Wilson', amount: '$11.00', method: 'Wing', ride: 'R-1015', status: 'Completed', date: '2026-05-29', time: '08:10 AM' },
  { id: 'CASH-044', passenger: 'Bob W.', driver: 'Michael Chen', amount: '$9.50', method: 'Cash', ride: 'R-1018', status: 'Completed', date: '2026-05-28', time: '11:45 PM' },
  { id: 'KHQR-216', passenger: 'Selena K.', driver: 'Nina Grace', amount: '$18.60', method: 'KHQR', ride: 'R-1019', status: 'Completed', date: '2026-05-28', time: '09:22 PM' },
  { id: 'ABA-303', passenger: 'Alice Johnson', driver: 'John Doe', amount: '$31.80', method: 'ABA Pay', ride: 'R-1020', status: 'Pending', date: '2026-05-28', time: '07:50 PM' },
  { id: 'KHQR-217', passenger: 'Charlie G.', driver: 'Emily Davis', amount: '$6.40', method: 'KHQR', ride: 'R-1022', status: 'Failed', date: '2026-05-28', time: '05:14 PM' },
  { id: 'WING-089', passenger: 'Mason R.', driver: 'Sarah Wilson', amount: '$14.90', method: 'Wing', ride: 'R-1023', status: 'Completed', date: '2026-05-28', time: '03:38 PM' },
  { id: 'CASH-045', passenger: 'Diana M.', driver: 'Michael Chen', amount: '$8.00', method: 'Cash', ride: 'R-1024', status: 'Completed', date: '2026-05-27', time: '01:20 PM' },
  { id: 'KHQR-218', passenger: 'Bob W.', driver: 'Nina Grace', amount: '$12.75', method: 'KHQR', ride: 'R-1025', status: 'Completed', date: '2026-05-27', time: '11:05 AM' },
  { id: 'ABA-304', passenger: 'Selena K.', driver: 'John Doe', amount: '$27.30', method: 'ABA Pay', ride: 'R-1027', status: 'Completed', date: '2026-05-27', time: '09:40 AM' },
];

const STATUS_FILTERS = ['All', 'Completed', 'Pending', 'Failed'];
const METHOD_FILTERS = ['All', 'KHQR', 'ABA Pay', 'Wing', 'Cash'];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  if (status === 'Completed') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
      <CheckCircle2 className="h-3 w-3" /> Completed
    </span>
  );
  if (status === 'Pending') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-400">
      <Clock className="h-3 w-3" /> Pending
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-400">
      <XCircle className="h-3 w-3" /> Failed
    </span>
  );
}

function MethodBadge({ method }: { method: string }) {
  const styles: Record<string, string> = {
    'KHQR': 'bg-emerald-500/10 text-emerald-500',
    'ABA Pay': 'bg-sky-500/10 text-sky-400',
    'Wing': 'bg-violet-500/10 text-violet-400',
    'Cash': 'bg-orange-500/10 text-orange-400',
  };
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', styles[method] ?? 'bg-slate-500/10 text-slate-400')}>
      {method}
    </span>
  );
}

// Custom pie label
function renderCustomLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: any) {
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (percent < 0.08) return null;
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [khqrVerifications, setKhqrVerifications] = useState<KhqrVerification[]>(INITIAL_KHQR_VERIFICATIONS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [financeDashboard, setFinanceDashboard] = useState<any>(null);
  const addToast = useUIStore((s) => s.addToast);

  const loadLivePayments = async () => {
    setLoadingPayments(true);
    try {
      const [ledgerRes, financeRes] = await Promise.all([
        api.get('/api/admin/finance/ledger').catch(() =>
          api.get('/api/bookings').catch(() => ({ data: [] }))
        ),
        api.get('/api/admin/finance/dashboard').catch(() => ({ data: null })),
      ]);

      const list = Array.isArray(ledgerRes.data) ? ledgerRes.data : (Array.isArray(ledgerRes.data?.data) ? ledgerRes.data.data : []);
      const mapped = list.map((item: any, idx: number) => {
        const rawStatus = (item.status || item.paymentStatus || 'COMPLETED').toUpperCase();
        const status = rawStatus === 'COMPLETED' || rawStatus === 'PAID' ? 'Completed' :
                       rawStatus === 'PENDING' ? 'Pending' : 'Failed';
        return {
          id: item.id || `TXN-${idx + 100}`,
          passenger: item.passengerName || item.passenger?.name || item.user?.name || 'Passenger',
          driver: item.driverName || item.driver?.name || 'Driver',
          amount: item.amount ? `$${Number(item.amount).toFixed(2)}` : (item.fare ? `$${Number(item.fare).toFixed(2)}` : '$0.00'),
          method: item.paymentMethod || item.method || 'KHQR',
          ride: item.bookingId || item.booking?.id || `R-${1000 + idx}`,
          status,
          date: item.createdAt ? item.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
          time: item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:30 AM',
        };
      });
      setPayments(mapped);

      if (financeRes.data) setFinanceDashboard(financeRes.data);
    } catch {
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  useEffect(() => {
    loadLivePayments();
  }, []);

  const handleForceVerify = (txId: string) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === txId ? { ...p, status: 'Completed' } : p))
    );
    addToast({
      title: 'Manual Verification',
      message: `Transaction ${txId} verified and manually resolved.`,
      type: 'success',
    });
  };

  const handleSimulateKhqr = () => {
    const passengers = ['Sophea Kem', 'Bory Pich', 'Rathana Seng', 'Vanna Nuon'];
    const drivers = ['Nina Grace', 'John Doe', 'Emily Davis', 'Sarah Wilson'];
    const amounts = [5.20, 11.40, 16.80, 7.50, 24.00];

    const id = `KHQR-${Math.floor(Math.random() * 100) + 221}`;
    const ride = `R-${Math.floor(Math.random() * 900) + 1040}`;
    const passenger = passengers[Math.floor(Math.random() * passengers.length)];
    const driver = drivers[Math.floor(Math.random() * drivers.length)];
    const amount = amounts[Math.floor(Math.random() * amounts.length)];

    setKhqrVerifications((prev) => [
      ...prev,
      { id, passenger, driver, amount, ride, step: 0, status: 'Pending', attempts: 0 },
    ]);
    addToast({
      title: 'New KHQR Payment',
      message: `${passenger} initiated a KHQR payment of $${amount.toFixed(2)} for ride ${ride}.`,
      type: 'info',
    });
  };

  const handleVerifyKhqr = (khqrId: string) => {
    setKhqrVerifications((prev) => {
      const item = prev.find((kv) => kv.id === khqrId);
      if (!item) return prev;

      addToast({
        title: 'Bakong Gateway Query',
        message: `Searching transaction ledger for hash associated with ${khqrId}...`,
        type: 'info',
      });

      // Chain the verification steps
      setTimeout(() => {
        setKhqrVerifications((currentVerifications) => {
          const currentItem = currentVerifications.find((kv) => kv.id === khqrId);
          if (!currentItem || currentItem.status !== 'Verifying') return currentVerifications;

          // Step 2: Monitoring
          // Check if we should fail (first attempt failure with 40% probability)
          const shouldFail = currentItem.attempts === 0 && Math.random() < 0.40;

          if (shouldFail) {
            addToast({
              title: 'Verification Failed',
              message: `Bakong hash lookup failed for ${khqrId}.`,
              type: 'error',
            });
            return currentVerifications.map((kv) =>
              kv.id === khqrId
                ? {
                    ...kv,
                    status: 'Failed',
                    step: 2,
                    errorMessage: 'Bakong ledger hash validation failed (timeout).',
                    attempts: kv.attempts + 1,
                  }
                : kv
            );
          }

          // Otherwise continue to Step 2 success and schedule Step 3
          setTimeout(() => {
            setKhqrVerifications((cv3) => {
              const item3 = cv3.find((kv) => kv.id === khqrId);
              if (!item3 || item3.status !== 'Verifying') return cv3;

              // Step 3: Settle/Confirm
              setTimeout(() => {
                // Step 4: Save & Complete
                setPayments((prevPayments) => {
                  const now = new Date();
                  const newPayment = {
                    id: item3.id,
                    passenger: item3.passenger,
                    driver: item3.driver,
                    amount: `$${item3.amount.toFixed(2)}`,
                    method: 'KHQR',
                    ride: item3.ride,
                    status: 'Completed',
                    date: now.toISOString().split('T')[0],
                    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  };
                  return [newPayment, ...prevPayments];
                });

                setKhqrVerifications((prev) => prev.filter((kv) => kv.id !== khqrId));

                addToast({
                  title: 'KHQR Settle Successful',
                  message: `Transaction ${item3.id} ($${item3.amount.toFixed(2)}) is successfully verified & saved to the ledger.`,
                  type: 'success',
                });
              }, 1500);

              return cv3.map((kv) => (kv.id === khqrId ? { ...kv, step: 3 } : kv));
            });
          }, 1500);

          return currentVerifications.map((kv) => (kv.id === khqrId ? { ...kv, step: 2 } : kv));
        });
      }, 1500);

      // Transition to verifying, step 1
      return prev.map((kv) =>
        kv.id === khqrId
          ? {
              ...kv,
              status: 'Verifying',
              step: 1,
              errorMessage: undefined,
            }
          : kv
      );
    });
  };

  const handleRefreshKhqr = (khqrId: string) => {
    setKhqrVerifications((prev) =>
      prev.map((kv) => (kv.id === khqrId ? { ...kv, isRefreshing: true } : kv))
    );
    addToast({
      title: 'Manual Refresh',
      message: `Re-querying Bakong gateway status for ${khqrId}...`,
      type: 'info',
    });

    setTimeout(() => {
      setKhqrVerifications((prev) => {
        const item = prev.find((kv) => kv.id === khqrId);
        if (!item) return prev;

        addToast({
          title: 'Status Unchanged',
          message: `Bakong gateway reporting: Pending hash receipt for ${khqrId}.`,
          type: 'warning',
        });

        return prev.map((kv) =>
          kv.id === khqrId ? { ...kv, isRefreshing: false } : kv
        );
      });
    }, 1000);
  };

  const handleResolveKhqr = (khqrId: string, resolution: 'Complete' | 'Void') => {
    const item = khqrVerifications.find((kv) => kv.id === khqrId);
    if (!item) return;

    if (resolution === 'Complete') {
      setPayments((prevPayments) => {
        const now = new Date();
        const newPayment = {
          id: item.id,
          passenger: item.passenger,
          driver: item.driver,
          amount: `$${item.amount.toFixed(2)}`,
          method: 'KHQR',
          ride: item.ride,
          status: 'Completed',
          date: now.toISOString().split('T')[0],
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        return [newPayment, ...prevPayments];
      });

      addToast({
        title: 'Manual Settle Resolve',
        message: `Transaction ${item.id} settled manually as Completed.`,
        type: 'success',
      });
    } else {
      setPayments((prevPayments) => {
        const now = new Date();
        const newPayment = {
          id: item.id,
          passenger: item.passenger,
          driver: item.driver,
          amount: `$${item.amount.toFixed(2)}`,
          method: 'KHQR',
          ride: item.ride,
          status: 'Failed',
          date: now.toISOString().split('T')[0],
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        return [newPayment, ...prevPayments];
      });

      addToast({
        title: 'Manual Void Resolve',
        message: `Transaction ${item.id} voided manually and recorded as Failed.`,
        type: 'error',
      });
    }

    setKhqrVerifications((prev) => prev.filter((kv) => kv.id !== khqrId));
  };

  const filtered = payments.filter((p) => {
    const matchStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchMethod = methodFilter === 'All' || p.method === methodFilter;
    const q = search.toLowerCase();
    const matchSearch = q === '' || p.id.toLowerCase().includes(q) || p.passenger.toLowerCase().includes(q) || p.driver.toLowerCase().includes(q);
    return matchStatus && matchMethod && matchSearch;
  });

  const failedCount = payments.filter((p) => p.status === 'Failed').length;
  const completedCount = payments.filter((p) => p.status === 'Completed').length;
  const successPct = payments.length > 0 ? ((completedCount / payments.length) * 100).toFixed(1) : '100';
  const totalRevenueVal = payments
    .filter((p) => p.status === 'Completed')
    .reduce((acc, curr) => acc + parseFloat(curr.amount.replace('$', '')), 0);

  const dynamicKpis = [
    {
      id: 'gross-revenue',
      label: 'Gross Revenue',
      value: `$${totalRevenueVal.toFixed(2)}`,
      trend: 'up',
      trendValue: '+14.2%',
      icon: Banknote,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
    },
    {
      id: 'total-txns',
      label: 'Total Transactions',
      value: payments.length.toString(),
      trend: 'up',
      trendValue: '+9.8%',
      icon: ReceiptText,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
      cardBg: 'bg-gradient-to-br from-white to-sky-50/40 dark:from-[#020e1c] dark:to-[#02060f]',
    },
    {
      id: 'success-rate',
      label: 'Success Rate',
      value: `${successPct}%`,
      trend: 'up',
      trendValue: '+1.2%',
      icon: ShieldCheck,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
      cardBg: 'bg-gradient-to-br from-white to-violet-50/40 dark:from-[#0d0520] dark:to-[#02060f]',
    },
    {
      id: 'failed',
      label: 'Failed Payments',
      value: failedCount.toString(),
      trend: 'down',
      trendValue: '-18 today',
      icon: AlertTriangle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10',
      cardBg: 'bg-gradient-to-br from-white to-rose-50/40 dark:from-[#1a0306] dark:to-[#02060f]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Finance"
          title="Payment Transactions"
          description="Track ride payments, settlement status, and method performance across your fleet."
        />
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => { loadLivePayments(); addToast({ title: 'Data Synced', message: 'Payment gateway transactions updated.', type: 'success' }); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#76e026] hover:bg-[#68ca1e] px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md shadow-[#76e026]/25 transition-all">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button onClick={() => addToast({ title: 'Export Started', message: 'Reconciled CSV data compiled.', type: 'success' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#76e026] hover:bg-[#68ca1e] px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md shadow-[#76e026]/25 transition-all">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {dynamicKpis.map((card, i) => (
          <StatCard
            key={card.id}
            label={card.label}
            value={card.value}
            trend={card.trendValue}
            icon={card.icon}
            gradient={STAT_GRADIENT_CYCLE[i % STAT_GRADIENT_CYCLE.length]}
            sub="vs last month"
          />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-7">
        {/* Revenue + Failed Trend */}
        <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Revenue vs Failed — Last 7 Days
              </CardTitle>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Revenue
                </span>
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> Failed
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={REVENUE_TREND} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="payRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="payFailGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb7185" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)' }}
                    formatter={(value: number, name: string) => [
                      name === 'revenue' ? `$${value.toLocaleString()}` : value,
                      name === 'revenue' ? 'Revenue' : 'Failed',
                    ]}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#payRevGrad)" dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
                  <Area type="monotone" dataKey="failed" stroke="#fb7185" strokeWidth={2} fill="url(#payFailGrad)" dot={false} activeDot={{ r: 4, fill: '#fb7185' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods */}
        <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Payment Method Split
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <div className="h-[160px] w-[160px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={METHOD_BREAKDOWN}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      dataKey="value"
                      labelLine={false}
                      label={renderCustomLabel}
                      strokeWidth={2}
                      stroke="transparent"
                    >
                      {METHOD_BREAKDOWN.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', color: '#f8fafc', fontSize: '11px' }}
                      formatter={(value: number) => [`${value}%`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-3">
                {METHOD_BREAKDOWN.map((m) => (
                  <div key={m.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{m.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 rounded-full bg-slate-100 dark:bg-slate-800/60 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${m.value}%`, backgroundColor: m.color }} />
                      </div>
                      <span className="w-8 text-right text-[11px] font-bold text-slate-600 dark:text-slate-400">{m.value}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {METHOD_STATS.map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.method} className={cn('rounded-xl p-3 transition-all hover:scale-[1.02]', m.bg)}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Icon className={cn('h-3.5 w-3.5', m.color)} />
                      <span className={cn('text-[10px] font-bold uppercase tracking-wider', m.color)}>{m.method}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{m.revenue}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">{m.txns.toLocaleString()} txns · {m.rate} success</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Splitscreen Table & Failed Payments Handling */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">
        {/* Transaction Table */}
        <Card className="premium-glow-card xl:col-span-8 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              All Transactions
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search ID, passenger, driver…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200 dark:placeholder-slate-500"
                />
              </div>
              <div className="relative">
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                >
                  {METHOD_FILTERS.map((f) => <option key={f}>{f}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                >
                  {STATUS_FILTERS.map((f) => <option key={f}>{f}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Payment ID', 'Passenger', 'Driver', 'Ride', 'Method', 'Amount', 'Date', 'Status'].map((h) => (
                    <th
                      key={h}
                      className="px-5 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <CreditCard className="h-8 w-8 text-slate-300 dark:text-slate-700" />
                        <p className="text-sm text-slate-400 dark:text-slate-500">No transactions match your filters.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((p, i) => (
                    <tr
                      key={p.id}
                      className={cn(
                        'group border-b border-slate-100/30 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40',
                        i === filtered.length - 1 && 'border-b-0',
                      )}
                    >
                      <td className="px-5 py-3.5 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">{p.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400/20 to-violet-400/10 text-xs font-bold text-sky-600 dark:text-sky-400">
                            {p.passenger.charAt(0)}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{p.passenger}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-sky-400/10 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {p.driver.charAt(0)}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{p.driver}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-slate-500 dark:text-slate-400">{p.ride}</td>
                      <td className="px-5 py-3.5"><MethodBadge method={p.method} /></td>
                      <td className="px-5 py-3.5 text-xs font-bold text-slate-800 dark:text-slate-200">{p.amount}</td>
                      <td className="px-5 py-3.5">
                        <div className="text-xs text-slate-500 dark:text-slate-400">{p.date}</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">{p.time}</div>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Showing{' '}
              <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-600 dark:text-slate-300">{payments.length}</span> transactions
            </p>
            <div className="flex items-center gap-1">
              <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Page 1
              </span>
            </div>
          </div>
        </Card>

        {/* Right Sidebar containing KHQR Verification Sandbox and Legacy Failure Handling */}
        <div className="xl:col-span-4 space-y-6 flex flex-col justify-start">
          {/* KHQR Verification Sandbox */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl flex flex-col justify-between" padding="none">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-4.5 w-4.5 text-emerald-500" />
                <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55">
                  KHQR Verification Sandbox
                </CardTitle>
              </div>
              <button
                onClick={handleSimulateKhqr}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#76e026] hover:bg-[#68ca1e] px-2 py-1 text-[10px] font-bold text-slate-950 shadow-sm transition-all hover:shadow-md active:scale-95"
              >
                Simulate
              </button>
            </CardHeader>
            <CardContent className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Simulate and monitor passenger KHQR payments and automatic Bakong gateway verification.
              </p>

              {khqrVerifications.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/10 p-5 text-center">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">All KHQR verified!</p>
                  <p className="text-[10px] text-slate-400">No pending KHQR payments to verify.</p>
                </div>
              ) : (
                khqrVerifications.map((kv) => {
                  const isVerifying = kv.status === 'Verifying';
                  const isFailed = kv.status === 'Failed';
                  const step = kv.step;

                  return (
                    <div
                      key={kv.id}
                      className={cn(
                        'rounded-xl border p-3.5 space-y-3 transition-all duration-300',
                        isFailed
                          ? 'border-rose-500/40 bg-rose-50/30 dark:bg-rose-950/10'
                          : 'border-slate-200/60 bg-slate-50/50 dark:border-slate-800/50 dark:bg-slate-900/30'
                      )}
                    >
                      {/* Header row */}
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={cn(
                              'text-[9px] font-bold font-mono px-1.5 py-0.5 rounded',
                              isFailed ? 'text-rose-500 bg-rose-500/10' : 'text-emerald-500 bg-emerald-500/10'
                            )}>
                              {kv.id}
                            </span>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">{kv.ride}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                            Passenger: <span className="font-bold text-slate-700 dark:text-slate-300">{kv.passenger}</span>
                          </p>
                          <p className="text-[9px] text-slate-400 mt-0.5">Driver: {kv.driver}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">${kv.amount.toFixed(2)}</p>
                          <span className={cn(
                            'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest mt-1',
                            isFailed
                              ? 'bg-rose-500/10 text-rose-500'
                              : isVerifying
                              ? 'bg-sky-500/10 text-sky-400'
                              : 'bg-amber-500/10 text-amber-500'
                          )}>
                            {isFailed ? '⚠ Failed' : isVerifying ? 'Verifying' : 'Pending'}
                          </span>
                        </div>
                      </div>

                      {/* Progress Stepper */}
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4].map((s) => (
                            <div key={s} className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all duration-500',
                                  isFailed && s === step
                                    ? 'bg-rose-500'
                                    : isFailed && s < step
                                    ? 'bg-emerald-500'
                                    : step >= s
                                    ? 'bg-emerald-500'
                                    : step === s - 1 && isVerifying
                                    ? 'bg-sky-400 animate-pulse'
                                    : ''
                                )}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-4 text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                          <span className={cn(step >= 1 && !isFailed ? 'text-emerald-500' : step >= 1 && isFailed && step > 1 ? 'text-emerald-500' : '')}>Scan</span>
                          <span className={cn(
                            isFailed && step === 2 ? 'text-rose-500' :
                            step >= 2 ? 'text-emerald-500' :
                            step === 1 && isVerifying ? 'text-sky-400' : ''
                          )}>Verify</span>
                          <span className={cn(
                            isFailed && step === 2 ? 'text-rose-500' :
                            step >= 3 ? 'text-emerald-500' :
                            step === 2 && isVerifying ? 'text-sky-400' : ''
                          )}>Monitor</span>
                          <span className={cn(
                            step >= 4 ? 'text-emerald-500' :
                            step === 3 && isVerifying ? 'text-sky-400' : ''
                          )}>Confirm</span>
                        </div>
                      </div>

                      {/* ── FAILURE STATE ──────────────────────────── */}
                      {isFailed && (
                        <div className="space-y-2.5">
                          {/* Error banner */}
                          <div className="flex items-start gap-2 rounded-lg bg-rose-500/8 border border-rose-500/25 p-2.5">
                            <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Payment Verification Failed</p>
                              <p className="text-[9px] text-rose-500/80 mt-0.5">{kv.errorMessage ?? 'Gateway verification timed out.'}</p>
                            </div>
                          </div>

                          {/* Pending retry state label */}
                          <div className="flex items-center gap-1.5 text-[9px] text-amber-500 font-semibold">
                            <Clock className="h-3 w-3" />
                            Payment pending — awaiting retry or manual resolution
                          </div>

                          {/* Action buttons */}
                          <div className="grid grid-cols-2 gap-1.5">
                            {/* Retry */}
                            <button
                              onClick={() => handleVerifyKhqr(kv.id)}
                              className="flex items-center justify-center gap-1 rounded-lg bg-sky-500/10 border border-sky-500/20 px-2 py-1.5 text-[9px] font-bold text-sky-500 hover:bg-sky-500/20 transition-all active:scale-95"
                            >
                              <Play className="h-2.5 w-2.5 fill-current" />
                              Retry Verification
                            </button>

                            {/* Refresh */}
                            <button
                              onClick={() => handleRefreshKhqr(kv.id)}
                              disabled={kv.isRefreshing}
                              className="flex items-center justify-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 px-2 py-1.5 text-[9px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/40 transition-all active:scale-95 disabled:opacity-50"
                            >
                              {kv.isRefreshing
                                ? <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                : <RefreshCw className="h-2.5 w-2.5" />
                              }
                              {kv.isRefreshing ? 'Refreshing…' : 'Refresh Status'}
                            </button>
                          </div>

                          {/* Manual Resolution */}
                          <div className="rounded-lg border border-slate-200/40 dark:border-slate-700/30 overflow-hidden">
                            <p className="px-2.5 py-1.5 text-[8px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-900/30 border-b border-slate-100/50 dark:border-slate-800/40">
                              Manual Resolution
                            </p>
                            <div className="flex gap-0">
                              <button
                                onClick={() => handleResolveKhqr(kv.id, 'Complete')}
                                className="flex-1 flex items-center justify-center gap-1 py-2 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/15 border-r border-slate-200/40 dark:border-slate-700/30 transition-all active:scale-95"
                              >
                                <Check className="h-2.5 w-2.5" />
                                Force Settle
                              </button>
                              <button
                                onClick={() => handleResolveKhqr(kv.id, 'Void')}
                                className="flex-1 flex items-center justify-center gap-1 py-2 text-[9px] font-bold text-rose-500 bg-rose-500/5 hover:bg-rose-500/15 transition-all active:scale-95"
                              >
                                <XCircle className="h-2.5 w-2.5" />
                                Void
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ── VERIFYING STATE ────────────────────────── */}
                      {isVerifying && (
                        <div className="flex items-center gap-2 rounded-lg bg-sky-500/5 border border-sky-500/10 p-2 text-[10px] text-sky-600 dark:text-sky-400">
                          <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                          <span className="font-semibold">
                            {step === 1 && 'Querying Bakong Gateway...'}
                            {step === 2 && 'Monitoring Payment Status...'}
                            {step === 3 && 'Confirming Settlement...'}
                          </span>
                        </div>
                      )}

                      {/* ── PENDING STATE ──────────────────────────── */}
                      {!isVerifying && !isFailed && (
                        <Button
                          onClick={() => handleVerifyKhqr(kv.id)}
                          variant="default" className="w-full hover:bg-[#56b81a] text-black hover:text-black font-bold text-[10px] h-8 rounded-lg flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Verify &amp; Settle Payment
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* ─── MODULE 13: PAYMENT FAILURE HANDLING ────────────────────────── */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl flex flex-col justify-between" padding="none">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex flex-row items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[9px] font-black text-white shadow">
                13
              </span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
                Payment Failure Handling
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex-1 space-y-3 max-h-[500px] overflow-y-auto">
              {payments.filter(p => p.status === 'Failed').length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 bg-emerald-500/10 p-1.5 rounded-full border border-emerald-500/20 animate-bounce" />
                  <div>
                    <p className="font-bold text-slate-700 dark:text-slate-300">All Failures Reconciled</p>
                    <p className="text-[10px] mt-0.5">No unresolved failed payments found.</p>
                  </div>
                </div>
              ) : (
                payments.filter(p => p.status === 'Failed').map(p => (
                  <div key={p.id} className="p-3.5 border border-slate-100 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900/30 flex items-center justify-between gap-3 hover:border-rose-500/20 transition-all duration-200">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] font-bold font-mono text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded">
                          {p.id}
                        </span>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">{p.ride}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5">Passenger: <span className="font-bold text-slate-700 dark:text-slate-300">{p.passenger}</span></p>
                      <p className="text-[9px] text-slate-450 mt-0.5">Method: {p.method} · {p.time}</p>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-2.5">
                      <span className="text-xs font-black text-rose-500 font-mono">{p.amount}</span>
                      <Button
                        size="sm"
                        onClick={() => handleForceVerify(p.id)}
                        className="bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 rounded-lg text-[9px] h-7 px-3 font-bold shadow-[0_4px_12px_rgba(118,224,38,0.3)] active:scale-95 transition"
                      >
                        Force Verify
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
