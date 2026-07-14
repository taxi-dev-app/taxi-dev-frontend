'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield, Key, Clock, Smartphone, Trash2, Activity,
  Globe, Laptop, AlertTriangle, CheckCircle2, XCircle, LogOut, Search, RotateCw
} from 'lucide-react';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/stat-card';
import {
  getDevSessions, saveDevSessions, DevSession,
  getDevLoginHistory, saveDevLoginHistory, DevLoginRecord
} from '../../admin/terminals/mock-db';
import { api } from '@/lib/axios';


const STATUS_CONFIG: Record<string, { badgeCls: string; label: string }> = {
  SUCCESS:         { badgeCls: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25', label: 'Success' },
  PENDING_2FA:     { badgeCls: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/25',                   label: 'Pending 2FA' },
  FAILED_PASSWORD: { badgeCls: 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-500/25',                   label: 'Failed' },
  FAILED_2FA:      { badgeCls: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/25',             label: 'Failed 2FA' },
};

type StatusFilterType = 'ALL' | 'SUCCESS' | 'FAILED' | 'PENDING_2FA';

export default function DeveloperSecurityPage() {
  const router = useRouter();
  const addToast = useUIStore((state: any) => state.addToast);
  const [sessions, setSessions] = useState<DevSession[]>([]);
  const [history, setHistory] = useState<DevLoginRecord[]>([]);
  const [currentSessionToken, setCurrentSessionToken] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await api.get('/api/auth/sessions');
      if (res?.data && Array.isArray(res.data)) {
        const mapped: DevSession[] = res.data.map((s: any) => ({
          id: s.id,
          email: 'dev@rtntaxi.com',
          token: s.token || s.id,
          loggedInAt: s.createdAt || new Date().toISOString(),
          ipAddress: s.ipAddress || '127.0.0.1',
          device: s.userAgent || 'Chrome (Simulated)',
          location: 'Phnom Penh, KH'
        }));
        setSessions(mapped);
      } else {
        setSessions(getDevSessions());
      }
    } catch (err) {
      console.warn('[Sessions API] Connection skipped, using local fallback:', err);
      setSessions(getDevSessions());
    }

    setHistory(getDevLoginHistory());
    if (typeof window !== 'undefined') {
      const cur = localStorage.getItem('rtn_dev_session');
      if (cur) { try { setCurrentSessionToken(JSON.parse(cur).token || ''); } catch {} }
    }
  };

  const handleRevokeSession = async (id: string, token: string) => {
    const isCurrent = token === currentSessionToken;
    const msg = isCurrent
      ? 'You are about to revoke YOUR CURRENT session. You will be logged out immediately. Proceed?'
      : 'Terminate this remote session? The user will be locked out immediately.';
    if (confirm(msg)) {
      try {
        await api.delete(`/api/auth/sessions/${id}`);
        addToast({ title: isCurrent ? 'Session Terminated' : 'Remote Session Revoked', message: isCurrent ? 'Your active token has been invalidated.' : 'Session revoked successfully.', type: isCurrent ? 'warning' : 'success' });
        loadData();
      } catch (err) {
        const updated = sessions.filter(s => s.id !== id);
        saveDevSessions(updated);
        setSessions(updated);
        addToast({ title: 'Sandbox Mode Active', message: 'Local session cleared.', type: 'info' });
      }
      if (isCurrent) { localStorage.removeItem('rtn_dev_session'); router.push('/login'); }
    }
  };

  const handleRevokeAllOthers = async () => {
    if (confirm('Terminate ALL other active sessions? This will log out all other devices.')) {
      try {
        await api.delete('/api/auth/sessions');
        addToast({ title: 'All Sessions Cleared', message: 'All other developer terminals signed out.', type: 'warning' });
        loadData();
      } catch (err) {
        const current = sessions.find(s => s.token === currentSessionToken);
        const updated = current ? [current] : [];
        saveDevSessions(updated);
        setSessions(updated);
        addToast({ title: 'Sandbox Mode Active', message: 'Cleared other local sessions.', type: 'info' });
      }
    }
  };

  const handleClearHistory = () => {
    if (confirm('Permanently clear the login history? This action is irreversible.')) {
      saveDevLoginHistory([]);
      setHistory([]);
      addToast({ title: 'Logs Cleared', message: 'Login audit history wiped.', type: 'warning' });
    }
  };

  const successCount = history.filter(h => h.status === 'SUCCESS').length;
  const successRate = history.length > 0 ? Math.round((successCount / history.length) * 100) : 100;
  const failedCount = history.length - successCount;

  const filteredHistory = history.filter(r => {
    const matchStatus = statusFilter === 'ALL' ||
      (statusFilter === 'SUCCESS' && r.status === 'SUCCESS') ||
      (statusFilter === 'PENDING_2FA' && r.status === 'PENDING_2FA') ||
      (statusFilter === 'FAILED' && (r.status === 'FAILED_PASSWORD' || r.status === 'FAILED_2FA'));
    const q = searchQuery.toLowerCase();
    return matchStatus && (r.email.toLowerCase().includes(q) || r.details.toLowerCase().includes(q) || r.ipAddress.toLowerCase().includes(q));
  });

  const getDeviceIcon = (d: string) => d.toLowerCase().includes('phone') || d.toLowerCase().includes('iphone') || d.toLowerCase().includes('android') ? Smartphone : Laptop;

  return (
    <div className="flex flex-col flex-1 gap-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">Security & Ops</p>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Security & Sessions</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Audit login attempts, inspect signed tokens, and revoke developer sessions.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleRevokeAllOthers} disabled={sessions.length <= 1}
            className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl transition-all disabled:opacity-30 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 bg-amber-50 dark:bg-amber-500/5 hover:bg-amber-100 dark:hover:bg-amber-500/10">
            <AlertTriangle className="h-3.5 w-3.5" /> Revoke Others
          </button>
          <button onClick={handleClearHistory}
            className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl transition-all text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 hover:bg-rose-100 dark:hover:bg-rose-500/10">
            <Trash2 className="h-3.5 w-3.5" /> Clear Logs
          </button>
          <button onClick={loadData}
            className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl transition-all text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] hover:bg-slate-50 dark:hover:bg-white/5">
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Active Sessions"   value={sessions.length}    icon={Shield}        gradient="green"  variant="developer" />
        <StatCard label="Auth Success Rate" value={`${successRate}%`}  icon={Activity}      gradient="blue"   variant="developer" />
        <StatCard label="Failed Attempts"   value={failedCount}        icon={XCircle}       gradient="red"    variant="developer" />
        <StatCard label="2FA Protection"    value="SMS OTP"            icon={Key}           gradient="purple" variant="developer" />
      </div>

      {/* Active Sessions Table */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-white/[0.02] shadow-sm flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-white/[0.01] shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
            <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Active Developer Sessions</span>
            <span className="ml-1 text-[10px] font-bold rounded-full px-2 py-0.5 text-slate-500 bg-slate-100 dark:bg-white/5">{sessions.length}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-transparent">
                {['Device', 'Email', 'IP Address', 'Location', 'Login Time', 'Token', 'Action'].map(h => (
                  <th key={h} className="px-5 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-16 text-center text-sm text-slate-400">No active sessions found.</td></tr>
              ) : sessions.map((sess, i) => {
                const isCurrent = sess.token === currentSessionToken;
                const DevIcon = getDeviceIcon(sess.device);
                return (
                  <tr key={`${sess.id}-${i}`} className={cn('group transition-colors border-b border-slate-50 dark:border-slate-800/40 last:border-0',
                    isCurrent ? 'bg-emerald-50/40 dark:bg-emerald-500/5 hover:bg-emerald-50/70 dark:hover:bg-emerald-500/8' : 'hover:bg-slate-50/60 dark:hover:bg-white/[0.02]')}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <DevIcon className={cn('h-4 w-4', isCurrent ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-400')} />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{sess.device}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><span className="text-xs font-mono text-slate-500 dark:text-slate-400">{sess.email}</span></td>
                    <td className="px-5 py-3.5"><span className="text-xs font-mono text-slate-400">{sess.ipAddress}</span></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Globe className="h-3.5 w-3.5 shrink-0" />{sess.location}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                        <Clock className="h-3 w-3" />{new Date(sess.loggedInAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><code className="text-[10px] font-mono text-slate-400">{sess.token.slice(0, 16)}…</code></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {isCurrent && (
                          <span className="text-[9px] font-black rounded-full px-2 py-0.5 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25">
                            CURRENT
                          </span>
                        )}
                        <button onClick={() => handleRevokeSession(sess.id, sess.token)}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-rose-400/70 hover:text-rose-500 dark:hover:text-rose-400 px-2.5 py-1.5 rounded-lg transition-all hover:bg-rose-50 dark:hover:bg-rose-500/10">
                          <LogOut className="h-3 w-3" /> Revoke
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Login History Table */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-white/[0.02] shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.01]">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-slate-400" />
            <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">Login History</span>
            <span className="ml-1 text-[10px] font-bold rounded-full px-2 py-0.5 text-slate-500 bg-slate-100 dark:bg-white/5">{filteredHistory.length}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                className="w-44 h-8 rounded-lg pl-9 pr-3 text-xs font-medium text-slate-700 dark:text-slate-300 placeholder-slate-400 outline-none border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 focus:border-indigo-400 dark:focus:border-indigo-500" />
            </div>
            <div className="flex gap-0.5 rounded-xl p-1 border border-slate-200 dark:border-slate-800/70 bg-slate-100 dark:bg-white/[0.03]">
              {(['ALL', 'SUCCESS', 'FAILED', 'PENDING_2FA'] as const).map(tab => (
                <button key={tab} onClick={() => setStatusFilter(tab)}
                  className={cn('px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all',
                    statusFilter === tab
                      ? 'bg-white dark:bg-white/10 text-slate-800 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200')}>
                  {tab.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-transparent">
                {['ID', 'Timestamp', 'Email', 'Status', 'IP Address', 'Location', 'Device', 'Details'].map(h => (
                  <th key={h} className="px-5 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-16 text-center text-sm text-slate-400">No records match your filters.</td></tr>
              ) : filteredHistory.map((rec, i) => {
                const sc = STATUS_CONFIG[rec.status] ?? STATUS_CONFIG.FAILED_PASSWORD;
                return (
                  <tr key={`${rec.id}-${i}`} className="group transition-colors hover:bg-slate-50/60 dark:hover:bg-white/[0.02] border-b border-slate-50 dark:border-slate-800/40 last:border-0">
                    <td className="px-5 py-3.5"><span className="text-[10px] font-mono text-slate-400">{rec.id}</span></td>
                    <td className="px-5 py-3.5"><span className="text-[11px] font-mono text-slate-400">{new Date(rec.timestamp).toLocaleString()}</span></td>
                    <td className="px-5 py-3.5"><span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{rec.email}</span></td>
                    <td className="px-5 py-3.5">
                      <span className={cn('text-[9px] font-black uppercase tracking-wider rounded-full px-2.5 py-1 border', sc.badgeCls)}>
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5"><span className="text-[11px] font-mono text-slate-400">{rec.ipAddress}</span></td>
                    <td className="px-5 py-3.5"><span className="text-xs text-slate-500 dark:text-slate-400">{rec.location}</span></td>
                    <td className="px-5 py-3.5 max-w-[140px]"><span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">{rec.device}</span></td>
                    <td className="px-5 py-3.5 max-w-[200px]">
                      <p className="text-[11px] text-slate-400 italic truncate group-hover:text-slate-500 dark:group-hover:text-slate-300 transition-colors" title={rec.details}>"{rec.details}"</p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
