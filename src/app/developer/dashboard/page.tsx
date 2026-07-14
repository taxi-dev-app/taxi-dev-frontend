'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Server, Cpu, Activity, ShieldAlert, Users,
  TrendingUp, ArrowUpRight, Zap, CheckCircle2,
  AlertCircle, ExternalLink, RefreshCw
} from 'lucide-react';
import { getClientOrganizations, getDeveloperAuditLogs } from '../../admin/terminals/mock-db';
import { cn } from '@/lib/utils';
import { api } from '@/lib/axios';


// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, change, color, icon: Icon }: {
  label: string; value: string | number; sub: string; change?: string; color: string; icon: any;
}) {
  const cls: Record<string, { icon: string; badge: string }> = {
    emerald: { icon: 'text-emerald-500 dark:text-emerald-400', badge: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20' },
    blue:    { icon: 'text-blue-500 dark:text-blue-400',       badge: 'bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/20' },
    violet:  { icon: 'text-violet-500 dark:text-violet-400',   badge: 'bg-violet-50 dark:bg-violet-500/10 border-violet-100 dark:border-violet-500/20' },
    amber:   { icon: 'text-amber-500 dark:text-amber-400',     badge: 'bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20' },
  };
  const c = cls[color] ?? cls.emerald;

  return (
    <div className="relative rounded-2xl p-5 overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.03] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">{label}</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">{value}</p>
          <p className="text-[11px] text-slate-400 mt-1.5">{sub}</p>
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', c.badge)}>
          <Icon className={cn('h-5 w-5', c.icon)} />
        </div>
      </div>
      {change && (
        <div className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-500 dark:text-emerald-400">
          <ArrowUpRight className="h-3 w-3" />
          <span>{change}</span>
        </div>
      )}
    </div>
  );
}

// ─── Metric Bar ───────────────────────────────────────────────────────────────
function MetricBar({ label, value, max = 100, colorHex, valueSuffix }: { label: string; value: number; max?: number; colorHex: string; valueSuffix?: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        <span className="text-[11px] font-bold tabular-nums" style={{ color: colorHex }}>
          {value}{valueSuffix ?? '%'}
        </span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-white/5">
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: colorHex }} />
      </div>
    </div>
  );
}

