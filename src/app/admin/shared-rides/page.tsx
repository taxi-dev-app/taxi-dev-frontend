'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Users, Search, ChevronDown, MapPin, ArrowUpRight, RefreshCw, Download, Eye, X,
  ScrollText, Plus, Clock, Navigation, Edit, CheckCircle, CheckCircle2, Compass, Milestone, Info,
  Calendar, CalendarDays, List, Radio, ChevronLeft, ChevronRight, Bell,
  Grid, Armchair, User, Phone, DollarSign, Check, ShieldAlert, Sparkles,
  Ban, AlertTriangle, TrendingUp, UserCheck, XCircle, Star,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';
import {
  Schedule,
  Route,
  PassengerManifestItem,
  getSchedules,
  saveSchedules,
  getRoutes,
} from '../terminals/mock-db';


const STATUS_COLORS_RIDE: Record<string, string> = {
  'Completed': 'bg-emerald-500/10 text-emerald-500',
  'In Progress': 'bg-sky-500/10 text-sky-400',
  'Pending': 'bg-amber-500/10 text-amber-400',
  'Cancelled': 'bg-rose-500/10 text-rose-400',
};

// ─── PAGE TABS ───────────────────────────────────────────────────────
type MainTab = 'bookings' | 'routes' | 'schedules' | 'seats' | 'passengers';

