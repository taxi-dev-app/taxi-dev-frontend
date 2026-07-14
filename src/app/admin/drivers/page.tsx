'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  Search, Plus, Star, Car, Phone, Shield, ShieldAlert, ShieldCheck,
  MoreHorizontal, TrendingUp, MapPin, Clock, CheckCircle2, X,
  User, ChevronRight, Wallet, Activity, FileText, RefreshCw, Download,
} from 'lucide-react';
import { api } from '@/lib/axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { Button } from '@/components/ui/button';
import { EcosystemSupport } from '@/components/ecosystem-support';

interface Driver {
  id: string;
  name: string;
  status: DriverStatus;
  vehicle: string;
  plate: string;
  phone: string;
  rating: number;
  earnings: number;
  walletBalance: number;
  trips: number;
  joinedDaysAgo: number;
  acceptanceRate: number;
  isSharedCertified: boolean;
  assignedSchedule: string;
  commissionRate: number;
  recentTrips: any[];
}
type DriverStatus = 'online' | 'in-ride' | 'offline' | 'suspended';


// ─── Status config ─────────────────────────────────────────────────────────────
const STATUS_META: Record<string, { label: string; dot: string; badge: string; ring: string }> = {
  online:    { label: 'Online',    dot: 'bg-emerald-500', badge: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',    ring: 'ring-emerald-400/30' },
  'in-ride': { label: 'In Ride',   dot: 'bg-sky-500 animate-pulse', badge: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',       ring: 'ring-sky-400/30' },
  offline:   { label: 'Offline',   dot: 'bg-slate-400', badge: 'bg-slate-500/10 text-slate-400 border border-slate-500/20',           ring: 'ring-slate-400/20' },
  suspended: { label: 'Suspended', dot: 'bg-rose-500',   badge: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',            ring: 'ring-rose-400/30' },
};

// ─── Avatars colour palette ────────────────────────────────────────────────────
const AVATAR_COLORS = [
  'from-violet-500 to-purple-600',
  'from-sky-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-amber-400 to-orange-500',
  'from-rose-500 to-pink-600',
  'from-indigo-500 to-blue-700',
];

function getAvatarColor(name: string) {
  let n = 0;
  for (const c of name) n += c.charCodeAt(0);
  return AVATAR_COLORS[n % AVATAR_COLORS.length];
}

function initials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

// ─── Driver Card ───────────────────────────────────────────────────────────────
function DriverCard({ driver, onClick }: { driver: Driver; onClick: () => void }) {
  const meta = STATUS_META[driver.status] ?? STATUS_META.offline;
  const color = getAvatarColor(driver.name);

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative w-full text-left rounded-2xl border bg-white dark:bg-slate-900/60 p-5 transition-all duration-300',
        'hover:shadow-xl hover:-translate-y-1 hover:border-slate-300/80 dark:hover:border-slate-600/60',
        'border-slate-200/60 dark:border-slate-800/50 backdrop-blur-sm',
        'ring-2 ring-transparent hover:ring-2',
        `hover:${meta.ring}`,
      )}
    >
      {/* Top row: avatar + status */}
      <div className="flex items-start justify-between mb-4">
        <div className="relative">
          <div className={cn('flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-black text-white shadow-lg', color)}>
            {initials(driver.name)}
          </div>
          <span className={cn('absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white dark:bg-slate-950 p-0.5 shadow-md')}>
            <span className={cn('h-2 w-2 rounded-full', meta.dot)} />
          </span>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider', meta.badge)}>
          {meta.label}
        </span>
      </div>

      {/* Driver info */}
      <h3 className="text-sm font-extrabold text-slate-850 dark:text-white mb-0.5 truncate flex items-center gap-1">
        {driver.name}
        {driver.isSharedCertified && (
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500/15 text-[8px] font-black text-emerald-500" title="Shared Ride Certified">S</span>
        )}
      </h3>
      <p className="text-[10px] text-slate-400 mb-3 font-mono">{driver.id} · {driver.phone}</p>

      {/* Car description */}
      <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] px-3 py-2 text-xs font-semibold text-slate-500 mb-4 border border-slate-100/50 dark:border-slate-800/10">
        <Car className="h-3.5 w-3.5 text-slate-400" />
        <span className="text-slate-700 dark:text-slate-300 truncate">{driver.vehicle}</span>
        <span className="text-slate-300">|</span>
        <span className="text-[10px] font-mono text-slate-400 truncate">{driver.plate}</span>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/50 pt-3 text-[10px] font-bold text-slate-400">
        <span className="flex items-center gap-0.5 text-yellow-500">★ <strong className="text-slate-750 dark:text-slate-200">{driver.rating.toFixed(1)}</strong></span>
        <span>Trips: <strong className="text-slate-750 dark:text-slate-200">{driver.trips}</strong></span>
        <span>Balance: <strong className="text-emerald-500">${driver.walletBalance.toFixed(2)}</strong></span>
      </div>
    </button>
  );
}

