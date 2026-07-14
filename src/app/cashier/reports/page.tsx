'use client';

import { useState, useEffect } from 'react';
import {
  BarChart2,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  FileText,
  CalendarDays,
  TrendingUp,
  Car,
  Users,
  Wallet,
  Activity,
  ChevronDown,
  Clock,
  CheckCircle2,
  FileBarChart,
  RefreshCw,
  Star,
  Zap,
  Percent,
  TrendingDown,
  Printer,
  AlertCircle,
  MapPin
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Cell
} from 'recharts';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import {
  getSystemDrivers,
  getTransactions,
  getFinancialConfig,
  SystemDriver,
  Transaction
} from '../../admin/terminals/mock-db';

// ─── Range Telemetry Datasets ──────────────────────────────────────────────────

type RangeKey = 'daily' | 'weekly' | 'monthly';

const RANGE_TELEMETRY = {
  daily: {
    revenue: [
      { label: '08:00 AM', private: 420, shared: 180 },
      { label: '10:00 AM', private: 310, shared: 140 },
      { label: '12:00 PM', private: 520, shared: 250 },
      { label: '02:00 PM', private: 340, shared: 190 },
      { label: '04:00 PM', private: 610, shared: 310 },
      { label: '06:00 PM', private: 850, shared: 420 },
      { label: '08:00 PM', private: 590, shared: 280 },
      { label: '10:00 PM', private: 290, shared: 130 },
    ],
    trips: [
      { label: '08:00 AM', completed: 24, cancelled: 2 },
      { label: '10:00 AM', completed: 18, cancelled: 1 },
      { label: '12:00 PM', completed: 35, cancelled: 3 },
      { label: '02:00 PM', completed: 21, cancelled: 2 },
      { label: '04:00 PM', completed: 42, cancelled: 4 },
      { label: '06:00 PM', completed: 56, cancelled: 5 },
      { label: '08:00 PM', completed: 38, cancelled: 2 },
      { label: '10:00 PM', completed: 15, cancelled: 1 },
    ],
    utilization: [
      { label: '08:00 AM', fillRate: 74 },
      { label: '10:00 AM', fillRate: 68 },
      { label: '12:00 PM', fillRate: 83 },
      { label: '02:00 PM', fillRate: 70 },
      { label: '04:00 PM', fillRate: 78 },
      { label: '06:00 PM', fillRate: 88 },
      { label: '08:00 PM', fillRate: 80 },
      { label: '10:00 PM', fillRate: 65 },
    ],
    kpis: {
      revenue: '$3,430',
      rides: '249',
      drivers: '94',
      passengers: '104',
      revTrend: '+12.4%',
      ridesTrend: '+4.5%',
      driversTrend: '+2.1%',
      passengersTrend: '+8.3%',
      subText: 'Today'
    }
  },
  weekly: {
    revenue: [
      { label: 'Mon', private: 3200, shared: 1600 },
      { label: 'Tue', private: 4100, shared: 1800 },
      { label: 'Wed', private: 3800, shared: 1500 },
      { label: 'Thu', private: 4600, shared: 2200 },
      { label: 'Fri', private: 5400, shared: 2800 },
      { label: 'Sat', private: 6800, shared: 3400 },
      { label: 'Sun', private: 6100, shared: 2900 },
    ],
    trips: [
      { label: 'Mon', completed: 340, cancelled: 18 },
      { label: 'Tue', completed: 412, cancelled: 22 },
      { label: 'Wed', completed: 385, cancelled: 15 },
      { label: 'Thu', completed: 460, cancelled: 28 },
      { label: 'Fri', completed: 550, cancelled: 32 },
      { label: 'Sat', completed: 684, cancelled: 41 },
      { label: 'Sun', completed: 602, cancelled: 19 },
    ],
    utilization: [
      { label: 'Mon', fillRate: 72 },
      { label: 'Tue', fillRate: 75 },
      { label: 'Wed', fillRate: 71 },
      { label: 'Thu', fillRate: 80 },
      { label: 'Fri', fillRate: 84 },
      { label: 'Sat', fillRate: 91 },
      { label: 'Sun', fillRate: 86 },
    ],
    kpis: {
      revenue: '$49,900',
      rides: '3,433',
      drivers: '118',
      passengers: '480',
      revTrend: '+15.2%',
      ridesTrend: '+8.1%',
      driversTrend: '+3.5%',
      passengersTrend: '+14.6%',
      subText: 'This Week'
    }
  },
  monthly: {
    revenue: [
      { label: 'Dec', private: 98000, shared: 70000 },
      { label: 'Jan', private: 112000, shared: 70000 },
      { label: 'Feb', private: 104000, shared: 70000 },
      { label: 'Mar', private: 118000, shared: 80000 },
      { label: 'Apr', private: 126000, shared: 85000 },
      { label: 'May', private: 145800, shared: 100000 },
    ],
    trips: [
      { label: 'Dec', completed: 9200, cancelled: 450 },
      { label: 'Jan', completed: 10500, cancelled: 510 },
      { label: 'Feb', completed: 9800, cancelled: 420 },
      { label: 'Mar', completed: 11200, cancelled: 560 },
      { label: 'Apr', completed: 12000, cancelled: 490 },
      { label: 'May', completed: 14200, cancelled: 620 },
    ],
    utilization: [
      { label: 'Dec', fillRate: 71 },
      { label: 'Jan', fillRate: 73 },
      { label: 'Feb', fillRate: 72 },
      { label: 'Mar', fillRate: 75 },
      { label: 'Apr', fillRate: 77 },
      { label: 'May', fillRate: 79 },
    ],
    kpis: {
      revenue: '$245,800',
      rides: '18,420',
      drivers: '142',
      passengers: '1,284',
      revTrend: '+14.2%',
      ridesTrend: '+9.8%',
      driversTrend: '+4.1%',
      passengersTrend: '-2.3%',
      subText: 'May 2026'
    }
  }
};

