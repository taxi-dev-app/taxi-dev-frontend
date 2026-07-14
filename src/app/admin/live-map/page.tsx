'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Navigation, Car, Users, TrendingUp, AlertTriangle, Radio, Zap } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { api } from '@/lib/axios';

const LiveMap = dynamic(() => import('./map'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[680px] items-center justify-center rounded-2xl border border-slate-200/50 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900/40 animate-pulse">
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <Navigation className="h-6 w-6 text-emerald-500 animate-spin" style={{ animationDuration: '3s' }} />
          <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Connecting to Live Fleet</p>
          <p className="text-xs text-slate-400 mt-0.5">Fetching GPS telemetry...</p>
        </div>
      </div>
    </div>
  ),
});

// Custom visual icons matching the map markers and theme
const PrivateCarIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg" className={className} fill="none">
    <path d="M8 9 L12 4 H28 L32 9" stroke={color} strokeWidth="1.5" strokeLinejoin="round"/>
    <rect x="3" y="9" width="34" height="8" rx="2.5" fill={color}/>
    <rect x="13" y="5" width="14" height="4.5" rx="1" fill="white" opacity="0.75"/>
    <circle cx="10" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <circle cx="30" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
  </svg>
);

const SharedBusIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 46 22" xmlns="http://www.w3.org/2000/svg" className={className} fill="none">
    <rect x="2" y="4" width="42" height="14" rx="3" fill={color}/>
    <rect x="4" y="7" width="12" height="7" rx="1" fill="white" opacity="0.8"/>
    <rect x="18" y="7" width="12" height="7" rx="1" fill="white" opacity="0.8"/>
    <rect x="32" y="7" width="8" height="7" rx="1" fill="white" opacity="0.8"/>
    <circle cx="10" cy="18" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
    <circle cx="36" cy="18" r="3" fill="white" stroke={color} strokeWidth="1.2"/>
  </svg>
);

const AllVehiclesIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className={className} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="10" width="18" height="8" rx="2" />
    <circle cx="7" cy="18" r="2" fill={color} />
    <circle cx="17" cy="18" r="2" fill={color} />
    <path d="M5 10V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4" />
  </svg>
);

const OnlineDotIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" strokeOpacity="0.35" />
    <circle cx="12" cy="12" r="6" strokeOpacity="0.65" />
    <circle cx="12" cy="12" r="2" fill={color} />
  </svg>
);

const OfflineCarIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg" className={className} fill="none">
    <path d="M8 9 L12 4 H28 L32 9" stroke={color} strokeWidth="1.5" strokeLinejoin="round" opacity="0.6"/>
    <rect x="3" y="9" width="34" height="8" rx="2.5" fill={color} opacity="0.6"/>
    <circle cx="10" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2" opacity="0.6"/>
    <circle cx="30" cy="17" r="3" fill="white" stroke={color} strokeWidth="1.2" opacity="0.6"/>
  </svg>
);

const ActiveRadarIcon = ({ className, color = 'currentColor' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className={className} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
    <path d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z" />
    <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
    <path d="M19 12h3" />
    <path d="M2 12h3" />
    <path d="M12 2v3" />
    <path d="M12 19v3" />
  </svg>
);



export default function LiveMapPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/api/fleet/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch fleet stats on live-map page:', err);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const kpiItems = [
    { label: 'Online Drivers',      value: stats ? String(stats.activeDrivers) : '...',         sub: 'active on duty',       icon: OnlineDotIcon,  gradient: 'teal' },
    { label: 'Total Fleet Drivers', value: stats ? String(stats.totalDrivers) : '...',           sub: 'registered capacity',  icon: Car,            gradient: 'cyan' },
    { label: "Today's Revenue",     value: stats ? `$${stats.dailyRevenue.toFixed(2)}` : '...', sub: 'gross volume',         icon: Zap,            gradient: 'green' },
    { label: 'Pending Approvals',   value: stats ? String(stats.pendingApprovalsCount) : '...', sub: 'kyc review queue',     icon: AlertTriangle,  gradient: 'purple' },
  ];

  return (
    <div className="space-y-5">

      {/* ── Page Header ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">God&apos;s Eye View</p>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Live Fleet Tracking
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Real-time driver positions, ride status, and surge zone monitoring across Cambodia.
          </p>
          <EcosystemSupport
            passenger="Live Vehicle Tracking & ETA (provides real-time driver coordinates and speed profiles that stream to the passenger's map layout)."
            driver="GPS Telemetry Broadcast (streams the driver's active locations, heading directions, and speed to coordinate with dispatch logs)."
          />
        </div>

        {/* Live badge + timestamp */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/8 px-4 py-2 text-xs font-bold text-emerald-500">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            LIVE · Phnom Penh, KH
          </div>
          <div className="hidden sm:block text-xs text-slate-400 font-medium">
            {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} ICT
          </div>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiItems.map(({ label, value, sub, icon: Icon, gradient }) => (
          <StatCard
            key={label}
            label={label}
            value={value}
            sub={sub}
            icon={Icon as any}
            gradient={gradient as any}
            compact
          />
        ))}
      </div>

      {/* ── Live Map ── */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200/60 dark:border-slate-800/50 shadow-xl">
        {/* Top bar */}
        <div className="absolute top-0 inset-x-0 z-[1001] flex items-center justify-between gap-3 bg-white/90 dark:bg-[#060d1a]/90 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-emerald-500" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Live Fleet Map
            </span>
            <span className="rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 text-[9px] font-black px-2 py-0.5">
              25 VEHICLES
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-slate-400 font-semibold">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" /> In Ride</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Busy</span>
          </div>
        </div>

        {/* Map component — padded top for the top bar */}
        <div className="pt-[44px]">
          <LiveMap />
        </div>
      </div>

    </div>
  );
}
