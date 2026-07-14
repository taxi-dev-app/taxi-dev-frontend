'use client';

import { useState, useEffect } from 'react';
import {
  ClipboardList, Search, Trash2, Server, Activity, Clock
} from 'lucide-react';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/stat-card';
import {
  getDeveloperAuditLogs, saveDeveloperAuditLogs, DeveloperAuditLog,
  getClientOrganizations
} from '../../admin/terminals/mock-db';

const CATEGORY_CLS: Record<string, { text: string; bg: string; border: string }> = {
  System:   { text: '#3b82f6', bg: 'rgba(59,130,246,0.1)',  border: 'rgba(59,130,246,0.25)' },
  Clients:  { text: '#8b5cf6', bg: 'rgba(139,92,246,0.1)',  border: 'rgba(139,92,246,0.25)' },
  Vehicles: { text: '#10b981', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.25)' },
  Payments: { text: '#06b6d4', bg: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.25)' },
  Features: { text: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)' },
};

const CATEGORIES = ['All', 'System', 'Clients', 'Vehicles', 'Payments', 'Features'] as const;
type CategoryFilter = typeof CATEGORIES[number];

export default function DeveloperAuditPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  const [logs, setLogs] = useState<DeveloperAuditLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [totalTenants, setTotalTenants] = useState(0);

  useEffect(() => {
    setLogs(getDeveloperAuditLogs());
    setTotalTenants(getClientOrganizations().length);
  }, []);

  const handleClearLogs = () => {
    if (confirm('Permanently clear all system deployment audit logs? This action is irreversible.')) {
      saveDeveloperAuditLogs([]);
      setLogs([]);
      addToast({ title: 'Logs Cleared', message: 'System deployment logs wiped.', type: 'warning' });
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesCat = categoryFilter === 'All' || log.category === categoryFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = log.action.toLowerCase().includes(q) ||
      log.operator.toLowerCase().includes(q) || log.details.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="flex flex-col flex-1 gap-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">Audit</p>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Platform Audit Logs</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Deployment audit trails, webhook setup records, and subscription modifications.</p>
        </div>
        <button
          onClick={handleClearLogs}
          className="flex items-center gap-2 text-[12px] font-bold text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 px-4 py-2.5 rounded-xl transition-all border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 hover:bg-rose-100 dark:hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Audit Trails
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Events"  value={logs.length}       icon={ClipboardList} gradient="blue"   variant="developer" />
        <StatCard label="API Gateway"   value="100% SLA"          icon={Activity}      gradient="green"  variant="developer" />
        <StatCard label="Client Nodes"  value={`${totalTenants} Active`} icon={Server} gradient="purple" variant="developer" />
      </div>

      {/* Table Card */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-white/[0.02] shadow-sm flex flex-col flex-1 min-h-0">

        {/* Table Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/70 bg-slate-50/50 dark:bg-white/[0.01] shrink-0">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-slate-400" />
            <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">System Activity Log</span>
            <span className="ml-1 text-[10px] font-bold rounded-full px-2 py-0.5 text-slate-500 bg-slate-100 dark:bg-white/5">
              {filteredLogs.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search logs..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-44 h-8 rounded-lg pl-9 pr-3 text-xs font-medium text-slate-700 dark:text-slate-300 placeholder-slate-400 outline-none transition-all border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 focus:border-indigo-400 dark:focus:border-indigo-500"
              />
            </div>

            {/* Category Tabs */}
            <div className="flex rounded-xl overflow-hidden gap-0.5 p-1 border border-slate-200 dark:border-slate-800/70 bg-slate-100 dark:bg-white/[0.03]">
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all',
                    categoryFilter === cat
                      ? 'bg-white dark:bg-white/10 text-slate-800 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  )}>
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-transparent">
                {['Log ID', 'Timestamp', 'Operator', 'Action', 'Details', 'Category'].map(h => (
                  <th key={h} className="px-5 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-sm text-slate-400">
                    No logs match your filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, i) => {
                  const catStyle = CATEGORY_CLS[log.category];
                  return (
                    <tr key={`${log.id}-${i}`} className="group transition-colors hover:bg-slate-50/60 dark:hover:bg-white/[0.02] border-b border-slate-50 dark:border-slate-800/40 last:border-0">
                      <td className="px-5 py-3.5">
                        <span className="text-[10px] font-mono text-slate-400">{log.id}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span className="font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{log.operator}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-bold text-slate-800 dark:text-white whitespace-nowrap">{log.action}</span>
                      </td>
                      <td className="px-5 py-3.5 max-w-[280px]">
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors" title={log.details}>{log.details}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {catStyle ? (
                          <span className="text-[9px] font-black uppercase tracking-wider rounded-full px-2.5 py-1"
                            style={{ color: catStyle.text, background: catStyle.bg, border: `1px solid ${catStyle.border}` }}>
                            {log.category}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">{log.category}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 px-5 py-3 bg-slate-50/30 dark:bg-transparent">
          <p className="text-[11px] text-slate-400">
            Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filteredLogs.length}</span> of{' '}
            <span className="font-semibold text-slate-600 dark:text-slate-300">{logs.length}</span> entries
          </p>
        </div>
      </div>
    </div>
  );
}