const DRIVER_PERF = [
  { name: 'Nina Grace', rating: 4.9, rides: 984, revenue: '$4,820', onTime: '98%' },
  { name: 'John Doe', rating: 4.8, rides: 712, revenue: '$3,150', onTime: '96%' },
  { name: 'Emily Davis', rating: 4.6, rides: 601, revenue: '$2,940', onTime: '94%' },
  { name: 'Sarah Wilson', rating: 4.9, rides: 548, revenue: '$2,110', onTime: '97%' },
  { name: 'Michael Chen', rating: 4.7, rides: 430, revenue: '$1,875', onTime: '95%' },
];

const REPORT_PRESETS = [
  { id: 'daily', title: 'Daily Snapshot', description: "Today's rides, revenue, and performance.", icon: CalendarDays, status: 'Ready', statusColor: 'text-emerald-400 bg-emerald-500/10', generated: '29 May 2026, 09:00 AM', size: '128 KB' },
  { id: 'weekly', title: 'Weekly Summary', description: 'Week-over-week driver and passenger logs.', icon: FileBarChart, status: 'Ready', statusColor: 'text-emerald-400 bg-emerald-500/10', generated: '26 May 2026, 12:00 AM', size: '340 KB' },
  { id: 'monthly', title: 'Monthly Report', description: 'Full revenue analytics and KPI trends.', icon: BarChart2, status: 'Ready', statusColor: 'text-emerald-400 bg-emerald-500/10', generated: '01 May 2026, 12:00 AM', size: '1.2 MB' },
  { id: 'driver', title: 'Driver Performance', description: 'Driver ratings, on-time rates, and earnings.', icon: Activity, status: 'Generating', statusColor: 'text-amber-400 bg-amber-500/10', generated: 'In progress…', size: '—' },
];

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

