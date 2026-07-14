'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Server,
  CreditCard,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  Bell,
  BellOff,
  Search,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Eye,
  X,
  Info,
  Cpu,
  Layers,
  Activity,
  UserMinus,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard, type StatGradient } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type AlertSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
type AlertStatus = 'Active' | 'Acknowledged' | 'Resolved';
type AlertCategory = 'Fraud' | 'Server' | 'Payment' | 'Driver' | 'Surge';
type ActiveSubTab = 'alerts' | 'health';

interface SystemAlert {
  id: string;
  type: AlertCategory;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  source: string;
  timestamp: string;
  ago: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const ALERT_TREND = [
  { hour: '12am', alerts: 2 },
  { hour: '2am', alerts: 1 },
  { hour: '4am', alerts: 3 },
  { hour: '6am', alerts: 4 },
  { hour: '8am', alerts: 9 },
  { hour: '10am', alerts: 7 },
  { hour: '12pm', alerts: 5 },
  { hour: '2pm', alerts: 8 },
  { hour: '4pm', alerts: 11 },
  { hour: '6pm', alerts: 14 },
  { hour: '8pm', alerts: 10 },
  { hour: '10pm', alerts: 6 },
];

const ALL_ALERTS: SystemAlert[] = [
  {
    id: 'A-001', type: 'Fraud', severity: 'Critical', status: 'Active',
    title: 'Multiple failed KYC documents detected',
    message: 'Driver account D-0194 submitted 3 fraudulent identity documents within 24 hours. Account flagged for manual review.',
    source: 'KYC Engine', timestamp: '2026-05-29 09:14', ago: '12 min ago',
  },
  {
    id: 'A-002', type: 'Server', severity: 'High', status: 'Active',
    title: 'API latency spike in zone 3',
    message: 'Ride matching API response time exceeded 4000ms threshold for zone 3 (Downtown). Affecting ~200 active requests.',
    source: 'Infrastructure Monitor', timestamp: '2026-05-29 08:58', ago: '28 min ago',
  },
  {
    id: 'A-003', type: 'Fraud', severity: 'Critical', status: 'Acknowledged',
    title: 'Suspicious payout pattern — bulk request',
    message: 'Account W-0821 triggered 12 payout requests totalling $4,200 in under 6 minutes. Possible account takeover.',
    source: 'Fraud Detection', timestamp: '2026-05-29 08:32', ago: '54 min ago',
  },
  {
    id: 'A-004', type: 'Payment', severity: 'High', status: 'Active',
    title: 'KHQR gateway timeout rate elevated',
    message: 'KHQR payment gateway timeout rate at 8.4% (threshold: 3%). 142 transactions impacted in the last 30 minutes.',
    source: 'Payment Gateway', timestamp: '2026-05-29 08:21', ago: '1 hr ago',
  },
  {
    id: 'A-005', type: 'Surge', severity: 'Medium', status: 'Active',
    title: 'Demand surge 3.2× in Airport zone',
    message: 'Ride requests in Airport zone spiked to 3.2× normal demand. Only 6 available drivers in radius. ETA increasing.',
    source: 'Dispatch Engine', timestamp: '2026-05-29 08:05', ago: '1 hr 21 min ago',
  },
  {
    id: 'A-006', type: 'Driver', severity: 'Medium', status: 'Acknowledged',
    title: 'Driver idle time threshold exceeded',
    message: '18 drivers have been idle for over 45 minutes with app open. Auto-offline trigger may activate.',
    source: 'Driver Monitor', timestamp: '2026-05-29 07:50', ago: '1 hr 36 min ago',
  },
  {
    id: 'A-007', type: 'Server', severity: 'Critical', status: 'Active',
    title: 'Database replication lag — 14s behind',
    message: 'Read replica is 14 seconds behind primary. Real-time queries may return stale data. Investigate immediately.',
    source: 'DB Monitor', timestamp: '2026-05-29 07:30', ago: '1 hr 56 min ago',
  },
  {
    id: 'A-008', type: 'Payment', severity: 'Low', status: 'Resolved',
    title: 'ABA Pay reconciliation mismatch',
    message: 'Minor reconciliation mismatch of $12.40 on ABA Pay batch 2026-05-28-B3. Corrected automatically.',
    source: 'Finance Engine', timestamp: '2026-05-29 06:00', ago: '3 hr 26 min ago',
  },
  {
    id: 'A-009', type: 'Fraud', severity: 'High', status: 'Resolved',
    title: 'GPS spoofing attempt detected',
    message: 'Driver D-0482 GPS coordinates jumping erratically. Possible fare manipulation. Trip R-8821 suspended.',
    source: 'GPS Validator', timestamp: '2026-05-29 05:44', ago: '3 hr 42 min ago',
  },
  {
    id: 'A-010', type: 'Driver', severity: 'Low', status: 'Resolved',
    title: 'Low driver rating auto-flag',
    message: 'Driver Elijah Ray (D-002) dropped below 4.0 rating threshold after 5 consecutive 1-star rides.',
    source: 'Rating System', timestamp: '2026-05-29 04:20', ago: '5 hr 6 min ago',
  },
];

const SEVERITY_META: Record<AlertSeverity, { label: string; cls: string; bar: string; pulse: string }> = {
  Critical: { label: 'Critical', cls: 'bg-rose-500/12 text-rose-400 border border-rose-500/20', bar: 'bg-rose-500', pulse: 'bg-rose-500' },
  High:     { label: 'High',     cls: 'bg-orange-500/12 text-orange-400 border border-orange-500/20', bar: 'bg-orange-400', pulse: 'bg-orange-400' },
  Medium:   { label: 'Medium',   cls: 'bg-amber-500/12 text-amber-400 border border-amber-500/20', bar: 'bg-amber-400', pulse: 'bg-amber-400' },
  Low:      { label: 'Low',      cls: 'bg-sky-500/12 text-sky-400 border border-sky-500/20', bar: 'bg-sky-400', pulse: 'bg-sky-400' },
};

const STATUS_META: Record<AlertStatus, { icon: typeof CheckCircle2; label: string; cls: string }> = {
  Active:       { icon: AlertTriangle, label: 'Active',       cls: 'text-rose-400 bg-rose-500/10' },
  Acknowledged: { icon: Eye,           label: 'Acknowledged', cls: 'text-amber-400 bg-amber-500/10' },
  Resolved:     { icon: CheckCircle2,  label: 'Resolved',     cls: 'text-emerald-400 bg-emerald-500/10' },
};

const TYPE_META: Record<AlertCategory, { icon: typeof ShieldAlert; color: string; bg: string }> = {
  Fraud:   { icon: ShieldAlert,  color: 'text-rose-400',    bg: 'bg-rose-500/10' },
  Server:  { icon: Server,       color: 'text-violet-400',  bg: 'bg-violet-500/10' },
  Payment: { icon: CreditCard,   color: 'text-sky-400',     bg: 'bg-sky-500/10' },
  Driver:  { icon: AlertTriangle,color: 'text-amber-400',   bg: 'bg-amber-500/10' },
  Surge:   { icon: Zap,          color: 'text-emerald-500',   bg: 'bg-emerald-500/10' },
};

const STATUS_FILTERS  = ['All', 'Active', 'Acknowledged', 'Resolved'] as const;
const SEV_FILTERS     = ['All', 'Critical', 'High', 'Medium', 'Low'] as const;
const TYPE_FILTERS    = ['All', 'Fraud', 'Server', 'Payment', 'Driver', 'Surge'] as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({ card }: { card: { label: string; value: string; trend: string; trendValue: string; icon: any; color: string; bg: string; cardBg: string } }) {
  const Icon = card.icon;
  return (
    <Card className={cn('premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 backdrop-blur-xl shadow-sm transition-all duration-300', card.cardBg)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{card.value}</p>
          </div>
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl shadow-sm', card.bg)}>
            <Icon className={cn('h-4.5 w-4.5', card.color)} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1 text-xs">
          {card.trend === 'up'
            ? <ArrowUpRight className="h-3.5 w-3.5 text-rose-400" />
            : <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />}
          <span className={cn('font-bold', card.trend === 'up' ? 'text-rose-400' : 'text-emerald-500')}>{card.trendValue}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function AlertRow({
  alert,
  onDismiss,
  onResolve,
  onAcknowledge,
  onInvestigate,
}: {
  alert: SystemAlert;
  onDismiss: (id: string) => void;
  onResolve: (id: string) => void;
  onAcknowledge: (id: string) => void;
  onInvestigate: (alert: SystemAlert) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEVERITY_META[alert.severity];
  const stat = STATUS_META[alert.status];
  const typ = TYPE_META[alert.type];
  const TypeIcon = typ.icon;
  const StatIcon = stat.icon;

  return (
    <div className={cn(
      'group rounded-xl border transition-all duration-200',
      alert.status === 'Resolved'
        ? 'border-slate-200/50 bg-slate-50/40 dark:border-slate-800/30 dark:bg-slate-900/20 opacity-70'
        : alert.severity === 'Critical'
          ? 'border-rose-500/20 bg-rose-50/30 dark:border-rose-500/10 dark:bg-rose-500/5 hover:border-rose-500/30'
          : 'border-slate-200/60 bg-white/70 dark:border-slate-800/40 dark:bg-slate-900/30 hover:border-slate-300/70 dark:hover:border-slate-700/60',
    )}>
      {/* Alert row header */}
      <div className="flex items-start gap-3 p-4">
        {/* Severity pulse + icon */}
        <div className="relative shrink-0 mt-0.5">
          {alert.status === 'Active' && alert.severity === 'Critical' && (
            <span className={cn('absolute -inset-1 rounded-full animate-ping opacity-30', sev.pulse)} />
          )}
          <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl', typ.bg)}>
            <TypeIcon className={cn('h-4 w-4', typ.color)} />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">{alert.title}</span>
            <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider', sev.cls)}>
              {sev.label}
            </span>
            <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider', stat.cls)}>
              <StatIcon className="h-2.5 w-2.5" />
              {stat.label}
            </span>
          </div>
          <p className={cn(
            'text-xs text-slate-500 dark:text-slate-400 leading-relaxed transition-all',
            expanded ? '' : 'line-clamp-1',
          )}>
            {alert.message}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-400 dark:text-slate-500">
            <span className="flex items-center gap-1"><Info className="h-3 w-3" /> {alert.id}</span>
            <span className="flex items-center gap-1"><Server className="h-3 w-3" /> {alert.source}</span>
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {alert.ago}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title={expanded ? 'Collapse' : 'Expand'}
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
          </button>
          {alert.status !== 'Resolved' && (
            <button
              onClick={() => onResolve(alert.id)}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-500 dark:hover:bg-emerald-500/10"
              title="Mark resolved"
            >
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => onDismiss(alert.id)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-slate-200/50 px-4 py-3 dark:border-slate-800/30">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{alert.message}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <div className="rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-1.5 dark:border-slate-800/50 dark:bg-slate-800/30">
              <p className="text-[10px] text-slate-400 dark:text-slate-500">Alert ID</p>
              <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{alert.id}</p>
            </div>
            <div className="rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-1.5 dark:border-slate-800/50 dark:bg-slate-800/30">
              <p className="text-[10px] text-slate-400 dark:text-slate-500">Source</p>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{alert.source}</p>
            </div>
            <div className="rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-1.5 dark:border-slate-800/50 dark:bg-slate-800/30">
              <p className="text-[10px] text-slate-400 dark:text-slate-500">Timestamp</p>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{alert.timestamp}</p>
            </div>
            <div className="rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-1.5 dark:border-slate-800/50 dark:bg-slate-800/30">
              <p className="text-[10px] text-slate-400 dark:text-slate-500">Category</p>
              <p className={cn('text-xs font-bold', typ.color)}>{alert.type}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2 flex-wrap">
            {alert.status !== 'Resolved' && (
              <>
                <button
                  onClick={() => onResolve(alert.id)}
                  className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500 transition-colors hover:bg-emerald-500/20"
                >
                  Mark Resolved
                </button>
                <button
                  onClick={() => onAcknowledge(alert.id)}
                  className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-500 transition-colors hover:bg-amber-500/20"
                >
                  Acknowledge
                </button>
              </>
            )}
            {alert.type === 'Fraud' && (
              <button
                onClick={() => onInvestigate(alert)}
                className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 transition-colors hover:bg-rose-500/20 flex items-center gap-1"
              >
                <ShieldAlert className="h-3 w-3" /> Investigate Fraud
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── KPI Meta data for Dynamic Counts ────────────────────────────────────────

const ALERT_KPIS_META = [
  {
    id: 'critical',
    label: 'Critical',
    value: '3',
    trend: 'up',
    trendValue: '+2 today',
    icon: ShieldAlert,
    gradient: 'red' as StatGradient,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    cardBg: 'bg-gradient-to-br from-white to-rose-50/40 dark:from-[#1a0306] dark:to-[#02060f]',
  },
  {
    id: 'active',
    label: 'Active Alerts',
    value: '11',
    trend: 'up',
    trendValue: '+5 today',
    icon: Bell,
    gradient: 'purple' as StatGradient,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    cardBg: 'bg-gradient-to-br from-white to-amber-50/40 dark:from-[#1a0d00] dark:to-[#02060f]',
  },
  {
    id: 'resolved',
    label: 'Resolved Today',
    value: '28',
    trend: 'up',
    trendValue: '+8 vs yesterday',
    icon: CheckCircle2,
    gradient: 'green' as StatGradient,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    cardBg: 'bg-gradient-to-br from-white to-emerald-50/40 dark:from-[#041209] dark:to-[#02060f]',
  },
  {
    id: 'muted',
    label: 'Muted Rules',
    value: '4',
    trend: 'down',
    trendValue: '-1 this week',
    icon: BellOff,
    gradient: 'orange' as StatGradient,
    color: 'text-slate-400',
    bg: 'bg-slate-500/10',
    cardBg: 'bg-gradient-to-br from-white to-slate-50/40 dark:from-[#0a0a0a] dark:to-[#02060f]',
  },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AlertsPage() {
  const [activeTab, setActiveTab] = useState<ActiveSubTab>('alerts');
  const [alerts, setAlerts]     = useState<SystemAlert[]>(ALL_ALERTS);
  const [statusF, setStatusF]   = useState<typeof STATUS_FILTERS[number]>('All');
  const [sevF, setSevF]         = useState<typeof SEV_FILTERS[number]>('All');
  const [typeF, setTypeF]       = useState<typeof TYPE_FILTERS[number]>('All');
  const [search, setSearch]     = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [investigatingAlert, setInvestigatingAlert] = useState<SystemAlert | null>(null);

  // System health metrics simulation states
  const [systemLatency, setSystemLatency] = useState(42);
  const [activeSockets, setActiveSockets] = useState(14208);
  const [matchQueue, setMatchQueue] = useState(24);
  const [dbLag, setDbLag] = useState(0.2);
  const [diagnosticRunning, setDiagnosticRunning] = useState(false);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleResolve = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Resolved' } : a))
    );
    showFeedback(`Alert ${id} resolved successfully!`, 'success');
  };

  const handleAcknowledge = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Acknowledged' } : a))
    );
    showFeedback(`Alert ${id} marked as Acknowledged.`, 'success');
  };

  function dismissAlert(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    showFeedback(`Alert ${id} removed from dashboard.`, 'error');
  }

  // Security action triggers
  const handleSecuritySuspend = (driverId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === investigatingAlert?.id ? { ...a, status: 'Resolved' } : a))
    );
    setInvestigatingAlert(null);
    showFeedback(`Security Protocol: Driver ${driverId} suspended permanently. Telemetry records locked.`, 'success');
  };

  const handleSecurityWarn = (driverId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === investigatingAlert?.id ? { ...a, status: 'Acknowledged' } : a))
    );
    setInvestigatingAlert(null);
    showFeedback(`GPS warning dispatched to driver ${driverId}. Geofence boundaries recalculated.`, 'success');
  };

  // Diagnostic simulator
  const runDiagnosticTest = () => {
    setDiagnosticRunning(true);
    showFeedback('Running cluster verification diagnostics...');
    setTimeout(() => {
      setSystemLatency(31);
      setMatchQueue(0);
      setDbLag(0.05);
      setDiagnosticRunning(false);
      showFeedback('Diagnostic checks complete. All services nominal.', 'success');
    }, 2500);
  };

  const filtered = alerts.filter((a) => {
    const matchStatus = statusF === 'All' || a.status === statusF;
    const matchSev    = sevF === 'All'    || a.severity === sevF;
    const matchType   = typeF === 'All'   || a.type === typeF;
    const q = search.toLowerCase();
    const matchSearch = q === '' || a.title.toLowerCase().includes(q) || a.message.toLowerCase().includes(q) || a.id.toLowerCase().includes(q);
    return matchStatus && matchSev && matchType && matchSearch;
  });

  // Dynamic KPI counts
  const criticalCount = alerts.filter((a) => a.severity === 'Critical' && a.status === 'Active').length;
  const activeCount = alerts.filter((a) => a.status === 'Active').length;
  const resolvedCount = alerts.filter((a) => a.status === 'Resolved').length;

  const dynamicKpis = [
    {
      ...ALERT_KPIS_META[0],
      value: criticalCount.toString(),
    },
    {
      ...ALERT_KPIS_META[1],
      value: activeCount.toString(),
    },
    {
      ...ALERT_KPIS_META[2],
      value: (resolvedCount + 28).toString(), // initial mock base is 28
    },
    {
      ...ALERT_KPIS_META[3],
    }
  ];

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-300 transform scale-100 translate-y-0',
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          )}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="System Monitoring"
          title="Alerts & Incidents"
          description="Monitor fraud warnings, payment failures, server issues, and emergency notifications in real-time."
        />
        <div className="flex shrink-0 items-center gap-2">
          {/* Sub tab selectors */}
          <div className="flex border border-slate-200 dark:border-slate-800/80 rounded-xl bg-white/70 dark:bg-slate-950 p-1">
            <button
              onClick={() => setActiveTab('alerts')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                activeTab === 'alerts'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/10'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
              )}
            >
              Incident Logs
            </button>
            <button
              onClick={() => setActiveTab('health')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all',
                activeTab === 'health'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/10'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
              )}
            >
              System Health
            </button>
          </div>
          <button
            onClick={() => showFeedback('Re-synchronized incident telemetry with monitoring brokers')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-950/75 dark:text-slate-300 dark:hover:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Dashboard
          </button>
        </div>
      </div>

      {activeTab === 'alerts' ? (
        <>
          {/* KPI Row */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {dynamicKpis.map((card) => <KpiCard key={card.id} card={card} />)}
          </div>

          {/* Charts + Category breakdown */}
          <div className="grid gap-4 lg:grid-cols-7">
            {/* Alert trend */}
            <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Alert Volume — Today (Hourly)
                  </CardTitle>
                  <span className="rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-bold text-rose-400">Live</span>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ALERT_TREND} margin={{ top: 6, right: 4, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#fb7185" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="hour" stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} interval={2} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                        formatter={(v: number) => [v, 'Alerts']}
                      />
                      <Area type="monotone" dataKey="alerts" stroke="#fb7185" strokeWidth={2.5} fill="url(#alertGrad)" dot={false} activeDot={{ r: 4, fill: '#fb7185' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Category breakdown */}
            <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Breakdown</h2>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">By Severity</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Critical', 'High', 'Medium', 'Low'] as AlertSeverity[]).map((sev) => {
                      const count = alerts.filter((a) => a.severity === sev).length;
                      const meta = SEVERITY_META[sev];
                      return (
                        <div key={sev} className={cn('rounded-xl border p-3 text-center transition-all hover:scale-[1.03]', meta.cls)}>
                          <p className="text-xl font-bold">{count}</p>
                          <p className="text-[10px] font-semibold uppercase tracking-wide">{sev}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">By Category</p>
                  <div className="space-y-2">
                    {(['Fraud', 'Server', 'Payment', 'Driver', 'Surge'] as AlertCategory[]).map((cat) => {
                      const count = alerts.filter((a) => a.type === cat).length;
                      const total = alerts.length;
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      const meta = TYPE_META[cat];
                      const Icon = meta.icon;
                      return (
                        <div key={cat} className="flex items-center gap-2">
                          <div className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-lg', meta.bg)}>
                            <Icon className={cn('h-3 w-3', meta.color)} />
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between mb-0.5">
                              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-350">{cat}</span>
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{count}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/60 overflow-hidden">
                              <div className={cn('h-full rounded-full', meta.bg.replace('/10', '/60'))} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Alert list */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                All Alerts
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search alerts…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition-all focus:border-rose-400/50 focus:ring-2 focus:ring-rose-400/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200 dark:placeholder-slate-500"
                  />
                </div>
                <div className="relative">
                  <select value={typeF} onChange={(e) => setTypeF(e.target.value as typeof TYPE_FILTERS[number])}
                    className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-rose-400/50 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                    {TYPE_FILTERS.map((f) => <option key={f}>{f}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
                <div className="relative">
                  <select value={sevF} onChange={(e) => setSevF(e.target.value as typeof SEV_FILTERS[number])}
                    className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-rose-400/50 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                    {SEV_FILTERS.map((f) => <option key={f}>{f}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
                <div className="flex items-center gap-1">
                  {STATUS_FILTERS.map((f) => (
                    <button key={f} onClick={() => setStatusF(f)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-all',
                        statusF === f
                          ? 'bg-rose-500 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/50 dark:text-slate-400',
                      )}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 p-4">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-14">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400/40" />
                  <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">No alerts match your filters.</p>
                  <p className="text-xs text-slate-300 dark:text-slate-600">All clear! 🎉</p>
                </div>
              ) : (
                filtered.map((alert) => (
                  <AlertRow
                    key={alert.id}
                    alert={alert}
                    onDismiss={dismissAlert}
                    onResolve={handleResolve}
                    onAcknowledge={handleAcknowledge}
                    onInvestigate={(a) => setInvestigatingAlert(a)}
                  />
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of{' '}
                <span className="font-semibold text-slate-600 dark:text-slate-300">{alerts.length}</span> alerts
              </p>
              <span className="text-[10px] text-slate-400">
                {alerts.filter(a => a.status === 'Active').length} active · {alerts.filter(a => a.status === 'Resolved').length} resolved
              </span>
            </div>
          </Card>
        </>
      ) : (
        /* ─── SYSTEM HEALTH TELEMETRY TAB ──────────────────────────────────── */
        <div className="space-y-6 animate-fade-in">
          {/* Telemetry KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="bg-gradient-to-br from-white to-emerald-50/20 dark:from-[#05140d]/40 dark:to-[#02060f] border-slate-200 dark:border-slate-900/40 p-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-widest">Global API Latency</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{systemLatency} ms</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Activity className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="text-[10px] text-emerald-500 font-semibold mt-3 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                SLA boundary 150ms nominal
              </p>
            </Card>

            <Card className="bg-gradient-to-br from-white to-sky-50/20 dark:from-[#03101c]/40 dark:to-[#02060f] border-slate-200 dark:border-slate-900/40 p-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-widest">Active WebSocket Sockets</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{activeSockets.toLocaleString()}</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center">
                  <Layers className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="text-[10px] text-sky-400 font-semibold mt-3">
                Drivers: 4,198 · Passengers: 10,010
              </p>
            </Card>

            <Card className={cn(
              "border-slate-200 dark:border-slate-900/40 p-5 transition-colors",
              matchQueue > 0
                ? "bg-gradient-to-br from-white to-amber-50/20 dark:from-[#1b0e02]/40 dark:to-[#02060f]"
                : "bg-gradient-to-br from-white to-emerald-50/20 dark:from-[#05140d]/40 dark:to-[#02060f]"
            )}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-widest">Match Engine Queue Size</p>
                  <p className={cn("text-2xl font-black mt-1", matchQueue > 0 ? "text-amber-500" : "text-emerald-500")}>
                    {matchQueue} requests
                  </p>
                </div>
                <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center", matchQueue > 0 ? "bg-amber-500/10 text-amber-500" : "bg-emerald-500/10 text-emerald-500")}>
                  <Cpu className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-3">
                Matching process latency: 0.15s
              </p>
            </Card>

            <Card className="bg-gradient-to-br from-white to-violet-50/20 dark:from-[#110522]/40 dark:to-[#02060f] border-slate-200 dark:border-slate-900/40 p-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-widest">DB Replication Lag</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{dbLag}s</p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center">
                  <Server className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="text-[10px] text-violet-400 font-semibold mt-3">
                Read replica cluster healthy
              </p>
            </Card>
          </div>

          {/* Telemetry Workers and Live Simulator */}
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="premium-glow-card lg:col-span-8 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="border-b border-slate-100/60 px-5 py-4 dark:border-slate-800/40 flex justify-between items-center">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Worker Nodes Telemetry Grid
                </h2>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>

              <div className="p-5 space-y-4">
                {[
                  { name: 'matching-worker-phnompenh-01', cpu: 32, ram: 61, status: 'Active', latency: '11ms', load: 'Nominal' },
                  { name: 'matching-worker-phnompenh-02', cpu: 41, ram: 54, status: 'Active', latency: '14ms', load: 'Nominal' },
                  { name: 'matching-worker-siemreap-01', cpu: 22, ram: 45, status: 'Active', latency: '21ms', load: 'Low Load' },
                  { name: 'gis-route-engine-cluster-01', cpu: 85, ram: 89, status: 'High Load', latency: '65ms', load: 'Peak demand warning' },
                  { name: 'khqr-reconciliation-daemon', cpu: 8, ram: 28, status: 'Idle', latency: '8ms', load: 'Standby' },
                ].map((node) => (
                  <div key={node.name} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-855 dark:text-slate-200 flex items-center gap-1.5">
                        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", node.status === 'Active' ? 'bg-emerald-500' : node.status === 'High Load' ? 'bg-amber-500 animate-pulse' : 'bg-slate-400')} />
                        {node.name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-semibold">{node.load}</p>
                    </div>

                    <div className="flex gap-6 items-center text-xs font-semibold">
                      <div className="space-y-1">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">CPU</span>
                        <div className="flex items-center gap-1.5">
                          <span className={cn("font-mono font-extrabold", node.cpu > 80 ? "text-amber-500" : "text-slate-850 dark:text-white")}>{node.cpu}%</span>
                          <div className="h-1.5 w-16 rounded-full bg-slate-205 dark:bg-slate-800 overflow-hidden">
                            <div className={cn("h-full rounded-full", node.cpu > 80 ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${node.cpu}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">RAM</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 font-bold">{node.ram}%</span>
                      </div>

                      <div className="text-right">
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">Ping</span>
                        <span className="font-mono text-slate-750 dark:text-slate-200 font-bold">{node.latency}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl p-5 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Activity className="h-4.5 w-4.5 text-emerald-400" />
                  Health Orchestrator
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed">
                  RTN match clustering uses self-healing Kubernetes node pools. If match queue lag or broker latency breaks threshold policies, automatically spawn dynamic replica instances.
                </p>

                <div className="p-4 rounded-xl border border-emerald-500/20 bg-gradient-to-br from-[#76e026]/5 to-transparent space-y-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Match Engines</p>
                  <p className="text-sm font-black text-emerald-500">3 Nodes Active</p>
                  <p className="text-[9px] text-slate-400">Scale limit threshold is set to 8 concurrent nodes</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/40 mt-4">
                <Button
                  disabled={diagnosticRunning}
                  onClick={runDiagnosticTest}
                  className="w-full h-11 bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 rounded-xl text-xs font-bold shadow-[0_4px_12px_rgba(118,224,38,0.3)] disabled:opacity-50"
                >
                  {diagnosticRunning ? (
                    <>
                      <RefreshCw className="mr-1.5 h-4 w-4 animate-spin" /> Verifying Nodes...
                    </>
                  ) : (
                    'Run Cluster Diagnostic'
                  )}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Security Fraud Incident Investigation Modal */}
      {investigatingAlert && (
        <Dialog open={!!investigatingAlert} onOpenChange={(open) => !open && setInvestigatingAlert(null)}>
          <DialogContent className="sm:max-w-2xl bg-white dark:bg-[#090f1d] border border-slate-205/50 dark:border-slate-800/50 rounded-3xl shadow-2xl overflow-hidden p-0">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-rose-500 via-red-650 to-orange-400 opacity-90 pointer-events-none" />

            <DialogHeader className="p-6 pb-4">
              <DialogTitle className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
                  <ShieldAlert className="h-4.5 w-4.5" />
                </span>
                Security Incident Investigation
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-1">
                Validate suspicious patterns, fraud attempts, or system policy violations.
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 pt-0 space-y-4">
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-rose-400 font-bold uppercase tracking-wider text-[10px]">Incident Details</span>
                  <span className="font-mono font-bold text-rose-450">{investigatingAlert.id}</span>
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-snug">{investigatingAlert.title}</p>
                <p className="text-[11px] text-slate-550 leading-relaxed">{investigatingAlert.message}</p>
              </div>

              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-4 space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/35">
                  <span className="text-slate-400 font-semibold">Flagged Account</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">D-0194 (Driver)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/35">
                  <span className="text-slate-400 font-semibold">Incident Source</span>
                  <span className="font-bold text-slate-750 dark:text-slate-300">{investigatingAlert.source}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400 font-semibold">Logged Timestamp</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-400">{investigatingAlert.timestamp}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  onClick={() => handleSecuritySuspend('D-0194')}
                  className="w-full h-10 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-rose-500/10"
                >
                  <UserMinus className="h-4 w-4" /> Suspend Driver Account
                </Button>
                <Button
                  onClick={() => handleSecurityWarn('D-0194')}
                  className="w-full h-10 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/10"
                >
                  <AlertTriangle className="h-4 w-4" /> Issue Warning Notification
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setInvestigatingAlert(null)}
                  className="w-full h-10 border border-slate-200 dark:border-slate-800 text-slate-500 rounded-xl text-xs font-semibold"
                >
                  Cancel Investigation
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
