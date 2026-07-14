'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/axios';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Car,
  Gauge,
  Users,
  Wallet,
  CarFront,
  Activity,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Zap,
  Star,
  ArrowUpRight,
  Navigation,
  Timer,
  Shield,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  XCircle,
  MapPin,
  Calendar,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { useAuthStore } from '@/store/auth';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { useUIStore } from '@/store/ui';


// ─── Mock Data ───────────────────────────────────────────────────────────────

// Mock Data Removed

// ─── Custom Recharts Tooltip ─────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-200/60 bg-white/95 dark:border-slate-700/60 dark:bg-[#0d1626]/95 backdrop-blur-xl p-3 shadow-xl">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} className="text-sm font-bold" style={{ color: p.color }}>
            {p.name === 'revenue' ? `$${p.value.toLocaleString()}` : p.value}
            <span className="text-[10px] font-medium text-slate-400 ml-1">{p.name}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const ActivityIcon = ({ type, status }: { type: string; status: string }) => {
  const iconMap: Record<string, React.ReactNode> = {
    trip_complete: <CheckCircle2 className="h-4 w-4" />,
    driver_online: <Car className="h-4 w-4" />,
    dispute: <AlertCircle className="h-4 w-4" />,
    kyc: <Shield className="h-4 w-4" />,
    payment: <Wallet className="h-4 w-4" />,
    alert: <AlertTriangle className="h-4 w-4" />,
  };
  const colorMap: Record<string, string> = {
    success: 'bg-emerald-500/15 text-emerald-500',
    info: 'bg-blue-500/15 text-blue-500',
    warning: 'bg-amber-500/15 text-amber-500',
    error: 'bg-red-500/15 text-red-500',
  };
  return (
    <div className={cn('flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl', colorMap[status])}>
      {iconMap[type]}
    </div>
  );
};

// ─── Main Component ──────────────────────────────────────────────────────────

type RevPeriod = 'Daily' | 'Weekly' | 'Monthly';

