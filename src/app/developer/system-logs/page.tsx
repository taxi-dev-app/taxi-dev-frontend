'use client';

import { useState } from 'react';
import { ScrollText, Search, ChevronDown, Download, RefreshCw, Server, User, CreditCard, Shield, Settings, Activity } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

type LogLevel = 'INFO' | 'WARNING' | 'ERROR' | 'DEBUG';
type LogCategory = 'Auth' | 'Payment' | 'Driver' | 'System' | 'Config' | 'Dispatch';

interface LogEntry {
  id: string;
  level: LogLevel;
  category: LogCategory;
  message: string;
  user: string;
  ip: string;
  timestamp: string;
}

const LOGS: LogEntry[] = [
  { id: 'LOG-00198', level: 'INFO',    category: 'Auth',     message: 'Admin login successful',                           user: 'admin@rtn.com',  ip: '192.168.1.10', timestamp: '2026-05-30 09:01:12' },
  { id: 'LOG-00199', level: 'INFO',    category: 'Config',   message: 'Private ride pricing updated (Sedan $1.50)',        user: 'admin@rtn.com',  ip: '192.168.1.10', timestamp: '2026-05-30 09:14:05' },
  { id: 'LOG-00200', level: 'WARNING', category: 'Payment',  message: 'KHQR gateway timeout – retry #1',                  user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 09:22:41' },
  { id: 'LOG-00201', level: 'INFO',    category: 'Driver',   message: 'Driver D-001 KYC approved',                        user: 'admin@rtn.com',  ip: '192.168.1.10', timestamp: '2026-05-30 09:35:00' },
  { id: 'LOG-00202', level: 'ERROR',   category: 'System',   message: 'DB replication lag exceeded 10s threshold',        user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 09:40:17' },
  { id: 'LOG-00203', level: 'INFO',    category: 'Dispatch', message: 'Manual dispatch assigned – R-1089 to D-003',       user: 'agent@rtn.com',  ip: '192.168.1.15', timestamp: '2026-05-30 10:00:52' },
  { id: 'LOG-00204', level: 'INFO',    category: 'Auth',     message: 'Agent Sokha Lim logged in',                        user: 'sokha@rtn.com',  ip: '192.168.1.20', timestamp: '2026-05-30 10:03:11' },
  { id: 'LOG-00205', level: 'WARNING', category: 'Driver',   message: 'Driver D-008 GPS signal lost',                     user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 10:15:28' },
  { id: 'LOG-00206', level: 'DEBUG',   category: 'Payment',  message: 'ABA Pay reconciliation batch started',             user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 10:20:00' },
  { id: 'LOG-00207', level: 'INFO',    category: 'Config',   message: 'Commission rate updated – RTN TukTuk 12%',         user: 'admin@rtn.com',  ip: '192.168.1.10', timestamp: '2026-05-30 10:45:33' },
  { id: 'LOG-00208', level: 'ERROR',   category: 'Payment',  message: 'Payout failed for wallet W-0821 – $250',           user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 11:00:09' },
  { id: 'LOG-00209', level: 'INFO',    category: 'System',   message: 'System health check passed – all services nominal',user: 'SYSTEM',         ip: '10.0.0.1',     timestamp: '2026-05-30 11:30:00' },
];

const LEVEL_META: Record<LogLevel, { badgeCls: string; barCls: string }> = {
  INFO:    { badgeCls: 'bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-500/20',       barCls: 'bg-sky-400' },
  WARNING: { badgeCls: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-500/20', barCls: 'bg-amber-400' },
  ERROR:   { badgeCls: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-500/20',   barCls: 'bg-rose-500' },
  DEBUG:   { badgeCls: 'bg-slate-100 dark:bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-500/20', barCls: 'bg-slate-400' },
};

const CATEGORY_ICONS: Record<LogCategory, any> = {
  Auth:     User,
  Payment:  CreditCard,
  Driver:   Shield,
  System:   Server,
  Config:   Settings,
  Dispatch: Activity,
};

const LOG_TREND = [
  { hour: '06am', logs: 12 }, { hour: '07am', logs: 28 }, { hour: '08am', logs: 45 },
  { hour: '09am', logs: 72 }, { hour: '10am', logs: 89 }, { hour: '11am', logs: 64 },
  { hour: '12pm', logs: 38 },
];

export default function SystemLogsPage() {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | LogLevel>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LogCategory>('All');

  const filtered = LOGS.filter(l => {
    const matchLevel = levelFilter === 'All' || l.level === levelFilter;
    const matchCat = categoryFilter === 'All' || l.category === categoryFilter;
    const matchSearch = search === '' || l.message.toLowerCase().includes(search.toLowerCase()) || l.id.toLowerCase().includes(search.toLowerCase()) || l.user.toLowerCase().includes(search.toLowerCase());
    return matchLevel && matchCat && matchSearch;
  });

  return (
    <div className="flex flex-col flex-1 gap-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">System</p>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">System Logs</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Full audit trail of all system events, admin actions, errors, and configuration changes.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" className="h-9 rounded-xl px-3.5 text-xs font-bold gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button variant="outline" className="h-9 rounded-xl px-3.5 text-xs font-bold gap-1.5">
            <Download className="h-3.5 w-3.5" /> Export Logs
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Logs Today"  value={LOGS.length.toString()}                               trend="last 24h"      icon={ScrollText} gradient="blue"   sub="all events"   variant="developer" />
        <StatCard label="Errors"            value={LOGS.filter(l => l.level === 'ERROR').length.toString()}   trend="action needed" icon={Server}     gradient="red"    sub="error events" variant="developer" />
        <StatCard label="Warnings"          value={LOGS.filter(l => l.level === 'WARNING').length.toString()} trend="monitor"       icon={Activity}   gradient="orange" sub="warnings"     variant="developer" />
        <StatCard label="Info Events"       value={LOGS.filter(l => l.level === 'INFO').length.toString()}    trend="normal"        icon={ScrollText} gradient="green"  sub="info events"  variant="developer" />
      </div>

      {/* Log Volume Chart */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.01]">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">Log Volume — Today</p>
          <span className="rounded-full bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold">Live</span>
        </div>
        <div className="p-5">
          <div className="h-[140px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={LOG_TREND} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="logGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#38bdf8" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: 'rgba(255,255,255,0.97)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: '12px', color: '#0f172a', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="logs" stroke="#38bdf8" strokeWidth={2} fill="url(#logGrad)" dot={false} activeDot={{ r: 3, fill: '#38bdf8' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Log Table */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-white/[0.02] shadow-sm flex flex-col flex-1 min-h-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between bg-slate-50/50 dark:bg-white/[0.01] shrink-0">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">Audit Log</h2>
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search logs..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-indigo-400 dark:focus:border-indigo-500" />
            </div>
            {/* Level filter */}
            <div className="relative">
              <select value={levelFilter} onChange={e => setLevelFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 pl-3 pr-7 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-400 dark:focus:border-indigo-500">
                {['All', 'INFO', 'WARNING', 'ERROR', 'DEBUG'].map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
            {/* Category filter */}
            <div className="relative">
              <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 pl-3 pr-7 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-400 dark:focus:border-indigo-500">
                {['All', 'Auth', 'Payment', 'Driver', 'System', 'Config', 'Dispatch'].map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/20 flex-1 overflow-y-auto">
          {filtered.map(log => {
            const meta = LEVEL_META[log.level];
            const CatIcon = CATEGORY_ICONS[log.category];
            return (
              <div key={log.id} className="group flex items-start gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                {/* Level bar */}
                <div className={cn('mt-1.5 h-3 w-1 shrink-0 rounded-full', meta.barCls)} />
                {/* Category icon */}
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800/80">
                  <CatIcon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                </div>
                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border', meta.badgeCls)}>{log.level}</span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">{log.category}</span>
                    <span className="text-[10px] font-mono text-slate-400">{log.id}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">{log.message}</p>
                </div>
                {/* Meta */}
                <div className="shrink-0 text-right space-y-0.5">
                  <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">{log.user}</p>
                  <p className="text-[10px] font-mono text-slate-400">{log.ip}</p>
                  <p className="text-[10px] text-slate-400">{log.timestamp.split(' ')[1]}</p>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm font-medium text-slate-400">No log entries match your filters.</div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/30 px-5 py-3">
          <p className="text-[11px] text-slate-400">
            Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of <span className="font-semibold text-slate-600 dark:text-slate-300">{LOGS.length}</span> log entries
          </p>
          <span className="text-[10px] text-slate-400">
            {LOGS.filter(l => l.level === 'ERROR').length} errors · {LOGS.filter(l => l.level === 'WARNING').length} warnings
          </span>
        </div>
      </div>
    </div>
  );
}
