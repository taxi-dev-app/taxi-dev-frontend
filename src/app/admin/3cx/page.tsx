'use client';

import { useState } from 'react';
import { Phone, PhoneCall, PhoneOff, PhoneIncoming, Activity, Clock, Users, CheckCircle2, Search, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const CALL_LOG = [
  { id: 'CL-001', caller: '012 345 678', type: 'Inbound', purpose: 'New Booking – Private Ride', agent: 'Sokha Lim', duration: '3:24', status: 'Completed', time: '09:15 AM' },
  { id: 'CL-002', caller: '012 999 111', type: 'Inbound', purpose: 'Booking Inquiry – Shared Ride', agent: 'Mao Chantha', duration: '1:45', status: 'Completed', time: '09:42 AM' },
  { id: 'CL-003', caller: '017 234 567', type: 'Inbound', purpose: 'Driver Complaint', agent: 'Sokha Lim', duration: '5:10', status: 'Escalated', time: '10:05 AM' },
  { id: 'CL-004', caller: '011 888 222', type: 'Outbound', purpose: 'Driver Assignment Confirmation', agent: 'Mao Chantha', duration: '0:58', status: 'Completed', time: '10:30 AM' },
  { id: 'CL-005', caller: '016 555 333', type: 'Inbound', purpose: 'New Booking – Executive Ride', agent: 'Sokha Lim', duration: '4:02', status: 'Completed', time: '11:00 AM' },
  { id: 'CL-006', caller: '070 444 777', type: 'Inbound', purpose: 'Cancel Booking Request', agent: '', duration: '—', status: 'Missed', time: '11:20 AM' },
];

const STATUS_META: Record<string, { cls: string; icon: any }> = {
  'Completed':  { cls: 'bg-emerald-500/10 text-emerald-500', icon: CheckCircle2 },
  'Escalated':  { cls: 'bg-rose-500/10 text-rose-400', icon: PhoneOff },
  'Missed':     { cls: 'bg-amber-500/10 text-amber-400', icon: PhoneOff },
};

const TYPE_META: Record<string, string> = {
  'Inbound':  'bg-sky-500/10 text-sky-400',
  'Outbound': 'bg-violet-500/10 text-violet-400',
};

export default function ThreeCXPage() {
  const [search, setSearch] = useState('');
  const [isLive] = useState(true);

  const filtered = CALL_LOG.filter(c =>
    search === '' || c.caller.includes(search) || c.purpose.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Call Center</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">3CX Integration</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage VoIP call center operations, live call monitoring, and inbound booking calls via 3CX.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className={cn('flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold', isLive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-100 text-slate-500')}>
            <span className={cn('h-2 w-2 rounded-full', isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400')} />
            {isLive ? '3CX Online' : '3CX Offline'}
          </div>
          <Button
            variant="default"
            className="h-10 rounded-xl px-4 text-xs font-bold gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Calls Today" value="62" trend="+8.3%" icon={Phone} gradient="blue" sub="vs yesterday" />
        <StatCard label="Inbound" value="48" trend="+12%" icon={PhoneIncoming} gradient="green" sub="answered calls" />
        <StatCard label="Missed Calls" value="4" trend="-2 today" icon={PhoneOff} gradient="orange" sub="requires follow-up" />
        <StatCard label="Avg Handle Time" value="2m 54s" trend="-12s" icon={Clock} gradient="purple" sub="per call" />
      </div>

      {/* Live Status Panel */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Live Queue</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            {[
              { number: '012 345 678', wait: '00:32', status: 'Ringing' },
              { number: '015 777 888', wait: '01:14', status: 'On Hold' },
            ].map((c, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200/60 bg-slate-50/50 px-4 py-3 dark:border-slate-800/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/10">
                    <PhoneCall className="h-4 w-4 text-sky-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{c.number}</p>
                    <p className="text-[10px] text-slate-400">Wait: {c.wait}</p>
                  </div>
                </div>
                <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold', c.status === 'Ringing' ? 'bg-sky-500/10 text-sky-400' : 'bg-amber-500/10 text-amber-400')}>
                  {c.status}
                </span>
              </div>
            ))}
            <div className="rounded-xl border border-dashed border-slate-200/60 bg-slate-50/30 px-4 py-6 text-center dark:border-slate-800/40">
              <Activity className="mx-auto mb-2 h-6 w-6 text-slate-300 dark:text-slate-600" />
              <p className="text-xs text-slate-400">No more callers in queue</p>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-glow-card lg:col-span-2 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Agent Status</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: 'Sokha Lim', status: 'On Call', call: '012 345 678', duration: '00:32', color: 'text-sky-400 bg-sky-500/10' },
                { name: 'Mao Chantha', status: 'Available', call: '—', duration: '—', color: 'text-emerald-500 bg-emerald-500/10' },
                { name: 'Thy Bopha', status: 'Break', call: '—', duration: '—', color: 'text-amber-400 bg-amber-500/10' },
                { name: 'Vanna Pov', status: 'Available', call: '—', duration: '—', color: 'text-emerald-500 bg-emerald-500/10' },
              ].map((a, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-200/60 bg-slate-50/50 px-3 py-3 dark:border-slate-800/50 dark:bg-slate-900/30">
                  <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold', a.color)}>
                    {a.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{a.name}</p>
                    <p className={cn('text-[10px] font-bold', a.color.split(' ')[0])}>{a.status}</p>
                    {a.call !== '—' && <p className="text-[10px] text-slate-400 font-mono">{a.call} · {a.duration}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Call Log Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Call Log — Today</h2>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Search calls..." value={search} onChange={e => setSearch(e.target.value)}
              className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                {['ID', 'Caller', 'Type', 'Purpose', 'Agent', 'Duration', 'Time', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => {
                const StatusIcon = STATUS_META[c.status]?.icon || CheckCircle2;
                return (
                  <tr key={c.id} className={cn('border-b border-slate-100/30 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40', i === filtered.length - 1 && 'border-b-0')}>
                    <td className="px-4 py-3 text-xs font-mono font-semibold text-slate-500">{c.id}</td>
                    <td className="px-4 py-3 text-xs font-mono font-bold text-slate-800 dark:text-slate-200">{c.caller}</td>
                    <td className="px-4 py-3"><span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', TYPE_META[c.type])}>{c.type}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300 max-w-[200px] truncate">{c.purpose}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{c.agent || <span className="text-slate-300 dark:text-slate-600">—</span>}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600 dark:text-slate-300">{c.duration}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{c.time}</td>
                    <td className="px-4 py-3"><span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold', STATUS_META[c.status]?.cls)}>{c.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