export default function ReportsPage() {
  const addToast = useUIStore((s) => s.addToast);
  
  const [range, setRange] = useState<RangeKey>('monthly');
  const [reportType, setReportType] = useState('Revenue Report');
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-05-31');

  // Tab State
  const [activeTab, setActiveTab] = useState<'overview' | 'terminals' | 'drivers'>('overview');
  const [drivers, setDrivers] = useState<SystemDriver[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('D-001');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [financialConfig, setFinancialConfig] = useState<any>({ globalCommissionRate: 15, minimumReserveAmount: 50 });

  useEffect(() => {
    setDrivers(getSystemDrivers());
    setTransactions(getTransactions());
    setFinancialConfig(getFinancialConfig());
  }, []);

  const activeRangeData = RANGE_TELEMETRY[range];

  const handleExportPDF = () => {
    addToast({
      title: 'Export PDF',
      message: `Generating ${reportType} PDF summary for ${startDate} to ${endDate}...`,
      type: 'success',
    });
  };

  const handleExportExcel = () => {
    addToast({
      title: 'Export Excel',
      message: `Compiling ${reportType} Excel spreadsheet logs...`,
      type: 'success',
    });
  };

  const selectedDriver = drivers.find(d => d.id === selectedDriverId);
  const driverTransactions = transactions.filter(t => t.driverId === selectedDriverId || (selectedDriver && t.driver === selectedDriver.name));

  const TERMINAL_REVENUE_DATA = [
    { name: 'Phnom Penh Central Hub', sales: 48500, commission: 7275, cash: 19400, digital: 29100, occupancy: 82, runs: 1240 },
    { name: 'Siem Reap Express Station', sales: 24200, commission: 3630, cash: 9680, digital: 14520, occupancy: 78, runs: 620 },
    { name: 'Sihanoukville Coastal Port', sales: 18400, commission: 2760, cash: 7360, digital: 11040, occupancy: 85, runs: 450 },
    { name: 'Kampot River Station', sales: 12100, commission: 1815, cash: 4840, digital: 7260, occupancy: 72, runs: 310 }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Analytics & Invoicing"
          title="Consolidated Reports"
          description="Generate financial digests, driver commission statements, and fleet operation audits."
          passengerSupport="Ride Volume Reports (verifies high-demand transit routes to allocate more scheduled runs during peak hours)."
          driverSupport="Earnings & Seat Utilization analytics (helps track overall driver seat fill-rates and net payout scales)."
        />
        <div className="flex shrink-0 items-center gap-2">
          <Button 
            variant="outline" 
            onClick={() => {
              setDrivers(getSystemDrivers());
              setTransactions(getTransactions());
              setFinancialConfig(getFinancialConfig());
              addToast({ title: 'Data Re-indexed', message: 'Operations report refreshed.', type: 'success' });
            }}
            className="h-9 px-3 text-xs font-bold gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6">
        {(['overview', 'terminals', 'drivers'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'pb-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all',
              activeTab === tab
                ? 'border-brand-500 text-brand-600 dark:border-emerald-500 dark:text-emerald-500'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-400'
            )}
          >
            {tab === 'overview' ? 'Global Overview' : tab === 'terminals' ? 'Terminal Revenue' : 'Driver Earnings'}
          </button>
        ))}
      </div>

      {/* Tab: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Manual Report Exporter */}
          <Card className="premium-glow-card border-slate-200 bg-white shadow-md dark:border-brand-500/15 dark:bg-[#03060f]/80 overflow-hidden">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex flex-row items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[9px] font-black text-white shadow">
                21
              </span>
              <FileBarChart className="h-4 w-4 text-brand-500" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
                Manual Export Utility
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-5">
              <div className="grid gap-5 lg:grid-cols-12 items-end">
                <div className="lg:col-span-5 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Report Type</label>
                    <div className="relative">
                      <select
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value)}
                        className="w-full h-9 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-8 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                      >
                        <option>Revenue Report</option>
                        <option>Trip Matching Logs</option>
                        <option>Commission Report</option>
                        <option>Fraud & Security Log</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date Range Selection</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-9 px-2 rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-750 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-350"
                      />
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-9 px-2 rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-750 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-350"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-850/60 dark:bg-slate-950/20 text-center select-none">
                    <span className="text-[9px] font-bold text-slate-455 block uppercase tracking-wider">Estimated Payout</span>
                    <span className="text-xs font-black text-slate-800 dark:text-white mt-1.5 block font-mono">
                      $24,578.50
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-850/60 dark:bg-slate-950/20 text-center select-none">
                    <span className="text-[9px] font-bold text-slate-455 block uppercase tracking-wider">Completed Runs</span>
                    <span className="text-xs font-black text-slate-800 dark:text-white mt-1.5 block font-mono">
                      2,856 Runs
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-850/60 dark:bg-slate-950/20 text-center select-none">
                    <span className="text-[9px] font-bold text-slate-455 block uppercase tracking-wider">Commission (10%)</span>
                    <span className="text-xs font-black text-emerald-500 mt-1.5 block font-mono">
                      $2,457.85
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2 grid grid-cols-2 gap-2">
                  <Button
                    onClick={handleExportPDF}
                    className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-[10px] h-9 font-bold border-0 shadow-md shadow-rose-500/15"
                  >
                    Export PDF
                  </Button>
                  <Button
                    onClick={handleExportExcel}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-[10px] h-9 font-bold border-0 shadow-md shadow-emerald-500/15"
                  >
                    Excel File
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Range selector */}
          <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-850 pb-3 mt-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Analytics Range:</span>
              <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg">
                {RANGES.map((r) => (
                  <button
                    key={r.key}
                    onClick={() => setRange(r.key)}
                    className={cn(
                      'rounded-md px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-all',
                      range === r.key
                        ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-400',
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Sync State: Realtime Dynamic</span>
          </div>

          {/* KPI Cards Row (Bound to Range selector) */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            <StatCard 
              label="Total Revenue" 
              value={activeRangeData.kpis.revenue} 
              sub={activeRangeData.kpis.subText}
              trend={activeRangeData.kpis.revTrend} 
              icon={Wallet} 
              gradient="blue" 
            />
            <StatCard 
              label="Completed Rides" 
              value={activeRangeData.kpis.rides} 
              sub={activeRangeData.kpis.subText}
              trend={activeRangeData.kpis.ridesTrend} 
              icon={Car} 
              gradient="purple" 
            />
            <StatCard 
              label="Online Drivers" 
              value={activeRangeData.kpis.drivers} 
              sub="active on road"
              trend={activeRangeData.kpis.driversTrend} 
              icon={Activity} 
              gradient="green" 
            />
            <StatCard 
              label="New Passenger Signups" 
              value={activeRangeData.kpis.passengers} 
              sub={activeRangeData.kpis.subText}
              trend={activeRangeData.kpis.passengersTrend} 
              icon={Users} 
              gradient="orange" 
            />
          </div>

          {/* Recharts Grid (3 distinct charts) */}
          <div className="grid gap-4 lg:grid-cols-7">
            {/* Chart 1: Revenue Flow (Private vs Shared) */}
            <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Wallet className="h-4 w-4 text-emerald-500" /> Revenue Flow
                    </CardTitle>
                    <CardDescription className="text-[10px] mt-0.5">Private cab vs Shared transit seat earnings.</CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-bold">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Private Cabs
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-violet-500" /> Shared Vans
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activeRangeData.revenue} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="pvtGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="shrGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v.toLocaleString()}`} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                        formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name === 'private' ? 'Private Revenue' : 'Shared Revenue']}
                      />
                      <Area type="monotone" dataKey="private" stroke="#10b981" strokeWidth={2} fill="url(#pvtGrad)" dot={false} activeDot={{ r: 4 }} />
                      <Area type="monotone" dataKey="shared" stroke="#8b5cf6" strokeWidth={2} fill="url(#shrGrad)" dot={false} activeDot={{ r: 4 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Chart 2: Seat Utilization (Shared Rides) */}
            <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Percent className="h-4 w-4 text-sky-400" /> Seat Utilization
                    </CardTitle>
                    <CardDescription className="text-[10px] mt-0.5">Average seat occupancy rates on shared corridors.</CardDescription>
                  </div>
                  <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[9px] font-black text-sky-400">Target 80%</span>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activeRangeData.utilization} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#64748b" fontSize={9} fontWeight={600} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} domain={[40, 100]} tickFormatter={(v) => `${v}%`} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                        formatter={(v: number) => [`${v}%`, 'Occupancy Rate']}
                      />
                      <ReferenceLine y={80} stroke="#fb7185" strokeDasharray="3 3" label={{ value: 'Target', position: 'top', fill: '#fb7185', fontSize: 9, fontWeight: 'bold' }} />
                      <Line type="monotone" dataKey="fillRate" stroke="#38bdf8" strokeWidth={3} dot={{ stroke: '#38bdf8', strokeWidth: 1.5, r: 3, fill: '#fff' }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Dispatch Outcomes & presets */}
          <div className="grid gap-4 xl:grid-cols-7">
            <Card className="premium-glow-card xl:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Car className="h-4 w-4 text-violet-500" /> Dispatch Outcomes
                    </CardTitle>
                    <CardDescription className="text-[10px] mt-0.5">Success vs cancellation logging ratios.</CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-bold">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded bg-emerald-500" /> Completed Runs
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded bg-rose-500" /> Cancelled Claims
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeRangeData.trips} margin={{ top: 6, right: 4, left: -22, bottom: 0 }} barGap={4}>
                      <defs>
                        <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.4} />
                        </linearGradient>
                        <linearGradient id="cancGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#ef4444" stopOpacity={0.4} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="label" stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                        formatter={(v: number, name: string) => [v.toLocaleString(), name === 'completed' ? 'Completed Trips' : 'Cancelled Trips']}
                      />
                      <Bar dataKey="completed" fill="url(#compGrad)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                      <Bar dataKey="cancelled" fill="url(#cancGrad)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="premium-glow-card xl:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Generate Export Audits</h2>
              </div>
              <div className="space-y-1 p-3">
                {REPORT_PRESETS.map((r) => {
                  const Icon = r.icon;
                  const isGenerating = r.status === 'Generating';
                  return (
                    <div key={r.id} className="group flex items-center gap-3 rounded-xl p-3 transition-all hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100/80 text-slate-500 transition-colors group-hover:bg-emerald-500/10 group-hover:text-emerald-500 dark:bg-slate-850/10 dark:text-slate-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-805 dark:text-slate-200">{r.title}</p>
                          <span className={cn('inline-flex items-center rounded-full px-1.5 py-0.2 text-[8px] font-black uppercase tracking-wider', r.statusColor)}>
                            {r.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-snug">{r.description}</p>
                        <div className="mt-1 flex items-center gap-2 text-[9px] text-slate-450 dark:text-slate-500 font-mono">
                          <Clock className="h-2.5 w-2.5" />
                          {r.generated} {r.size !== '—' && `· ${r.size}`}
                        </div>
                      </div>
                      <button
                        disabled={isGenerating}
                        onClick={() => addToast({ title: 'Downloading Preset', message: `Preset ${r.title} compilation started (CSV format).`, type: 'success' })}
                        className="shrink-0 rounded-lg bg-emerald-500/10 text-brand-650 hover:bg-emerald-500/20 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wider"
                      >
                        {isGenerating ? 'Wait...' : 'Export'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Tab: Terminal Revenue */}
      {activeTab === 'terminals' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            <StatCard label="Highest Terminal Revenue" value="Phnom Penh Central Hub" sub="$48,500.00 Gross Sales" icon={MapPin} gradient="blue" />
            <StatCard label="Total Hub Commissions" value="$15,480.00" sub="15% Net Platform Profit" icon={Wallet} gradient="green" />
            <StatCard label="Average Corridor Occupancy" value="79.3%" sub="Seat fill rate target 80%" icon={Percent} gradient="purple" />
          </div>

          <div className="grid gap-4 lg:grid-cols-7">
            {/* Terminal Revenue Comparison Bar Chart */}
            <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Terminal Revenue Split
                </CardTitle>
                <CardDescription className="text-[10px] mt-0.5">Gross Sales vs Platform Commissions across main terminals.</CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={TERMINAL_REVENUE_DATA} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={9} fontWeight={600} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                        formatter={(v: number, name: string) => [`$${v.toLocaleString()}`, name === 'sales' ? 'Gross Sales' : 'Commissions']}
                      />
                      <Bar dataKey="sales" fill="#38bdf8" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      <Bar dataKey="commission" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Terminal Digital vs Cash Sales Pie/Distribution Chart */}
            <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Payment Mode Distribution
                </CardTitle>
                <CardDescription className="text-[10px] mt-0.5">Physical Cash drawer vs Digital payment channels per terminal.</CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={TERMINAL_REVENUE_DATA} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" horizontal={false} />
                      <XAxis type="number" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                      <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} width={80} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '11px' }}
                      />
                      <Bar dataKey="cash" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} maxBarSize={16} />
                      <Bar dataKey="digital" stackId="a" fill="#8b5cf6" radius={[0, 4, 4, 0]} maxBarSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 flex gap-4 justify-center text-xs">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <span className="h-2.5 w-2.5 rounded bg-amber-500" /> Physical Cash
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <span className="h-2.5 w-2.5 rounded bg-violet-500" /> Digital Pay
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Terminal Revenue Ledger Table */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Terminal Comparative Diagnostics</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Terminal Hub</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Runs</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Gross Sales</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Platform Commissions</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Cash Collections</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Digital Payments</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Seat Occupancy</th>
                  </tr>
                </thead>
                <tbody>
                  {TERMINAL_REVENUE_DATA.map((t, i) => (
                    <tr key={t.name} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                      <td className="px-5 py-3.5 text-xs font-bold text-slate-850 dark:text-slate-200">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-brand-500/10 text-xs font-bold text-brand-600 dark:text-emerald-500">
                            {t.name.charAt(0)}
                          </div>
                          {t.name}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-650 dark:text-slate-350">{t.runs} runs</td>
                      <td className="px-5 py-3.5 text-xs font-black text-slate-850 dark:text-slate-200">${t.sales.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-xs font-black text-emerald-500 dark:text-emerald-500">${t.commission.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-650 dark:text-slate-300">${t.cash.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-650 dark:text-slate-300">${t.digital.toLocaleString()}</td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="inline-flex rounded-full bg-sky-500/10 border border-sky-500/25 px-2 py-0.5 text-[9px] font-black text-sky-400 uppercase">
                          {t.occupancy}% Fill
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Driver Earnings */}
      {activeTab === 'drivers' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <Card className="premium-glow-card border-slate-200 bg-white shadow-md dark:border-brand-500/15 dark:bg-[#03060f]/80 overflow-hidden">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 px-5 py-4 flex flex-row items-center gap-2">
              <Users className="h-4 w-4 text-brand-500" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
                Select Driver Account
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
              <div className="space-y-1.5 flex-1 max-w-sm">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Driver Profile</label>
                <div className="relative">
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-8 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                  >
                    {drivers.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.id})</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
              <Button
                onClick={() => {
                  window.print();
                }}
                className="h-10 rounded-xl px-4 text-xs font-bold gap-2 bg-brand-600 text-white hover:bg-brand-700"
              >
                <Printer className="h-4 w-4" />
                Print Statement
              </Button>
            </CardContent>
          </Card>

          {/* Printable Invoice-Style Statement */}
          {selectedDriver && (
            <Card className="premium-glow-card border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#03060f] overflow-hidden p-8 max-w-3xl mx-auto space-y-6 print:border-0 print:shadow-none print:p-0">
              
              {/* Invoice Header */}
              <div className="flex flex-col gap-4 sm:flex-row sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
                <div>
                  <h3 className="text-xl font-black italic tracking-widest text-brand-600 dark:text-emerald-500 uppercase">
                    RTN TAXI VIP
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest">Driver Earnings & Settlements Summary</p>
                </div>
                <div className="text-left sm:text-right text-xs">
                  <p className="font-bold text-slate-800 dark:text-white">INVOICE STATEMENT</p>
                  <p className="font-mono text-slate-500 dark:text-slate-400 mt-0.5">INV-2026-{selectedDriver.id}</p>
                  <p className="text-slate-400 text-[10px] mt-1">Generated: {new Date().toLocaleDateString()}</p>
                </div>
              </div>

              {/* Driver Details & ABA */}
              <div className="grid gap-6 sm:grid-cols-2 text-xs">
                <div className="space-y-1 bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">Driver Roster Details</p>
                  <p className="font-bold text-sm text-slate-850 dark:text-slate-200 mt-1">{selectedDriver.name}</p>
                  <p className="text-slate-500 dark:text-slate-400">Phone: {selectedDriver.phone}</p>
                  <p className="text-slate-500 dark:text-slate-400">Vehicle: {selectedDriver.vehicle} ({selectedDriver.plate})</p>
                  <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                    Certification: 
                    <span className="text-brand-650 font-bold uppercase tracking-widest text-[9px] bg-brand-500/10 px-1 rounded">
                      {selectedDriver.isSharedCertified ? 'Shared Ride Certified' : 'Standard Cab only'}
                    </span>
                  </p>
                </div>
                <div className="space-y-1 bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">ABA Bank Transfer Address</p>
                  <p className="font-bold text-slate-850 dark:text-slate-200 mt-1">ABA BANK PLC</p>
                  <p className="text-slate-500 dark:text-slate-400">Account Name: {selectedDriver.name.toUpperCase()}</p>
                  <p className="font-mono text-slate-500 dark:text-slate-400">Account No: 001-{selectedDriver.id.replace('D-', '')}-9281</p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 mt-1">
                    <CheckCircle2 className="h-3 w-3" /> Electronic Settlement Enabled
                  </span>
                </div>
              </div>

              {/* Reserve Warning banner */}
              {selectedDriver.balance < financialConfig.minimumReserveAmount && (
                <div className="flex items-center gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <p className="font-bold">Withdrawal Warning: Below Minimum Reserve</p>
                    <p className="text-[10px] opacity-90 leading-normal">
                      This driver's wallet is currently below the global safety reserve of ${financialConfig.minimumReserveAmount}. Payout requests will be restricted.
                    </p>
                  </div>
                </div>
              )}

              {/* Financial Breakdown Table */}
              <div className="space-y-2 text-xs">
                <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">Financial Digest</p>
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-widest text-slate-450 dark:text-slate-500">
                        <th className="px-4 py-2.5">Earnings Category</th>
                        <th className="px-4 py-2.5">Total Runs</th>
                        <th className="px-4 py-2.5 text-right font-mono">Gross Volume</th>
                        <th className="px-4 py-2.5 text-right font-mono">Commission Deducted</th>
                        <th className="px-4 py-2.5 text-right font-mono">Net Earnings</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100 dark:border-slate-850">
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Base Fares & Runs</td>
                        <td className="px-4 py-3">{selectedDriver.rides} Runs</td>
                        <td className="px-4 py-3 text-right font-mono">${(selectedDriver.balance + (selectedDriver.rides * 2.25)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right font-mono text-rose-500">-${(selectedDriver.rides * 2.25).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-500 dark:text-emerald-500">${selectedDriver.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr className="bg-slate-55/30 dark:bg-slate-900/10 font-bold">
                        <td colSpan={4} className="px-4 py-3 text-slate-505 dark:text-slate-400">TOTAL NET SETTLEMENT AMOUNT</td>
                        <td className="px-4 py-3 text-right font-mono text-emerald-500 dark:text-emerald-500 text-sm font-black">${selectedDriver.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Transactions List */}
              <div className="space-y-2 text-xs">
                <p className="font-bold uppercase tracking-wider text-[10px] text-slate-400">Settlements & Withdrawals Activity ({driverTransactions.length})</p>
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden max-h-[180px] overflow-y-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-widest text-slate-450">
                        <th className="px-4 py-2.5">ID</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Method</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Settled Amt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {driverTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">No transaction logs for this driver.</td>
                        </tr>
                      ) : (
                        driverTransactions.map(tx => (
                          <tr key={tx.id} className="border-b border-slate-100 dark:border-slate-850">
                            <td className="px-4 py-2.5 font-mono text-slate-500">{tx.id}</td>
                            <td className="px-4 py-2.5">{tx.type}</td>
                            <td className="px-4 py-2.5 text-slate-500">{tx.method}</td>
                            <td className="px-4 py-2.5 text-slate-500">{tx.date}</td>
                            <td className="px-4 py-2.5">
                              <span className={cn(
                                'text-[9px] font-bold uppercase px-1.5 rounded',
                                tx.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500' :
                                tx.status === 'Pending' ? 'bg-amber-500/10 text-amber-500' :
                                'bg-rose-500/10 text-rose-500'
                              )}>
                                {tx.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold text-slate-800 dark:text-slate-100">{tx.amount}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Invoice Signatures / Footer */}
              <div className="grid grid-cols-2 gap-10 pt-12 text-[10px] border-t border-slate-100 dark:border-slate-850">
                <div className="space-y-4">
                  <div className="border-b border-slate-300 dark:border-slate-700 h-8" />
                  <p className="text-center text-slate-400 font-bold uppercase">Authorized Auditor Signature</p>
                </div>
                <div className="space-y-4">
                  <div className="border-b border-slate-300 dark:border-slate-700 h-8" />
                  <p className="text-center text-slate-400 font-bold uppercase">Driver Acknowledged Signature</p>
                </div>
              </div>

            </Card>
          )}
        </div>
      )}
    </div>
  );
}
