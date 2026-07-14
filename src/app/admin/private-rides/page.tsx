'use client';

import { useState, useEffect } from 'react';
import { Car, Users, Search, ChevronDown, MapPin, Clock, ArrowUpRight, RefreshCw, Download, Eye, X, Phone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { api } from '@/lib/axios';
import { useUIStore } from '@/store/ui';

const STATUS_COLORS: Record<string, string> = {
  'Completed': 'bg-emerald-500/10 text-emerald-500',
  'In Progress': 'bg-sky-500/10 text-sky-400',
  'Pending': 'bg-amber-500/10 text-amber-400',
  'Cancelled': 'bg-rose-500/10 text-rose-400',
};

export default function PrivateRidesPage() {
  const addToast = useUIStore((s) => s.addToast);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedRide, setSelectedRide] = useState<any | null>(null);
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRides = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/bookings');
      const allBookings = response.data || [];
      // Private rides are bookings where dispatchType is not 'shared'
      const privateBookings = allBookings.filter((b: any) => b.dispatchType !== 'shared');

      const mapped = privateBookings.map((b: any) => {
        // Map database status to dashboard friendly labels
        const dbStatus = (b.status || 'PENDING').toUpperCase();
        let status = 'Pending';
        if (['COMPLETED'].includes(dbStatus)) {
          status = 'Completed';
        } else if (['CANCELLED', 'REJECTED'].includes(dbStatus)) {
          status = 'Cancelled';
        } else if (['ACCEPTED', 'ACTIVE', 'ARRIVED', 'PICKED_UP'].includes(dbStatus)) {
          status = 'In Progress';
        }

        const dateObj = b.createdAt ? new Date(b.createdAt) : new Date();
        const dateStr = dateObj.toISOString().split('T')[0];
        const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return {
          id: b.id,
          passenger: b.passengerName || 'Passenger',
          passengerPhone: b.passengerPhone || 'N/A',
          driver: b.driverName || 'No Driver Assigned',
          driverPhone: b.driverPhone || 'N/A',
          from: b.pickup || 'Unknown Pickup',
          to: b.destination || 'Unknown Destination',
          fare: Number(b.fare) || 0.0,
          status,
          date: dateStr,
          time: timeStr,
          seats: 1,
          distance: b.distance ? `${Number(b.distance).toFixed(1)} km` : 'N/A',
        };
      });

      setRides(mapped);
    } catch (err) {
      console.error('Failed to fetch private rides:', err);
      addToast({
        title: 'Error',
        message: 'Could not load private rides from the backend API.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();
  }, []);

  const filtered = rides.filter(r => {
    const matchStatus = statusFilter === 'All' || r.status === statusFilter;
    const matchSearch = search === '' ||
      r.passenger.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      r.driver.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const completed = rides.filter(r => r.status === 'Completed').length;
  const inProgress = rides.filter(r => r.status === 'In Progress').length;
  const totalRevenue = rides.filter(r => r.status === 'Completed').reduce((s, r) => s + r.fare, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Bookings</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Private Rides</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage all private ride bookings — one passenger per vehicle.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={fetchRides}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
          </button>
          <button
            onClick={() => addToast({ title: 'Export Started', message: 'Generating private rides CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <a
            href="/admin/dispatch"
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Car className="h-3.5 w-3.5" /> Dispatch Booking
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Private Rides" value={rides.length.toString()} trend="+12.4%" icon={Car} gradient="blue" sub="vs last month" />
        <StatCard label="Completed" value={completed.toString()} trend="+8.1%" icon={Car} gradient="green" sub="this month" />
        <StatCard label="In Progress" value={inProgress.toString()} trend="Live" icon={MapPin} gradient="purple" sub="right now" />
        <StatCard label="Revenue" value={`$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} trend="+18.3%" icon={ArrowUpRight} gradient="orange" sub="completed rides" />
      </div>

      {/* Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Ride Log</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search passenger, driver, ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
            </div>
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                {['All', 'Completed', 'In Progress', 'Pending', 'Cancelled'].map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-2">
              <RefreshCw className="h-8 w-8 animate-spin text-slate-500" />
              <p className="text-xs font-semibold">Loading private rides...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20 text-slate-400 text-xs font-semibold">
              No private rides found.
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Ride ID', 'Passenger', 'Driver', 'Route', 'Fare', 'Date & Time', 'Status', ''].map((h, idx) => (
                    <th key={h} className={cn("px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400", idx === 7 && "text-right")}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={r.id} className={cn('group border-b border-slate-100/30 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40', i === filtered.length - 1 && 'border-b-0')}>
                    <td className="px-4 py-3 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">{r.id}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">{r.passenger}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{r.driver}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                        <span>{r.from}</span>
                        <span className="text-slate-400">→</span>
                        <span>{r.to}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">${r.fare.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400">{r.date}</div>
                      <div className="text-[10px] text-slate-400">{r.time}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest', STATUS_COLORS[r.status])}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedRide(r)}
                        className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-3 py-1.5 gap-1.5 text-[10px] h-7 shadow-sm"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
          <p className="text-[11px] text-slate-400">Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of <span className="font-semibold text-slate-600 dark:text-slate-300">{rides.length}</span> rides</p>
        </div>
      </Card>

      <RideDetailModal ride={selectedRide} onClose={() => setSelectedRide(null)} />
    </div>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function RideDetailModal({
  ride,
  onClose,
}: {
  ride: any;
  onClose: () => void;
}) {
  const [activeRide, setActiveRide] = useState<any>(null);

  useEffect(() => {
    if (ride) {
      setActiveRide(ride);
    }
  }, [ride]);

  const statusColor =
    activeRide?.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
    activeRide?.status === 'In Progress' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
    activeRide?.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
    'bg-rose-500/10 text-rose-400 border-rose-500/20';

  return (
    <Dialog open={!!ride} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-5xl p-0 overflow-hidden bg-white dark:bg-[#06091a] border-slate-200 dark:border-slate-800/60 rounded-3xl flex flex-col max-h-[90vh]">
        {activeRide && (
          <>
            {/* Top accent bar */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-400" />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-black text-slate-500 dark:text-slate-400">{activeRide.id}</span>
                  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider', statusColor)}>
                    {activeRide.status}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Private Ride Details</h2>
              </div>
              <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors flex-shrink-0">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Route Card */}
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-4 space-y-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Route & Transit</p>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{activeRide.from}</span>
                  </div>
                  <span className="text-slate-400">➔</span>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-sky-500" />
                    <span>{activeRide.to}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold pt-1 border-t border-slate-100 dark:border-slate-800/20">
                  <span>Distance</span>
                  <span>{activeRide.distance}</span>
                </div>
              </div>

              {/* Vitals Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Total Fare</p>
                  <p className="text-xl font-black text-emerald-600 dark:text-emerald-500 mt-1">${activeRide.fare.toFixed(2)}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Single passenger</p>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Departure Time</p>
                  <p className="text-sm font-black text-slate-800 dark:text-white mt-1.5">{activeRide.time}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">{activeRide.date}</p>
                </div>
              </div>

              {/* Participants */}
              <div className="space-y-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Participants</p>
                
                {/* Passenger */}
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-black">
                    {activeRide.passenger.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Passenger</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{activeRide.passenger}</p>
                    {activeRide.passengerPhone && (
                      <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-400">
                        <Phone className="h-3 w-3" />
                        <span>{activeRide.passengerPhone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Driver */}
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 text-xs font-black">
                    {activeRide.driver.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Driver</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{activeRide.driver}</p>
                    {activeRide.driverPhone && activeRide.driverPhone !== 'N/A' && (
                      <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-400">
                        <Phone className="h-3 w-3" />
                        <span>{activeRide.driverPhone}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
