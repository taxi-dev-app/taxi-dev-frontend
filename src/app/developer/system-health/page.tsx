'use client';

import { useState, useEffect } from 'react';
import {
  Activity, Server, Zap, BellRing, CreditCard, AlertTriangle,
  CheckCircle2, ShieldAlert, Cpu, RefreshCw, Clock, Wifi,
  ChevronDown, ChevronUp, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';


type IssueStatus = 'Critical' | 'Warning' | 'Resolved';

interface OpsIssue {
  id: string;
  service: string;
  title: string;
  description: string;
  status: IssueStatus;
  time: string;
}

interface QueueItem {
  id: string;
  type: string;
  payload: string;
  age: string;
  attempts: number;
  status: 'Pending' | 'Failed' | 'Processing';
}

const SYSTEM_SERVICES = [
  { id: 'api',     name: 'API Gateway',        value: '42ms',   unit: 'latency',   status: 'Operational', icon: Server },
  { id: 'server',  name: 'Server Compute',      value: '68%',    unit: 'CPU usage', status: 'Stable',      icon: Cpu },
  { id: 'socket',  name: 'Socket Connections',  value: '12,418', unit: 'active',    status: 'High Load',   icon: Zap },
  { id: 'notif',   name: 'Notification Queue',  value: '3',      unit: 'backlog',   status: 'Healthy',     icon: BellRing },
  { id: 'payment', name: 'Payment Queue',        value: '412',    unit: 'backlog',   status: 'Degraded',    icon: CreditCard },
  { id: 'maps',    name: 'Maps Service',         value: '65ms',   unit: 'latency',   status: 'Operational', icon: Activity },
];

const MOCK_ISSUES: OpsIssue[] = [
  { id: 'INC-901', service: 'Payment Queue',      title: 'ABA Gateway Latency',   description: 'Payment reconciliation is backing up due to high latency on the ABA API endpoint.',      status: 'Critical', time: '10 mins ago' },
  { id: 'INC-902', service: 'Socket Connections', title: 'Connection Spikes',     description: 'Rider app socket connections spiked during rainstorm surge. Auto-scaling triggered.',     status: 'Warning',  time: '25 mins ago' },
  { id: 'INC-899', service: 'Notification Queue', title: 'FCM Token Errors',      description: 'Batch push notifications failed due to invalid tokens in the legacy database.',           status: 'Resolved', time: '2 hours ago' },
];

const PAYMENT_QUEUE: QueueItem[] = [
  { id: 'PQ-9901', type: 'KHQR Verify',      payload: 'Trip R-1081 · $12.50',   age: '3s',  attempts: 1, status: 'Processing' },
  { id: 'PQ-9902', type: 'Wallet Topup',      payload: 'Driver #D044 · $50.00',  age: '8s',  attempts: 2, status: 'Pending' },
  { id: 'PQ-9903', type: 'ABA Reconcile',     payload: 'Batch #B-441',           age: '45s', attempts: 3, status: 'Failed' },
  { id: 'PQ-9904', type: 'Commission Deduct', payload: 'Trip R-1079 · $3.20',    age: '1m',  attempts: 1, status: 'Pending' },
  { id: 'PQ-9905', type: 'KHQR Verify',      payload: 'Trip R-1082 · $9.80',    age: '1m',  attempts: 1, status: 'Pending' },
  { id: 'PQ-9906', type: 'Refund Issue',      payload: 'Dispute DISP-202505-004',age: '2m',  attempts: 2, status: 'Failed' },
];

const NOTIFICATION_QUEUE: QueueItem[] = [
  { id: 'NQ-2201', type: 'Ride Assigned', payload: 'Passenger Kosal Vuthy',   age: '1s',  attempts: 1, status: 'Processing' },
  { id: 'NQ-2202', type: 'Driver Arrived', payload: 'Passenger Maya Lee',      age: '3s',  attempts: 1, status: 'Pending' },
  { id: 'NQ-2203', type: 'Promo Push',     payload: 'Segment: All Passengers', age: '10s', attempts: 1, status: 'Pending' },
];

const ISSUE_STATUS_CLS: Record<IssueStatus, string> = {
  Critical: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25',
  Warning:  'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/25',
  Resolved: 'bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700/50',
};

const QUEUE_STATUS_CLS: Record<QueueItem['status'], string> = {
  Processing: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/25',
  Pending:    'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/25',
  Failed:     'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25',
};

const SERVICE_COLORS: Record<string, { icon: string; badge: string }> = {
  api:     { icon: 'text-cyan-500 dark:text-cyan-400',    badge: 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-100 dark:border-cyan-500/20' },
  server:  { icon: 'text-emerald-500 dark:text-emerald-400', badge: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20' },
  socket:  { icon: 'text-amber-500 dark:text-amber-400',  badge: 'bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20' },
  notif:   { icon: 'text-indigo-500 dark:text-indigo-400',badge: 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-100 dark:border-indigo-500/20' },
  payment: { icon: 'text-rose-500 dark:text-rose-400',    badge: 'bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20' },
  maps:    { icon: 'text-teal-500 dark:text-teal-400',    badge: 'bg-teal-50 dark:bg-teal-500/10 border-teal-100 dark:border-teal-500/20' },
};

// ─── Queue Panel ──────────────────────────────────────────────────────────────

function QueuePanel({
  title, icon: Icon, items, iconCls, onRetry, onFlush,
}: {
  title: string; icon: React.ElementType; items: QueueItem[]; iconCls: string;
  onRetry: (id: string) => void; onFlush: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const failed = items.filter(i => i.status === 'Failed').length;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
      <div
        className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800/70 px-5 py-4 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <Icon className={cn('h-4 w-4 shrink-0', iconCls)} />
        <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex-1">{title}</h2>
        <div className="flex items-center gap-2">
          {failed > 0 && (
            <span className="rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 px-2 py-0.5 text-[9px] font-black tracking-wider">
              {failed} FAILED
            </span>
          )}
          <span className="rounded-full bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-450 border border-slate-200 dark:border-slate-800/60 px-2 py-0.5 text-[9px] font-black tracking-wider">
            {items.length} items
          </span>
          {expanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </div>
      </div>

      {expanded && (
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {items.map(item => (
            <div key={item.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono font-bold text-slate-400">{item.id}</span>
                  <span className={cn('rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-wide', QUEUE_STATUS_CLS[item.status])}>
                    {item.status}
                  </span>
                  <span className="text-[9px] text-slate-400 font-medium">Attempt {item.attempts}</span>
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{item.type}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">{item.payload}</p>
              </div>
              <div className="flex items-center gap-2.5 flex-shrink-0">
                <span className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                  <Clock className="h-3 w-3" /> {item.age}
                </span>
                {item.status === 'Failed' ? (
                  <button
                    onClick={(e) => { e.stopPropagation(); onRetry(item.id); }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-emerald-600 dark:text-emerald-450 hover:text-emerald-700 dark:hover:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/5 hover:bg-emerald-100 dark:hover:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 transition-all"
                  >
                    <RefreshCw className="h-2.5 w-2.5" /> Retry
                  </button>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); onFlush(item.id); }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 border border-slate-200 dark:border-slate-700/50 transition-all"
                  >
                    <X className="h-2.5 w-2.5" /> Flush
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SystemHealthPage() {
  const [issues, setIssues] = useState<OpsIssue[]>(MOCK_ISSUES);
  const [paymentQueue, setPaymentQueue] = useState<QueueItem[]>(PAYMENT_QUEUE);
  const [notifQueue, setNotifQueue] = useState<QueueItem[]>(NOTIFICATION_QUEUE);
  const [socketCount, setSocketCount] = useState(12418);
  const { addToast } = useUIStore();

  // Real backend health state variables
  const [dbStatus, setDbStatus] = useState<'Operational' | 'Degraded'>('Operational');
  const [redisStatus, setRedisStatus] = useState<'Operational' | 'Degraded'>('Operational');
  const [dbLatency, setDbLatency] = useState('2ms');
  const [notifBacklog, setNotifBacklog] = useState(0);
  const [dispatchBacklog, setDispatchBacklog] = useState(0);

  const fetchHealth = async () => {
    try {
      const res = await api.get('/api/health/ready');
      if (res?.data) {
        const { checks } = res.data;
        if (checks) {
          setDbStatus(checks.database?.status === 'UP' ? 'Operational' : 'Degraded');
          setRedisStatus(checks.redis?.status === 'UP' ? 'Operational' : 'Degraded');
          setDbLatency(checks.database?.responseMs ? `${checks.database.responseMs}ms` : '2ms');
          
          if (checks.queues) {
            setNotifBacklog(checks.queues.notification_waiting || 0);
            setDispatchBacklog(checks.queues.dispatch_waiting || 0);
          }
        }
      }
    } catch (err) {
      console.warn('[Health API] Failed to fetch ready status, using sandbox fallback:', err);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(() => {
      setSocketCount(prev => Math.max(10000, prev + Math.floor((Math.random() - 0.45) * 40)));
      fetchHealth();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const resolveIssue = (id: string) => {
    setIssues(prev => prev.map(i => i.id === id ? { ...i, status: 'Resolved' } : i));
    addToast({ title: 'Issue Resolved', message: `Incident ${id} marked as resolved.`, type: 'success' });
  };

  const retryQueue = (queueId: string, id: string) => {
    if (queueId === 'payment') setPaymentQueue(prev => prev.map(i => i.id === id ? { ...i, status: 'Processing', attempts: i.attempts + 1 } : i));
    else setNotifQueue(prev => prev.map(i => i.id === id ? { ...i, status: 'Processing', attempts: i.attempts + 1 } : i));
    addToast({ title: 'Retry Queued', message: `Job ${id} has been requeued.`, type: 'info' });
  };

  const flushQueue = (queueId: string, id: string) => {
    if (queueId === 'payment') setPaymentQueue(prev => prev.filter(i => i.id !== id));
    else setNotifQueue(prev => prev.filter(i => i.id !== id));
    addToast({ title: 'Job Flushed', message: `Job ${id} removed from queue.`, type: 'warning' });
  };

  // Map SYSTEM_SERVICES using the live API database state
  const services = SYSTEM_SERVICES.map(s => {
    if (s.id === 'api') return { ...s, value: dbLatency };
    if (s.id === 'socket') return { ...s, value: socketCount.toLocaleString(), status: redisStatus === 'Operational' ? 'Operational' : 'Degraded' };
    if (s.id === 'notif') return { ...s, value: notifBacklog.toString(), status: notifBacklog > 10 ? 'Degraded' : 'Healthy' };
    if (s.id === 'payment') return { ...s, status: dbStatus };
    return s;
  });

  return (
    <div className="flex flex-col flex-1 gap-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">Global Monitor</p>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">System Health</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Monitor infrastructure pulse, queues, and resolve operational issues in real-time.</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-blue-600 dark:text-blue-400 text-xs font-bold font-mono">
            <Wifi className="h-3.5 w-3.5" />
            <span>{socketCount.toLocaleString()}</span>
            <span className="text-[10px] font-medium opacity-70 lowercase">conns</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            System Live
          </div>
        </div>
      </div>

      {/* Service Meter Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {services.map((srv) => {
          const Icon = srv.icon;
          const colors = SERVICE_COLORS[srv.id] ?? SERVICE_COLORS.api;
          const isHealthy = ['Operational', 'Stable', 'Clear', 'Healthy'].includes(srv.status);
          const isDegraded = srv.status === 'Degraded';
          return (
            <div
              key={srv.id}
              className="relative overflow-hidden rounded-2xl p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.03] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex justify-between items-start mb-4">
                <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', colors.badge)}>
                  <Icon className={cn('h-4.5 w-4.5', colors.icon)} />
                </div>
                <span className={cn('text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border',
                  isHealthy   ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                  : isDegraded ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                  : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/25'
                )}>
                  {srv.status}
                </span>
              </div>

              <div>
                <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">{srv.name}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 tracking-tight">
                  {srv.id === 'socket' ? socketCount.toLocaleString() : srv.value}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-medium">{srv.unit}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Critical Alerts */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-white/[0.02] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between bg-slate-50/50 dark:bg-white/[0.01] shrink-0">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2.5">
            <ShieldAlert className="h-4 w-4 text-rose-500 dark:text-rose-400" /> Critical Alerts
          </h2>
          <span className="text-[9px] font-black uppercase tracking-wider rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25 px-2.5 py-0.5">
            {issues.filter(i => i.status !== 'Resolved').length} active
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="group flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between px-5 py-4 transition-colors hover:bg-slate-50/60 dark:hover:bg-white/[0.02]"
            >
              <div className="flex items-start gap-3.5">
                <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', ISSUE_STATUS_CLS[issue.status])}>
                  {issue.status === 'Resolved' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono font-bold text-slate-400">{issue.id}</span>
                    <span className={cn('rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider', ISSUE_STATUS_CLS[issue.status])}>{issue.status}</span>
                    <span className="text-[10px] text-slate-400 font-medium">{issue.time}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{issue.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-450 font-medium line-clamp-1">{issue.description}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => issue.status !== 'Resolved' && resolveIssue(issue.id)}
                  disabled={issue.status === 'Resolved'}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border',
                    issue.status === 'Resolved'
                      ? 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/15 opacity-60 cursor-default'
                      : 'text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 hover:bg-rose-100 dark:hover:bg-rose-500/10'
                  )}
                >
                  {issue.status === 'Resolved' ? 'Resolved' : 'Resolve Issue'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Queue Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <QueuePanel
          title="Payment Queue"
          icon={CreditCard}
          items={paymentQueue}
          iconCls="text-rose-500 dark:text-rose-400"
          onRetry={(id) => retryQueue('payment', id)}
          onFlush={(id) => flushQueue('payment', id)}
        />
        <QueuePanel
          title="Notification Queue"
          icon={BellRing}
          items={notifQueue}
          iconCls="text-blue-500 dark:text-blue-400"
          onRetry={(id) => retryQueue('notif', id)}
          onFlush={(id) => flushQueue('notif', id)}
        />
      </div>
    </div>
  );
}