// ─── Filter pill button ────────────────────────────────────────────────────────
function FilterPill({ label, count, active, onClick }: { label: string; count: number; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-200',
        active
          ? 'bg-brand-500 text-brand-950 shadow-md shadow-brand-500/20'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700/80',
      )}
    >
      {label}
      <span className={cn('flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold', active ? 'bg-brand-950/15 text-brand-950' : 'bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400')}>
        {count}
      </span>
    </button>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function DriversPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DriverStatus>('all');
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', vehicle: '', plate: '', type: 'car', status: 'online' as DriverStatus, earnings: '0' });

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const [usersRes, pendingRes] = await Promise.all([
        api.get('/api/users?role=DRIVER').catch(() => api.get('/api/users')),
        api.get('/api/admin/drivers/pending').catch(() => ({ data: [] })),
      ]);
      const dbUsers = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes.data?.data) ? usersRes.data.data : []);
      const pendingList = Array.isArray(pendingRes.data) ? pendingRes.data : (Array.isArray(pendingRes.data?.data) ? pendingRes.data.data : []);

      const mapUser = (u: any): Driver => {
        const statusMap: Record<string, DriverStatus> = {
          ONLINE: 'online',
          OFFLINE: 'offline',
          BUSY: 'in-ride',
          AVAILABLE: 'online',
        };
        const status = u.blocked ? 'suspended' : (u.kycStatus === 'PENDING' ? 'offline' : (statusMap[u.status?.toUpperCase()] || 'offline'));
        const joinedMs = u.createdAt ? (Date.now() - new Date(u.createdAt).getTime()) : 0;
        const joinedDaysAgo = Math.floor(joinedMs / (1000 * 60 * 60 * 24));

        return {
          id: u.id,
          name: u.name || 'Unknown Driver',
          status,
          vehicle: u.vehicleType === 'tuktuk' ? 'Bajaj RE (Tuktuk)' : u.vehicleType === 'suv' ? 'Toyota Fortuner (SUV)' : 'Toyota Prius (Sedan)',
          plate: u.plateNumber || 'N/A',
          phone: u.phone || 'N/A',
          rating: Number(u.driverRating) || 5.0,
          earnings: Number(u.totalEarnings) || 0,
          walletBalance: Number(u.walletBalance) || 0,
          trips: Number(u.totalTrips) || 0,
          joinedDaysAgo,
          acceptanceRate: Number(u.acceptanceRate) || 98,
          isSharedCertified: u.isSharedCertified ?? (u.vehicleType !== 'tuktuk'),
          assignedSchedule: u.assignedSchedule || 'Private Dispatch',
          commissionRate: Number(u.commissionRate) || 20,
          recentTrips: [],
        };
      };

      const allDrivers = [
        ...dbUsers.filter((u: any) => u.role === 'DRIVER').map(mapUser),
        ...pendingList.filter((p: any) => !dbUsers.some((u: any) => u.id === p.id)).map(mapUser),
      ];

      setDrivers(allDrivers);
    } catch (err) {
      console.error('Failed to fetch drivers:', err);
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const stats = useMemo(() => {
    return {
      all: drivers.length,
      online: drivers.filter(d => d.status === 'online').length,
      'in-ride': drivers.filter(d => d.status === 'in-ride').length,
      offline: drivers.filter(d => d.status === 'offline').length,
      suspended: drivers.filter(d => d.status === 'suspended').length,
    };
  }, [drivers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter(d => {
      const matchStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchSearch = !q || [d.id, d.name, d.vehicle, d.status, d.phone, d.plate].some(v => v?.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });
  }, [drivers, search, statusFilter]);

  const handleStatusToggle = async (id: string, name: string, current: string) => {
    const isSuspended = current === 'suspended';
    const next: DriverStatus = isSuspended ? 'offline' : 'suspended';
    try {
      if (isSuspended) {
        // Restore — unblock on users endpoint
        await api.put(`/api/users/${id}`, { blocked: false });
      } else {
        // Suspend — use admin suspend endpoint
        await api.post(`/api/admin/drivers/${id}/suspend`, { reason: 'Suspended by admin' });
      }
      setDrivers(prev => prev.map(d => d.id === id ? { ...d, status: next } : d));
      setSelectedDriver(prev => prev?.id === id ? { ...prev, status: next } : prev);
      addToast({
        title: isSuspended ? 'Driver Restored' : 'Driver Suspended',
        message: `${name} has been ${isSuspended ? 'restored' : 'suspended'}.`,
        type: isSuspended ? 'success' : 'warning',
      });
    } catch (err: any) {
      console.error('Failed to toggle driver status:', err);
      addToast({ title: 'Action Failed', message: err?.response?.data?.message || 'Could not update driver status.', type: 'error' });
    }
  };

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone) {
      addToast({ title: 'Validation Error', message: 'Please fill in Name and Phone.', type: 'warning' });
      return;
    }
    try {
      await api.post('/api/users', {
        name: form.name,
        phone: form.phone,
        role: 'DRIVER',
        vehicleType: form.type,
        plateNumber: form.plate,
      });
      setForm({ name: '', phone: '', vehicle: '', plate: '', type: 'car', status: 'online', earnings: '0' });
      setAddOpen(false);
      addToast({ title: 'Driver Added', message: `${form.name} has been added to the fleet.`, type: 'success' });
      fetchDrivers();
    } catch (err: any) {
      addToast({ title: 'Add Failed', message: err?.response?.data?.message || 'Could not add driver.', type: 'error' });
    }
  };

  const kpiCards = [
    { label: 'Total Drivers', value: stats.all, color: 'from-violet-500/10 to-purple-500/5 dark:from-violet-500/15', icon: User, text: 'text-violet-500', border: 'border-violet-500/20' },
    { label: 'Online',        value: stats.online, color: 'from-emerald-500/10 to-teal-500/5 dark:from-emerald-500/15', icon: ShieldCheck, text: 'text-emerald-500', border: 'border-emerald-500/20' },
    { label: 'In Ride',       value: stats['in-ride'], color: 'from-sky-500/10 to-blue-500/5 dark:from-sky-500/15', icon: Car, text: 'text-sky-400', border: 'border-sky-500/20' },
    { label: 'Suspended',     value: stats.suspended, color: 'from-rose-500/10 to-pink-500/5 dark:from-rose-500/15', icon: ShieldAlert, text: 'text-rose-400', border: 'border-rose-500/20' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Fleet Management</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Driver Directory</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage driver profiles, verify registration statuses, certify for shared transit, and monitor ratings.</p>
          <EcosystemSupport
            passenger="Service Capacity (determines driver availability, ratings, and certifications for passengers searching rides)."
            driver="Assigned Run Roster & Profiles (defines the active profiles drivers use to claim bookings, manage vehicle licensing, and accept runs)."
          />
        </div>
      </div>

      {/* ── KPI Row ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpiCards.map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={cn('relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 transition-all duration-200 hover:shadow-lg', kpi.color, kpi.border)}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{kpi.label}</p>
                  <p className="mt-2 text-3xl font-black text-slate-900 dark:text-white">{kpi.value}</p>
                </div>
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 dark:bg-slate-900/60', kpi.text)}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Status filter pills */}
        <div className="flex flex-wrap items-center gap-2">
          {([
            { key: 'all', label: 'All' },
            { key: 'online', label: 'Online' },
            { key: 'in-ride', label: 'In Ride' },
            { key: 'offline', label: 'Offline' },
            { key: 'suspended', label: 'Suspended' },
          ] as const).map(f => (
            <FilterPill key={f.key} label={f.label} count={stats[f.key as keyof typeof stats]} active={statusFilter === f.key} onClick={() => setStatusFilter(f.key)} />
          ))}
        </div>

        {/* Right: search + add */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search drivers..."
              className="h-9 rounded-xl border-slate-200/80 bg-white/80 pl-9 text-xs placeholder:text-slate-400 dark:border-slate-800/80 dark:bg-slate-900/60 min-w-[180px]"
            />
          </div>
          <button
            type="button"
            onClick={() => { fetchDrivers(); addToast({ title: 'Data Synced', message: 'Driver directory refreshed.', type: 'info' }); }}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Export Started', message: 'Generating drivers directory CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <Button
            variant="default"
            onClick={() => setAddOpen(true)}
            className="h-9 rounded-xl px-4 text-xs font-bold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" /> Add Driver
          </Button>
        </div>
      </div>

      {/* ── Driver Cards Grid ──────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200/80 dark:border-slate-800/50 py-20">
          <User className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">No drivers match your filters</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {filtered.map(driver => (
            <DriverCard key={driver.id} driver={driver} onClick={() => setSelectedDriver(driver)} />
          ))}
        </div>
      )}

      {/* ── Driver Detail Modal ────────────────────────────────────────────── */}
      <Dialog open={!!selectedDriver} onOpenChange={open => !open && setSelectedDriver(null)}>
        <DialogContent className="sm:max-w-[860px] bg-white dark:bg-[#06091a] border border-slate-200 dark:border-slate-800/60 rounded-3xl shadow-2xl overflow-hidden p-0">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 via-violet-500 to-emerald-400" />

          {selectedDriver && (() => {
            const meta = STATUS_META[selectedDriver.status] ?? STATUS_META.offline;
            const color = getAvatarColor(selectedDriver.name);
            return (
              <div className="flex flex-col">
                {/* Header */}
                <div className="flex items-start gap-5 border-b border-slate-100/60 dark:border-slate-800/50 p-7 pb-6">
                  <div className="relative shrink-0">
                    <div className={cn('flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white shadow-lg', color)}>
                      {initials(selectedDriver.name)}
                    </div>
                    <span className={cn('absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white dark:border-[#06091a]', meta.dot)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedDriver.name}</h2>
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', meta.badge)}>{meta.label}</span>
                    </div>
                    <p className="text-xs font-mono text-slate-400">{selectedDriver.id}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Car className="h-3.5 w-3.5 shrink-0" />
                      {selectedDriver.vehicle} · {selectedDriver.plate}
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <Button
                      variant={selectedDriver.status === 'suspended' ? 'default' : 'destructive'}
                      onClick={() => handleStatusToggle(selectedDriver.id, selectedDriver.name, selectedDriver.status)}
                      className="rounded-xl px-4 py-2 text-xs font-bold"
                    >
                      {selectedDriver.status === 'suspended' ? 'Restore Driver' : 'Suspend Driver'}
                    </Button>
                    <button onClick={() => setSelectedDriver(null)} className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="grid lg:grid-cols-5 gap-0 max-h-[70vh] overflow-y-auto">
                  {/* Left: Stats + Contact */}
                  <div className="lg:col-span-3 p-7 space-y-5 border-r border-slate-100/60 dark:border-slate-800/50">
                    {/* Metric tiles */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { label: 'Completed Rides', value: selectedDriver.trips, icon: CheckCircle2, color: 'text-sky-400', bg: 'bg-sky-500/10' },
                        { label: 'Rating', value: `${selectedDriver.rating} ★`, icon: Star, color: 'text-amber-400', bg: 'bg-amber-500/10' },
                        { label: 'Acceptance Rate', value: `${selectedDriver.acceptanceRate}%`, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                      ].map(m => {
                        const MIcon = m.icon;
                        return (
                          <div key={m.label} className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                            <div className={cn('flex h-8 w-8 items-center justify-center rounded-xl mb-3', m.bg)}>
                              <MIcon className={cn('h-4 w-4', m.color)} />
                            </div>
                            <p className="text-xl font-black text-slate-900 dark:text-white">{m.value}</p>
                            <p className="text-[10px] font-semibold text-slate-400 mt-0.5 uppercase tracking-wider">{m.label}</p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Finance tiles */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10">
                            <Wallet className="h-4 w-4 text-emerald-500" />
                          </div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wallet Balance</p>
                        </div>
                        <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">${selectedDriver.walletBalance.toFixed(2)}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Available for payout</p>
                      </div>
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10">
                            <Activity className="h-4 w-4 text-violet-400" />
                          </div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Earnings</p>
                        </div>
                        <p className="text-2xl font-black text-slate-900 dark:text-white">${selectedDriver.earnings.toFixed(2)}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">All-time earnings</p>
                      </div>
                    </div>

                    {/* Contact + Joined */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 px-4 py-3.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/10 shrink-0">
                          <Phone className="h-4 w-4 text-sky-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone</p>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{selectedDriver.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 px-4 py-3.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 shrink-0">
                          <Clock className="h-4 w-4 text-amber-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Joined</p>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{selectedDriver.joinedDaysAgo} days ago</p>
                        </div>
                      </div>
                    </div>

                    {/* Operational Profile */}
                    <div className="space-y-3 pt-2">
                      <h4 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Operational Profile</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-3 rounded-2xl border border-slate-150/40 bg-slate-50/80 px-4 py-3 dark:border-slate-850/45 dark:bg-[#03060f]/60 hover:border-slate-250 transition-colors">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 shrink-0 text-indigo-400">
                            <Car className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Transit Profile</p>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {(selectedDriver as any).isSharedCertified ? 'Shared Transit Certified' : 'Private Cab Operator'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-2xl border border-slate-150/40 bg-slate-50/80 px-4 py-3 dark:border-slate-850/45 dark:bg-[#03060f]/60 hover:border-slate-250 transition-colors">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 shrink-0 text-emerald-500">
                            <Clock className="h-4 w-4 animate-pulse" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Run Schedule</p>
                            <p className="text-xs font-bold text-slate-850 dark:text-slate-200">
                              {(selectedDriver as any).assignedSchedule || 'Standby / Private'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Recent trips */}
                  <div className="lg:col-span-2 p-7">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Rides</h3>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{selectedDriver.recentTrips.length} trips</span>
                    </div>
                    {selectedDriver.recentTrips.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200/80 dark:border-slate-800/50 py-10">
                        <MapPin className="h-7 w-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-xs text-slate-400">No recent rides</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {selectedDriver.recentTrips.map(trip => (
                          <div key={trip.id} className="rounded-2xl border border-slate-100/80 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/40 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">{trip.id}</p>
                                <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                                  <MapPin className="h-2.5 w-2.5" />{trip.distance}
                                </p>
                                <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                                  <Clock className="h-2.5 w-2.5" />{trip.date}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-sm font-bold text-slate-900 dark:text-white">${trip.amount.toFixed(2)}</p>
                                <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold mt-1', trip.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500')}>
                                  {trip.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ── Add Driver Modal ───────────────────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-[600px] bg-white dark:bg-[#06091a] border border-slate-200 dark:border-slate-800/60 rounded-3xl shadow-2xl overflow-hidden p-0">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 via-violet-500 to-emerald-400" />
          <DialogHeader className="px-8 pt-8 pb-5 border-b border-slate-100/60 dark:border-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400/20 to-violet-400/20 text-brand-500">
                <User className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">Register New Driver</DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Add a new driver to the operational roster.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleAddDriver} className="p-8 pt-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Full Name', placeholder: 'e.g. Chan Sophea', field: 'name', type: 'text' },
                { label: 'Phone', placeholder: '+855 12 345 678', field: 'phone', type: 'text' },
                { label: 'Vehicle Model', placeholder: 'e.g. Toyota Camry', field: 'vehicle', type: 'text' },
                { label: 'License Plate', placeholder: 'e.g. PP-5678-B', field: 'plate', type: 'text' },
              ].map(f => (
                <div key={f.field} className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{f.label}</label>
                  <Input
                    type={f.type}
                    placeholder={f.placeholder}
                    value={form[f.field as keyof typeof form]}
                    onChange={e => setForm(p => ({ ...p, [f.field]: e.target.value }))}
                    className="h-9 rounded-xl border-slate-200/80 bg-slate-50/80 text-xs dark:border-slate-800/80 dark:bg-slate-900/60"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Vehicle Class', field: 'type', options: [{ v: 'car', l: '🚗 Car' }, { v: 'tuktuk', l: '🛺 TukTuk' }] },
                { label: 'Status', field: 'status', options: [{ v: 'online', l: 'Available' }, { v: 'in-ride', l: 'In Ride' }, { v: 'offline', l: 'Offline' }] },
              ].map(f => (
                <div key={f.field} className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{f.label}</label>
                  <select
                    value={form[f.field as keyof typeof form]}
                    onChange={e => setForm(p => ({ ...p, [f.field]: e.target.value }))}
                    className="h-9 w-full rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 text-xs text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                  >
                    {f.options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                  </select>
                </div>
              ))}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Start Cash ($)</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={form.earnings}
                  onChange={e => setForm(p => ({ ...p, earnings: e.target.value }))}
                  className="h-9 rounded-xl border-slate-200/80 bg-slate-50/80 text-xs dark:border-slate-800/80 dark:bg-slate-900/60"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100/60 dark:border-slate-800/50 pt-5">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}
                className="h-10 rounded-xl px-4 text-xs font-bold">
                Cancel
              </Button>
              <Button type="submit" variant="default"
                className="h-10 rounded-xl px-5 text-xs font-bold">
                Register Driver
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
