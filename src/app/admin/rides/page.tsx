'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Search,
  MapPin,
  Phone,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Car,
  RefreshCw,
  Navigation,
  Clock,
  Star,
  DollarSign,
  Zap,
  Eye,
  User,
  Users,
  TrendingUp,
  X,
  ArrowRight,
  Download,
  Shield,
  Headphones,
  Route,
  Activity,
  Radio,
  ChevronRight,
  MoreVertical,
  Flag,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/axios';

const CambodiaRideMap = dynamic(() => import('@/components/cambodia-ride-map'), {
  ssr: false,
  loading: () => (
    <div className="relative w-full rounded-2xl border border-slate-200/50 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900/30 flex items-center justify-center animate-pulse" style={{ aspectRatio: '16/7', minHeight: '300px' }}>
      <div className="flex flex-col items-center gap-2">
        <Navigation className="h-6 w-6 text-emerald-500 animate-spin" />
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Loading Live Map...</span>
      </div>
    </div>
  ),
});

// ─── Types ────────────────────────────────────────────────────────────────────

type RideStatus = 'Active' | 'Pending' | 'Completed' | 'Cancelled' | 'Disputed';

interface RideParticipant {
  name: string;
  phone: string;
  rating?: number;
  vehicle?: string;
  plate?: string;
}

interface RouteStop {
  label: 'Pickup' | 'Dropoff' | 'Waypoint';
  address: string;
  time?: string;
  done?: boolean;
  lat?: number;
  lng?: number;
}