// ============================================================
// MAIN PAGE CONTENT COMPONENT
// ============================================================
function SharedRidesContent() {
  const addToast = useUIStore((s) => s.addToast);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as MainTab;
  const [activeTab, setActiveTab] = useState<MainTab>('bookings');

  useEffect(() => {
    if (tabParam && ['bookings', 'routes', 'schedules', 'seats', 'passengers'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (tabId: MainTab) => {
    setActiveTab(tabId);
    router.replace(`/admin/shared-rides?tab=${tabId}`);
  };

  const tabs: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'bookings', label: 'Bookings', icon: <Users className="h-4 w-4" /> },
    { id: 'routes', label: 'Route List', icon: <ScrollText className="h-4 w-4" /> },
    { id: 'schedules', label: 'Schedule List', icon: <Clock className="h-4 w-4" /> },
    { id: 'seats', label: 'Seat Layout', icon: <Armchair className="h-4 w-4" /> },
    { id: 'passengers', label: 'Passengers', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Bookings</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Shared Rides</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage shared-seat bookings — multiple passengers, one route.</p>
          <EcosystemSupport
            passenger="Inter-city Commuting (allows passengers to join a cost-sharing van pool with seat selections instead of paying full private cab fares)."
            driver="Group Ride Transit (enables drivers to run high-occupancy shuttle routes with a single manifest and earn multiple seat commissions)."
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => addToast({ title: 'Data Synced', message: 'Shared rides directory refreshed.', type: 'info' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            onClick={() => addToast({ title: 'Export Started', message: 'Generating shared rides CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
                activeTab === tab.id
                  ? 'bg-[#76e026] text-slate-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300',
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'bookings' && <BookingsTab />}
      {activeTab === 'routes' && <RoutesTab />}
      {activeTab === 'schedules' && <SchedulesTab />}
      {activeTab === 'seats' && <SeatsTab />}
      {activeTab === 'passengers' && <PassengersTab />}
    </div>
  );
}

// ============================================================
// TAB 1: BOOKINGS
// ============================================================
function BookingsTab() {
  const addToast = useUIStore((s) => s.addToast);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedRide, setSelectedRide] = useState<any | null>(null);

  const fetchSharedBookings = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/bookings');
      const allBookings = response.data || [];
      // Filter for shared-seat bookings
      const sharedBookings = allBookings.filter((b: any) => b.dispatchType === 'shared');

      const mapped = sharedBookings.map((b: any) => {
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

        let seatNum = '1';
        if (b.noteToDriver && b.noteToDriver.includes('Seat:')) {
          const parts = b.noteToDriver.split('Seat:');
          if (parts[1]) {
            seatNum = parts[1].trim();
          }
        }

        return {
          id: b.id,
          passenger: b.passengerName || 'Passenger',
          passengerPhone: b.passengerPhone || 'N/A',
          driver: b.driverName || 'No Driver Assigned',
          driverPhone: b.driverPhone || 'N/A',
          from: b.pickup || 'Unknown Terminal',
          to: b.destination || 'Unknown Terminal',
          fare: Number(b.fare) || 0.0,
          status,
          date: dateStr,
          time: timeStr,
          seats: seatNum,
          totalSeats: 12,
          phone: b.passengerPhone || 'N/A',
          paymentStatus: status === 'Completed' || status === 'In Progress' ? 'Paid' : 'Unpaid'
        };
      });

      setBookings(mapped);
    } catch (err) {
      console.error('Failed to fetch shared bookings:', err);
      addToast({
        title: 'Error',
        message: 'Could not load shared bookings from the backend API.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSharedBookings();
  }, []);

  const filtered = bookings.filter(r => {
    const matchStatus = statusFilter === 'All' || r.status === statusFilter;
    const matchSearch = search === '' ||
      r.passenger.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const completed = bookings.filter(r => r.status === 'Completed').length;
  const inProgress = bookings.filter(r => r.status === 'In Progress').length;
  const totalRevenue = bookings.filter(r => r.status === 'Completed').reduce((sum, r) => sum + r.fare, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Shared Rides" value={bookings.length.toString()} trend="+9.7%" icon={Users} gradient="blue" sub="vs last month" />
        <StatCard label="Completed" value={completed.toString()} trend="+5.2%" icon={Users} gradient="green" sub="this month" />
        <StatCard label="In Progress" value={inProgress.toString()} trend="Live" icon={MapPin} gradient="purple" sub="right now" />
        <StatCard label="Revenue" value={`$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} trend="+11.4%" icon={ArrowUpRight} gradient="orange" sub="completed rides" />
      </div>

      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Shared Ride Log</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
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
              <p className="text-xs font-semibold">Loading shared bookings...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20 text-slate-400 text-xs font-semibold">
              No shared bookings found.
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Ride ID', 'Passenger', 'Driver', 'Route', 'Seats', 'Fare', 'Date & Time', 'Status', ''].map((h, idx) => (
                    <th key={h} className={cn("px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400", idx === 8 && "text-right")}>{h}</th>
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
                        <span>{r.from}</span><span className="text-slate-400">→</span><span>{r.to}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{r.seats}/{r.totalSeats}</td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">${r.fare.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-slate-500">{r.date}</div>
                      <div className="text-[10px] text-slate-400">{r.time}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest', STATUS_COLORS_RIDE[r.status])}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedRide(r)}
                        className="inline-flex items-center justify-center border border-slate-200 bg-white hover:bg-slate-50 text-slate-750 font-semibold transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 font-bold rounded-lg px-3 py-1.5 gap-1.5 text-[10px] h-7"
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
          <p className="text-[11px] text-slate-400">Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of <span className="font-semibold text-slate-600 dark:text-slate-300">{bookings.length}</span> rides</p>
        </div>
      </Card>

      <RideDetailModal ride={selectedRide} onClose={() => setSelectedRide(null)} />
    </div>
  );
}

// ─── Ride Detail Modal ────────────────────────────────────────────────
function RideDetailModal({ ride, onClose }: { ride: any; onClose: () => void }) {
  const [activeRide, setActiveRide] = useState<any>(null);

  useEffect(() => {
    if (ride) setActiveRide(ride);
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
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-400" />
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-black text-slate-500 dark:text-slate-400">{activeRide.id}</span>
                  <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider', statusColor)}>{activeRide.status}</span>
                </div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Shared Ride Details</h2>
              </div>
              <Button onClick={onClose} variant="ghost" size="icon-xs" className="text-slate-500 hover:text-slate-900 dark:hover:text-white flex-shrink-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-4 space-y-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Route & Transit</p>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-emerald-500" /><span>{activeRide.from}</span></div>
                  <span className="text-slate-400">➔</span>
                  <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-sky-500" /><span>{activeRide.to}</span></div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Fare / Seat</p>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-500 mt-1">${activeRide.fare.toFixed(2)}</p>
                  <p className="text-[8px] text-slate-400 mt-0.5 leading-none">Per passenger</p>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Booked Seats</p>
                  <p className="text-lg font-black text-slate-800 dark:text-white mt-1">Seat {activeRide.seats} / {activeRide.totalSeats}</p>
                  <p className="text-[8px] text-slate-400 mt-0.5 leading-none">Vehicle capacity</p>
                </div>
                <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Departure</p>
                  <p className="text-xs font-black text-slate-800 dark:text-white mt-1.5 leading-tight">{activeRide.time}</p>
                  <p className="text-[8px] text-slate-400 mt-0.5 leading-none">{activeRide.date}</p>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Participants</p>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-black">{activeRide.passenger.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Passenger</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{activeRide.passenger}</p>
                    {activeRide.phone && activeRide.phone !== 'N/A' && (
                      <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-400">
                        <Phone className="h-3 w-3" />
                        <span>{activeRide.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 text-xs font-black">{activeRide.driver.charAt(0)}</div>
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

// ============================================================
// TAB 2: ROUTES
// ============================================================
function RoutesTab() {
  const { addToast, openModal } = useUIStore((s) => ({
    addToast: s.addToast,
    openModal: s.openModal,
  }));
  const [routes, setRoutes] = useState<any[]>([]);
  const [routeViewTab, setRouteViewTab] = useState<'table' | 'visual'>('table');
  const [selectedVisualRouteId, setSelectedVisualRouteId] = useState<string>('');

  const fetchRoutes = async () => {
    try {
      const res = await api.get('/api/bookings/shared/routes');
      const formatted = res.data.map((r: any) => {
        const sortedWp = [...r.waypoints].sort((a: any, b: any) => a.stopOrder - b.stopOrder);
        const fromName = sortedWp[0]?.name || 'N/A';
        const toName = sortedWp[sortedWp.length - 1]?.name || 'N/A';
        
        return {
          id: r.id,
          from: fromName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          to: toName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          distanceKm: Number(r.distanceKm ?? 150),
          durationHours: Math.round(Number(r.distanceKm ?? 150) / 60 * 10) / 10,
          fixedFare: Number(r.fixedFare ?? 12.00),
          vipCharge: Number(r.vipCharge ?? 3.50),
          activeVans: r.sharedTrips?.filter((t: any) => t.status === 'active').length || 0,
          status: r.isActive ? 'Active' : 'Inactive',
          waypoints: r.waypoints || []
        };
      });
      setRoutes(formatted);
      if (formatted.length > 0 && !selectedVisualRouteId) {
        setSelectedVisualRouteId(formatted[0].id);
      }
    } catch (e) {
      console.error('Failed to load shared routes:', e);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  const selectedRoute = routes.find(r => r.id === selectedVisualRouteId) || routes[0] || null;

  const handleToggleStatus = (id: string) => {
    const updated = routes.map(r => {
      if (r.id === id) {
        const nextStatus = r.status === 'Active' ? 'Inactive' as const : 'Active' as const;
        addToast({ title: 'Route Status Updated', message: `Route is now ${nextStatus}`, type: 'success' });
        return { ...r, status: nextStatus };
      }
      return r;
    });
    setRoutes(updated);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Shared Ride Config</p>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Transit Route List</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Configure fixed pricing, distances, and run times for key transit corridors.</p>
        </div>
        <Button
          onClick={() => openModal('add-shared-route', { onSuccess: fetchRoutes, maxWidth: 'max-w-4xl' })}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Add Route
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Route Lines" value={routes.length.toString()} trend="Lines" icon={ScrollText} gradient="blue" sub="Active corridors" />
        <StatCard label="Avg. Fixed Fare" value={routes.length > 0 ? `$${(routes.reduce((s, r) => s + r.fixedFare, 0) / routes.length).toFixed(2)}` : '$0.00'} trend="Fixed" icon={ScrollText} gradient="green" sub="Per standard seat" />
        <StatCard label="Total Active Vans" value={routes.reduce((s, r) => s + r.activeVans, 0).toString()} trend="In Service" icon={Navigation} gradient="purple" sub="Across network" />
        <StatCard label="Highest VIP Surcharge" value={routes.length > 0 ? `$${Math.max(...routes.map(r => r.vipCharge)).toFixed(2)}` : '$0.00'} trend="Premium" icon={ScrollText} gradient="orange" sub="Extra charge per VIP seat" />
      </div>

      <div className="flex border-b border-slate-200/60 dark:border-slate-800 pb-3">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl">
          {[{ id: 'table' as const, label: 'Route Settings Table' }, { id: 'visual' as const, label: 'Checkpoint Waypoint Visualizer' }].map(t => (
            <button key={t.id} onClick={() => setRouteViewTab(t.id)}
              className={cn('rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all', routeViewTab === t.id ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-400')}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {routeViewTab === 'table' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in" padding="none">
          <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Transit Corridors</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Route ID', 'Transit Path', 'Distance', 'Est. Time', 'Fixed Fare', 'VIP Upgrade', 'Fleet Count', 'Status', 'Actions'].map((h, i) => (
                    <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400", i === 8 && 'text-right')}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {routes.map(r => (
                  <tr key={r.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                    <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{r.id}</td>
                    <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-500" /><span>{r.from}</span><span className="text-slate-400">➔</span><span>{r.to}</span></div>
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400">{r.distanceKm} km</td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-slate-400" />{r.durationHours} hrs</div>
                    </td>
                    <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">${r.fixedFare.toFixed(2)}</td>
                    <td className="px-5 py-3 text-xs font-bold text-violet-500">+${r.vipCharge.toFixed(2)}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">{r.activeVans} Vans active</td>
                    <td className="px-5 py-3 text-xs">
                      <button onClick={() => handleToggleStatus(r.id)}
                        className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border transition-all",
                          r.status === 'Active' ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" : "bg-rose-500/10 border-rose-500/35 text-rose-500")}>
                        {r.status}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Edit clicked', message: 'Simulated Route Edit.' })}>
                        <Edit className="h-3.5 w-3.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {routeViewTab === 'visual' && selectedRoute && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-emerald-500" /> Staging Waypoint Progression
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Select a highway corridor to inspect physical terminal staging coordinates.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-slate-400">Selected:</span>
              <select value={selectedVisualRouteId} onChange={(e) => setSelectedVisualRouteId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200">
                {routes.map(r => <option key={r.id} value={r.id}>{r.id} ({r.from} ➔ {r.to})</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-8 py-5">
            <div className="relative">
              <div className="absolute top-[18px] left-[20px] right-[20px] h-[3px] bg-gradient-to-r from-emerald-500 via-sky-400 to-emerald-500 dark:opacity-70" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative z-10">
                {selectedRoute.checkpoints?.map((cp: any) => (
                  <div key={cp.name} className="flex flex-col items-center text-center group">
                    <div className="h-10 w-10 rounded-full bg-white dark:bg-[#080f1d] border-2 border-emerald-500 dark:border-sky-400 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Milestone className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="mt-3">
                      <span className="text-[9px] font-black uppercase text-emerald-500 block">{cp.timeOffset}</span>
                      <h4 className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight mt-0.5">{cp.name}</h4>
                      <span className="text-[9px] font-mono text-slate-400 mt-1 block">{cp.distanceOffset} km from origin</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-8 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Info className="h-5 w-5 text-emerald-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">Corridor Highway Specifications</h4>
                  <p className="text-[10px] text-slate-400">Total Distance: <strong>{selectedRoute.distanceKm} km</strong> &middot; Estimated Travel Duration: <strong>{selectedRoute.durationHours} hours</strong></p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-semibold text-slate-500">
                <span>Base Fare Per Seat: <strong className="text-slate-900 dark:text-white">${selectedRoute.fixedFare.toFixed(2)}</strong></span>
                <span>VIP Premium: <strong className="text-violet-500">+${selectedRoute.vipCharge.toFixed(2)}</strong></span>
              </div>
            </div>
          </div>
        </Card>
      )}


    </div>
  );
}

// ============================================================
// TAB 3: SCHEDULES
// ============================================================
const SCHED_STATUS_COLORS: Record<string, string> = {
  'In Transit': 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  'Boarding': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  'Scheduled': 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'Completed': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  'Cancelled': 'bg-rose-500/10 text-rose-500 border-rose-500/20'
};

const MOCK_ACTIVITY_FEED = [
  { id: '1', time: '08:15 AM', type: 'boarding', message: 'Bun Seng boarded S-901', sub: 'Phnom Penh Hub ➔ Siem Reap (Seat 1 - VIP)', driver: 'Chan Dara' },
  { id: '2', time: '08:02 AM', type: 'departure', message: 'VIP Van (S-901) departed PP Terminal', sub: 'Status updated to In Transit', driver: 'Chan Dara' },
  { id: '3', time: '07:45 AM', type: 'checkin', message: 'Lim Heng checked in luggage', sub: 'Phnom Penh Hub ➔ Siem Reap (Seat 5)', driver: 'Chan Dara' },
  { id: '4', time: '07:30 AM', type: 'boarding', message: 'Pich Linda boarded S-905', sub: 'Kampot Station ➔ Phnom Penh (Seat 1 - VIP)', driver: 'Chanthy Ros' },
  { id: '5', time: '07:00 AM', type: 'system', message: 'Schedule S-903 changed to In Transit', sub: 'Driver Virak Heng reported on road near Kampong Thom', driver: 'Virak Heng' },
  { id: '6', time: '06:45 AM', type: 'ticketing', message: 'Ly Sovann booked seat 2 on S-902', sub: 'Transaction #TX-8841 confirmed', driver: 'Sophea Keo' },
];

function SchedulesTab() {
  const addToast = useUIStore((state) => state.addToast);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [schedViewTab, setSchedViewTab] = useState<'list' | 'calendar' | 'feed'>('list');
  const [plannerSearch, setPlannerSearch] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/shared-trips/live').catch(() =>
        api.get('/api/bookings/shared/schedules').catch(() => ({ data: [] }))
      );
      const data = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : []);
      const mapped: Schedule[] = data.map((t: any) => ({
        id: t.id,
        from: t.fromTerminal?.name || t.from || 'Unknown',
        to: t.toTerminal?.name || t.to || 'Unknown',
        date: t.departureDate ? t.departureDate.split('T')[0] : new Date().toISOString().split('T')[0],
        time: t.departureTime || (t.departureDate ? new Date(t.departureDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '08:00'),
        driver: t.driver?.name || t.driverName || 'Unassigned',
        vehicleClass: t.vehicleClass || t.vehicleType || 'Standard Van',
        status: t.status === 'ACTIVE' || t.status === 'IN_TRANSIT' ? 'In Transit' :
                t.status === 'BOARDING' ? 'Boarding' :
                t.status === 'COMPLETED' ? 'Completed' :
                t.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled',
        seatsTotal: Number(t.totalSeats) || 12,
        seatsBooked: Number(t.bookedSeats) || Number(t.tickets?.length) || 0,
        passengers: (t.tickets || []).map((ticket: any) => ({
          name: ticket.passengerName || ticket.passenger?.name || 'Passenger',
          seat: ticket.seatNumber || 1,
          type: ticket.seatType || 'Standard',
          fare: Number(ticket.fare) || 0,
          status: ticket.status || 'Confirmed',
        })),
      }));
      setSchedules(mapped);
    } catch (err) {
      console.error('Failed to load schedules:', err);
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  const getSelectedDayData = (dateStr: string) => {
    let activeDateStr = dateStr;
    if (!activeDateStr || isNaN(Date.parse(activeDateStr))) activeDateStr = '2026-06-10';
    const d = new Date(activeDateStr);
    const isoDate = d.toISOString().split('T')[0];
    const formattedDayLong = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const isToday = isoDate === '2026-06-10';
    const daySchedules = schedules.filter(s => s.date === isoDate);
    return { name: d.toLocaleDateString('en-US', { weekday: 'short' }), dateLong: formattedDayLong, dateStr: isoDate, isToday, schedules: daySchedules };
  };

  const selectedDayData = getSelectedDayData(selectedDate);
  const weeklySchedules: Schedule[] = selectedDayData.schedules;
  const weeklyTotalRuns = weeklySchedules.length;
  const weeklyCompletedRuns = weeklySchedules.filter(s => s.status === 'Completed').length;
  const weeklyActiveRuns = weeklySchedules.filter(s => s.status === 'In Transit' || s.status === 'Boarding').length;
  const weeklyTotalSeats = weeklySchedules.reduce((acc, curr) => acc + curr.seatsTotal, 0);
  const weeklyBookedSeats = weeklySchedules.reduce((acc, curr) => acc + curr.passengers.length, 0);
  const weeklySeatUtilization = weeklyTotalSeats > 0 ? ((weeklyBookedSeats / weeklyTotalSeats) * 100).toFixed(1) : '0';
  const selectedSchedule = schedules.find(s => s.id === selectedScheduleId) || null;

  const filterSchedule = (s: Schedule) => {
    const q = plannerSearch.toLowerCase();
    const matchesSearch = s.id.toLowerCase().includes(q) || s.driver.toLowerCase().includes(q) || s.from.toLowerCase().includes(q) || s.to.toLowerCase().includes(q);
    const matchesDest = destinationFilter === 'All' || s.to.toLowerCase() === destinationFilter.toLowerCase();
    return matchesSearch && matchesDest;
  };

  const renderPlannerCard = (s: Schedule) => {
    const isSelected = selectedScheduleId === s.id;
    const statusColor = s.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25' : s.status === 'In Transit' ? 'bg-sky-500/10 text-sky-400 border-sky-500/25' : s.status === 'Boarding' ? 'bg-amber-500/10 text-amber-500 border-amber-500/25' : 'bg-violet-500/10 text-violet-400 border-violet-500/25';
    const occupancyRate = s.seatsBooked / s.seatsTotal;
    const occupancyColor = occupancyRate >= 0.8 ? 'bg-emerald-500' : occupancyRate >= 0.5 ? 'bg-blue-500' : 'bg-slate-400';
    return (
      <div key={s.id} onClick={() => setSelectedScheduleId(isSelected ? null : s.id)}
        className={cn("p-2 rounded-xl border border-slate-150/60 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-700 transition-all select-none cursor-pointer flex flex-col justify-between hover:scale-[1.01] hover:shadow-sm", isSelected && "border-emerald-500 dark:border-emerald-500 bg-emerald-500/[0.03]")}>
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="font-mono text-[9px] font-black text-slate-400">{s.id}</span>
          <span className={cn('text-[7px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full border', statusColor)}>{s.status}</span>
        </div>
        <p className="text-[10px] font-extrabold text-slate-800 dark:text-white leading-tight">{s.from.substring(0, 2)} ➔ {s.to.substring(0, 2)}</p>
        <p className="text-[8px] text-slate-400 truncate mt-0.5">{s.driver}</p>
        <div className="mt-2 flex items-center justify-between text-[8px] text-slate-400 font-semibold gap-1.5">
          <div className="flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{s.time}</div>
          <div className="flex items-center gap-1">
            <div className="w-8 bg-slate-200 dark:bg-slate-800 h-1 rounded-full overflow-hidden"><div className={cn("h-full rounded-full", occupancyColor)} style={{ width: `${(s.seatsBooked / s.seatsTotal) * 100}%` }} /></div>
            <span>{s.seatsBooked}/{s.seatsTotal}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderScheduleInspector = (s: Schedule) => {
    const statusColor = s.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : s.status === 'In Transit' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' : s.status === 'Boarding' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-violet-500/10 text-violet-400 border-violet-500/20';
    const occupancyRate = (s.seatsBooked / s.seatsTotal) * 100;
    return (
      <div className="flex flex-col rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-white/95 dark:bg-[#060d1a]/95 backdrop-blur-2xl shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-black text-slate-900 dark:text-white">{s.id}</span>
              <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-bold uppercase', statusColor)}>{s.status}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Date: {s.date} · Departure {s.time}</p>
          </div>
          <button onClick={() => setSelectedScheduleId(null)} className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
        </div>
        <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 bg-slate-50/40 dark:bg-slate-900/10 space-y-2">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Route & Hubs</p>
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
            <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-emerald-500" /><span>{s.from}</span></div>
            <span className="text-slate-400">➔</span>
            <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-sky-500" /><span>{s.to}</span></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3"><p className="text-[9px] font-bold uppercase text-slate-400">Vehicle Type</p><p className="text-xs font-black text-slate-800 dark:text-white mt-0.5 truncate">{s.vehicleClass}</p></div>
          <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3"><p className="text-[9px] font-bold uppercase text-slate-400">Assigned Driver</p><p className="text-xs font-black text-slate-800 dark:text-white mt-0.5 truncate">{s.driver}</p></div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-slate-400"><span>Seat Occupancy</span><span className="text-slate-800 dark:text-white font-bold">{s.seatsBooked} / {s.seatsTotal} ({occupancyRate.toFixed(0)}%)</span></div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className={cn("h-full rounded-full transition-all", occupancyRate >= 80 ? "bg-emerald-500" : occupancyRate >= 50 ? "bg-blue-500" : "bg-amber-500")} style={{ width: `${occupancyRate}%` }} /></div>
        </div>
        <div className="pt-2 space-y-2">
          <button type="button" onClick={() => addToast({ title: 'Ping Sent', message: `Driver ${s.driver} notified via RTN driver console app.`, type: 'success' })}
            className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 w-full flex py-2.5 rounded-xl text-xs gap-1.5">
            <Bell className="h-4 w-4" /> Notify Driver
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Shared Ride Management</p>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Active Schedule Runs</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Dispatch schedules, track active driver assignments, and inspect seat bookings.</p>
        </div>
        <Button onClick={() => addToast({ title: 'Simulated Action', message: 'Create Schedule modal is under construction.' })}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5">
          <Plus className="h-4 w-4" /> Create Schedule
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today's Runs" value={schedules.length.toString()} trend="Runs" icon={Calendar} gradient="blue" sub="June 10, 2026" />
        <StatCard label="Active Boarding" value={schedules.filter(s => s.status === 'Boarding').length.toString()} trend="Live" icon={Clock} gradient="green" sub="Passengers boarding" />
        <StatCard label="Total Booked Seats" value={schedules.reduce((s, c) => s + c.seatsBooked, 0).toString()} trend="Bookings" icon={Users} gradient="purple" sub="Across all runs" />
        <StatCard label="Avg. Seat Utilization" value="73.3%" trend="Fill rate" icon={Grid} gradient="orange" sub="Optimal target > 80%" />
      </div>

      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80 pb-3">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl">
          {[{ id: 'list' as const, icon: <List className="h-4 w-4" />, label: 'Run List View' }, { id: 'calendar' as const, icon: <CalendarDays className="h-4 w-4" />, label: 'Single-Day Card View' }, { id: 'feed' as const, icon: <Radio className="h-4 w-4" />, label: 'Activity Feed' }].map(t => (
            <button key={t.id} onClick={() => setSchedViewTab(t.id)}
              className={cn('rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all', schedViewTab === t.id ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-400')}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {schedViewTab === 'list' && (
        <div className="grid gap-5 xl:grid-cols-12 items-start animate-fade-in">
          <div className={cn("transition-all duration-300", selectedScheduleId ? "xl:col-span-8" : "xl:col-span-12")}>
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
          <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Scheduled Shared Rides</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  {['Schedule ID', 'Transit Path', 'Departure Time', 'Vehicle Type', 'Driver Assigned', 'Seats booked', 'Run Status', 'Interactions'].map((h, i) => (
                    <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400", i === 7 && 'text-right')}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedules.map(s => (
                  <tr key={s.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                    <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{s.id}</td>
                    <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-500" /><span>{s.from}</span><span className="text-slate-400">➔</span><span>{s.to}</span></div>
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-400"><div className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-slate-400" />{s.time}</div></td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{s.vehicleClass}</td>
                    <td className="px-5 py-3 text-xs text-slate-800 dark:text-slate-200 font-semibold">{s.driver}</td>
                    <td className="px-5 py-3">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{s.seatsBooked} / {s.seatsTotal}</span>
                      <div className="w-24 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(s.seatsBooked / s.seatsTotal) * 100}%` }} /></div>
                    </td>
                    <td className="px-5 py-3 text-xs">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${SCHED_STATUS_COLORS[s.status]}`}>{s.status}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => setSelectedScheduleId(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 font-bold py-1.5 px-2.5 text-[10px] transition-all">
                        <Eye className="h-3 w-3" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            </Card>
          </div>

          {selectedScheduleId && schedules.find(s => s.id === selectedScheduleId) && (
            <div className="xl:col-span-4 h-full animate-fadeIn">
              {renderScheduleInspector(schedules.find(s => s.id === selectedScheduleId)!)}
            </div>
          )}
        </div>
      )}

      {schedViewTab === 'calendar' && (
        <div className="space-y-5 animate-fade-in">
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4 bg-slate-50/50 dark:bg-[#040813]/30 border border-slate-200/50 dark:border-slate-800/60 rounded-2xl p-4">
            <div className="space-y-1"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Day Schedule Count</p><div className="flex items-baseline gap-2"><span className="text-xl font-black text-slate-900 dark:text-white">{weeklyTotalRuns} Runs</span><span className="text-[9px] font-bold text-emerald-500">Selected Day</span></div></div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Completed Runs</p><div className="flex items-baseline gap-2"><span className="text-xl font-black text-slate-900 dark:text-white">{weeklyCompletedRuns}</span><span className="text-[9px] font-bold text-blue-400">completed</span></div></div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Active Operations</p><div className="flex items-baseline gap-2"><span className="text-xl font-black text-slate-900 dark:text-white">{weeklyActiveRuns} Live</span><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse mt-1.5" /></div></div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Day Seat Utilization</p><div className="flex items-baseline gap-2"><span className="text-xl font-black text-slate-900 dark:text-white">{weeklySeatUtilization}%</span><span className="text-[9px] font-bold text-amber-500">Selected day avg</span></div></div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white/40 dark:bg-transparent backdrop-blur-md rounded-2xl border border-slate-100 dark:border-slate-900/40 p-1">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search by ID, driver, destination..." value={plannerSearch} onChange={(e) => setPlannerSearch(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200/80 bg-slate-50 pl-9 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200" />
              </div>
              <div className="relative">
                <select value={destinationFilter} onChange={(e) => setDestinationFilter(e.target.value)}
                  className="h-9 w-full sm:w-44 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-8 text-xs font-semibold text-slate-600 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
                  <option value="All">All Hub Destinations</option>
                  <option value="Siem Reap">Siem Reap</option>
                  <option value="Kampot">Kampot</option>
                  <option value="Battambang">Battambang</option>
                  <option value="Sihanoukville">Sihanoukville</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
              <div className="relative flex items-center">
                <Calendar className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); addToast({ title: 'Date Selected', message: `Calendar updated to ${e.target.value}`, type: 'success' }); }}
                  className="h-9 w-full sm:w-40 rounded-xl border border-slate-200/80 bg-slate-50 pl-9 pr-3 text-xs font-semibold text-slate-600 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 cursor-pointer" />
              </div>
            </div>
            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-2">{selectedDayData.dateLong}</span>
              <button type="button" onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate() - 1); setSelectedDate(c.toISOString().split('T')[0]); }} className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => { const c = new Date(selectedDate); c.setDate(c.getDate() + 1); setSelectedDate(c.toISOString().split('T')[0]); }} className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-12 items-start">
            <div className={cn("transition-all duration-300", selectedSchedule ? "xl:col-span-8" : "xl:col-span-12")}>
              <Card className={cn("border-slate-200/60 dark:border-slate-800/40 bg-white/70 dark:bg-[#050b18]/80 min-h-[400px] flex flex-col p-5 transition-all duration-200", selectedDayData.isToday && "ring-1 ring-slate-200 dark:ring-slate-800 bg-emerald-500/[0.02] dark:bg-emerald-500/[0.01] border-transparent")} padding="none">
                <div className="border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 leading-none">{selectedDayData.name} · Selected Day</p>
                    <h3 className="text-sm font-black text-slate-800 dark:text-white mt-1 leading-none">{selectedDayData.dateLong}</h3>
                  </div>
                  {selectedDayData.isToday && <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[7px] font-bold text-emerald-500 animate-pulse">TODAY</span>}
                </div>
                <div className="flex-1 space-y-4 overflow-y-auto max-h-[500px] scrollbar-none">
                  {weeklySchedules.filter(filterSchedule).length === 0 ? (
                    <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-[10px] text-slate-400 italic text-center px-4 py-8 space-y-2">
                      <Calendar className="h-8 w-8 text-slate-400" /><span>No active runs scheduled for this day</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1.5 border-l-2 border-emerald-500">Morning AM</p>
                        {weeklySchedules.filter(filterSchedule).filter(s => s.time.includes('AM')).length === 0 ? <div className="text-[9px] text-slate-400 italic pl-1.5">No morning runs</div> : <div className="space-y-2">{weeklySchedules.filter(filterSchedule).filter(s => s.time.includes('AM')).map(s => renderPlannerCard(s))}</div>}
                      </div>
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1.5 border-l-2 border-violet-500">Afternoon PM</p>
                        {weeklySchedules.filter(filterSchedule).filter(s => s.time.includes('PM')).length === 0 ? <div className="text-[9px] text-slate-400 italic pl-1.5">No afternoon runs</div> : <div className="space-y-2">{weeklySchedules.filter(filterSchedule).filter(s => s.time.includes('PM')).map(s => renderPlannerCard(s))}</div>}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
            {selectedSchedule && (
              <div className="xl:col-span-4 h-full">{renderScheduleInspector(selectedSchedule)}</div>
            )}
          </div>
        </div>
      )}

      {schedViewTab === 'feed' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in">
          <CardHeader className="border-b border-slate-100/60 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Radio className="h-4 w-4 text-emerald-500 animate-pulse" /> Live Operational Activity Stream
            </CardTitle>
            <CardDescription className="text-[10px]">Real-time boarding actions, dispatch changes, and customer bookings logged across terminal nodes.</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800/60">
              {MOCK_ACTIVITY_FEED.map((feed) => {
                const bulletColor = feed.type === 'boarding' ? 'bg-amber-500' : feed.type === 'departure' ? 'bg-sky-500' : feed.type === 'checkin' ? 'bg-blue-500' : feed.type === 'ticketing' ? 'bg-emerald-500' : 'bg-slate-400';
                return (
                  <div key={feed.id} className="relative group">
                    <div className={cn("absolute -left-[22px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#06091a] flex items-center justify-center", bulletColor)} />
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 bg-slate-50/50 dark:bg-slate-900/20 p-3 rounded-xl border border-slate-100/40 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 transition-all">
                      <div>
                        <p className="text-xs font-extrabold text-slate-800 dark:text-white">{feed.message}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{feed.sub}</p>
                        <span className="text-[9px] text-emerald-500 font-bold block mt-1">Driver Assigned: {feed.driver}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 self-end sm:self-start">{feed.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}


    </div>
  );
}

// ============================================================
// TAB 4: SEAT LAYOUT (wrapped in Suspense internally)
// ============================================================
interface SeatPassenger { name: string; phone: string; paid: boolean; ticketPrice: number; }
interface SeatData { id: number; label: string; status: 'available' | 'booked' | 'disabled'; isVip: boolean; passenger?: SeatPassenger; }
interface ScheduleDataSeat { id: string; from: string; to: string; time: string; date: string; vehicleClass: string; driver: string; baseFare: number; vipSurcharge: number; seats: SeatData[]; }

function SeatsTab() {
  const addToast = useUIStore((state) => state.addToast);
  const [selectedScheduleId, setSelectedScheduleId] = useState('S-901');
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedSeat, setSelectedSeat] = useState<SeatData | null>(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<boolean>(true);

  useEffect(() => {
    const list = getSchedules();
    setSchedules(list);
    setRoutes(getRoutes());
    if (list.length > 0) {
      setSelectedScheduleId(list[0].id);
    }
  }, []);

  const mapScheduleToSeatData = (s: Schedule): ScheduleDataSeat => {
    const seats: SeatData[] = [];
    for (let i = 1; i <= s.seatsTotal; i++) {
      const passenger = s.passengers.find(p => p.seatNumber === i);
      let status: 'available' | 'booked' | 'disabled' = 'available';
      let seatPassenger: SeatPassenger | undefined = undefined;
      
      if (passenger) {
        if (passenger.passengerName === 'OFF-SERVICE') {
          status = 'disabled';
        } else {
          status = 'booked';
          seatPassenger = {
            name: passenger.passengerName,
            phone: passenger.phone,
            paid: passenger.paymentStatus === 'Paid',
            ticketPrice: passenger.ticketPrice
          };
        }
      }
      
      seats.push({
        id: i,
        label: i === 1 ? 'Seat 1 (VIP)' : `Seat ${i}`,
        status,
        isVip: i === 1,
        passenger: seatPassenger
      });
    }
    
    const route = routes.find(r => r.id === s.routeId);
    const baseFare = route?.fixedFare || 15.00;
    const vipSurcharge = route?.vipCharge || 5.00;
    
    return {
      id: s.id,
      from: s.from,
      to: s.to,
      time: s.time,
      date: s.date,
      vehicleClass: s.vehicleClass,
      driver: s.driver,
      baseFare,
      vipSurcharge,
      seats
    };
  };

  const currentSchedule = schedules.find(s => s.id === selectedScheduleId) 
    ? mapScheduleToSeatData(schedules.find(s => s.id === selectedScheduleId)!) 
    : (schedules[0] ? mapScheduleToSeatData(schedules[0]) : null);

  const handleSeatClick = (seat: SeatData) => {
    setSelectedSeat(seat);
    if (seat.status === 'booked' && seat.passenger) {
      setPassengerName(seat.passenger.name);
      setPassengerPhone(seat.passenger.phone);
      setPaymentStatus(seat.passenger.paid);
    } else {
      setPassengerName(''); setPassengerPhone(''); setPaymentStatus(true);
    }
  };

  const calculatePrice = (seat: SeatData) => {
    if (!currentSchedule) return 0;
    return currentSchedule.baseFare + (seat.isVip ? currentSchedule.vipSurcharge : 0);
  };

  const handleBookSeat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeat || !selectedScheduleId || !currentSchedule) return;
    if (!passengerName.trim() || !passengerPhone.trim()) { addToast({ title: 'Validation Error', message: 'Please fill out all fields.', type: 'error' }); return; }
    const price = calculatePrice(selectedSeat);
    
    const newPassenger: PassengerManifestItem = {
      seatNumber: selectedSeat.id,
      passengerName,
      phone: passengerPhone,
      paymentStatus: paymentStatus ? 'Paid' : 'Unpaid',
      boardingStatus: 'Waiting',
      ticketPrice: price
    };
    
    const updatedSchedules = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        const updatedPassengers = [...s.passengers.filter(p => p.seatNumber !== selectedSeat.id), newPassenger];
        return {
          ...s,
          passengers: updatedPassengers,
          seatsBooked: updatedPassengers.filter(p => p.passengerName !== 'OFF-SERVICE').length
        };
      }
      return s;
    });
    
    setSchedules(updatedSchedules);
    saveSchedules(updatedSchedules);
    
    const updatedSeat: SeatData = {
      ...selectedSeat,
      status: 'booked',
      passenger: {
        name: passengerName,
        phone: passengerPhone,
        paid: paymentStatus,
        ticketPrice: price
      }
    };
    setSelectedSeat(updatedSeat);
    addToast({ title: 'Booking Confirmed', message: `Seat ${selectedSeat.id} successfully reserved for ${passengerName}`, type: 'success' });
  };

  const handleCancelBooking = () => {
    if (!selectedSeat || !selectedScheduleId) return;
    const updatedSchedules = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        const updatedPassengers = s.passengers.filter(p => p.seatNumber !== selectedSeat.id);
        return {
          ...s,
          passengers: updatedPassengers,
          seatsBooked: updatedPassengers.filter(p => p.passengerName !== 'OFF-SERVICE').length
        };
      }
      return s;
    });
    
    setSchedules(updatedSchedules);
    saveSchedules(updatedSchedules);
    
    const updatedSeat: SeatData = {
      ...selectedSeat,
      status: 'available',
      passenger: undefined
    };
    setSelectedSeat(updatedSeat);
    addToast({ title: 'Booking Cancelled', message: `Booking for Seat ${selectedSeat.id} has been released.`, type: 'success' });
  };

  const handleTogglePayment = () => {
    if (!selectedSeat || !selectedSeat.passenger || !selectedScheduleId) return;
    const next = !selectedSeat.passenger.paid;
    
    const updatedSchedules = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        const updatedPassengers = s.passengers.map(p => {
          if (p.seatNumber === selectedSeat.id) {
            return { ...p, paymentStatus: next ? 'Paid' as const : 'Unpaid' as const };
          }
          return p;
        });
        return { ...s, passengers: updatedPassengers };
      }
      return s;
    });
    
    setSchedules(updatedSchedules);
    saveSchedules(updatedSchedules);
    
    const updatedSeat: SeatData = {
      ...selectedSeat,
      passenger: {
        ...selectedSeat.passenger,
        paid: next
      }
    };
    setSelectedSeat(updatedSeat);
    addToast({ title: 'Payment Status Updated', message: `Payment status for Seat ${selectedSeat.id} is now ${next ? 'Paid' : 'Unpaid'}.`, type: 'success' });
  };

  const handleToggleSeatService = (status: 'available' | 'disabled') => {
    if (!selectedSeat || !selectedScheduleId) return;
    
    const updatedSchedules = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        let updatedPassengers = s.passengers.filter(p => p.seatNumber !== selectedSeat.id);
        if (status === 'disabled') {
          updatedPassengers.push({
            seatNumber: selectedSeat.id,
            passengerName: 'OFF-SERVICE',
            phone: 'N/A',
            paymentStatus: 'Unpaid',
            boardingStatus: 'No Show',
            ticketPrice: 0
          });
        }
        return {
          ...s,
          passengers: updatedPassengers,
          seatsBooked: updatedPassengers.filter(p => p.passengerName !== 'OFF-SERVICE').length
        };
      }
      return s;
    });
    
    setSchedules(updatedSchedules);
    saveSchedules(updatedSchedules);
    
    const updatedSeat: SeatData = {
      ...selectedSeat,
      status,
      passenger: undefined
    };
    setSelectedSeat(updatedSeat);
    addToast({ title: 'Seat Configuration Updated', message: `Seat ${selectedSeat.id} is now ${status === 'disabled' ? 'Off-Service' : 'In-Service'}.`, type: 'success' });
  };

  if (!currentSchedule) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <RefreshCw className="h-6 w-6 text-emerald-500 animate-spin" />
      </div>
    );
  }

  const totalSeats = currentSchedule.seats.length;
  const bookedSeatsCount = currentSchedule.seats.filter(s => s.status === 'booked').length;
  const disabledSeatsCount = currentSchedule.seats.filter(s => s.status === 'disabled').length;
  const activeSeatsCount = totalSeats - disabledSeatsCount;
  const occupancyRate = activeSeatsCount > 0 ? (bookedSeatsCount / activeSeatsCount) * 100 : 0;
  const revenueBooked = currentSchedule.seats.reduce((sum, s) => s.status === 'booked' && s.passenger ? sum + s.passenger.ticketPrice : sum, 0);
  const pendingRevenue = currentSchedule.seats.reduce((sum, s) => s.status === 'booked' && s.passenger && !s.passenger.paid ? sum + s.passenger.ticketPrice : sum, 0);

  function renderSeatButton(seat: SeatData) {
    if (!seat) return null;
    const isBooked = seat.status === 'booked';
    const isDisabled = seat.status === 'disabled';
    const isVip = seat.isVip;
    let buttonColor = "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20";
    if (isBooked) buttonColor = "bg-sky-500/10 border-sky-500/45 text-sky-500 hover:bg-sky-500/20";
    else if (isDisabled) buttonColor = "bg-slate-100 border-slate-300 text-slate-400 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-600";
    else if (isVip) buttonColor = "bg-violet-500/10 border-violet-500/45 text-violet-500 hover:bg-violet-500/20";
    const isSelected = selectedSeat?.id === seat.id;
    return (
      <div className="flex flex-col items-center" key={seat.id}>
        <button onClick={() => handleSeatClick(seat)}
          className={cn("h-14 w-14 rounded-xl border-2 flex flex-col items-center justify-center transition-all relative", buttonColor, isSelected && "ring-1 ring-slate-200 dark:ring-slate-800 dark:ring-offset-slate-900 ring-offset-2 scale-105")}>
          <Armchair className="h-5 w-5" />
          <span className="text-[10px] font-black mt-0.5">{seat.id}</span>
          {isVip && <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-violet-500 text-[8px] font-black text-white shadow-md">V</span>}
        </button>
        <span className="text-[10px] font-bold text-slate-500 mt-1 dark:text-slate-400">{isBooked ? seat.passenger?.name : isVip ? 'VIP Seat' : 'Standard'}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Operations Center</p>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Interactive Seat Layout</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">View real-time seat configuration, manage passenger bookings, and set seat service states.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Select Run:</label>
          <select value={selectedScheduleId} onChange={(e) => { setSelectedScheduleId(e.target.value); setSelectedSeat(null); }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200">
            {schedules.map(s => (
              <option key={s.id} value={s.id}>{s.id} - {s.from} ➔ {s.to} ({s.time})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200/50 bg-slate-50/50 p-4 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#060c19] dark:text-slate-400">
        <div className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-emerald-500" /><span>Route: <strong className="text-slate-900 dark:text-white">{currentSchedule.from} ➔ {currentSchedule.to}</strong></span></div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div className="flex items-center gap-1.5"><Calendar className="h-4 w-4 text-violet-500" /><span>Date: <strong className="text-slate-900 dark:text-white">{currentSchedule.date}</strong></span></div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-sky-500" /><span>Departure: <strong className="text-slate-900 dark:text-white">{currentSchedule.time}</strong></span></div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div className="flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-amber-500" /><span>Vehicle: <strong className="text-slate-900 dark:text-white">{currentSchedule.vehicleClass}</strong></span></div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div><span>Driver: <strong className="text-slate-900 dark:text-white">{currentSchedule.driver}</strong></span></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Booked Occupancy" value={`${bookedSeatsCount} / ${activeSeatsCount}`} trend={`${occupancyRate.toFixed(0)}%`} icon={Armchair} gradient="blue" sub={`${disabledSeatsCount} Seat(s) Off-Service`} />
        <StatCard label="Est. Trip Revenue" value={`$${revenueBooked.toFixed(2)}`} trend="Realized" icon={DollarSign} gradient="green" sub="based on ticket values" />
        <StatCard label="Pending Payments" value={`$${pendingRevenue.toFixed(2)}`} trend="Collect" icon={DollarSign} gradient="orange" sub="unpaid booked seats" />
        <StatCard label="Base Fare Per Seat" value={`$${currentSchedule.baseFare.toFixed(2)}`} trend={currentSchedule.vipSurcharge > 0 ? `+$${currentSchedule.vipSurcharge.toFixed(2)} VIP` : 'Standard'} icon={Sparkles} gradient="purple" sub="fixed tariff" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl lg:col-span-6 xl:col-span-7">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vehicle Cabin Map (6-Seater)</CardTitle>
            <CardDescription className="text-xs">Click a seat below to manage booking status, toggle off-service mode, or view passenger manifest.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center p-6 sm:p-10">
            <div className="relative w-full max-w-[320px] rounded-3xl border-[6px] border-slate-300 dark:border-slate-800 bg-[#fafbfc] dark:bg-[#03060c] px-6 py-10 shadow-2xl flex flex-col gap-6">
              <div className="absolute -top-[6px] left-[15%] right-[15%] h-2 bg-slate-400 dark:bg-slate-700 rounded-b-xl border-x-2 border-b-2 border-slate-300 dark:border-slate-800" />
              <div className="flex items-center justify-between px-3 pb-3 border-b border-slate-200/50 dark:border-slate-800/40">
                <div className="flex flex-col items-center">
                  <div className="h-7 w-7 rounded-full border-2 border-dashed border-slate-400 dark:border-slate-600 flex items-center justify-center">
                    <div className="h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase mt-1">Dashboard</span>
                </div>
                <div className="text-[10px] font-black text-emerald-500 tracking-widest uppercase">FRONT</div>
              </div>
              <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                <div className="flex flex-col items-center">
                  <div className="h-14 w-14 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 cursor-not-allowed">
                    <User className="h-5 w-5" /><span className="text-[9px] font-black uppercase mt-1">Driver</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 mt-1">{currentSchedule.driver}</span>
                </div>
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 1)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 2)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 3)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 4)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 5)!)}
              </div>
              <div className="flex justify-center border-t border-slate-100 dark:border-slate-900 pt-6">
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 6)!)}
              </div>
              <div className="absolute -bottom-[6px] left-[35%] right-[35%] h-1.5 bg-slate-300 dark:bg-slate-800 rounded-t-xl" />
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs font-semibold">
              {[{ color: 'bg-emerald-500/10 border-emerald-500/40', label: 'Available' }, { color: 'bg-sky-500/10 border-sky-500/40', label: 'Booked' }, { color: 'bg-slate-200/50 border-slate-300 dark:bg-slate-800/40 dark:border-slate-700', label: 'Off-Service' }, { color: 'bg-violet-500/10 border-violet-500/60', label: 'VIP Upgrade' }].map(item => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div className={cn("h-4 w-4 rounded-lg border", item.color)} />
                  <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl lg:col-span-6 xl:col-span-5">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Seat Operations Console</CardTitle>
            <CardDescription className="text-xs">Select any seat on the left cabin map to configure bookings or set status.</CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedSeat ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-3"><Armchair className="h-6 w-6" /></div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Seat Selected</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px]">Click on any passenger seat in the vehicle layout to load details.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {selectedSeat.label}
                      {selectedSeat.isVip && <span className="inline-flex items-center rounded-full bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 text-[10px] font-black uppercase text-violet-400 tracking-wider">VIP Upgrade</span>}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Status: <strong className={cn("uppercase tracking-wider", selectedSeat.status === 'booked' && 'text-sky-500', selectedSeat.status === 'available' && 'text-emerald-500', selectedSeat.status === 'disabled' && 'text-slate-400')}>{selectedSeat.status}</strong></p>
                  </div>
                  <span className="text-2xl font-black text-slate-800 dark:text-white">${calculatePrice(selectedSeat).toFixed(2)}</span>
                </div>

                {selectedSeat.status === 'available' && (
                  <form onSubmit={handleBookSeat} className="space-y-4">
                    <div className="space-y-3 rounded-xl border border-dashed border-emerald-500/20 bg-emerald-500/5 p-4">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5"><CheckCircle className="h-4 w-4" /> Ready to Dispatch</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">This seat is unoccupied. Enter details to dispatch instantly.</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Passenger Name</label>
                      <div className="relative"><User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input type="text" placeholder="e.g. Chan Dara" value={passengerName} onChange={(e) => setPassengerName(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-100" /></div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone Number</label>
                      <div className="relative"><Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input type="text" placeholder="e.g. +855 12 345 678" value={passengerPhone} onChange={(e) => setPassengerPhone(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-100" /></div>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <div className="flex flex-col"><span className="text-xs font-bold text-slate-700 dark:text-slate-300">Payment Confirmed</span><span className="text-[10px] text-slate-400 mt-0.5">Collect now or pay on boarding</span></div>
                      <button type="button" onClick={() => setPaymentStatus(!paymentStatus)} className={cn("relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out", paymentStatus ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-800")}>
                        <span className={cn("pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out", paymentStatus ? "translate-x-5" : "translate-x-0")} />
                      </button>
                    </div>
                    <div className="pt-2 flex flex-col gap-2">
                      <Button type="submit" variant="default" className="w-full font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"><Check className="h-4 w-4" /> Book & Allocate Seat</Button>
                      <Button type="button" variant="outline" onClick={() => handleToggleSeatService('disabled')} className="w-full text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 text-xs font-bold py-2.5 rounded-xl border-slate-200 dark:border-slate-800">Disable Seat (Off-Service)</Button>
                    </div>
                  </form>
                )}

                {selectedSeat.status === 'booked' && selectedSeat.passenger && (
                  <div className="space-y-5">
                    <div className="rounded-xl border border-slate-200/50 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-[#070e1d] space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Passenger Ticket Info</span>
                        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border", selectedSeat.passenger.paid ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" : "bg-rose-500/10 border-rose-500/35 text-rose-500")}>{selectedSeat.passenger.paid ? 'Paid' : 'Unpaid'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><p className="text-[10px] font-bold text-slate-400 uppercase">Passenger Name</p><p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{selectedSeat.passenger.name}</p></div>
                        <div><p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p><p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">{selectedSeat.passenger.phone}</p></div>
                        <div><p className="text-[10px] font-bold text-slate-400 uppercase">Fare Charged</p><p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">${selectedSeat.passenger.ticketPrice.toFixed(2)}</p></div>
                        <div><p className="text-[10px] font-bold text-slate-400 uppercase">Dispatch Type</p><p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">Admin Manual</p></div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status Overrides</h4>
                      <div className="flex flex-col gap-2">
                        <Button onClick={handleTogglePayment} variant="outline" className="w-full text-xs font-bold py-2.5 rounded-xl border-slate-200 dark:border-slate-800 justify-start gap-2 text-slate-700 dark:text-slate-300"><DollarSign className="h-4 w-4 text-emerald-500" />{selectedSeat.passenger.paid ? 'Mark as UNPAID' : 'Mark as PAID'}</Button>
                        <Button onClick={handleCancelBooking} variant="destructive" className="w-full text-xs font-bold py-2.5 rounded-xl justify-start gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" />Cancel Reservation (Release Seat)</Button>
                      </div>
                    </div>
                  </div>
                )}

                {selectedSeat.status === 'disabled' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 flex gap-3"><ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" /><div><h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Seat Off-Service</h4><p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">This seat has been disabled by dispatch control. Passengers cannot book or sit in this seat.</p></div></div>
                    <Button onClick={() => handleToggleSeatService('available')} variant="default" className="w-full font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"><Check className="h-4 w-4" /> Restore to In-Service Mode</Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// TAB 5: PASSENGERS
// ============================================================
function PassengersTab() {
  const addToast = useUIStore((state) => state.addToast);

  const [passengers, setPassengers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Restricted'>('All');

  useEffect(() => {
    const fetchPassengers = async () => {
      setLoading(true);
      try {
        const response = await api.get('/api/users');
        const dbUsers = response.data;
        const mapped = dbUsers
          .filter((u: any) => u.role === 'PASSENGER')
          .map((u: any) => ({
            id: u.id,
            name: u.name,
            email: u.email || `${u.phone}@rtntaxi.com`,
            phone: u.phone,
            status: u.blocked ? 'Restricted' : 'Active',
            totalRides: 0,
            spent: 0,
            rating: 5.0,
            rideHistory: [],
            paymentHistory: [],
            complaints: [],
          }));
        setPassengers(mapped);
      } catch (err) {
        console.error('Failed to fetch passengers:', err);
        addToast({ title: 'Error', message: 'Could not load passengers from backend.', type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchPassengers();
  }, []);

  const handleToggleRestrict = async (pId: string, name: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Active' ? 'Restricted' : 'Active';
    const blocked = nextStatus === 'Restricted';
    try {
      await api.put(`/api/users/${pId}`, { blocked });
      setPassengers((prev) => prev.map((p) => (p.id === pId ? { ...p, status: nextStatus } : p)));
      addToast({
        title: nextStatus === 'Restricted' ? 'Account Suspended' : 'Account Restored',
        message: `${name}'s account has been ${nextStatus === 'Restricted' ? 'suspended' : 'restored'}.`,
        type: nextStatus === 'Restricted' ? 'warning' : 'success',
      });
    } catch (err) {
      console.error('Failed to update passenger status:', err);
      setPassengers((prev) => prev.map((p) => (p.id === pId ? { ...p, status: nextStatus } : p)));
      addToast({ title: 'Updated Locally', message: `${name} status changed (backend sync failed).`, type: 'info' });
    }
  };

  const filteredPassengers = passengers.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q);
    return matchesSearch && (statusFilter === 'All' || p.status === statusFilter);
  });

  const stats = {
    total: passengers.length,
    activeToday: passengers.filter((p) => p.status === 'Active').length,
    avgSpend: '$0.00',
    restrictedCount: passengers.filter((p) => p.status === 'Restricted').length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Customer Operations</p>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Passenger Directory</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Monitor client ride histories, audit spending values, and manage account privileges.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            onClick={() => addToast({ title: 'Export Started', message: 'Generating passenger CSV...', type: 'success' })}
            variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Download className="h-4 w-4" /> Export Passenger CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Passengers"
          value={stats.total.toLocaleString()}
          trend="+10.2%"
          sub="vs last month"
          icon={Users}
          gradient="blue"
        />
        <StatCard
          label="Active Riders Today"
          value={stats.activeToday.toLocaleString()}
          trend="+8.4%"
          sub="active matches"
          icon={UserCheck}
          gradient="purple"
        />
        <StatCard
          label="Average Spend / Ride"
          value={stats.avgSpend}
          sub="Standard local market pricing."
          icon={DollarSign}
          gradient="green"
        />
        <StatCard
          label="Active Restrictions"
          value={stats.restrictedCount}
          sub="Accounts flagged for review."
          icon={Ban}
          gradient="red"
        />
      </div>

      <Card padding="none" className="premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <div className="flex flex-col gap-4 p-6 border-b border-slate-100 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              placeholder="Search by passenger name, ID, or email..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-850 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-100"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Active', 'Restricted'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'rounded-lg px-4 py-2 text-xs font-bold transition-all',
                  statusFilter === s
                    ? 'bg-emerald-500 text-slate-900 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-900/60 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger ID</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger Profile</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-center">Trips</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-center">Total Spent</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-center">Rating</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPassengers.length > 0 ? (
                filteredPassengers.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-500 dark:text-slate-400 font-mono text-xs">{p.id}</td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-xs shadow-inner">
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <span className="block font-bold text-slate-800 dark:text-slate-200 text-xs leading-tight">{p.name}</span>
                          <span className="block text-[9px] text-slate-400 mt-0.5 leading-none font-medium">{p.email}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center font-bold text-slate-800 dark:text-slate-200 text-xs">{p.totalRides}</td>

                    <td className="px-5 py-4 text-center font-black text-emerald-600 dark:text-emerald-400 font-mono text-xs">
                      ${p.spent.toFixed(2)}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <span className="inline-flex items-center gap-1 font-extrabold text-xs text-slate-800 dark:text-slate-100">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 border-0" />
                        {p.rating}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider border',
                        p.status === 'Active'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                          : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                      )}>
                        <span className={cn('h-1.5 w-1.5 rounded-full', p.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse')} />
                        {p.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/passengers/${p.id}`}
                          className="inline-flex items-center justify-center bg-transparent hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-2.5 py-1 text-[10px] font-bold gap-1 transition-all h-8"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </Link>
                        <Button
                          variant={p.status === 'Active' ? 'destructive' : 'default'}
                          size="sm"
                          onClick={() => handleToggleRestrict(p.id, p.name, p.status)}
                          className="h-8 px-3 rounded-lg text-[10px] font-black transition"
                        >
                          {p.status === 'Active' ? 'Suspend' : 'Restore'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="h-32 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertTriangle className="h-8 w-8 text-slate-300 dark:text-slate-700 animate-bounce" />
                      <span>No passengers found matching the active search.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100/60 px-6 py-4 dark:border-slate-800/40">
          <p className="text-[11px] text-slate-450 dark:text-slate-500 font-semibold">
            Showing <span className="font-bold text-slate-650 dark:text-slate-350">{filteredPassengers.length}</span> of{' '}
            <span className="font-bold text-slate-650 dark:text-slate-350">{passengers.length}</span> passenger logs
          </p>
          <span className="text-[10px] text-slate-450 dark:text-slate-500 font-bold uppercase tracking-wider">
            Reconciliation Gateway Active
          </span>
        </div>
      </Card>
    </div>
  );
}

export default function SharedRidesPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[400px] items-center justify-center">
        <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
      </div>
    }>
      <SharedRidesContent />
    </Suspense>
  );
}
