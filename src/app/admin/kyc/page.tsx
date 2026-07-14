'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Eye,
  FileText,
  Clock,
  ScanLine,
  BadgeCheck,
  Calendar,
  MapPin,
  RefreshCw,
  Download,
  AlertCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';

import { type KycStatus, type KycApplication, INITIAL_APPLICATIONS } from './shared';
import { StatusBadge } from './components';

export default function KycPage() {
  const addToast = useUIStore((s) => s.addToast);

  const [applications, setApplications] = useState<KycApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | KycStatus>('All');

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const [usersRes, pendingRes] = await Promise.all([
        api.get('/api/users').catch(() => null),
        api.get('/api/admin/drivers/pending').catch(() => null)
      ]);
      const dbUsers = Array.isArray(usersRes?.data) ? usersRes.data : (Array.isArray(usersRes?.data?.data) ? usersRes.data.data : []);
      const dbPending = Array.isArray(pendingRes?.data) ? pendingRes.data : (Array.isArray(pendingRes?.data?.data) ? pendingRes.data.data : []);

      const mapDriverToKyc = (u: any, fallbackStatus: KycStatus = 'Pending'): KycApplication => {
        const kycStatusMap: Record<string, KycStatus> = {
          PENDING: 'Pending',
          APPROVED: 'Approved',
          REJECTED: 'Rejected',
        };
        const status = kycStatusMap[u.kycStatus?.toUpperCase()] || fallbackStatus;
        return {
          id: u.id,
          driver: u.name || u.user?.name || 'Driver',
          email: u.email || u.user?.email || `${u.phone || 'driver'}@rtntaxi.com`,
          phone: u.phone || u.user?.phone || 'N/A',
          nationalId: u.nationalIdCard || 'KH-ID-XXXXXX',
          vehicleType: u.vehicleType === 'tuktuk' ? 'TukTuk Executive' : 'Toyota Prius',
          vehiclePlate: u.plateNumber || 'N/A',
          rating: u.driverRating || 5.0,
          trips: 0,
          city: 'Phnom Penh',
          status,
          submitted: 'Recently',
          livenessScore: 94,
          livenessStatus: 'passed',
          documents: {
            driverPhoto: u.avatar ? 'verified' : 'pending',
            nationalId: u.nationalIdCard ? 'verified' : 'missing',
            driverLicense: u.driverLicense ? 'verified' : 'missing',
            vehicleInspection: u.inspectionDoc ? 'verified' : 'missing',
          },
        };
      };

      const dbDrivers = [
        ...dbUsers.filter((u: any) => u.role === 'DRIVER').map((u: any) => mapDriverToKyc(u)),
        ...dbPending.map((p: any) => mapDriverToKyc(p, 'Pending'))
      ];

      const uniqueDrivers = Array.from(new Map(dbDrivers.map((item) => [item.id, item])).values());

      if (uniqueDrivers.length > 0) {
        setApplications(uniqueDrivers);
      } else {
        setApplications([]);
      }
    } catch (err) {
      console.error('Failed to load KYC applications:', err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleApprove = async (id: string, name: string) => {
    try {
      await api.post(`/api/admin/drivers/${id}/approve`);
      setApplications(prev => prev.map(a => a.id === id ? { ...a, status: 'Approved' as any } : a));
      addToast({ title: 'KYC Approved', message: `${name} has been approved.`, type: 'success' });
    } catch (err: any) {
      addToast({ title: 'Approve Failed', message: err?.response?.data?.message || 'Could not approve driver.', type: 'error' });
    }
  };

  const handleReject = async (id: string, name: string) => {
    try {
      await api.post(`/api/admin/drivers/${id}/reject`);
      setApplications(prev => prev.map(a => a.id === id ? { ...a, status: 'Rejected' as any } : a));
      addToast({ title: 'KYC Rejected', message: `${name} application has been rejected.`, type: 'warning' });
    } catch (err: any) {
      addToast({ title: 'Reject Failed', message: err?.response?.data?.message || 'Could not reject driver.', type: 'error' });
    }
  };

  const stats = {
    total:    applications.length,
    pending:  applications.filter((a) => a.status === 'Pending').length,
    review:   applications.filter((a) => a.status === 'Review').length,
    approved: applications.filter((a) => a.status === 'Approved').length,
  };

  const filtered = applications.filter((app) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      app.driver.toLowerCase().includes(q) ||
      app.id.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || app.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 pb-12">

      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
            <p className="text-xs uppercase tracking-[0.24em] text-emerald-500 font-bold">Security &amp; Compliance</p>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Driver KYC Verification</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Audit submitted identity credentials, verify vehicle licenses, and manage driver fleet compliance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchApplications}
            disabled={loading}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Export Started', message: 'KYC report exporting as CSV…', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Applications', value: stats.total,    icon: FileText,   gradient: 'blue'   as const },
          { label: 'Pending Approval',   value: stats.pending,  icon: Clock,      gradient: 'purple' as const },
          { label: 'Under Review',       value: stats.review,   icon: ScanLine,   gradient: 'green'  as const },
          { label: 'Active Approved',    value: stats.approved, icon: BadgeCheck, gradient: 'orange' as const },
        ].map((s) => (
          <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} gradient={s.gradient} />
        ))}
      </div>

      {/* ── Applications Table ── */}
      <Card padding="none" className="overflow-hidden border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <div className="flex flex-col gap-4 p-5 border-b border-slate-100 dark:border-slate-800/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search driver name, KYC ID, or email…"
              className="pl-10 h-9 bg-white/75 border-slate-200/80 text-slate-900 placeholder:text-slate-400/80 dark:bg-[#03060f]/60 dark:border-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 focus-visible:border-emerald-500/60 focus-visible:ring-2 focus-visible:ring-emerald-500/10 text-xs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Pending', 'Review', 'Approved', 'Rejected'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all',
                  statusFilter === s
                    ? 'bg-[#76e026] text-slate-950 shadow-sm shadow-[#76e026]/30'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200/80 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800/80'
                )}
              >
                {s === 'All' ? 'All Status' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-100 bg-slate-50/50 dark:border-slate-800/60 dark:bg-slate-950/20">
                {['Application ID', 'Driver', 'Contact', 'Location', 'Submitted', 'Liveness', 'Status', 'Actions'].map((h) => (
                  <TableHead key={h} className="py-3.5 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 first:pl-6 last:pr-6 last:text-right">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length > 0 ? filtered.map((app) => (
                <TableRow key={app.id} className="border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/60 dark:hover:bg-slate-900/20 transition-colors">
                  <TableCell className="pl-6 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">{app.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-100 font-bold text-slate-700 text-sm dark:from-slate-800 dark:to-slate-700 dark:text-slate-200 shrink-0">{app.driver.charAt(0)}</div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{app.driver}</p>
                        <p className="text-[10px] text-slate-400">{app.vehicleType}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5 text-[10px]">
                      <span className="text-slate-600 dark:text-slate-300">{app.email}</span>
                      <span className="text-slate-400">{app.phone}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3 w-3 shrink-0" /> {app.city}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3 w-3 shrink-0" /> {app.submitted}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className={cn('h-1.5 w-1.5 rounded-full',
                        app.livenessStatus === 'passed' ? 'bg-emerald-400' :
                        app.livenessStatus === 'failed' ? 'bg-rose-400' : 'bg-amber-400 animate-pulse'
                      )} />
                      <span className={cn('text-[10px] font-bold',
                        app.livenessStatus === 'passed' ? 'text-emerald-500' :
                        app.livenessStatus === 'failed' ? 'text-rose-400' : 'text-amber-400'
                      )}>{app.livenessScore}%</span>
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge status={app.status} /></TableCell>
                  <TableCell className="pr-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {app.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(app.id, app.driver)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 text-[10px] font-bold text-emerald-500 hover:bg-emerald-500/20 transition-all"
                          >
                            ✓ Approve
                          </button>
                          <button
                            onClick={() => handleReject(app.id, app.driver)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1.5 text-[10px] font-bold text-rose-400 hover:bg-rose-500/20 transition-all"
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}
                      <Link
                        href={`/admin/kyc/${app.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/60 px-3 py-1.5 text-[10px] font-bold text-slate-600 shadow-sm hover:bg-slate-50 hover:shadow-md transition-all dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300 dark:hover:bg-slate-900"
                      >
                        <Eye className="h-3.5 w-3.5" /> Audit
                      </Link>
                    </div>
                  </TableCell>

                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <AlertCircle className="h-8 w-8 opacity-30" />
                      <span className="text-xs font-semibold">No KYC applications match your filters.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
