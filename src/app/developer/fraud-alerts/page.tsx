'use client';

import { useState } from 'react';
import { ShieldAlert, AlertOctagon, Activity, Search, ChevronDown, Eye, CheckCircle2, XCircle } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { Button } from '@/components/ui/button';

type AlertStatus = 'Pending' | 'Investigating' | 'Action Taken' | 'Dismissed';
type AlertType = 'Fake GPS' | 'Fake Payment' | 'Fraudulent Ride Activity';

interface FraudAlert {
  id: string;
  type: AlertType;
  actor: string;
  actorType: 'Driver' | 'Passenger';
  rideId?: string;
  riskScore: number;
  description: string;
  status: AlertStatus;
  date: string;
}

const FRAUD_ALERTS: FraudAlert[] = [
  { id: 'FA-2026-081', type: 'Fake GPS', actor: 'Vireak Chea', actorType: 'Driver', rideId: 'R-1092', riskScore: 92, description: 'Detected impossible travel speed and coordinate jumps masking route.', status: 'Pending', date: '2026-06-04' },
  { id: 'FA-2026-082', type: 'Fake Payment', actor: 'Sophea Sok', actorType: 'Passenger', rideId: 'R-1095', riskScore: 88, description: 'Multiple failed KHQR scans followed by immediate manual override.', status: 'Pending', date: '2026-06-04' },
  { id: 'FA-2026-083', type: 'Fraudulent Ride Activity', actor: 'Makara Chhun', actorType: 'Driver', riskScore: 75, description: 'High volume of short canceled rides immediately after accepting to collect bonuses.', status: 'Investigating', date: '2026-06-03' },
  { id: 'FA-2026-084', type: 'Fake GPS', actor: 'Chantha Ros', actorType: 'Driver', rideId: 'R-1044', riskScore: 45, description: 'Minor GPS drifting detected near airport block zone.', status: 'Dismissed', date: '2026-06-02' },
  { id: 'FA-2026-085', type: 'Fraudulent Ride Activity', actor: 'Lisa Wong', actorType: 'Passenger', riskScore: 95, description: 'Creating multiple accounts using same device ID to exploit promo codes.', status: 'Action Taken', date: '2026-06-01' },
];

const STATUS_META: Record<AlertStatus, { cls: string; icon: any; label: string }> = {
  'Pending':       { cls: 'bg-rose-500/10 text-rose-500 border-rose-500/20', icon: AlertOctagon, label: 'Pending Review' },
  'Investigating': { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Activity, label: 'Investigating' },
  'Action Taken':  { cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', icon: CheckCircle2, label: 'Action Taken' },
  'Dismissed':     { cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20', icon: XCircle, label: 'Dismissed' },
};

const RISK_COLORS = (score: number) => {
  if (score >= 90) return 'text-rose-500 bg-rose-500/10';
  if (score >= 70) return 'text-amber-500 bg-amber-500/10';
  return 'text-sky-500 bg-sky-500/10';
};

export default function FraudAlertsPage() {
  const [alerts, setAlerts] = useState<FraudAlert[]>(FRAUD_ALERTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AlertStatus>('All');
  
  const { openModal, addToast } = useUIStore();

  const filtered = alerts.filter(a => {
    const matchStatus = statusFilter === 'All' || a.status === statusFilter;
    const matchSearch = search === '' || a.actor.toLowerCase().includes(search.toLowerCase()) || a.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const updateStatus = (id: string, newStatus: AlertStatus) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
    
    const currentState = useUIStore.getState();
    if (currentState.activeModal === 'fraud-alert-detail' && currentState.modalData?.selectedAlert?.id === id) {
      useUIStore.setState({
        modalData: {
          ...currentState.modalData,
          selectedAlert: {
            ...currentState.modalData.selectedAlert,
            status: newStatus
          }
        }
      });
    }

    addToast({ title: 'Alert Updated', message: `Case marked as ${newStatus}`, type: 'success' });
  };

  return (
    <div className="flex flex-col flex-1 gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Security & Fraud</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Fraud Alerts</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Monitor system-detected suspicious activity and take immediate action.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Alerts" value={alerts.length.toString()} trend="+5 this week" icon={ShieldAlert} gradient="purple" sub="all time" variant="developer" />
        <StatCard label="Critical Risk" value={alerts.filter(a => a.riskScore >= 90 && a.status === 'Pending').length.toString()} trend="immediate action required" icon={AlertOctagon} gradient="red" sub="pending review" variant="developer" />
        <StatCard label="Investigating" value={alerts.filter(a => a.status === 'Investigating').length.toString()} trend="under review" icon={Activity} gradient="orange" sub="in progress" variant="developer" />
        <StatCard label="Action Taken" value={alerts.filter(a => a.status === 'Action Taken').length.toString()} trend="resolved securely" icon={CheckCircle2} gradient="green" sub="cases closed" variant="developer" />
      </div>

      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-white/[0.02] shadow-sm flex flex-col flex-1 min-h-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between bg-slate-50/50 dark:bg-white/[0.01] shrink-0">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">Security Alerts</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search actor or ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-rose-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
            </div>
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-rose-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                {(['All', 'Pending', 'Investigating', 'Action Taken', 'Dismissed'] as const).map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/20">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">No alerts found matching your criteria.</div>
          ) : filtered.map((a, i) => {
            const StatusMeta = STATUS_META[a.status];
            const StatusIcon = StatusMeta.icon;
            return (
              <div key={a.id} className={cn('group border-b border-slate-100/30 px-5 py-4 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40 cursor-pointer', i === filtered.length - 1 && 'border-b-0')}
                   onClick={() => openModal('fraud-alert-detail', { 
                     selectedAlert: a, 
                     updateStatus, 
                     showFeedback: (msg: string) => addToast({ title: 'System Action', message: msg, type: 'warning' }), 
                     STATUS_META, 
                     maxWidth: 'sm:max-w-4xl' 
                   })}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', StatusMeta.cls)}>
                      <StatusIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">{a.id}</span>
                        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider', RISK_COLORS(a.riskScore))}>Risk: {a.riskScore}/100</span>
                        <span className="text-[10px] text-slate-400">{a.type}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">{a.description}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                        <span>Actor: <span className="font-semibold text-slate-600 dark:text-slate-300">{a.actor} ({a.actorType})</span></span>
                        {a.rideId && <span>Ride: <span className="font-mono font-bold text-slate-500">{a.rideId}</span></span>}
                        <span>Detected: {a.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold', StatusMeta.cls)}>
                      <StatusIcon className="h-2.5 w-2.5" />{StatusMeta.label}
                    </span>
                    <Button
                      variant="destructive"
                      className="flex items-center gap-1.5 h-8 px-3 rounded-lg font-bold text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> Investigate
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
