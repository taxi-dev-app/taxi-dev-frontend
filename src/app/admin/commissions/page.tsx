'use client';

import { useEffect, useState } from 'react';
import {
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Download,
  RefreshCw,
  ChevronDown,
  Car,
  Zap,
  Percent,
  ReceiptText,
  AlertCircle,
  Play,
  ChevronsRight,
  Plus,
  Edit,
  Trash2,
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
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { Button } from '@/components/ui/button';
import {
  getFinancialConfig,
  saveFinancialConfig,
  getTransactions,
  saveTransactions,
  getSystemDrivers,
  saveSystemDrivers,
  Transaction,
  SystemDriver
} from '../terminals/mock-db';

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const COMMISSION_RATE = 0.15; // 15% platform commission

type CommissionStatus = 'Deducted' | 'Pending' | 'Failed';

interface CommissionRecord {
  id: string;
  tripId: string;
  driver: string;
  driverId: string;
  serviceType: string;
  fare: number;
  commissionRate: number;
  commissionAmt: number;
  netEarning: number;
  status: CommissionStatus;
  date: string;
  time: string;
}

const INITIAL_COMMISSIONS: CommissionRecord[] = [
  { id: 'C-2001', tripId: 'R-1023', driver: 'Chantha Ros',   driverId: 'D001', serviceType: 'RTN Car',       fare: 9.40,  commissionRate: 15, commissionAmt: 1.41, netEarning: 7.99, status: 'Deducted', date: '2026-05-30', time: '09:15 AM' },
  { id: 'C-2002', tripId: 'R-1031', driver: 'Nina Grace',    driverId: 'D002', serviceType: 'RTN Car',       fare: 18.60, commissionRate: 15, commissionAmt: 2.79, netEarning: 15.81, status: 'Deducted', date: '2026-05-30', time: '10:02 AM' },
  { id: 'C-2003', tripId: 'R-1038', driver: 'Somnang Kor',   driverId: 'D003', serviceType: 'RTN Executive', fare: 31.20, commissionRate: 15, commissionAmt: 4.68, netEarning: 26.52, status: 'Deducted', date: '2026-05-30', time: '10:45 AM' },
  { id: 'C-2004', tripId: 'R-1042', driver: 'Vireak Chea',   driverId: 'D004', serviceType: 'RTN Car',       fare: 14.80, commissionRate: 15, commissionAmt: 2.22, netEarning: 12.58, status: 'Pending',  date: '2026-05-30', time: '11:20 AM' },
  { id: 'C-2005', tripId: 'R-1055', driver: 'John Doe',      driverId: 'D005', serviceType: 'RTN TukTuk',    fare: 6.50,  commissionRate: 12, commissionAmt: 0.78, netEarning: 5.72, status: 'Pending',  date: '2026-05-30', time: '12:05 PM' },
  { id: 'C-2006', tripId: 'R-1061', driver: 'Emily Davis',   driverId: 'D006', serviceType: 'RTN Executive', fare: 45.00, commissionRate: 15, commissionAmt: 6.75, netEarning: 38.25, status: 'Pending',  date: '2026-05-30', time: '13:10 PM' },
  { id: 'C-2007', tripId: 'R-1067', driver: 'Sarah Wilson',  driverId: 'D007', serviceType: 'RTN Car',       fare: 11.20, commissionRate: 15, commissionAmt: 1.68, netEarning: 9.52, status: 'Deducted', date: '2026-05-29', time: '08:30 AM' },
  { id: 'C-2008', tripId: 'R-1073', driver: 'Michael Chen',  driverId: 'D008', serviceType: 'RTN TukTuk',    fare: 4.80,  commissionRate: 12, commissionAmt: 0.576,netEarning: 4.22, status: 'Failed',   date: '2026-05-29', time: '09:48 AM' },
  { id: 'C-2009', tripId: 'R-1079', driver: 'Nina Grace',    driverId: 'D002', serviceType: 'RTN Car',       fare: 22.40, commissionRate: 15, commissionAmt: 3.36, netEarning: 19.04, status: 'Deducted', date: '2026-05-29', time: '11:00 AM' },
  { id: 'C-2010', tripId: 'R-1085', driver: 'Chantha Ros',   driverId: 'D001', serviceType: 'RTN Executive', fare: 52.00, commissionRate: 15, commissionAmt: 7.80, netEarning: 44.20, status: 'Deducted', date: '2026-05-28', time: '14:22 PM' },
];

// Trips that are completed but haven't had commission processed yet
const PENDING_TRIPS = [
  { id: 'R-1089', driver: 'Makara Chhun', serviceType: 'RTN Car',       fare: 16.80, passenger: 'Ly Sovann' },
  { id: 'R-1090', driver: 'Vanna Pov',    serviceType: 'RTN TukTuk',    fare: 7.20,  passenger: 'Bou Reaksa' },
  { id: 'R-1091', driver: 'Socheata Ly',  serviceType: 'RTN Executive', fare: 38.50, passenger: 'Kim Chenda' },
];

const MONTHLY_TREND = [
  { month: 'Nov', commissions: 8200,  trips: 520 },
  { month: 'Dec', commissions: 11400, trips: 712 },
  { month: 'Jan', commissions: 9800,  trips: 630 },
  { month: 'Feb', commissions: 13100, trips: 840 },
  { month: 'Mar', commissions: 14850, trips: 920 },
  { month: 'Apr', commissions: 12600, trips: 810 },
  { month: 'May', commissions: 15320, trips: 975 },
];

const SERVICE_BREAKDOWN = [
  { name: 'RTN Car',       value: 8420,  color: '#10b981' },
  { name: 'RTN Executive', value: 5280,  color: '#8b5cf6' },
  { name: 'RTN TukTuk',   value: 1620,  color: '#f59e0b' },
];

const TOP_DRIVERS = [
  { id: 'D001', name: 'Chantha Ros',  totalComm: 1821.00, trips: 220, rate: 15 },
  { id: 'D002', name: 'Nina Grace',   totalComm: 1540.50, trips: 194, rate: 15 },
  { id: 'D003', name: 'Somnang Kor',  totalComm: 1218.80, trips: 156, rate: 15 },
  { id: 'D005', name: 'John Doe',     totalComm: 976.20,  trips: 182, rate: 12 },
  { id: 'D007', name: 'Sarah Wilson', totalComm: 763.40,  trips: 140, rate: 15 },
];

const STATUS_FILTERS: CommissionStatus[] = ['Deducted', 'Pending', 'Failed'];
const SERVICE_FILTERS = ['All', 'RTN Car', 'RTN Executive', 'RTN TukTuk'];

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: CommissionStatus }) {
  if (status === 'Deducted') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
      <CheckCircle2 className="h-3 w-3" /> Deducted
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CommissionsPage() {
  const [commissions, setCommissions] = useState<CommissionRecord[]>(INITIAL_COMMISSIONS);
  const [pendingTrips, setPendingTrips] = useState(PENDING_TRIPS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CommissionStatus>('All');
  const [serviceFilter, setServiceFilter] = useState('All');
  const [processingTrip, setProcessingTrip] = useState<string | null>(null);
  const [workflowStep, setWorkflowStep] = useState<Record<string, number>>({});
  const { openModal, closeModal, addToast } = useUIStore();

  const [financialConfig, setFinancialConfig] = useState<{ globalCommissionRate: number; minimumReserveAmount: number }>({ globalCommissionRate: 15, minimumReserveAmount: 50 });
  const [editRate, setEditRate] = useState('15');
  const [editReserve, setEditReserve] = useState('50');

  useEffect(() => {
    const config = getFinancialConfig();
    setFinancialConfig(config);
    setEditRate(config.globalCommissionRate.toString());
    setEditReserve(config.minimumReserveAmount.toString());
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(editRate);
    const reserve = parseFloat(editReserve);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      showFeedback('Commission rate must be between 0% and 100%', 'error');
      return;
    }
    if (isNaN(reserve) || reserve < 0) {
      showFeedback('Minimum reserve must be a positive number', 'error');
      return;
    }
    const updated = { globalCommissionRate: rate, minimumReserveAmount: reserve };
    setFinancialConfig(updated);
    saveFinancialConfig(updated);
    showFeedback('Commission configuration updated successfully', 'success');
  };

  useEffect(() => {
    // Load from centralized transactions in mock-db
    const txs = getTransactions().filter(t => t.type === 'Commission' || t.type === 'Shared Ride Commission');
    if (txs.length > 0) {
      const mapped: CommissionRecord[] = txs.map(t => {
        const amt = parseFloat(t.amount.replace('$', '').replace('-', ''));
        const fare = amt / (financialConfig.globalCommissionRate / 100);
        return {
          id: t.id.replace('W-', 'C-'),
          tripId: `R-${1000 + Math.floor(Math.random() * 9000)}`,
          driver: t.driver,
          driverId: t.driverId,
          serviceType: t.type === 'Shared Ride Commission' ? 'RTN Executive' : 'RTN Car',
          fare: isNaN(fare) || fare === 0 ? 15.00 : parseFloat(fare.toFixed(2)),
          commissionRate: financialConfig.globalCommissionRate,
          commissionAmt: amt,
          netEarning: isNaN(fare) || fare === 0 ? 15.00 - amt : parseFloat((fare - amt).toFixed(2)),
          status: t.status as CommissionStatus,
          date: t.date,
          time: t.time
        };
      });
      setCommissions(mapped);
    }
  }, [financialConfig]);

  const showFeedback = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    addToast({
      title: type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Info',
      message: text,
      type: type === 'info' ? 'info' : type === 'error' ? 'error' : 'success',
    });
  };

  // Commission totals
  const totalCommissions = commissions
    .filter(c => c.status === 'Deducted')
    .reduce((s, c) => s + c.commissionAmt, 0);
  const pendingDeductions = commissions
    .filter(c => c.status === 'Pending')
    .reduce((s, c) => s + c.commissionAmt, 0);
  const tripsProcessed = commissions.filter(c => c.status === 'Deducted').length;
  const avgRate = financialConfig.globalCommissionRate;

  const kpiCards = [
    {
      id: 'total',
      label: 'Total Commissions',
      value: `$${totalCommissions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'up', trendValue: '+14.2%',
      icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10',
      cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
      gradient: 'blue' as const,
    },
    {
      id: 'trips',
      label: 'Trips Processed',
      value: tripsProcessed.toString(),
      trend: 'up', trendValue: '+6.3%',
      icon: Car, color: 'text-sky-400', bg: 'bg-sky-500/10',
      cardBg: 'bg-gradient-to-br from-white to-sky-50/40 dark:from-[#020e1c] dark:to-[#02060f]',
      gradient: 'purple' as const,
    },
    {
      id: 'rate',
      label: 'Avg Commission Rate',
      value: `${avgRate}%`,
      trend: 'up', trendValue: '+0.4%',
      icon: Percent, color: 'text-violet-400', bg: 'bg-violet-500/10',
      cardBg: 'bg-gradient-to-br from-white to-violet-50/40 dark:from-[#0d0520] dark:to-[#02060f]',
      gradient: 'green' as const,
    },
    {
      id: 'pending',
      label: 'Pending Deductions',
      value: `$${pendingDeductions.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: 'down', trendValue: `${commissions.filter(c => c.status === 'Pending').length} records`,
      icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10',
      cardBg: 'bg-gradient-to-br from-white to-amber-50/40 dark:from-[#1a0d00] dark:to-[#02060f]',
      gradient: 'orange' as const,
    },
  ];

  // Workflow: process a pending trip commission
  const handleProcessTrip = (tripId: string) => {
    setProcessingTrip(tripId);
    setWorkflowStep(prev => ({ ...prev, [tripId]: 1 }));

    // Step 1: Calculate
    setTimeout(() => {
      setWorkflowStep(prev => ({ ...prev, [tripId]: 2 }));
      showFeedback(`Trip ${tripId}: Commission calculated`, 'info');
    }, 800);

    // Step 2: Deduct
    setTimeout(() => {
      setWorkflowStep(prev => ({ ...prev, [tripId]: 3 }));
      showFeedback(`Trip ${tripId}: Deducting from driver wallet...`, 'info');
    }, 1800);

    // Step 3: Save & Update records
    setTimeout(() => {
      const trip = pendingTrips.find(t => t.id === tripId);
      if (!trip) return;

      const rate = financialConfig.globalCommissionRate;
      const commAmt = parseFloat((trip.fare * (rate / 100)).toFixed(2));
      const net = parseFloat((trip.fare - commAmt).toFixed(2));
      const now = new Date();

      const newRecord: CommissionRecord = {
        id: `C-${2011 + Math.floor(Math.random() * 100)}`,
        tripId: trip.id,
        driver: trip.driver,
        driverId: `D-${Math.floor(Math.random() * 900) + 100}`,
        serviceType: trip.serviceType,
        fare: trip.fare,
        commissionRate: rate,
        commissionAmt: commAmt,
        netEarning: net,
        status: 'Deducted',
        date: now.toISOString().split('T')[0],
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      // Deduct from driver's wallet in mock-db
      const drivers = getSystemDrivers();
      const targetDriver = drivers.find(d => d.name === trip.driver);
      if (targetDriver) {
        targetDriver.balance = parseFloat((targetDriver.balance - commAmt).toFixed(2));
        saveSystemDrivers(drivers);
      }

      // Add central transaction
      const newTx: Transaction = {
        id: newRecord.id.replace('C-', 'W-'),
        driver: trip.driver,
        driverId: targetDriver?.id || 'D-001',
        amount: `$${commAmt.toFixed(2)}`,
        type: 'Commission',
        method: 'System Deduction',
        status: 'Completed',
        date: newRecord.date,
        time: newRecord.time
      };
      const allTxs = getTransactions();
      saveTransactions([newTx, ...allTxs]);

      setCommissions(prev => [newRecord, ...prev]);
      setPendingTrips(prev => prev.filter(t => t.id !== tripId));
      setWorkflowStep(prev => {
        const next = { ...prev };
        delete next[tripId];
        return next;
      });
      setProcessingTrip(null);
      showFeedback(`✓ Commission $${commAmt.toFixed(2)} deducted from ${trip.driver} for trip ${tripId}`, 'success');
    }, 3000);
  };

  // Approve pending commission record
  const handleApproveRecord = (commId: string) => {
    setCommissions(prev =>
      prev.map(c => c.id === commId ? { ...c, status: 'Deducted' } : c)
    );
    const rec = commissions.find(c => c.id === commId);
    if (rec) showFeedback(`Commission ${commId} deducted: $${rec.commissionAmt.toFixed(2)} from ${rec.driver}`, 'success');
  };

  const handleSaveCommission = (record: Partial<CommissionRecord>) => {
    if (record.id) {
      // Update
      setCommissions(prev =>
        prev.map(c => c.id === record.id ? { ...c, ...record } as CommissionRecord : c)
      );
      showFeedback(`✓ Commission ${record.id} updated successfully`, 'success');
    } else {
      // Create
      const now = new Date();
      const newId = `C-${2011 + Math.floor(Math.random() * 1000)}`;
      const driverId = record.driverId || `D${Math.floor(Math.random() * 900) + 100}`;
      const newRecord: CommissionRecord = {
        id: newId,
        tripId: record.tripId || `R-${Math.floor(Math.random() * 9000) + 1000}`,
        driver: record.driver || 'Unknown Driver',
        driverId,
        serviceType: record.serviceType || 'RTN Car',
        fare: record.fare || 0,
        commissionRate: record.commissionRate || 15,
        commissionAmt: record.commissionAmt || 0,
        netEarning: record.netEarning || 0,
        status: record.status || 'Pending',
        date: record.date || now.toISOString().split('T')[0],
        time: record.time || now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setCommissions(prev => [newRecord, ...prev]);
      showFeedback(`✓ Commission ${newId} created successfully`, 'success');
    }
    closeModal();
  };

  const handleDeleteRecord = (id: string) => {
    setCommissions(prev => prev.filter(c => c.id !== id));
    showFeedback(`✓ Commission ${id} deleted`, 'success');
  };

  const filtered = commissions.filter(c => {
    const matchStatus = statusFilter === 'All' || c.status === statusFilter;
    const matchService = serviceFilter === 'All' || c.serviceType === serviceFilter;
    const matchSearch = search === '' || c.driver.toLowerCase().includes(search.toLowerCase()) || c.tripId.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchService && matchSearch;
  });

  return (
    <div className="space-y-6">


      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Finance</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Commission Management</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Automatically calculate, deduct, and track platform commissions per completed trip.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="default"
            onClick={() => {
              openModal('commission-crud', {
                record: {
                  driver: '',
                  tripId: '',
                  serviceType: 'RTN Car',
                  fare: 15,
                  commissionRate: 15,
                  commissionAmt: 2.25,
                  netEarning: 12.75,
                  status: 'Pending',
                },
                onSave: handleSaveCommission,
                closeModal: closeModal,
              });
            }}
            className="h-10 rounded-xl px-3 text-xs font-bold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Commission
          </Button>
          <Button
            variant="outline"
            onClick={() => showFeedback('Commission ledger re-synced')}
            className="h-10 rounded-xl px-3 text-xs font-bold gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={() => showFeedback('Exported commission report (CSV)')}
            className="h-10 rounded-xl px-3 text-xs font-bold gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <StatCard
            key={card.id}
            label={card.label}
            value={card.value}
            trend={card.trendValue}
            sub="vs last month"
            icon={card.icon}
            gradient={card.gradient}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-7">
        {/* Monthly Trend */}
        <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Monthly Commission Trend
              </CardTitle>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">7 months</span>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={MONTHLY_TREND} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="commGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                    formatter={(v: number) => [`$${v.toLocaleString()}`, 'Commissions']}
                  />
                  <Area type="monotone" dataKey="commissions" stroke="#10b981" strokeWidth={2.5} fill="url(#commGrad)" dot={false} activeDot={{ r: 4, fill: '#10b981' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Service Breakdown */}
        <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Commission by Service
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SERVICE_BREAKDOWN} layout="vertical" margin={{ top: 4, right: 4, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`} />
                  <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} width={90} />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                    formatter={(v: number) => [`$${v.toLocaleString()}`, 'Commission']}
                  />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {SERVICE_BREAKDOWN.map((entry, index) => (
                      <Cell key={index} fill={entry.color} fillOpacity={0.85} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {SERVICE_BREAKDOWN.map(s => (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">${s.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workflow Panel + Commission Table + Leaderboard */}
      <div className="grid gap-4 xl:grid-cols-7">

        {/* Commission Ledger Table */}
        <Card className="premium-glow-card xl:col-span-5 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Commission Ledger
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search driver or trip ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition-all focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200 dark:placeholder-slate-500"
                />
              </div>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                >
                  <option value="All">All Status</option>
                  {STATUS_FILTERS.map(f => <option key={f}>{f}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
              <div className="relative">
                <select
                  value={serviceFilter}
                  onChange={e => setServiceFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                >
                  {SERVICE_FILTERS.map(f => <option key={f}>{f}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Comm ID', 'Trip', 'Driver', 'Service', 'Fare', 'Rate', 'Commission', 'Net Earning', 'Date', 'Status', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                      No commission records match your filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c, i) => (
                    <tr
                      key={c.id}
                      className={cn(
                        'group border-b border-slate-100/30 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40',
                        i === filtered.length - 1 && 'border-b-0',
                      )}
                    >
                      <td className="px-4 py-3 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">{c.id}</td>
                      <td className="px-4 py-3 text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">{c.tripId}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-sky-400/10 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            {c.driver.charAt(0)}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{c.driver}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest',
                          c.serviceType === 'RTN Executive' ? 'bg-violet-500/10 text-violet-400' :
                          c.serviceType === 'RTN TukTuk' ? 'bg-amber-500/10 text-amber-400' :
                          'bg-emerald-500/10 text-emerald-400'
                        )}>
                          {c.serviceType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">${c.fare.toFixed(2)}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">{c.commissionRate}%</td>
                      <td className="px-4 py-3 text-xs font-black text-rose-500 dark:text-rose-400">-${c.commissionAmt.toFixed(2)}</td>
                      <td className="px-4 py-3 text-xs font-bold text-emerald-500">${c.netEarning.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">{c.date}</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">{c.time}</div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                          {c.status === 'Pending' && (
                            <Button
                              size="icon-xs"
                              variant="outline"
                              onClick={() => handleApproveRecord(c.id)}
                              className="h-5 w-5 rounded-md text-emerald-500 border-emerald-500/20 dark:border-emerald-500/30 dark:text-emerald-400 font-bold"
                              title="Approve deduction"
                            >
                              ✓
                            </Button>
                          )}
                          <Button
                            size="icon-xs"
                            variant="outline"
                            onClick={() => {
                              openModal('commission-crud', {
                                record: c,
                                onSave: handleSaveCommission,
                                closeModal: closeModal,
                              });
                            }}
                            className="h-5 w-5 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-150 transition-colors"
                            title="Edit Record"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="icon-xs"
                            variant="outline"
                            onClick={() => openModal('delete-confirm', {
                              title: 'Delete commission record?',
                              message: 'This removes the commission record from the finance ledger view.',
                              itemLabel: `${c.id} - ${c.driver} (${c.tripId})`,
                              confirmLabel: 'Delete Record',
                              closeModal,
                              onConfirm: () => handleDeleteRecord(c.id),
                            })}
                            className="h-5 w-5 rounded-md text-rose-500 border-rose-500/20 dark:border-rose-500/30 dark:text-rose-400 transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of{' '}
              <span className="font-semibold text-slate-600 dark:text-slate-300">{commissions.length}</span> records
            </p>
            <div className="flex items-center gap-1">
              <Button size="xs" variant="ghost" className="rounded-md text-[11px] font-semibold text-slate-450 dark:text-slate-400">Prev</Button>
              <Button size="xs" variant="default" className="rounded-md text-[11px] font-bold px-2.5">1</Button>
              <Button size="xs" variant="ghost" className="rounded-md text-[11px] font-semibold text-slate-450 dark:text-slate-400">Next</Button>
            </div>
          </div>
        </Card>

        {/* Right Sidebar */}
        <div className="xl:col-span-2 space-y-4">

          {/* Commission Settings Card */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Commission Settings
              </h2>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Global finance limits and rate adjustments</p>
            </div>
            <form onSubmit={handleSaveConfig} className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Global Commission Rate (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={editRate}
                    onChange={(e) => setEditRate(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 text-xs font-bold outline-none focus:border-brand-500 text-slate-800 dark:text-white"
                  />
                  <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-650 dark:text-slate-400">Minimum Reserve Amount ($)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">$</span>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={editReserve}
                    onChange={(e) => setEditReserve(e.target.value)}
                    className="w-full h-9 pl-6 pr-3 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 text-xs font-bold outline-none focus:border-brand-500 text-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <Button
                type="submit"
                variant="default"
                className="w-full h-9 rounded-lg text-xs font-bold transition-all shadow-md active:scale-[0.98]"
              >
                Save Configuration
              </Button>
            </form>
          </Card>

          {/* Commission Workflow Panel */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Process New Trips
              </h2>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Completed trips awaiting commission processing</p>
            </div>

            <div className="space-y-3 p-4">
              {/* Workflow Steps Legend */}
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1">
                <span className="flex-1 text-center">Calculate</span>
                <ChevronsRight className="h-3 w-3 shrink-0" />
                <span className="flex-1 text-center">Deduct</span>
                <ChevronsRight className="h-3 w-3 shrink-0" />
                <span className="flex-1 text-center">Save</span>
              </div>

              {pendingTrips.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-emerald-400/30 bg-emerald-50/30 dark:bg-emerald-950/10 p-4 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">All trips processed!</p>
                  <p className="text-[10px] text-slate-400">No pending commission deductions.</p>
                </div>
              ) : (
                pendingTrips.map(trip => {
                  const rate = trip.serviceType === 'RTN TukTuk' ? 12 : 15;
                  const commAmt = (trip.fare * rate / 100).toFixed(2);
                  const step = workflowStep[trip.id] ?? 0;
                  const isProcessing = processingTrip === trip.id;

                  return (
                    <div key={trip.id} className="rounded-xl border border-slate-200/60 bg-slate-50/50 p-3 dark:border-slate-800/50 dark:bg-slate-900/30">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-200">{trip.driver}</p>
                          <p className="text-[10px] text-slate-400">{trip.id} · {trip.serviceType}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">${trip.fare.toFixed(2)}</p>
                          <p className="text-[10px] text-rose-400 font-semibold">-${commAmt} ({rate}%)</p>
                        </div>
                      </div>

                      {/* Progress steps */}
                      {isProcessing && (
                        <div className="mb-2 flex items-center gap-1">
                          {['Calculate', 'Deduct', 'Save'].map((label, idx) => (
                            <div key={label} className="flex flex-1 items-center gap-1">
                              <div className={cn(
                                'h-1.5 flex-1 rounded-full transition-all duration-500',
                                step > idx ? 'bg-emerald-500' : step === idx + 1 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-200 dark:bg-slate-700'
                              )} />
                            </div>
                          ))}
                        </div>
                      )}

                      <Button
                        variant={isProcessing ? 'secondary' : 'default'}
                        onClick={() => handleProcessTrip(trip.id)}
                        disabled={isProcessing}
                        className="flex w-full h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold transition-all active:scale-[0.98]"
                      >
                        {isProcessing ? (
                          <>
                            <RefreshCw className="h-3 w-3 animate-spin" />
                            {step === 1 ? 'Calculating...' : step === 2 ? 'Deducting...' : 'Saving...'}
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" />
                            Process Commission
                          </>
                        )}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Top Drivers by Commission */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Top Commission Sources
              </h2>
            </div>
            <div className="space-y-1 p-3">
              {TOP_DRIVERS.map((d, i) => (
                <div key={d.id} className="flex items-center gap-3 rounded-xl p-2.5 transition-all hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                  <span className="w-4 shrink-0 text-center text-[10px] font-bold text-slate-400 dark:text-slate-500">{i + 1}</span>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-sky-400/10 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {d.name.charAt(0)}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">{d.name}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{d.trips} trips · {d.rate}% rate</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-rose-500 dark:text-rose-400">-${d.totalComm.toFixed(2)}</p>
                    <p className="text-[10px] text-slate-400">total</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>


    </div>
  );
}