interface ActiveRide {
  id: string;
  status: RideStatus;
  passenger: RideParticipant;
  driver: RideParticipant | null;
  fare: string;
  distance: string;
  duration: string;
  progress: number; // 0–100
  startTime: string;
  eta: string;
  paymentMethod: string;
  serviceType: string;
  route: RouteStop[];
  issue?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapBookingToRide(b: any): ActiveRide {
  const dbStatus = (b.status || 'PENDING').toUpperCase();
  let status: RideStatus = 'Pending';
  if (['COMPLETED'].includes(dbStatus)) status = 'Completed';
  else if (['CANCELLED', 'REJECTED', 'CANCEL'].includes(dbStatus)) status = 'Cancelled';
  else if (['ACCEPTED', 'ACTIVE', 'ARRIVED', 'PICKED_UP', 'IN_PROGRESS', 'SEARCHING_DRIVER', 'ASSIGNED', 'ARRIVING'].includes(dbStatus)) status = 'Active';
  else if (dbStatus === 'DISPUTED') status = 'Disputed';

  let progress = 0;
  if (dbStatus === 'COMPLETED') progress = 100;
  else if (dbStatus === 'PICKED_UP' || dbStatus === 'IN_PROGRESS') progress = 60;
  else if (dbStatus === 'ARRIVED' || dbStatus === 'ARRIVING') progress = 35;
  else if (['ACCEPTED', 'ACTIVE', 'ASSIGNED'].includes(dbStatus)) progress = 15;
  else if (dbStatus === 'SEARCHING_DRIVER') progress = 5;

  const dateObj = b.createdAt ? new Date(b.createdAt) : new Date();
  const startTime = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const etaObj = new Date(dateObj.getTime() + 15 * 60000);
  const eta = dbStatus === 'COMPLETED' ? 'Arrived' : etaObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  const serviceType = b.dispatchType === 'shared'
    ? 'RTN Shared'
    : (b.serviceType === 'tuktuk' || b.vehicleType === 'tuktuk' ? 'RTN TukTuk' : (b.serviceType === 'suv' || b.vehicleType === 'suv' ? 'RTN Executive' : 'RTN Car'));

  const pickupLat = Number(b.pickupLat) || 11.5712;
  const pickupLng = Number(b.pickupLng) || 104.9215;
  const destLat = Number(b.destinationLat) || 13.3640;
  const destLng = Number(b.destinationLng) || 103.8550;

  return {
    id: b.id,
    status,
    passenger: {
      name: b.passengerName || b.passenger?.name || 'Passenger',
      phone: b.passengerPhone || b.passenger?.phone || 'N/A',
      rating: 4.8,
    },
    driver: b.driverId ? {
      name: b.driverName || b.driver?.name || 'Driver',
      phone: b.driverPhone || b.driver?.phone || 'N/A',
      rating: 4.8,
      vehicle: b.vehicleType === 'tuktuk' ? 'Bajaj RE (Tuktuk)' : 'Toyota Prius (White)',
      plate: b.plateNumber || b.plate || 'RTN-9999',
    } : null,
    fare: `$${(Number(b.fare) || Number(b.fareUSD) || Number(b.finalFare) || 0).toFixed(2)}`,
    distance: b.distance ? `${Number(b.distance).toFixed(1)} km` : b.distanceKm ? `${Number(b.distanceKm).toFixed(1)} km` : '0.0 km',
    duration: b.duration ? `${Math.round(b.duration)} min` : b.durationMin ? `${Math.round(b.durationMin)} min` : '0 min',
    progress,
    startTime,
    eta,
    paymentMethod: b.paymentMethod || 'KHQR Digital Pay',
    serviceType,
    route: [
      {
        label: 'Pickup',
        address: b.pickup || b.pickupAddress || 'Pickup Point',
        time: startTime,
        done: ['ARRIVED', 'PICKED_UP', 'COMPLETED', 'IN_PROGRESS'].includes(dbStatus),
        lat: pickupLat,
        lng: pickupLng,
      },
      {
        label: 'Dropoff',
        address: b.destination || b.destinationAddress || 'Dropoff Destination',
        done: dbStatus === 'COMPLETED',
        lat: destLat,
        lng: destLng,
      },
    ],
  };
}


const NEARBY_DRIVERS = [
  { name: 'Socheata Ly',  rating: 4.8, distance: '0.9 km', eta: '2 min',  vehicle: 'TukTuk Executive (Yellow)', plate: 'RTN-0091' },
  { name: 'Makara Chhun', rating: 4.7, distance: '1.5 km', eta: '4 min',  vehicle: 'Toyota Prius (White)',       plate: 'RTN-1122' },
  { name: 'Vanna Pov',    rating: 4.6, distance: '2.8 km', eta: '7 min',  vehicle: 'Toyota Camry (Blue)',        plate: 'RTN-5533' },
];


// ─── Status Config ─────────────────────────────────────────────────────────────

const STATUS_CFG: Record<RideStatus, { label: string; dot: string; badge: string; row: string }> = {
  Active:    { label: 'Active',    dot: 'bg-emerald-500 animate-pulse', badge: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500', row: 'border-l-2 border-l-emerald-500' },
  Pending:   { label: 'Pending',   dot: 'bg-amber-400 animate-pulse',   badge: 'bg-amber-500/10 border-amber-500/25 text-amber-400',      row: 'border-l-2 border-l-amber-400'   },
  Completed: { label: 'Completed', dot: 'bg-blue-400',                  badge: 'bg-blue-500/10 border-blue-500/25 text-blue-400',         row: ''                                },
  Cancelled: { label: 'Cancelled', dot: 'bg-rose-400',                  badge: 'bg-rose-500/10 border-rose-500/25 text-rose-400',         row: ''                                },
  Disputed:  { label: 'Disputed',  dot: 'bg-orange-400 animate-pulse',  badge: 'bg-orange-500/10 border-orange-500/25 text-orange-400',   row: 'border-l-2 border-l-orange-400'  },
};

function StatusBadge({ status }: { status: RideStatus }) {
  const c = STATUS_CFG[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', c.badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', c.dot)} />
      {c.label}
    </span>
  );
}

// ─── Progress Arc ─────────────────────────────────────────────────────────────

function ProgressRing({ pct, color = '#10b981', size = 56 }: { pct: number; color?: string; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={4} className="text-slate-200 dark:text-slate-800" />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={4}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
    </svg>
  );
}

// ─── Animated Progress Bar ─────────────────────────────────────────────────────

function RideProgressBar({ progress, status }: { progress: number; status: RideStatus }) {
  const color = status === 'Active' ? '#10b981' : status === 'Disputed' ? '#f97316' : status === 'Completed' ? '#3b82f6' : '#f59e0b';
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(progress), 150); return () => clearTimeout(t); }, [progress]);
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[9px] font-bold text-slate-400">
        <span>Trip Progress</span>
        <span style={{ color }}>{w}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${w}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

// ─── Route Timeline ──────────────────────────────────────────────────────────

