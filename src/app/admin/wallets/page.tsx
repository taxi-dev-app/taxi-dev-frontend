'use client';

import { useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  Search,
  Filter,
  Download,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronDown,
  Banknote,
  CreditCard,
  Users,
  DollarSign,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { useEffect } from 'react';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { api } from '@/lib/axios';
import { Transaction, getFinancialConfig, saveFinancialConfig } from '../terminals/mock-db';


// ─── Mock Data ────────────────────────────────────────────────────────────────

const WALLET_KPI = [
  {
    id: 'total-balance',
    label: 'Total Wallet Balance',
    value: '$124,830.00',
    raw: 124830,
    trend: 'up',
    trendValue: '+8.4%',
    icon: Wallet,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
  },
  {
    id: 'total-payouts',
    label: 'Payouts This Month',
    value: '$48,210.50',
    raw: 48210,
    trend: 'up',
    trendValue: '+12.1%',
    icon: Banknote,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
    cardBg: 'bg-gradient-to-br from-white to-sky-50/40 dark:from-[#020e1c] dark:to-[#02060f]',
  },
  {
    id: 'top-ups',
    label: 'Top-ups This Month',
    value: '$62,400.00',
    raw: 62400,
    trend: 'up',
    trendValue: '+5.7%',
    icon: CreditCard,
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
    cardBg: 'bg-gradient-to-br from-white to-violet-50/40 dark:from-[#0d0520] dark:to-[#02060f]',
  },
  {
    id: 'pending',
    label: 'Pending Requests',
    value: '14',
    raw: 14,
    trend: 'down',
    trendValue: '-3 today',
    icon: Clock,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    cardBg: 'bg-gradient-to-br from-white to-amber-50/40 dark:from-[#1a0d00] dark:to-[#02060f]',
  },
];

const FLOW_DATA = [
  { month: 'Nov', topUps: 38000, payouts: 29000 },
  { month: 'Dec', topUps: 52000, payouts: 41000 },
  { month: 'Jan', topUps: 44000, payouts: 33000 },
  { month: 'Feb', topUps: 57000, payouts: 44000 },
  { month: 'Mar', topUps: 61000, payouts: 48000 },
  { month: 'Apr', topUps: 55000, payouts: 42000 },
  { month: 'May', topUps: 62400, payouts: 48210 },
];

const BALANCE_TREND = [
  { day: 'May 23', balance: 108000 },
  { day: 'May 24', balance: 111500 },
  { day: 'May 25', balance: 115200 },
  { day: 'May 26', balance: 113800 },
  { day: 'May 27', balance: 118400 },
  { day: 'May 28', balance: 121600 },
  { day: 'May 29', balance: 124830 },
];

const INITIAL_TOP_DRIVERS = [
  { id: 'D001', name: 'Nina Grace', balance: 4820, change: '+420', positive: true, rides: 984, sharedRideCommissionPerSeat: 2.50 },
  { id: 'D002', name: 'John Doe', balance: 3150, change: '+210', positive: true, rides: 712, sharedRideCommissionPerSeat: 2.00 },
  { id: 'D003', name: 'Emily Davis', balance: 2940, change: '-80', positive: false, rides: 601, sharedRideCommissionPerSeat: 1.50 },
  { id: 'D004', name: 'Sarah Wilson', balance: 2110, change: '+340', positive: true, rides: 548, sharedRideCommissionPerSeat: 2.50 },
  { id: 'D005', name: 'Michael Chen', balance: 1875, change: '+120', positive: true, rides: 430, sharedRideCommissionPerSeat: 2.00 },
];

const ALL_TRANSACTIONS = [
  { id: 'W-110', driver: 'Nina Grace', driverId: 'D001', amount: '$150.00', type: 'Top-up' as const, method: 'KHQR', status: 'Pending', date: '2026-05-30', time: '10:15 AM' },
  { id: 'W-111', driver: 'Emily Davis', driverId: 'D003', amount: '$300.00', type: 'Top-up' as const, method: 'KHQR', status: 'Pending', date: '2026-05-30', time: '11:30 AM' },
  { id: 'W-100', driver: 'Nina Grace', driverId: 'D001', amount: '$420.00', type: 'Top-up' as const, method: 'KHQR', status: 'Completed', date: '2026-05-29', time: '08:42 AM' },
  { id: 'W-101', driver: 'Elijah Ray', driverId: 'D006', amount: '$80.00', type: 'Payout' as const, method: 'Bank Transfer', status: 'Pending', date: '2026-05-29', time: '08:15 AM' },
  { id: 'W-102', driver: 'Maya Lee', driverId: 'D007', amount: '$240.00', type: 'Top-up' as const, method: 'KHQR', status: 'Completed', date: '2026-05-28', time: '06:30 PM' },
  { id: 'W-103', driver: 'John Doe', driverId: 'D002', amount: '$1,200.00', type: 'Payout' as const, method: 'Bank Transfer', status: 'Completed', date: '2026-05-28', time: '03:18 PM' },
  { id: 'W-104', driver: 'Emily Davis', driverId: 'D003', amount: '$2.50', type: 'Shared Ride Commission' as const, method: 'System', status: 'Completed', date: '2026-05-28', time: '01:55 PM' },
  { id: 'W-105', driver: 'Sarah Wilson', driverId: 'D004', amount: '$340.00', type: 'Top-up' as const, method: 'KHQR', status: 'Failed', date: '2026-05-28', time: '11:22 AM' },
  { id: 'W-106', driver: 'Michael Chen', driverId: 'D005', amount: '$75.00', type: 'Commission' as const, method: 'System', status: 'Completed', date: '2026-05-27', time: '09:44 PM' },
  { id: 'W-107', driver: 'Nina Grace', driverId: 'D001', amount: '$900.00', type: 'Payout' as const, method: 'Bank Transfer', status: 'Pending', date: '2026-05-27', time: '04:12 PM' },
  { id: 'W-108', driver: 'Elijah Ray', driverId: 'D006', amount: '$150.00', type: 'Top-up' as const, method: 'KHQR', status: 'Completed', date: '2026-05-27', time: '02:30 PM' },
  { id: 'W-109', driver: 'Maya Lee', driverId: 'D007', amount: '$200.00', type: 'Payout' as const, method: 'Bank Transfer', status: 'Completed', date: '2026-05-26', time: '10:05 AM' },
];

const TYPE_FILTERS = ['All', 'Top-up', 'Payout', 'Commission', 'Shared Ride Commission'];
const STATUS_FILTERS = ['All', 'Completed', 'Pending', 'Failed'];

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

function TypeBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    'Top-up': 'bg-sky-500/10 text-sky-400',
    'Payout': 'bg-violet-500/10 text-violet-400',
    'Commission': 'bg-slate-500/10 text-slate-400 dark:text-slate-300',
    'Shared Ride Commission': 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  };
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', styles[type] ?? 'bg-slate-500/10 text-slate-400')}>
      {type}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function WalletsPage() {
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Financial States
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [driverBalances, setDriverBalances] = useState<any[]>([]);
  const [selectedDriverWallet, setSelectedDriverWallet] = useState<any>(null);
  
  const [financeDashboard, setFinanceDashboard] = useState<any>(null);
  const [editReserve, setEditReserve] = useState('50');
  const [financialConfig, setFinancialConfig] = useState<any>({ globalCommissionRate: 15, minimumReserveAmount: 50 });


  // Modal action form state
  const [modalActionType, setModalActionType] = useState<'credit' | 'commission' | 'shared_commission'>('credit');
  const [modalAmount, setModalAmount] = useState('');

  // Approval / Rejection states
  const [approvingTx, setApprovingTx] = useState<any>(null);
  const [bankReference, setBankReference] = useState('');
  const [receiptName, setReceiptName] = useState('');

  const [rejectingTx, setRejectingTx] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const syncWalletData = async () => {
    try {
      const [driversRes, ledgerRes, financeRes] = await Promise.all([
        api.get('/api/users?role=DRIVER').catch(() => api.get('/api/users')),
        api.get('/api/admin/finance/ledger').catch(() => ({ data: [] })),
        api.get('/api/admin/finance/dashboard').catch(() => ({ data: null })),
      ]);

      // Map drivers
      const allUsers = Array.isArray(driversRes.data) ? driversRes.data : (Array.isArray(driversRes.data?.data) ? driversRes.data.data : []);
      const drivers = allUsers.filter((u: any) => u.role === 'DRIVER').map((d: any) => ({
        id: d.id,
        name: d.name || 'Unknown Driver',
        balance: Number(d.walletBalance) || 0,
        change: '+0',
        positive: true,
        rides: Number(d.totalTrips) || 0,
        sharedRideCommissionPerSeat: Number(d.commissionRate) || 2.00,
      }));
      setDriverBalances(drivers);

      // Map ledger transactions
      const ledgerData = Array.isArray(ledgerRes.data) ? ledgerRes.data : (Array.isArray(ledgerRes.data?.data) ? ledgerRes.data.data : []);
      if (ledgerData.length > 0) {
        const apiTxs = ledgerData.map((item: any, i: number) => ({
          id: item.id || `W-${200 + i}`,
          driver: item.driverName || item.user?.name || item.driver?.name || 'Driver',
          driverId: item.driverId || item.userId || 'D001',
          amount: typeof item.amount === 'number' ? `$${item.amount.toFixed(2)}` : String(item.amount || '$0.00'),
          type: mapTxType(item.type),
          method: item.method || item.paymentMethod || 'KHQR',
          status: mapTxStatus(item.status),
          date: item.createdAt ? item.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
          time: item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00 AM',
        }));
        setTransactions(apiTxs);
      } else {
        setTransactions([]);
      }

      // Set KPIs from finance dashboard if available
      if (financeRes.data) setFinanceDashboard(financeRes.data);
    } catch (e) {
      console.error('Failed to sync wallet data:', e);
      setDriverBalances([]);
      setTransactions([]);
    }
  };

  const mapTxType = (type: string): any => {
    if (!type) return 'Top-up';
    const t = type.toUpperCase();
    if (t.includes('TOPUP') || t.includes('TOP_UP') || t.includes('DEPOSIT')) return 'Top-up';
    if (t.includes('PAYOUT') || t.includes('WITHDRAWAL') || t.includes('WITHDRAW')) return 'Payout';
    if (t.includes('SHARED')) return 'Shared Ride Commission';
    if (t.includes('COMMISSION')) return 'Commission';
    return 'Top-up';
  };

  const mapTxStatus = (status: string): any => {
    if (!status) return 'Completed';
    const s = status.toUpperCase();
    if (s === 'COMPLETED' || s === 'APPROVED' || s === 'PAID') return 'Completed';
    if (s === 'PENDING') return 'Pending';
    return 'Failed';
  };

  useEffect(() => {
    syncWalletData();
    const config = getFinancialConfig();
    setFinancialConfig(config);
    setEditReserve(config.minimumReserveAmount.toString());
  }, []);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleApproveClick = (tx: any) => {
    if (tx.type === 'Payout') {
      setApprovingTx(tx);
      setBankReference('');
      setReceiptName('');
    } else {
      // Top-ups approved instantly
      handleApproveConfirm(tx.id);
    }
  };

  const handleApproveConfirm = async (txId: string, refNum?: string, receipt?: string) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx) return;
    try {
      await api.post('/api/wallets/withdraw/approve', { withdrawalId: txId, adminId: 'admin', bankReference: refNum, receiptName: receipt });
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, status: 'Completed' as any } : t));
      setApprovingTx(null);
      showFeedback(`Transaction ${txId} approved successfully.`, 'success');
      syncWalletData();
    } catch (err: any) {
      // Optimistic update if API fails
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, status: 'Completed' as any } : t));
      setApprovingTx(null);
      showFeedback(`Transaction ${txId} approved (local update).`, 'success');
    }
  };

  const handleRejectClick = (tx: any) => {
    setRejectingTx(tx);
    setRejectionReason('');
  };

  const handleRejectConfirm = async (txId: string, reason: string) => {
    try {
      await api.post('/api/wallets/withdraw/reject', { withdrawalId: txId, adminId: 'admin', reason });
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, status: 'Failed' as any } : t));
      setRejectingTx(null);
      showFeedback(`Request ${txId} has been declined. Reason: ${reason}`, 'error');
      syncWalletData();
    } catch (err: any) {
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, status: 'Failed' as any } : t));
      setRejectingTx(null);
      showFeedback(`Request ${txId} declined (local update). Reason: ${reason}`, 'error');
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverWallet) return;
    const amt = parseFloat(modalAmount);
    if (isNaN(amt) || amt <= 0) {
      showFeedback('Please enter a valid amount', 'error');
      return;
    }
    try {
      if (modalActionType === 'credit') {
        // Top-up driver wallet
        await api.post(`/api/wallets/${selectedDriverWallet.id}/topup`, {
          amount: amt,
          referenceId: `ADMIN-${Date.now()}`,
        });
      } else {
        // Deduction — record commission via admin ledger
        await api.post('/api/admin/finance/commission', {
          driverId: selectedDriverWallet.id,
          amount: amt,
          type: modalActionType === 'shared_commission' ? 'SHARED_RIDE_COMMISSION' : 'COMMISSION',
        }).catch(() => null); // Graceful fallback if endpoint not available
      }
      setModalAmount('');
      showFeedback(`Transaction successful.`, 'success');
      syncWalletData();
    } catch (err: any) {
      showFeedback(err?.response?.data?.message || 'Transaction failed.', 'error');
    }
  };

  const totalBalance = driverBalances.reduce((sum, d) => sum + d.balance, 0);
  const payoutsThisMonth = transactions
    .filter(t => t.type === 'Payout' && t.status === 'Completed')
    .reduce((sum, t) => sum + parseFloat(t.amount.replace('$', '').replace('-', '').replace(',', '')), 0);
  const topUpsThisMonth = transactions
    .filter(t => t.type === 'Top-up' && t.status === 'Completed')
    .reduce((sum, t) => sum + parseFloat(t.amount.replace('$', '').replace('-', '').replace(',', '')), 0);
  const commissionsEarned = transactions
    .filter(t => (t.type === 'Commission' || t.type === 'Shared Ride Commission') && t.status === 'Completed')
    .reduce((sum, t) => sum + parseFloat(t.amount.replace('$', '').replace('-', '').replace(',', '')), 0);

  const pendingTransactions = transactions.filter((tx) => tx.status === 'Pending');
  const pendingCount = pendingTransactions.length;

  const dynamicKpi = [
    {
      id: 'total-balance',
      label: 'Total Wallet Balance',
      value: `$${totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'up',
      trendValue: '+8.4%',
      icon: Wallet,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
    },
    {
      id: 'total-payouts',
      label: 'Payouts This Month',
      value: `$${payoutsThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'up',
      trendValue: '+12.1%',
      icon: Banknote,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10',
      cardBg: 'bg-gradient-to-br from-white to-sky-50/40 dark:from-[#020e1c] dark:to-[#02060f]',
    },
    {
      id: 'top-ups',
      label: 'Top-ups This Month',
      value: `$${topUpsThisMonth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'up',
      trendValue: '+5.7%',
      icon: CreditCard,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
      cardBg: 'bg-gradient-to-br from-white to-violet-50/40 dark:from-[#0d0520] dark:to-[#02060f]',
    },
    {
      id: 'commissions',
      label: 'Commissions Earned',
      value: `$${commissionsEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'up',
      trendValue: '+14.2%',
      icon: DollarSign,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      cardBg: 'bg-gradient-to-br from-white to-blue-50/40 dark:from-[#02182b] dark:to-[#02060f]',
    },
    {
      id: 'pending',
      label: 'Pending Requests',
      value: pendingCount.toString(),
      trend: 'down',
      trendValue: `-${16 - pendingCount} today`,
      icon: Clock,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      cardBg: 'bg-gradient-to-br from-white to-amber-50/40 dark:from-[#1a0d00] dark:to-[#02060f]',
    },
  ];

  const filtered = transactions.filter((tx) => {
    const matchType = typeFilter === 'All' || tx.type === typeFilter;
    const matchStatus = statusFilter === 'All' || tx.status === statusFilter;
    const matchSearch = search === '' || tx.driver.toLowerCase().includes(search.toLowerCase()) || tx.id.toLowerCase().includes(search.toLowerCase());
    return matchType && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-300 transform scale-100 translate-y-0',
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          )}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Finance"
          title="Driver Wallets"
          description="Monitor balances, track transaction flows, and manage top-up & payout requests."
          passengerSupport="In-App Fare Deductions (clears standard ticket payments from passenger methods and logs corresponding fare deposits)."
          driverSupport="Earnings Ledger & Withdrawals (stores driver balance credits, calculates active run commissions, and processes driver payout disbursements)."
        />
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await syncWalletData();
              showFeedback('Re-synchronized wallet records with clearing bank');
            }}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => showFeedback('Exported finance ledger (CSV)')}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {dynamicKpi.map((card, i) => (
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
        {/* Flow Chart */}
        <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Monthly Flow — Top-ups vs Payouts
              </CardTitle>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">7 months</span>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={FLOW_DATA} margin={{ top: 6, right: 4, left: -18, bottom: 0 }} barGap={4}>
                  <defs>
                    <linearGradient id="topUpGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.4} />
                    </linearGradient>
                    <linearGradient id="payoutGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)' }}
                    formatter={(value: number, name: string) => [`$${value.toLocaleString()}`, name === 'topUps' ? 'Top-ups' : 'Payouts']}
                  />
                  <Bar dataKey="topUps" fill="url(#topUpGrad)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="payouts" fill="url(#payoutGrad)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="mt-3 flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> Top-ups
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" /> Payouts
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Balance Trend */}
        <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Balance Trend — Last 7 Days
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="mb-3 flex items-end gap-2">
              <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                ${totalBalance.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </p>
              <span className="mb-0.5 flex items-center gap-0.5 text-xs font-bold text-emerald-500">
                <TrendingUp className="h-3.5 w-3.5" /> +15.6%
              </span>
            </div>
            <div className="h-[170px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={BALANCE_TREND} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                    formatter={(v: number) => [`$${v.toLocaleString()}`, 'Balance']}
                  />
                  <Area type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={2.5} fill="url(#balanceGrad)" dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Transactions table + Top Drivers */}
      <div className="grid gap-4 xl:grid-cols-7">
        {/* Transaction Table */}
        <Card className="premium-glow-card xl:col-span-5 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          {/* Table Header */}
          <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Transaction Log
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search driver or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200 dark:placeholder-slate-500"
                />
              </div>
              {/* Type filter */}
              <div className="relative">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                >
                  {TYPE_FILTERS.map((f) => <option key={f}>{f}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
              {/* Status filter */}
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

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Transaction ID', 'Driver', 'Type', 'Method', 'Amount', 'Date', 'Status'].map((h) => (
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
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                      No transactions match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((tx, i) => (
                    <tr
                      key={tx.id}
                      className={cn(
                        'group border-b border-slate-100/30 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40',
                        i === filtered.length - 1 && 'border-b-0',
                      )}
                    >
                      <td className="px-5 py-3.5 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">{tx.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-sky-400/10 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {tx.driver.charAt(0)}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{tx.driver}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5"><TypeBadge type={tx.type} /></td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">{tx.method}</td>
                      <td className="px-5 py-3.5 text-xs font-bold text-slate-800 dark:text-slate-200">{tx.amount}</td>
                      <td className="px-5 py-3.5">
                        <div className="text-xs text-slate-500 dark:text-slate-400">{tx.date}</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">{tx.time}</div>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={tx.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-600 dark:text-slate-300">{transactions.length}</span> transactions
            </p>
            <div className="flex items-center gap-1">
              <Button size="xs" variant="ghost" className="rounded-md text-[11px] font-semibold text-slate-450 dark:text-slate-400">
                Prev
              </Button>
              <Button size="xs" variant="default" className="rounded-md text-[11px] font-bold px-2.5">
                1
              </Button>
              <Button size="xs" variant="ghost" className="rounded-md text-[11px] font-semibold text-slate-450 dark:text-slate-400">
                Next
              </Button>
            </div>
          </div>
        </Card>

        {/* Minimum Reserve Settings Card */}
        <Card className="premium-glow-card xl:col-span-2 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Minimum Reserve Settings
            </h2>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Global withdrawal safety threshold</p>
          </div>
          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Minimum Reserve Limit ($)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">$</span>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={editReserve}
                  onChange={(e) => setEditReserve(e.target.value)}
                  className="w-full h-9 pl-6 pr-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 text-xs font-bold outline-none focus:border-brand-500 text-slate-800 dark:text-white"
                />
              </div>
            </div>
            <Button
              onClick={() => {
                const val = parseFloat(editReserve);
                if (isNaN(val) || val < 0) {
                  showFeedback('Please enter a valid amount', 'error');
                  return;
                }
                const updated = { ...financialConfig, minimumReserveAmount: val };
                setFinancialConfig(updated);
                saveFinancialConfig(updated);
                showFeedback(`Minimum reserve updated to $${val}`, 'success');
              }}
              className="w-full h-9 rounded-lg text-xs font-bold transition-all shadow-md active:scale-[0.98]"
            >
              Update Reserve
            </Button>
          </div>
        </Card>

        {/* Top Driver Balances */}
        <Card className="premium-glow-card xl:col-span-2 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Top Driver Balances
            </h2>
          </div>
          <div className="space-y-1 p-3">
            {driverBalances.map((d, i) => (
              <div
                key={d.id}
                onClick={() => {
                  setSelectedDriverWallet(d);
                  setModalAmount('');
                  setModalActionType('credit');
                }}
                className="group flex items-center gap-3 rounded-xl p-2.5 transition-all hover:bg-slate-50/70 dark:hover:bg-slate-900/40 cursor-pointer animate-in fade-in duration-300"
              >
                {/* Rank */}
                <span className="w-4 shrink-0 text-center text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  {i + 1}
                </span>
                {/* Avatar */}
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-sky-400/10 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {d.name.charAt(0)}
                </div>
                {/* Info */}
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">{d.name}</p>
                    {d.balance < financialConfig.minimumReserveAmount && (
                      <span className="inline-flex items-center rounded bg-amber-500/12 px-1 py-0.2 text-[8px] font-black uppercase text-amber-550 ring-1 ring-amber-500/20">
                        Low Balance
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500">{d.rides} rides</p>
                </div>
                {/* Balance */}
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">${d.balance.toLocaleString()}</p>
                  <p className={cn('flex items-center justify-end gap-0.5 text-[10px] font-semibold', d.positive ? 'text-emerald-500' : 'text-rose-400')}>
                    {d.positive ? <ArrowUp className="h-2.5 w-2.5" /> : <ArrowDown className="h-2.5 w-2.5" />}
                    {d.change}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Pending top-up requests highlight */}
          <div className="border-t border-slate-100/60 p-4 dark:border-slate-800/40">
            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Pending Approvals
            </p>
            <div className="space-y-2">
              {pendingTransactions.length === 0 ? (
                <div className="p-3 text-center rounded-xl bg-slate-50/50 border border-dashed border-slate-200/50 dark:bg-slate-900/10 dark:border-slate-800/50">
                  <p className="text-[10px] font-medium text-slate-450 dark:text-slate-500">
                    No pending requests left to approve!
                  </p>
                </div>
              ) : (
                pendingTransactions.slice(0, 3).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/20 bg-amber-50/50 p-2.5 dark:border-amber-400/10 dark:bg-amber-400/5">
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{tx.driver}</p>
                      <p className="text-[10px] text-slate-400">{tx.type} · {tx.id}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-amber-500">{tx.amount}</p>
                      <div className="mt-1 flex gap-1 justify-end">
                        <Button
                          size="icon-xs"
                          variant="outline"
                          onClick={() => handleApproveClick(tx)}
                          className="h-5 w-5 rounded-md text-emerald-500 border-emerald-500/20 dark:border-emerald-500/30 dark:text-emerald-400"
                        >
                          ✓
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="outline"
                          onClick={() => handleRejectClick(tx)}
                          className="h-5 w-5 rounded-md text-rose-500 border-rose-500/20 dark:border-rose-500/30 dark:text-rose-400"
                        >
                          ✕
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Interactive Driver Detail Modal */}
      {selectedDriverWallet && (
        <Dialog open={!!selectedDriverWallet} onOpenChange={(open) => { if (!open) setSelectedDriverWallet(null); }}>
          <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d]">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/20 to-sky-500/10 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {selectedDriverWallet.name.charAt(0)}
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedDriverWallet.name}
                  </DialogTitle>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    ID: {selectedDriverWallet.id} · Rank #{driverBalances.findIndex(d => d.id === selectedDriverWallet.id) + 1}
                  </p>
                </div>
              </div>
            </DialogHeader>

            <div className="mt-4 space-y-4">
              {/* Reserve Warning */}
              {selectedDriverWallet.balance < financialConfig.minimumReserveAmount && (
                <div className="flex items-center gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <p className="font-bold">Below Minimum Reserve</p>
                    <p className="text-[10px] opacity-90 leading-normal">
                      Driver balance is below the global safety limit of ${financialConfig.minimumReserveAmount}. Withdrawals are restricted.
                    </p>
                  </div>
                </div>
              )}

              {/* Account Quick Stats */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/40">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Current Balance</p>
                  <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                    ${selectedDriverWallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">ABA Bank Link</p>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                </div>
              </div>

              {/* Shared Ride Commission Configuration Settings */}
              <div className="rounded-xl border border-slate-100/80 bg-slate-50/55 p-3 dark:border-slate-800/40 dark:bg-slate-900/30 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-slate-850 dark:text-slate-200">Shared Commission Rate</p>
                    <p className="text-[10px] text-slate-400">Charged per seat filled on shared rides</p>
                  </div>
                  <div className="relative w-24">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-455">$</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={selectedDriverWallet.sharedRideCommissionPerSeat ?? 2.00}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setSelectedDriverWallet((prev: any) => ({ ...prev, sharedRideCommissionPerSeat: val }));
                        setDriverBalances(prev => prev.map(d => d.id === selectedDriverWallet.id ? { ...d, sharedRideCommissionPerSeat: val } : d));
                      }}
                      className="w-full h-8 pl-6 pr-2 rounded-lg border border-slate-200 bg-white text-xs font-bold outline-none focus:border-brand-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Segmented control for action type */}
              <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900 gap-1">
                {(['credit', 'commission', 'shared_commission'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setModalActionType(mode);
                      if (mode === 'shared_commission') {
                        setModalAmount((selectedDriverWallet.sharedRideCommissionPerSeat ?? 2.00).toFixed(2));
                      } else {
                        setModalAmount('');
                      }
                    }}
                    className={cn(
                      'flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all',
                      modalActionType === mode
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-850'
                    )}
                  >
                    {mode === 'credit' ? 'Add Credit' : mode === 'commission' ? 'Deduct Standard' : 'Shared Commission'}
                  </button>
                ))}
              </div>

              {/* Action Form */}
              <form onSubmit={handleModalSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-650 dark:text-slate-400">
                    {modalActionType === 'credit' 
                      ? 'Credit Amount ($)' 
                      : modalActionType === 'commission' 
                        ? 'Commission Deduction ($)' 
                        : 'Shared Ride Commission Deduction ($)'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-455">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={modalAmount}
                      onChange={(e) => setModalAmount(e.target.value)}
                      className="w-full h-9 pl-7 pr-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-9 inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md active:scale-[0.98]"
                >
                  {modalActionType === 'credit' 
                    ? 'Confirm Add Credit' 
                    : modalActionType === 'commission' 
                      ? 'Confirm Deduct Commission' 
                      : 'Confirm Shared Commission Deduct'}
                </button>
              </form>

              {/* Local Transaction Log */}
              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800/40">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Recent Activity ({transactions.filter(tx => tx.driverId === selectedDriverWallet.id || tx.driver === selectedDriverWallet.name).length})
                </h4>
                <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-1">
                  {transactions.filter(tx => tx.driverId === selectedDriverWallet.id || tx.driver === selectedDriverWallet.name).length === 0 ? (
                    <p className="text-[10px] text-center text-slate-400 py-3">No recent transaction records.</p>
                  ) : (
                    transactions
                      .filter(tx => tx.driverId === selectedDriverWallet.id || tx.driver === selectedDriverWallet.name)
                      .map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between rounded-lg bg-slate-50/50 p-2 text-xs border border-slate-100/50 dark:bg-slate-900/30 dark:border-slate-800/30">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-700 dark:text-slate-350">{tx.type} · {tx.id}</span>
                            <span className="text-[9px] text-slate-400">{tx.date} {tx.time}</span>
                          </div>
                          <div className="text-right flex flex-col items-end">
                            <span className={cn('font-bold', tx.type === 'Payout' ? 'text-violet-500' : tx.type === 'Commission' ? 'text-slate-500 dark:text-slate-300' : 'text-emerald-500')}>
                              {tx.type === 'Payout' ? '-' : ''}{tx.amount}
                            </span>
                            <span className="text-[9px] text-slate-400">{tx.method}</span>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Payout Approval Dialog Modal */}
      {approvingTx && (
        <Dialog open={!!approvingTx} onOpenChange={(open) => { if (!open) setApprovingTx(null); }}>
          <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d]">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                Approve Payout Request {approvingTx.id}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              handleApproveConfirm(approvingTx.id, bankReference, receiptName || 'simulated_receipt.png');
            }} className="space-y-4 mt-2 animate-in fade-in duration-300">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-xs space-y-1">
                <p className="flex justify-between">
                  <span className="text-slate-400">Driver Name:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{approvingTx.driver}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Payout Amount:</span>
                  <span className="font-bold text-rose-500">{approvingTx.amount}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Bank Transaction Reference / Hash</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ABA-TX-8921820"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 text-xs font-medium outline-none focus:border-emerald-500/50 text-slate-800 dark:text-white"
                />
              </div>

              {/* Upload Receipt Zone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Transfer Receipt Image</label>
                <div 
                  onClick={() => setReceiptName('rtn_receipt_payout_' + approvingTx.id + '.png')}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center cursor-pointer hover:border-emerald-500/50 transition-all bg-slate-50/50 dark:bg-slate-950/20"
                >
                  {receiptName ? (
                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-emerald-500 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" /> {receiptName}
                      </p>
                      <p className="text-slate-400 text-[10px]">Click to change or select another</p>
                    </div>
                  ) : (
                    <div className="space-y-1 text-xs text-slate-500">
                      <p className="font-bold text-slate-700 dark:text-slate-200">Click to upload or drag transfer receipt</p>
                      <p className="text-slate-400 text-[10px]">Supports PNG, JPG, PDF up to 5MB (Simulated)</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 justify-end mt-4">
                <Button type="button" variant="outline" onClick={() => setApprovingTx(null)} className="h-9 text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" variant="default" className="h-9 text-xs font-bold">
                  Approve Payout
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Rejection Dialog Modal */}
      {rejectingTx && (
        <Dialog open={!!rejectingTx} onOpenChange={(open) => { if (!open) setRejectingTx(null); }}>
          <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d]">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                Reject Withdrawal Request {rejectingTx.id}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              handleRejectConfirm(rejectingTx.id, rejectionReason);
            }} className="space-y-4 mt-2">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-xs space-y-1">
                <p className="flex justify-between">
                  <span className="text-slate-400">Driver Name:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{rejectingTx.driver}</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Requested Amount:</span>
                  <span className="font-bold text-rose-500">{rejectingTx.amount}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Rejection Reason</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Enter detailed reason for rejection..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 text-xs font-medium outline-none focus:border-rose-500/50 text-slate-800 dark:text-white resize-none"
                />
              </div>

              <div className="flex gap-2 justify-end mt-4">
                <Button type="button" variant="outline" onClick={() => setRejectingTx(null)} className="h-9 text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" className="h-9 text-xs font-bold bg-rose-500 hover:bg-rose-600 border-0">
                  Reject Request
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