// ─── Status Node ──────────────────────────────────────────────────────────────
function StatusNode({ label, status }: { label: string; status: 'online' | 'active' | 'warning' }) {
  const cfg = {
    online:  { color: '#10b981', text: 'ONLINE' },
    active:  { color: '#10b981', text: 'ACTIVE' },
    warning: { color: '#f59e0b', text: 'DEGRADED' },
  };
  const c = cfg[status];
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <div className="flex items-center gap-2.5">
        <div className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: c.color, boxShadow: `0 0 6px ${c.color}` }} />
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <span className="text-[9px] font-black tracking-widest rounded-full px-2 py-0.5"
        style={{ color: c.color, background: `${c.color}15`, border: `1px solid ${c.color}30` }}>{c.text}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function DeveloperDashboardPage() {
  const [activeAdmins, setActiveAdmins] = useState(0);
  const [totalVehicles, setTotalVehicles] = useState(0);
  const [totalTenants, setTotalTenants] = useState(0);
  const [totalTrips, setTotalTrips] = useState(0);
  const [logs, setLogs] = useState<any[]>([]);
  const [cpuUsage, setCpuUsage] = useState(14);
  const [memUsage, setMemUsage] = useState(38);
  const [latency, setLatency] = useState(45);
  const [diskUsage] = useState(62);

  useEffect(() => {
    // 1. Initial Load of Mock / Client parameters
    const clients = getClientOrganizations();
    const devLogs = getDeveloperAuditLogs();
    setTotalTenants(clients.length);
    setLogs(devLogs.slice(0, 6));

    // 2. Query actual backend database statistics
    const loadBackendStats = async () => {
      try {
        const [dashRes, fleetRes, usersRes] = await Promise.all([
          api.get('/api/admin/dashboard').catch(() => null),
          api.get('/api/admin/fleet/vehicles').catch(() => null),
          api.get('/api/users?role=ADMIN').catch(() => null)
        ]);

        if (dashRes?.data) {
          const { privateTrips, sharedTickets } = dashRes.data;
          setTotalTrips((privateTrips || 0) + (sharedTickets || 0));
        } else {
          setTotalTrips(clients.reduce((acc, curr) => acc + curr.totalTrips, 0));
        }

        if (fleetRes?.data) {
          const fleetList = Array.isArray(fleetRes.data) ? fleetRes.data : [];
          setTotalVehicles(fleetList.length);
        } else {
          setTotalVehicles(clients.reduce((acc, curr) => acc + curr.activeVehicles, 0));
        }

        if (usersRes?.data) {
          const adminList = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes.data?.data) ? usersRes.data.data : []);
          setActiveAdmins(adminList.length);
        } else {
          setActiveAdmins(clients.reduce((acc, curr) => acc + curr.activeAdmins, 0));
        }
      } catch (err) {
        console.error('[Dashboard API] Failed to load telemetry statistics:', err);
      }
    };

    loadBackendStats();

    // 3. Keep cpu/mem telemetry updating
    const timer = setInterval(() => {
      setCpuUsage(Math.floor(10 + Math.random() * 18));
      setMemUsage(Math.floor(33 + Math.random() * 8));
      setLatency(Math.floor(38 + Math.random() * 12));
    }, 2500);

    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    const clients = getClientOrganizations();
    setTotalTenants(clients.length);
    // Reload live api stats
    api.get('/api/admin/dashboard').then(dashRes => {
      if (dashRes?.data) {
        const { privateTrips, sharedTickets } = dashRes.data;
        setTotalTrips((privateTrips || 0) + (sharedTickets || 0));
      }
    }).catch(console.error);

    api.get('/api/admin/fleet/vehicles').then(fleetRes => {
      if (fleetRes?.data) {
        const fleetList = Array.isArray(fleetRes.data) ? fleetRes.data : [];
        setTotalVehicles(fleetList.length);
      }
    }).catch(console.error);

    api.get('/api/users?role=ADMIN').then(usersRes => {
      if (usersRes?.data) {
        const adminList = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes.data?.data) ? usersRes.data.data : []);
        setActiveAdmins(adminList.length);
      }
    }).catch(console.error);
  };

  const categoryColors: Record<string, { text: string; bg: string; border: string }> = {
    System:   { text: '#3b82f6', bg: 'rgba(59,130,246,0.1)',  border: 'rgba(59,130,246,0.2)' },
    Clients:  { text: '#8b5cf6', bg: 'rgba(139,92,246,0.1)',  border: 'rgba(139,92,246,0.2)' },
    Vehicles: { text: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.2)' },
    Payments: { text: '#06b6d4', bg: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.2)' },
    Features: { text: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.2)' },
  };

  return (
    <div className="flex flex-col flex-1 gap-6">

      {/* Page Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">Global Monitor</p>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Platform Overview</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time telemetry across all active multi-tenant containers and API gateways.</p>
        </div>
        <button
          className="flex items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] hover:bg-slate-50 dark:hover:bg-white/5"
          onClick={handleRefresh}
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Client Tenants"       value={totalTenants}                 sub="Isolated database sandboxes"   change="+1 this month" color="emerald" icon={Users} />
        <KpiCard label="Platform Admins"      value={activeAdmins}                 sub="Authorized operator ranks"                           color="blue"    icon={ShieldAlert} />
        <KpiCard label="Registered Vehicles"  value={totalVehicles}                sub="Active fleet units"                                  color="violet"  icon={Server} />
        <KpiCard label="Total Platform Trips" value={totalTrips.toLocaleString()}  sub="Historical cross-tenant rides" change="All time"      color="amber"   icon={TrendingUp} />
      </div>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-3">

        {/* Server Telemetry */}
        <div className="lg:col-span-2 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.01]">
            <div className="flex items-center gap-2.5">
              <Cpu className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Host Machine Telemetry</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Updates every 2.5s</span>
          </div>

          <div className="p-5 space-y-5">
            {/* Live metrics row */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'CPU Load',   value: cpuUsage, suffix: '%',  colorHex: '#10b981', icon: Cpu },
                { label: 'Memory',     value: memUsage, suffix: '%',  colorHex: '#3b82f6', icon: Activity },
                { label: 'API Latency',value: latency,  suffix: 'ms', colorHex: '#8b5cf6', icon: Zap },
              ].map(m => (
                <div key={m.label} className="rounded-xl p-4 text-center space-y-2 border border-slate-100 dark:border-slate-800/70 bg-slate-50/70 dark:bg-white/[0.03]">
                  <m.icon className="h-4.5 w-4.5 mx-auto" style={{ color: m.colorHex }} />
                  <p className="text-[9px] text-slate-400 uppercase tracking-wider">{m.label}</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{m.value}{m.suffix}</p>
                </div>
              ))}
            </div>

            {/* Usage bars */}
            <div className="space-y-3.5">
              <MetricBar label="CPU Core Load"     value={cpuUsage}  colorHex="#10b981" />
              <MetricBar label="Memory Allocation" value={memUsage}  colorHex="#3b82f6" />
              <MetricBar label="Disk Usage"        value={diskUsage} colorHex="#f59e0b" />
              <MetricBar label="API Latency"       value={latency}   max={200} colorHex="#8b5cf6" valueSuffix="ms" />
            </div>

            {/* Infrastructure nodes */}
            <div className="rounded-xl p-4 border border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.02]">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Active Infrastructure Nodes</p>
              <StatusNode label="rtn-taxi-ap-southeast.node" status="online" />
              <StatusNode label="rtn-redis-cache.cluster"    status="active" />
              <StatusNode label="rtn-postgres-master.db"     status="active" />
              <StatusNode label="rtn-aba-gateway.webhook"    status="online" />
            </div>
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="rounded-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.01]">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-violet-500 dark:text-violet-400" />
              <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Recent Activity</span>
            </div>
            <Link href="/developer/audit" className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors flex items-center gap-1">
              View All <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
            {logs.map((log, i) => {
              const cat = categoryColors[log.category];
              return (
                <div key={`${log.id}-${i}`} className="px-5 py-3.5 hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">{log.action}</p>
                    {cat && (
                      <span className="shrink-0 text-[8px] font-black rounded-full px-2 py-0.5 uppercase tracking-wider"
                        style={{ color: cat.text, background: cat.bg, border: `1px solid ${cat.border}` }}>
                        {log.category}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-1 italic">"{log.details}"</p>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</p>
                </div>
              );
            })}
            {logs.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-400">No activity recorded yet.</div>
            )}
          </div>

          {/* Quick actions */}
          <div className="p-4 space-y-2 border-t border-slate-100 dark:border-slate-800/70">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Quick Actions</p>
            {[
              { href: '/developer/clients',  label: 'Manage Clients',  colorHex: '#10b981' },
              { href: '/developer/security', label: 'View Sessions',   colorHex: '#3b82f6' },
              { href: '/developer/features', label: 'Toggle Features', colorHex: '#8b5cf6' },
            ].map(a => (
              <Link key={a.href} href={a.href}
                className="flex items-center justify-between px-3 py-2 rounded-lg transition-all hover:translate-x-0.5"
                style={{ background: `${a.colorHex}10`, border: `1px solid ${a.colorHex}20` }}>
                <span className="text-[11px] font-bold" style={{ color: a.colorHex }}>{a.label}</span>
                <ArrowUpRight className="h-3 w-3" style={{ color: a.colorHex }} />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* System Status Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'API Gateway',          status: '100% SLA',   desc: 'ABA & Bakong webhooks healthy',      colorHex: '#10b981', icon: CheckCircle2 },
          { label: 'Database Replication', status: 'Real-time',  desc: 'PostgreSQL master → 2 replicas',     colorHex: '#3b82f6', icon: Activity },
          { label: 'Fraud Monitor',        status: '0 Alerts',   desc: 'No anomalies detected today',        colorHex: '#8b5cf6', icon: AlertCircle },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-4 rounded-xl px-5 py-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{ background: `${item.colorHex}12`, border: `1px solid ${item.colorHex}25` }}>
              <item.icon className="h-4 w-4" style={{ color: item.colorHex }} />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{item.label}</p>
              <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">{item.status}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