function RouteTimeline({ stops }: { stops: RouteStop[] }) {
  return (
    <div className="space-y-0">
      {stops.map((stop, i) => {
        const isLast = i === stops.length - 1;
        const dotColor = stop.done
          ? stop.label === 'Dropoff' ? 'bg-blue-500' : 'bg-emerald-500'
          : 'bg-slate-300 dark:bg-slate-700';
        return (
          <div key={i} className="flex gap-3">
            {/* Timeline spine */}
            <div className="flex flex-col items-center">
              <div className={cn('mt-1 h-3 w-3 rounded-full shrink-0 border-2 border-white dark:border-slate-900', dotColor)} />
              {!isLast && <div className="w-0.5 flex-1 bg-slate-200 dark:bg-slate-800 my-1" />}
            </div>
            {/* Content */}
            <div className={cn('pb-4 min-w-0 flex-1', isLast && 'pb-0')}>
              <div className="flex items-center gap-2">
                <span className={cn(
                  'text-[9px] font-black uppercase tracking-widest rounded-full px-1.5 py-0.5',
                  stop.label === 'Pickup'   ? 'bg-emerald-500/10 text-emerald-500' :
                  stop.label === 'Dropoff'  ? 'bg-blue-500/10 text-blue-400'       :
                  'bg-violet-500/10 text-violet-400'
                )}>
                  {stop.label}
                </span>
                {stop.time && <span className="text-[9px] text-slate-400">{stop.time}</span>}
              </div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5 leading-snug">{stop.address}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Leaflet map replacement component dynamically imported above

// ─── KPI Strip ────────────────────────────────────────────────────────────────

function KpiStrip({ rides }: { rides: ActiveRide[] }) {
  const active    = rides.filter((r) => r.status === 'Active').length;
  const pending   = rides.filter((r) => r.status === 'Pending').length;
  const disputed  = rides.filter((r) => r.status === 'Disputed').length;
  const completed = rides.filter((r) => r.status === 'Completed').length;
  const revenue   = rides.filter((r) => r.status === 'Completed' || r.status === 'Active').reduce((s, r) => s + parseFloat(r.fare.replace('$', '')), 0);

  const items = [
    { label: 'Active Trips',    value: active,               color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: Activity,    sub: 'live now' },
    { label: 'Pending Pickup',  value: pending,              color: 'text-amber-400',   bg: 'bg-amber-500/10',   icon: Clock,       sub: 'awaiting driver' },
    { label: 'Disputed Rides',  value: disputed,             color: 'text-orange-400',  bg: 'bg-orange-500/10',  icon: Shield,      sub: 'need review', pulse: disputed > 0 },
    { label: 'Completed Today', value: completed,            color: 'text-blue-400',    bg: 'bg-blue-500/10',    icon: CheckCircle2,sub: 'finished' },
    { label: 'Live Revenue',    value: `$${revenue.toFixed(2)}`, color: 'text-violet-500', bg: 'bg-violet-500/10', icon: DollarSign, sub: 'active + done' },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {items.map(({ label, value, color, bg, icon: Icon, sub, pulse }, i) => (
        <StatCard
          key={label}
          label={label}
          value={value}
          icon={Icon}
          gradient={STAT_GRADIENT_CYCLE[i % STAT_GRADIENT_CYCLE.length]}
          sub={sub}
        />
      ))}
    </div>
  );
}

// ─── Ride Detail Panel ────────────────────────────────────────────────────────

type DetailTab = 'overview' | 'route' | 'issues';

function RideDetailPanel({
  ride,
  onClose,
  onReassign,
  onForceCancel,
  onResolveDispute,
}: {
  ride: ActiveRide;
  onClose: () => void;
  onReassign: (driverName: string) => void;
  onForceCancel: () => void;
  onResolveDispute: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const [simulatedCancel, setSimulatedCancel] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);

  const statusColor =
    ride.status === 'Active'    ? '#10b981' :
    ride.status === 'Disputed'  ? '#f97316' :
    ride.status === 'Pending'   ? '#f59e0b' :
    ride.status === 'Completed' ? '#3b82f6' : '#f43f5e';

  const tabs: { id: DetailTab; label: string; icon: typeof Activity }[] = [
    { id: 'overview', label: 'Overview',       icon: Eye },
    { id: 'route',    label: 'Route & Map',    icon: Route },
    { id: 'issues',   label: 'Operations',     icon: Shield },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-white/90 dark:bg-[#060d1a]/90 backdrop-blur-xl shadow-2xl">
      {/* Header */}
      <div className="relative overflow-hidden px-5 pt-5 pb-4 border-b border-slate-100/60 dark:border-slate-800/60">
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${statusColor}90, ${statusColor}20)` }} />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-black text-slate-900 dark:text-white">{ride.id}</span>
              <StatusBadge status={ride.status} />
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">{ride.serviceType} · {ride.paymentMethod}</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress */}
        <div className="mt-4">
          <RideProgressBar progress={ride.progress} status={ride.status} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100/60 dark:border-slate-800/60 px-5 gap-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-all -mb-px',
              tab === id
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">

        {/* ── OVERVIEW TAB ── */}
        {tab === 'overview' && (
          <>
            {/* Trip vitals */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Fare',     value: ride.fare,     icon: DollarSign, color: 'text-emerald-500' },
                { label: 'Distance', value: ride.distance, icon: Navigation, color: 'text-blue-400' },
                { label: 'Duration', value: ride.duration, icon: Clock,      color: 'text-violet-400' },
              ].map(({ label, value, icon: Ic, color }) => (
                <div key={label} className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3 text-center">
                  <Ic className={cn('h-4 w-4 mx-auto mb-1', color)} />
                  <p className={cn('text-sm font-black', color)}>{value}</p>
                  <p className="text-[9px] text-slate-400 uppercase tracking-wider">{label}</p>
                </div>
              ))}
            </div>

            {/* Participants */}
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Participants</p>

              {/* Passenger */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-black">
                  {ride.passenger.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white">{ride.passenger.name}</p>
                  <p className="text-[10px] text-slate-400">{ride.passenger.phone}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {ride.passenger.rating && (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                      <Star className="h-3 w-3 fill-amber-400 stroke-amber-400" /> {ride.passenger.rating}
                    </span>
                  )}
                  <button className="ml-2 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 hover:bg-emerald-100">
                    <Phone className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Driver */}
              {ride.driver ? (
                <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/10 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                    {ride.driver.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white">{ride.driver.name}</p>
                    <p className="text-[10px] text-slate-400">{ride.driver.vehicle} · {ride.driver.plate}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {ride.driver.rating && (
                      <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400 stroke-amber-400" /> {ride.driver.rating}
                      </span>
                    )}
                    <button className="ml-2 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 hover:bg-emerald-100">
                      <Phone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-50/40 dark:bg-amber-950/10 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/20 text-amber-500">
                    <Car className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-black text-amber-700 dark:text-amber-400">No Driver Assigned</p>
                    <p className="text-[10px] text-amber-500/70">Ride is pending driver matching</p>
                  </div>
                </div>
              )}
            </div>

            {/* Timeline chips */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-400">Start Time</p>
                <p className="text-sm font-black text-slate-800 dark:text-white mt-0.5">{ride.startTime}</p>
              </div>
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                <p className="text-[9px] font-bold uppercase text-slate-400">ETA / Arrived</p>
                <p className="text-sm font-black text-slate-800 dark:text-white mt-0.5">{ride.eta}</p>
              </div>
            </div>
          </>
        )}

        {/* ── ROUTE TAB ── */}
        {tab === 'route' && (
          <>
            <div className="relative">
              <CambodiaRideMap stops={ride.route} rideStatus={ride.status} progress={ride.progress} />
              
              {/* Overlay chips */}
              <div className="absolute top-3 left-3 flex gap-2 z-[1000]">
                <div className="flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur px-2.5 py-1 shadow-sm border border-slate-200/60 dark:border-slate-700">
                  <Navigation className="h-3 w-3 text-emerald-500" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">{ride.distance}</span>
                </div>
                {ride.status === 'Active' && (
                  <div className="flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur px-2.5 py-1 shadow-sm border border-slate-200/60 dark:border-slate-700">
                    <Radio className="h-3 w-3 text-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">LIVE</span>
                  </div>
                )}
              </div>
              <div className="absolute top-3 right-3 z-[1000]">
                <div className="flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur px-2.5 py-1 shadow-sm border border-slate-200/60 dark:border-slate-700">
                  <Clock className="h-3 w-3 text-blue-500" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">ETA {ride.eta}</span>
                </div>
              </div>

              {/* Ride ID watermark */}
              <div className="absolute bottom-2 right-3 font-mono text-[9px] text-slate-400/60 z-[1000]">{ride.id}</div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Route Stops</p>
              <RouteTimeline stops={ride.route} />
            </div>
          </>
        )}

        {/* ── OPERATIONS TAB ── */}
        {tab === 'issues' && (
          <>
            {/* Issue alert */}
            {ride.issue && (
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 flex gap-3">
                <AlertTriangle className="h-4 w-4 text-orange-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-orange-700 dark:text-orange-300">Open Dispute</p>
                  <p className="text-[11px] text-orange-600 dark:text-orange-400 mt-0.5 leading-relaxed">{ride.issue}</p>
                </div>
              </div>
            )}

            {/* Simulate driver cancel */}
            {!simulatedCancel && (ride.status === 'Active' || ride.status === 'Pending') && (
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 p-4 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Simulate Scenarios</p>
                <button
                  onClick={() => setSimulatedCancel(true)}
                  className="w-full flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/10 px-4 py-3 text-left hover:bg-amber-100 dark:hover:bg-amber-950/20 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <RefreshCw className="h-4 w-4 text-amber-500" />
                    <div>
                      <p className="text-xs font-black text-amber-700 dark:text-amber-400">Simulate Driver Cancellation</p>
                      <p className="text-[9px] text-amber-500/70">Triggers reassignment workflow</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-amber-400" />
                </button>
              </div>
            )}

            {/* Reassignment flow */}
            {simulatedCancel && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/10 p-4 flex gap-3">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-black text-amber-700 dark:text-amber-400">Driver Cancellation Alert</p>
                    <p className="text-[10px] text-amber-600 dark:text-amber-500 mt-0.5 leading-relaxed">
                      Driver cancelled. Select a nearby available driver from the queue to reassign this trip.
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nearby Available Drivers</p>
                  {NEARBY_DRIVERS.map((dr) => {
                    const isSel = selectedDriver === dr.name;
                    return (
                      <button
                        key={dr.name}
                        onClick={() => setSelectedDriver(dr.name)}
                        className={cn(
                          'w-full flex items-center justify-between rounded-xl border p-3 text-left transition-all',
                          isSel
                            ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/20'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:bg-slate-50'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn('flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black', isSel ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500')}>
                            {dr.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-black text-slate-900 dark:text-white">{dr.name}</p>
                              <span className="flex items-center gap-0.5 text-[9px] font-bold text-amber-500">
                                <Star className="h-2.5 w-2.5 fill-amber-400 stroke-amber-400" /> {dr.rating}
                              </span>
                            </div>
                            <p className="text-[9px] text-slate-400">{dr.vehicle} · {dr.plate}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-black text-emerald-600 dark:text-emerald-400">{dr.eta}</p>
                          <p className="text-[9px] text-slate-400">{dr.distance}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    onClick={() => setSimulatedCancel(false)}
                    className="flex-1 h-10 rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="default"
                    disabled={!selectedDriver}
                    onClick={() => { onReassign(selectedDriver!); setSimulatedCancel(false); setSelectedDriver(null); }}
                    className="flex-1 h-10 rounded-xl text-xs font-bold gap-1.5"
                  >
                    <UserCheck className="h-4 w-4" /> Confirm Reassign
                  </Button>
                </div>
              </div>
            )}

            {/* Operational actions */}
            <div className="space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Operational Actions</p>
              {[
                {
                  label: 'Contact Support Center',
                  desc: 'Open a live support ticket for this ride',
                  icon: Headphones,
                  color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/10 border-blue-200/60 dark:border-blue-900/30',
                  action: () => {},
                },
                {
                  label: 'Flag for Review',
                  desc: 'Escalate to compliance team',
                  icon: Flag,
                  color: 'text-orange-500 bg-orange-50 dark:bg-orange-950/10 border-orange-200/60 dark:border-orange-900/30',
                  action: () => {},
                },
                ...(ride.status === 'Disputed' ? [{
                  label: 'Resolve Dispute',
                  desc: 'Mark dispute as resolved and close the case',
                  icon: CheckCircle2,
                  color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/10 border-emerald-200/60 dark:border-emerald-900/30',
                  action: onResolveDispute,
                }] : []),
              ].map(({ label, desc, icon: Ic, color, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className={cn('w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all hover:opacity-80', color)}
                >
                  <Ic className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-xs font-black">{label}</p>
                    <p className="text-[9px] opacity-70 mt-0.5">{desc}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 ml-auto opacity-50 shrink-0" />
                </button>
              ))}
            </div>

            {/* Force cancel */}
            {ride.status !== 'Completed' && ride.status !== 'Cancelled' && (
              <Button
                variant="destructive"
                onClick={onForceCancel}
                className="w-full rounded-xl py-2.5 text-xs font-bold"
              >
                Force Cancel This Ride
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RidesPage() {
  const addToast = useUIStore((s) => s.addToast);

  const [rides, setRides] = useState<ActiveRide[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RideStatus>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = rides.find((r) => r.id === selectedId) ?? null;

  const fetchRides = async () => {
    try {
      // Try admin private-rides endpoint first, fallback to bookings
      const response = await api.get('/api/admin/private-rides').catch(() =>
        api.get('/api/bookings').catch(() => ({ data: [] }))
      );
      const allBookings = Array.isArray(response.data) ? response.data : (Array.isArray(response.data?.data) ? response.data.data : []);

      const mapped: ActiveRide[] = allBookings.map(mapBookingToRide);

      setRides(mapped);
      if (mapped.length > 0 && !selectedId) setSelectedId(mapped[0].id);
    } catch (err) {
      console.error('Failed to fetch rides:', err);
      setRides([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRides();
  }, []);

  const filtered = rides.filter((r) => {
    const q = search.toLowerCase();
    const match =
      r.id.toLowerCase().includes(q) ||
      r.passenger.name.toLowerCase().includes(q) ||
      (r.driver?.name ?? '').toLowerCase().includes(q);
    const statusMatch = statusFilter === 'All' || r.status === statusFilter;
    return match && statusMatch;
  });

  const handleReassign = (driverName: string) => {
    if (!selected) return;
    setRides((prev) => prev.map((r) =>
      r.id === selected.id
        ? { ...r, status: 'Active', driver: { name: driverName, phone: '+855 89 000 000', rating: 4.8, vehicle: 'RTN Vehicle', plate: 'RTN-NEW' } }
        : r
    ));
    addToast({ title: '✅ Driver Reassigned', message: `Ride ${selected.id} reassigned to ${driverName}.`, type: 'success' });
  };

  const handleForceCancel = async () => {
    if (!selected) return;
    try {
      await api.post(`/api/bookings/${selected.id}/admin/cancel`, { reason: 'Cancelled by admin' });
      setRides((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, status: 'Cancelled', progress: 0 } : r))
      );
      addToast({ title: '🚫 Ride Cancelled', message: `Ride ${selected.id} has been force-cancelled.`, type: 'error' });
    } catch (err: any) {
      console.error('Failed to cancel ride:', err);
      addToast({ title: 'Cancel Failed', message: err?.response?.data?.message || 'Could not cancel ride.', type: 'error' });
    }
  };

  const handleForceComplete = async () => {
    if (!selected) return;
    try {
      await api.post(`/api/bookings/${selected.id}/admin/complete`);
      setRides((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, status: 'Completed', progress: 100 } : r))
      );
      addToast({ title: '✅ Ride Completed', message: `Ride ${selected.id} has been force-completed.`, type: 'success' });
    } catch (err: any) {
      console.error('Failed to complete ride:', err);
      addToast({ title: 'Complete Failed', message: err?.response?.data?.message || 'Could not force-complete ride.', type: 'error' });
    }
  };

  const handleResolveDispute = () => {
    if (!selected) return;
    setRides((prev) => prev.map((r) => r.id === selected.id ? { ...r, status: 'Completed', issue: undefined } : r));
    addToast({ title: '✅ Dispute Resolved', message: `Ride ${selected.id} dispute has been closed.`, type: 'success' });
  };

  // Refresh / Sync simulation
  const handleRefresh = async () => {
    await fetchRides();
    addToast({ title: 'Fleet Synced', message: 'Live ride telemetry refreshed.', type: 'info' });
  };

  return (
    <div className="space-y-6 pb-12">

      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse" />
            <p className="text-xs uppercase tracking-[0.24em] text-emerald-500 font-bold">Live Operations</p>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Active Ride Monitoring</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Monitor live trips, track routes, handle driver incidents, and resolve operational disputes in real time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync Fleet
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Export Started', message: 'Generating ride telemetry report...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Dispatch Opened', message: 'Manual ride dispatch is ready.', type: 'info' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Zap className="h-3.5 w-3.5" /> Dispatch Ride
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <KpiStrip rides={rides} />

      {/* ── Main Split Panel ── */}
      <div className="grid gap-5 xl:grid-cols-12">

        {/* Left: Ride List */}
        <div className="xl:col-span-5 space-y-4">

          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ride ID, passenger, driver…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-200/80 bg-white/80 pl-10 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10 dark:border-slate-800 dark:bg-[#050b18]/80 dark:text-slate-200 dark:placeholder-slate-500 backdrop-blur-xl"
              />
            </div>
            <div className="flex gap-1">
              {(['All', 'Active', 'Pending', 'Disputed', 'Completed', 'Cancelled'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition-all',
                    statusFilter === f
                      ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-400'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Ride Cards */}
          <div className="space-y-2.5">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-2">
                <RefreshCw className="h-8 w-8 animate-spin text-emerald-500" />
                <p className="text-xs font-semibold">Loading live operations...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                <Car className="h-10 w-10 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-semibold text-slate-400">No rides match your filters.</p>
              </div>
            ) : filtered.map((r) => {
              const cfg = STATUS_CFG[r.status];
              const isSelected = selectedId === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={cn(
                    'group relative cursor-pointer overflow-hidden rounded-2xl border transition-all duration-200',
                    cfg.row,
                    isSelected
                      ? 'border-emerald-500/30 bg-white shadow-lg shadow-emerald-500/10 dark:bg-[#070e1b]'
                      : 'border-slate-200/60 bg-white/70 hover:border-slate-300 hover:shadow-md dark:border-slate-800/60 dark:bg-[#050b18]/70 dark:hover:border-slate-700'
                  )}
                >
                  {/* Pulse for active */}
                  {r.status === 'Active' && (
                    <div className="absolute top-3 right-3 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                      <span className="text-[8px] font-bold text-emerald-500 uppercase">Live</span>
                    </div>
                  )}
                  {r.status === 'Disputed' && (
                    <div className="absolute top-3 right-3 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-orange-400 animate-pulse" />
                    </div>
                  )}

                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      {/* Progress ring */}
                      <div className="shrink-0 relative">
                        <ProgressRing
                          pct={r.progress}
                          color={
                            r.status === 'Active'    ? '#10b981' :
                            r.status === 'Disputed'  ? '#f97316' :
                            r.status === 'Pending'   ? '#f59e0b' :
                            r.status === 'Completed' ? '#3b82f6' : '#f43f5e'
                          }
                          size={44}
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-[7px] font-black text-slate-600 dark:text-slate-300">{r.progress}%</span>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-black text-slate-900 dark:text-white">{r.id}</span>
                          <StatusBadge status={r.status} />
                        </div>

                        {/* Passenger & driver */}
                        <div className="flex items-center gap-3 text-[10px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <User className="h-2.5 w-2.5" />
                            {r.passenger.name}
                          </span>
                          <ArrowRight className="h-2.5 w-2.5 text-slate-300 shrink-0" />
                          <span className="flex items-center gap-1">
                            <Car className="h-2.5 w-2.5" />
                            {r.driver?.name ?? 'Unassigned'}
                          </span>
                        </div>

                        {/* Fare + service + ETA row */}
                        <div className="flex items-center gap-3 mt-2">
                          <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">{r.fare}</span>
                          <span className="text-[9px] text-slate-400">{r.serviceType}</span>
                          {r.status === 'Active' && (
                            <span className="ml-auto flex items-center gap-1 text-[9px] text-blue-400">
                              <Clock className="h-2.5 w-2.5" /> ETA {r.eta}
                            </span>
                          )}
                        </div>

                        {/* Mini progress bar */}
                        <div className="mt-2 h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-1000"
                            style={{
                              width: `${r.progress}%`,
                              backgroundColor:
                                r.status === 'Active'    ? '#10b981' :
                                r.status === 'Disputed'  ? '#f97316' :
                                r.status === 'Pending'   ? '#f59e0b' :
                                r.status === 'Completed' ? '#3b82f6' : '#f43f5e',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-[10px] text-slate-400">
            {filtered.length} ride{filtered.length !== 1 ? 's' : ''} · Fleet sync active
          </p>
        </div>

        {/* Right: Detail Panel */}
        <div className="xl:col-span-7 xl:sticky xl:top-6 min-h-[600px]">
          {selected ? (
            <RideDetailPanel
              ride={selected}
              onClose={() => setSelectedId(null)}
              onReassign={handleReassign}
              onForceCancel={handleForceCancel}
              onResolveDispute={handleResolveDispute}
            />
          ) : (
            <div className="flex h-full min-h-[500px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-[#050b18]/40">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                <Activity className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-slate-500">Select a ride to monitor</p>
                <p className="text-xs text-slate-400 mt-1">Click any ride card to open the operational panel</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