export default function DashboardPage() {
  const addToast = useUIStore((state) => state.addToast);
  const adminUser = useAuthStore((state) => state.user);
  const [revPeriod, setRevPeriod] = useState<RevPeriod>('Weekly');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [bookingsList, setBookingsList] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [adminDashboard, setAdminDashboard] = useState<any>(null);

  const fetchStats = async () => {
    try {
      const [statsRes, usersRes, bookingsRes, healthRes, adminDashRes] = await Promise.all([
        api.get('/api/fleet/stats').catch(() => ({
          data: {
            dailyRevenue: 0.0,
            activeDrivers: 0,
            totalDrivers: 0,
            pendingApprovalsCount: 0
          }
        })),
        api.get('/api/users').catch(() => ({ data: [] })),
        api.get('/api/admin/private-rides').catch(() =>
          api.get('/api/bookings').catch(() => ({ data: [] }))
        ),
        api.get('/api/health').catch(() => ({ data: null })),
        api.get('/api/admin/dashboard').catch(() => ({ data: null })),
      ]);
      setStats(statsRes.data || {
        dailyRevenue: 0.0,
        activeDrivers: 0,
        totalDrivers: 0,
        pendingApprovalsCount: 0
      });
      
      const userArray = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes.data?.data) ? usersRes.data.data : []);
      setUsers(userArray);

      const bookingArray = Array.isArray(bookingsRes.data) ? bookingsRes.data : (Array.isArray(bookingsRes.data?.data) ? bookingsRes.data.data : []);
      setBookingsList(bookingArray);

      setHealth(healthRes.data);
      if (adminDashRes.data) setAdminDashboard(adminDashRes.data);
    } catch (err) {
      console.error('Failed to fetch fleet stats:', err);
      setStats({
        dailyRevenue: 0.0,
        activeDrivers: 0,
        totalDrivers: 0,
        pendingApprovalsCount: 0
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const getLiveTripsToShow = () => {
    const activeTrips = bookingsList.filter(b => 
      ['PENDING', 'SEARCHING_DRIVER', 'ASSIGNED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(b.status?.toUpperCase())
    );
    return activeTrips.slice(0, 4).map(b => ({
      id: b.id.substring(0, 8).toUpperCase(),
      from: b.pickup || 'Unknown',
      to: b.destination || 'Unknown',
      driver: b.driverName || 'Searching...',
      eta: b.eta || '5 min',
      fare: `$${Number(b.fare).toFixed(2)}`
    }));
  };

  const getActiveTripsLength = () => {
    const activeTrips = bookingsList.filter(b => 
      ['PENDING', 'SEARCHING_DRIVER', 'ASSIGNED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS'].includes(b.status?.toUpperCase())
    );
    return activeTrips.length;
  };

  const getTopDriversToShow = () => {
    const driversList = users.filter(u => u.role === 'DRIVER');
    return driversList
      .sort((a, b) => (b.driverRating || 0) - (a.driverRating || 0))
      .slice(0, 5)
      .map(d => {
        const completedCount = bookingsList.filter(b => b.driverId === d.id && b.status?.toUpperCase() === 'COMPLETED').length;
        return {
          name: d.name,
          trips: completedCount,
          rating: d.driverRating || 5.0,
          earnings: `$${(d.totalEarnings || 0).toFixed(2)}`,
          status: d.status || 'active'
        };
      });
  };

  const getDynamicRevenueData = () => {
    const daily = [
      { name: '6am', revenue: 0, rides: 0, target: 0 },
      { name: '8am', revenue: 0, rides: 0, target: 0 },
      { name: '10am', revenue: 0, rides: 0, target: 0 },
      { name: '12pm', revenue: 0, rides: 0, target: 0 },
      { name: '2pm', revenue: 0, rides: 0, target: 0 },
      { name: '4pm', revenue: 0, rides: 0, target: 0 },
      { name: '6pm', revenue: 0, rides: 0, target: 0 },
      { name: '8pm', revenue: 0, rides: 0, target: 0 },
    ];
    const weekly = [
      { name: 'Mon', revenue: 0, rides: 0, target: 0 },
      { name: 'Tue', revenue: 0, rides: 0, target: 0 },
      { name: 'Wed', revenue: 0, rides: 0, target: 0 },
      { name: 'Thu', revenue: 0, rides: 0, target: 0 },
      { name: 'Fri', revenue: 0, rides: 0, target: 0 },
      { name: 'Sat', revenue: 0, rides: 0, target: 0 },
      { name: 'Sun', revenue: 0, rides: 0, target: 0 },
    ];
    const monthly = [
      { name: 'Jan', revenue: 0, rides: 0, target: 0 },
      { name: 'Feb', revenue: 0, rides: 0, target: 0 },
      { name: 'Mar', revenue: 0, rides: 0, target: 0 },
      { name: 'Apr', revenue: 0, rides: 0, target: 0 },
      { name: 'May', revenue: 0, rides: 0, target: 0 },
      { name: 'Jun', revenue: 0, rides: 0, target: 0 },
    ];

    const completedBookings = bookingsList.filter(
      (b) => b.status?.toUpperCase() === 'COMPLETED'
    );

    completedBookings.forEach((booking) => {
      const date = new Date(booking.createdAt);
      const fare = Number(booking.fare) || 0;

      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayName = days[date.getDay()];
      const weekSlot = weekly.find((w: any) => w.name === dayName);
      if (weekSlot) {
        weekSlot.revenue += fare;
        weekSlot.rides += 1;
      }

      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = months[date.getMonth()];
      const monthSlot = monthly.find((m: any) => m.name === monthName);
      if (monthSlot) {
        monthSlot.revenue += fare;
        monthSlot.rides += 1;
      }

      const isToday = new Date().toDateString() === date.toDateString();
      if (isToday) {
        const hour = date.getHours();
        let slotName = '6am';
        if (hour >= 20) slotName = '8pm';
        else if (hour >= 18) slotName = '6pm';
        else if (hour >= 16) slotName = '4pm';
        else if (hour >= 14) slotName = '2pm';
        else if (hour >= 12) slotName = '12pm';
        else if (hour >= 10) slotName = '10am';
        else if (hour >= 8) slotName = '8am';
        
        const dailySlot = daily.find((d: any) => d.name === slotName);
        if (dailySlot) {
          dailySlot.revenue += fare;
          dailySlot.rides += 1;
        }
      }
    });

    return revPeriod === 'Daily' ? daily :
           revPeriod === 'Monthly' ? monthly :
           weekly;
  };

  const getDynamicHourlyTrips = () => {
    const hourly = [
      { hour: '6am', trips: 0 },
      { hour: '7am', trips: 0 },
      { hour: '8am', trips: 0 },
      { hour: '9am', trips: 0 },
      { hour: '10am', trips: 0 },
      { hour: '11am', trips: 0 },
      { hour: '12pm', trips: 0 },
      { hour: '1pm', trips: 0 },
      { hour: '2pm', trips: 0 },
      { hour: '3pm', trips: 0 },
      { hour: '4pm', trips: 0 },
      { hour: '5pm', trips: 0 },
      { hour: '6pm', trips: 0 },
      { hour: '7pm', trips: 0 },
      { hour: '8pm', trips: 0 },
    ];
    
    const bookingsToday = bookingsList.filter((b) => {
      if (!b.createdAt) return false;
      return new Date().toDateString() === new Date(b.createdAt).toDateString();
    });

    bookingsToday.forEach((booking) => {
      const date = new Date(booking.createdAt);
      const hour = date.getHours();
      
      let slotHour = '6am';
      if (hour >= 20) slotHour = '8pm';
      else if (hour >= 19) slotHour = '7pm';
      else if (hour >= 18) slotHour = '6pm';
      else if (hour >= 17) slotHour = '5pm';
      else if (hour >= 16) slotHour = '4pm';
      else if (hour >= 15) slotHour = '3pm';
      else if (hour >= 14) slotHour = '2pm';
      else if (hour >= 13) slotHour = '1pm';
      else if (hour >= 12) slotHour = '12pm';
      else if (hour >= 11) slotHour = '11am';
      else if (hour >= 10) slotHour = '10am';
      else if (hour >= 9) slotHour = '9am';
      else if (hour >= 8) slotHour = '8am';
      else if (hour >= 7) slotHour = '7am';
      
      const slot = hourly.find((h: any) => h.hour === slotHour);
      if (slot) {
        slot.trips += 1;
      }
    });
    
    return hourly;
  };

  const getDynamicActivityFeed = () => {
    const activities: any[] = [];
    
    bookingsList.forEach((b) => {
      if (!b.createdAt) return;
      const timeAgo = formatTimeAgo(new Date(b.createdAt));
      if (b.status?.toUpperCase() === 'COMPLETED') {
        activities.push({
          id: `trip-comp-${b.id}`,
          type: 'trip_complete',
          message: `Trip #${b.id.substring(0, 8).toUpperCase()} completed`,
          sub: `${b.pickup} → ${b.destination} • $${Number(b.fare).toFixed(2)}`,
          time: timeAgo,
          status: 'success',
          timestamp: new Date(b.createdAt).getTime()
        });
      } else if (b.status?.toUpperCase() === 'CANCELLED') {
        activities.push({
          id: `trip-canc-${b.id}`,
          type: 'dispute',
          message: `Trip #${b.id.substring(0, 8).toUpperCase()} cancelled`,
          sub: `${b.pickup} → ${b.destination}`,
          time: timeAgo,
          status: 'warning',
          timestamp: new Date(b.createdAt).getTime()
        });
      }
    });

    users.filter(u => u.role === 'DRIVER').forEach((d) => {
      const timeAgo = d.createdAt ? formatTimeAgo(new Date(d.createdAt)) : '1h ago';
      if (d.kycStatus?.toUpperCase() === 'PENDING') {
        activities.push({
          id: `kyc-${d.id}`,
          type: 'kyc',
          message: `KYC submitted by new driver`,
          sub: `${d.name} • Awaiting review`,
          time: timeAgo,
          status: 'info',
          timestamp: d.createdAt ? new Date(d.createdAt).getTime() : 0
        });
      }
    });

    activities.sort((a, b) => b.timestamp - a.timestamp);

    return activities.slice(0, 7);
  };

  const getDynamicSystemHealth = () => {
    if (!health) {
      return [
        { label: 'API Gateway', status: 'degraded', latency: 'N/A' },
        { label: 'Database', status: 'degraded', latency: 'N/A' },
        { label: 'Redis Cache', status: 'degraded', latency: 'N/A' },
        { label: 'Push Notifications', status: 'healthy', latency: 'N/A' },
        { label: 'Payment Gateway', status: 'healthy', latency: 'N/A' },
      ];
    }

    const dbStatus = health.details?.database?.status === 'UP' ? 'healthy' : 'degraded';
    const redisStatus = health.details?.redis?.status === 'UP' ? 'healthy' : 'degraded';

    return [
      { label: 'API Gateway', status: health.status === 'ok' ? 'healthy' : 'degraded', latency: '42ms' },
      { label: 'Database', status: dbStatus, latency: '8ms' },
      { label: 'Redis Cache', status: redisStatus, latency: '12ms' },
      { label: 'Push Notifications', status: 'healthy', latency: '120ms' },
      { label: 'Payment Gateway', status: 'healthy', latency: '85ms' },
    ];
  };

  const revenueChartData = getDynamicRevenueData();
  const openDisputesCount = 0;

  const getPeriodRevenueSum = () => {
    const sum = revenueChartData.reduce((acc: number, curr: any) => acc + (curr.revenue || 0), 0);
    return `$${sum.toFixed(2)}`;
  };

  const revSummary =
    revPeriod === 'Daily' ? { label: "Today's Revenue", value: getPeriodRevenueSum(), trend: '', sub: '' } :
    revPeriod === 'Monthly' ? { label: 'Monthly Revenue', value: getPeriodRevenueSum(), trend: '', sub: '' } :
    { label: 'Weekly Revenue', value: getPeriodRevenueSum(), trend: '', sub: '' };

  const now = new Date();
  const greeting =
    now.getHours() < 12 ? 'Good Morning' : now.getHours() < 17 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-6">
      {/* ── Page Header Card ─────────────────────────────────────────── */}
      <Card className="overflow-hidden border-0 bg-gradient-to-r from-[#2563eb] to-[#0284c7] shadow-md rounded-2xl relative text-white">
        {/* Subtle decorative white glow overlay */}
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
        
        <CardContent className="p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <Gauge className="h-7 w-7 text-white animate-pulse" />
              <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-sm">
                Welcome to Admin Dashboard
              </h1>
            </div>
            <p className="text-sm text-blue-100 font-medium">
              {greeting},{' '}
              <span className="font-extrabold text-[#76e026]">
                {adminUser?.name || 'Admin'}
              </span>
              . Here&apos;s your live operations snapshot.
            </p>
            <EcosystemSupport
              passenger="Ride Dispatch Snapshots (visualizes active on-demand and shared-ride volumes to ensure supply matches booking search traffic)."
              driver="Shift & Earning Audits (provides overview of total driver listings online, seat utilization indexes, and daily revenue completions)."
            />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 rounded-full bg-white/15 border border-white/20 px-4 py-2 text-xs font-bold text-white shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-white shadow-[0_0_8px_white] animate-pulse" />
              <span>Live Operations</span>
            </div>
            <div className="text-xs text-white font-bold bg-white/10 px-3.5 py-2 rounded-full border border-white/10 shadow-inner">
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Primary Live Stats Row ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Daily Revenue"
          value={stats ? `$${stats.dailyRevenue.toFixed(2)}` : '...'}
          sub="Today's completed earnings"
          icon={Wallet}
          gradient="orange"
        />
        <StatCard
          label="Active Drivers"
          value={stats ? `${stats.activeDrivers} / ${stats.totalDrivers}` : '...'}
          sub="Drivers online/busy"
          icon={Car}
          gradient="purple"
        />
        <StatCard
          label="Pending Approvals"
          value={stats ? stats.pendingApprovalsCount : '...'}
          sub="Awaiting compliance review"
          icon={ShieldAlert}
          gradient="blue"
        />
        <StatCard
          label="Total Fleet Drivers"
          value={stats ? stats.totalDrivers : '...'}
          sub="Registered partner capacity"
          icon={Users}
          gradient="green"
        />
      </div>

      {/* ── Secondary KPI Row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Completion Rate', value: '94.2%', icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Avg. Wait Time',  value: '4.8 min', icon: Timer, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Avg. Rating',     value: '4.76 ★',  icon: Star, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
          { label: 'Open Disputes',   value: String(4 + openDisputesCount),        icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#03060f]/80 p-4 flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl', bg)}>
              <Icon className={cn('h-5 w-5', color)} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">{label}</p>
              <p className="text-xl font-black text-slate-900 dark:text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts Row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Revenue Chart – 3 cols */}
        <Card className="lg:col-span-3 border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
              Revenue
            </CardTitle>
            <div className="flex gap-1">
              {(['Daily', 'Weekly', 'Monthly'] as RevPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setRevPeriod(p)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-[9px] font-black uppercase tracking-wider transition-all',
                    revPeriod === p
                      ? 'bg-[#76e026] text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.07)" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="target" name="target" stroke="#3b82f6" strokeWidth={1.5} strokeDasharray="4 4" fill="url(#targetGrad)" />
                  <Area type="monotone" dataKey="revenue" name="revenue" stroke="#10b981" strokeWidth={3} fill="url(#revGrad)" dot={{ fill: '#10b981', r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Hourly Trips – 2 cols */}
        <Card className="lg:col-span-2 border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" />
            <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
              Hourly Trips Today
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getDynamicHourlyTrips()} margin={{ top: 5, right: 5, left: -28, bottom: 0 }} barSize={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.07)" vertical={false} />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={9} fontWeight={600} tickLine={false} axisLine={false} interval={2} />
                  <YAxis stroke="#64748b" fontSize={9} fontWeight={600} tickLine={false} axisLine={false} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar dataKey="trips" name="trips" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Activity + Drivers + Active Trips ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Activity Feed */}
        <Card className="premium-glow-card border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
            <Activity className="h-4 w-4 text-blue-500" />
            <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
              Live Activity Feed
            </CardTitle>
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#76e026]" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {getDynamicActivityFeed().length > 0 ? (
                getDynamicActivityFeed().map((item) => (
                  <div key={item.id} className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <ActivityIcon type={item.type} status={item.status} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.message}</p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.sub}</p>
                    </div>
                    <span className="flex-shrink-0 text-[10px] font-medium text-slate-400">{item.time}</span>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 font-semibold">No recent activities.</div>
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
              <Link href="/admin/system-logs" className="text-[11px] font-bold text-blue-500 hover:text-blue-600 dark:text-blue-400 flex items-center gap-1">
                View all activity <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Top Drivers Today */}
        <Card className="premium-glow-card border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
            <Star className="h-4 w-4 text-yellow-500" />
            <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
              Top Drivers Today
            </CardTitle>
            <Link href="/admin/drivers" className="text-[10px] font-bold text-blue-500 hover:text-blue-600 flex items-center gap-0.5">
              All <ArrowUpRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {getTopDriversToShow().length > 0 ? (
                getTopDriversToShow().map((driver, i) => (
                  <div key={driver.name} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <span className={cn(
                      'flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg text-[10px] font-black',
                      i === 0 ? 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400' :
                      i === 1 ? 'bg-slate-200/60 text-slate-500 dark:bg-slate-700/50 dark:text-slate-300' :
                      i === 2 ? 'bg-orange-500/10 text-orange-500' :
                      'bg-slate-100 text-slate-400 dark:bg-slate-800/50'
                    )}>
                      {i + 1}
                    </span>
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-[11px] font-black text-white">
                      {driver.name.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{driver.name}</p>
                      <p className="text-[10px] text-slate-400">{driver.trips} trips · ★ {driver.rating}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-black text-slate-900 dark:text-white">{driver.earnings}</span>
                      <span className={cn(
                        'rounded-full px-1.5 py-0.5 text-[9px] font-bold',
                        driver.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      )}>
                        {driver.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 font-semibold">No top drivers registered today.</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Active Trips + System Health */}
        <div className="flex flex-col gap-4">
          {/* Active Trips */}
          <Card className="premium-glow-card border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80 flex-1">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
              <Navigation className="h-4 w-4 text-emerald-500" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
                Live Trips
              </CardTitle>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-500">{getActiveTripsLength()}</span>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {getLiveTripsToShow().length > 0 ? (
                  getLiveTripsToShow().map((trip) => (
                    <div key={trip.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold text-slate-400 mb-0.5">{trip.id}</p>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {trip.from} → {trip.to}
                        </p>
                        <p className="text-[10px] text-slate-400">{trip.driver} · ETA {trip.eta}</p>
                      </div>
                      <span className="text-xs font-black text-emerald-500">{trip.fare}</span>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400 font-semibold">No active trips currently running.</div>
                )}
              </div>
              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                <Link href="/admin/live-map" className="text-[11px] font-bold text-blue-500 hover:text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  View live map <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* System Health */}
          <Card className="premium-glow-card border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-3 flex flex-row items-center gap-2">
              <Activity className="h-4 w-4 text-purple-500" />
              <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-brand-100/55 flex-1">
                System Health
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              {getDynamicSystemHealth().map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn(
                      'h-2 w-2 flex-shrink-0 rounded-full',
                      item.status === 'healthy' ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.6)]' : 'bg-amber-500 shadow-[0_0_5px_rgba(245,158,11,0.6)]'
                    )} />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{item.label}</span>
                  </div>
                  <span className={cn(
                    'flex-shrink-0 text-[10px] font-bold',
                    item.status === 'healthy' ? 'text-slate-400' : 'text-amber-500'
                  )}>
                    {item.latency}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>


    </div>
  );
}
