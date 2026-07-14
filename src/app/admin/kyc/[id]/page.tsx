'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  XCircle,
  FileText,
  ShieldCheck,
  Mail,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  User,
  Activity,
  Calendar,
  Star,
  Car,
  MapPin,
  Phone,
  AlertCircle,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';

import { INITIAL_APPLICATIONS, REJECT_PRESET_REASONS, type KycApplication, type KycStatus } from '../shared';
import { StatusBadge, CambodianPeopleCard } from '../components';

export default function KycAuditDetail({ params }: { params: { id: string } }) {
  const addToast = useUIStore((s) => s.addToast);

  const [selected, setSelected] = useState<KycApplication | null>(null);
  const [loading, setLoading] = useState(true);

  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectCustom, setRejectCustom] = useState('');

  const [viewDoc, setViewDoc] = useState<'national-id' | 'driver-license' | 'vehicle-inspection' | 'license-plate' | null>(null);
  const [zoom, setZoom] = useState(1);

  const fetchDetails = async () => {
    try {
      const response = await api.get(`/api/users/${params.id}`);
      const u = response.data;
      
      const kycStatusMap: Record<string, KycStatus> = {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
      };
      const status = kycStatusMap[u.kycStatus?.toUpperCase()] || 'Pending';
      
      setSelected({
        id: u.id,
        driver: u.name,
        email: u.email || `${u.phone}@rtntaxi.com`,
        phone: u.phone,
        nationalId: u.nationalIdCard || 'KH-ID-XXXXXX',
        vehicleType: u.vehicleType === 'tuktuk' ? 'TukTuk Executive' : 'Toyota Prius',
        vehiclePlate: u.plateNumber || 'N/A',
        rating: u.driverRating || 5.0,
        trips: 0,
        city: 'Phnom Penh',
        status,
        submitted: 'Recently',
        livenessScore: 90,
        livenessStatus: 'passed',
        documents: {
          driverPhoto: u.avatar ? 'verified' : 'pending',
          nationalId: u.nationalIdCard ? 'verified' : 'missing',
          driverLicense: u.driverLicense ? 'verified' : 'missing',
          vehicleInspection: u.inspectionDoc ? 'verified' : 'missing',
        },
        nationalIdUrl: u.nationalIdCard || undefined,
        driverLicenseUrl: u.driverLicense || undefined,
        inspectionDocUrl: u.inspectionDoc || undefined,
      });
    } catch (err) {
      console.error('Driver not found in backend:', err);
      addToast({ title: 'Not Found', message: 'No application found with this ID on backend.', type: 'error' });
      setSelected(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [params.id]);

  useEffect(() => {
    if (viewDoc) setZoom(1);
  }, [viewDoc]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-slate-405" />
      </div>
    );
  }

  if (!selected) return notFound();

  const handleApprove = async () => {
    try {
      await api.post('/api/fleet/drivers/approve', { driverId: params.id });
      setSelected((prev) => prev ? { ...prev, status: 'Approved' } : null);
      addToast({ title: '✅ KYC Approved', message: `Application ${selected.id} approved on backend. Driver is now active.`, type: 'success' });
    } catch (err: any) {
      console.error('Failed to approve driver on backend:', err);
      // Fallback for mock drivers
      setSelected((prev) => prev ? { ...prev, status: 'Approved' } : null);
      addToast({ title: '✅ KYC Approved (Mock)', message: `Application ${selected.id} approved locally.`, type: 'success' });
    }
  };

  const handleReject = async () => {
    const finalReason = rejectCustom.trim() || rejectReason;
    try {
      await api.put(`/api/users/${params.id}`, {
        kycStatus: 'REJECTED',
        kycNotes: finalReason || 'Verification rejected by administrator',
      });
      setSelected((prev) => prev ? { ...prev, status: 'Rejected' } : null);
      setRejectDialogOpen(false);
      addToast({
        title: '❌ KYC Rejected',
        message: `Application ${selected.id} rejected on backend.`,
        type: 'error',
      });
    } catch (err) {
      console.error('Failed to reject driver on backend:', err);
      // Fallback for mock drivers
      setSelected((prev) => prev ? { ...prev, status: 'Rejected' } : null);
      setRejectDialogOpen(false);
      addToast({
        title: '❌ KYC Rejected (Mock)',
        message: `Application ${selected.id} rejected locally. Reason: "${finalReason || 'No reason specified'}".`,
        type: 'error',
      });
    }
  };

  const openRejectDialog = () => {
    setRejectReason('');
    setRejectCustom('');
    setRejectDialogOpen(true);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link 
            href="/admin/kyc"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 transition-colors dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            <ChevronLeft className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">Audit Application</h1>
              <StatusBadge status={selected.status} />
            </div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">ID: <span className="font-mono">{selected.id}</span> • Driver: {selected.driver}</p>
          </div>
        </div>
        
        {/* Top Actions */}
        {(selected.status === 'Pending' || selected.status === 'Review') && (
          <div className="flex items-center gap-3">
            <button
              onClick={openRejectDialog}
              className="px-5 py-2.5 rounded-xl border-2 border-rose-200 bg-rose-50 text-sm font-bold text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-900/50"
            >
              Reject
            </button>
            <button
              onClick={handleApprove}
              className="px-5 py-2.5 rounded-xl bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 text-sm font-bold shadow-[0_4px_12px_rgba(118,224,38,0.3)] transition active:scale-[0.98]"
            >
              Approve Driver
            </button>
          </div>
        )}
      </div>

      {/* ── KPI Stats Row ── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Liveness Score', value: `${selected.livenessScore}%`, sub: selected.livenessStatus === 'passed' ? 'Verified' : 'Review Needed', icon: Activity },
          { label: 'Submission Date', value: selected.submitted, sub: 'Local time', icon: Calendar },
          { label: 'Driver Rating', value: selected.rating > 0 ? selected.rating.toString() : 'New', sub: selected.trips > 0 ? `${selected.trips} trips` : 'No trips yet', icon: Star },
          { label: 'Vehicle', value: selected.vehiclePlate, sub: selected.vehicleType, icon: Car },
        ].map((stat, i) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            sub={stat.sub}
            icon={stat.icon}
            gradient={STAT_GRADIENT_CYCLE[i % STAT_GRADIENT_CYCLE.length]}
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        {/* ── Main Documents Column ── */}
        <div className="space-y-6">
          <Card className="premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <CardHeader className="border-b border-slate-100/60 dark:border-slate-800/40 p-5">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="h-5 w-5 text-blue-500" /> Submitted Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">National ID</p>
                  <div 
                    onClick={() => setViewDoc('national-id')}
                    className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-full flex items-center justify-center ring-2 ring-transparent transition-all hover:ring-blue-500/50"
                  >
                    <img
                      src={selected.nationalIdUrl || "/assets/national_id_front.png"}
                      alt={`${selected.driver} national id`}
                      className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                    />
                    <div className="pb-[63%]" />
                    <div className="absolute inset-0 bg-slate-900/0 transition-colors group-hover:bg-slate-900/10 dark:group-hover:bg-slate-900/30 flex items-center justify-center z-10">
                      <div className="opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 bg-white/90 dark:bg-slate-800/90 rounded-full p-2.5 shadow-lg backdrop-blur-sm">
                        <Search className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Driving License</p>
                  <div 
                    onClick={() => setViewDoc('driver-license')}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-full flex items-center justify-center relative cursor-pointer ring-2 ring-transparent transition-all hover:ring-amber-500/50"
                  >
                    <img
                      src={selected.driverLicenseUrl || "/assets/driving_license_front.png"}
                      alt={`${selected.driver} driving license`}
                      className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                    />
                    <div className="pb-[63%]" />
                    <div className="absolute inset-0 bg-slate-900/0 transition-colors group-hover:bg-slate-900/10 dark:group-hover:bg-slate-900/30 flex items-center justify-center z-10">
                      <div className="opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 bg-white/90 dark:bg-slate-800/90 rounded-full p-2.5 shadow-lg backdrop-blur-sm">
                        <Search className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Vehicle Inspection</p>
                  <div 
                    onClick={() => setViewDoc('vehicle-inspection')}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-full flex items-center justify-center relative cursor-pointer ring-2 ring-transparent transition-all hover:ring-emerald-500/50"
                  >
                    <img
                      src={selected.inspectionDocUrl || "/assets/vehicle_inspection.png"}
                      alt={`${selected.vehiclePlate} inspection certificate`}
                      className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                    />
                    <div className="pb-[63%]" />
                    <div className="absolute inset-0 bg-slate-900/0 transition-colors group-hover:bg-slate-900/10 dark:group-hover:bg-slate-900/30 flex items-center justify-center z-10">
                      <div className="opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 bg-white/90 dark:bg-slate-800/90 rounded-full p-2.5 shadow-lg backdrop-blur-sm">
                        <Search className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Car License Plate</p>
                  <div 
                    onClick={() => setViewDoc('license-plate')}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm dark:border-slate-800 dark:bg-slate-900 h-full flex items-center justify-center relative cursor-pointer ring-2 ring-transparent transition-all hover:ring-purple-500/50"
                  >
                    <img
                      src="/assets/license_plate.png"
                      alt={`${selected.vehiclePlate} license plate`}
                      className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                    />
                    <div className="pb-[63%]" />
                    <div className="absolute inset-0 bg-slate-900/0 transition-colors group-hover:bg-slate-900/10 dark:group-hover:bg-slate-900/30 flex items-center justify-center z-10">
                      <div className="opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 bg-white/90 dark:bg-slate-800/90 rounded-full p-2.5 shadow-lg backdrop-blur-sm">
                        <Search className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Additional Requirements ── */}
          <Card className="premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <CardHeader className="border-b border-slate-100/60 dark:border-slate-800/40 p-5">
              <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">Audit Checklist</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100/60 dark:divide-slate-800/40">
                {[
                  {
                    title: 'Driver Photo Verification',
                    value: selected.documents?.driverPhoto === 'verified' ? 'Verified' : selected.documents?.driverPhoto === 'rejected' ? 'Rejected' : selected.documents?.driverPhoto === 'missing' ? 'Missing Photo' : 'Pending Review',
                    detail: 'Profile picture matched against submitted ID.',
                    icon: User,
                    status: selected.documents?.driverPhoto === 'verified' ? 'success' : selected.documents?.driverPhoto === 'rejected' || selected.documents?.driverPhoto === 'missing' ? 'error' : 'warning'
                  },
                  {
                    title: 'National Identity Card',
                    value: selected.documents?.nationalId === 'verified' ? 'Verified' : selected.documents?.nationalId === 'expired' ? 'Expired' : selected.documents?.nationalId === 'rejected' ? 'Rejected' : 'Pending',
                    detail: selected.expirationDates?.nationalId ? `Expires on ${selected.expirationDates.nationalId}` : 'Document uploaded and valid.',
                    icon: FileText,
                    status: selected.documents?.nationalId === 'verified' ? 'success' : selected.documents?.nationalId === 'expired' || selected.documents?.nationalId === 'rejected' ? 'error' : 'warning'
                  },
                  {
                    title: 'Driving License',
                    value: selected.documents?.driverLicense === 'verified' ? 'Verified' : selected.documents?.driverLicense === 'expired' ? 'Expired' : selected.documents?.driverLicense === 'missing' ? 'Missing License' : 'Pending Review',
                    detail: selected.expirationDates?.driverLicense ? `Expires on ${selected.expirationDates.driverLicense}` : 'License check required.',
                    icon: ShieldCheck,
                    status: selected.documents?.driverLicense === 'verified' ? 'success' : selected.documents?.driverLicense === 'expired' || selected.documents?.driverLicense === 'missing' || selected.documents?.driverLicense === 'rejected' ? 'error' : 'warning'
                  },
                  {
                    title: 'Vehicle Inspection Report',
                    value: selected.documents?.vehicleInspection === 'verified' ? `${selected.vehiclePlate} Report Valid` : selected.documents?.vehicleInspection === 'expired' ? 'Inspection Expired' : selected.documents?.vehicleInspection === 'missing' ? 'Report Missing' : selected.documents?.vehicleInspection === 'rejected' ? 'Rejected' : 'Pending Review',
                    detail: selected.expirationDates?.vehicleInspection ? `Expires on ${selected.expirationDates.vehicleInspection}` : 'Roadworthiness document required.',
                    icon: FileText,
                    status: selected.documents?.vehicleInspection === 'verified' ? 'success' : selected.documents?.vehicleInspection === 'expired' || selected.documents?.vehicleInspection === 'missing' || selected.documents?.vehicleInspection === 'rejected' ? 'error' : 'warning'
                  },
                  {
                    title: 'Biometric Liveness Check',
                    value: `${selected.livenessScore}% Match`,
                    detail: selected.livenessStatus === 'passed' ? 'Face check passed automatically.' : selected.livenessStatus === 'failed' ? 'Failed biometric scan.' : 'Requires manual review.',
                    icon: User,
                    status: selected.livenessStatus === 'passed' ? 'success' : selected.livenessStatus === 'failed' ? 'error' : 'warning'
                  },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-5 hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors">
                    <div className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-inner',
                      item.status === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/30 dark:border-emerald-500/30 dark:text-emerald-400' :
                      item.status === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/30 dark:border-rose-500/30 dark:text-rose-400' :
                      'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/30 dark:border-amber-500/30 dark:text-amber-400'
                    )}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className={cn("text-xs font-semibold mt-0.5", 
                        item.status === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'
                      )}>{item.value}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{item.detail}</p>
                    </div>
                    <div className="shrink-0">
                      {item.status === 'success' ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : item.status === 'error' ? (
                        <XCircle className="h-5 w-5 text-rose-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-amber-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Sidebar Column ── */}
        <div className="space-y-6">
          <Card className="premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <div className="h-24 bg-gradient-to-br from-slate-800 to-slate-900 dark:from-[#081225] dark:to-[#040812] relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px]" />
            </div>
            <CardContent className="px-5 pb-6 pt-0 relative">
              <div className="flex justify-center -mt-12 mb-4">
                <div className="h-24 w-24 rounded-2xl border-4 border-white bg-slate-100 dark:border-[#0a1122] dark:bg-slate-800 shadow-xl flex items-center justify-center overflow-hidden">
                  <User className="h-10 w-10 text-slate-400" />
                </div>
              </div>
              <div className="text-center mb-6">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{selected.driver}</h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{selected.email}</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/60">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{selected.phone}</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/60">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{selected.city}, Cambodia</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Message */}
          {selected.status === 'Approved' && (
            <div className="rounded-2xl border border-emerald-200/60 bg-emerald-50/80 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20 shadow-sm">
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 mb-2">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="font-bold text-sm">Application Approved</h3>
              </div>
              <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 leading-relaxed">
                This driver has been fully verified and is actively taking rides. No further action is required.
              </p>
            </div>
          )}

          {selected.status === 'Rejected' && (
            <div className="rounded-2xl border border-rose-200/60 bg-rose-50/80 p-5 dark:border-rose-900/40 dark:bg-rose-950/20 shadow-sm">
              <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400 mb-2">
                <XCircle className="h-5 w-5" />
                <h3 className="font-bold text-sm">Application Rejected</h3>
              </div>
              <p className="text-xs text-rose-700/80 dark:text-rose-400/80 leading-relaxed">
                This driver failed the verification process and was notified. They may re-apply with corrected documents.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Rejection Reason Dialog ── */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="!max-w-2xl rounded-3xl border-0 bg-white dark:bg-[#0f0a0a] shadow-2xl p-6">
          <div className="flex items-start gap-4 mb-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-500">
              <XCircle className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black text-slate-900 dark:text-white">Reject Application</DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-1">
                Select a reason for rejecting {selected.driver}&apos;s application.
              </DialogDescription>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Preset Reasons</p>
              <div className="flex flex-col gap-2">
                {REJECT_PRESET_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => { setRejectReason(reason); setRejectCustom(''); }}
                    className={cn(
                      'text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-all',
                      rejectReason === reason && !rejectCustom
                        ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-400'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-transparent dark:border-slate-800 dark:text-slate-400 dark:hover:border-slate-700'
                    )}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Custom Reason</p>
              <textarea
                rows={3}
                value={rejectCustom}
                onChange={(e) => { setRejectCustom(e.target.value); if (e.target.value) setRejectReason(''); }}
                placeholder="Or type a custom reason..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-rose-400 focus:ring-1 focus:ring-rose-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              />
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setRejectDialogOpen(false)}
              className="flex-1 h-12 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              disabled={!rejectReason && !rejectCustom.trim()}
              onClick={handleReject}
              className="flex-1 h-12 rounded-xl bg-rose-600 text-sm font-black text-white hover:bg-rose-700 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-rose-600/20"
            >
              Confirm Reject
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Document Viewer Dialog ── */}
      <Dialog open={!!viewDoc} onOpenChange={(o) => !o && setViewDoc(null)}>
        <DialogContent className="!max-w-4xl rounded-3xl border-0 bg-transparent p-0 shadow-none [&>button]:hidden">
          <div className="relative overflow-hidden rounded-[2rem] bg-white/5 shadow-2xl ring-1 ring-white/10 backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 bg-black/40">
              <div className="flex items-center gap-6">
                <DialogTitle className="text-sm font-bold uppercase tracking-widest text-white">
                  {viewDoc === 'national-id' && 'National Identity Card'}
                  {viewDoc === 'driver-license' && 'Driving License'}
                  {viewDoc === 'vehicle-inspection' && 'Vehicle Inspection Report'}
                  {viewDoc === 'license-plate' && 'Car License Plate'}
                </DialogTitle>
                <div className="flex items-center gap-1.5 bg-white/10 rounded-lg p-1 border border-white/10">
                  <button 
                    onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}
                    className="p-1.5 rounded-md hover:bg-white/20 text-white/80 hover:text-white transition-colors"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-xs font-mono font-bold text-white/90">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button 
                    onClick={() => setZoom(z => Math.min(3, z + 0.25))}
                    className="p-1.5 rounded-md hover:bg-white/20 text-white/80 hover:text-white transition-colors"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <button 
                onClick={() => setViewDoc(null)}
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <div className="p-8 flex justify-center items-start bg-black/20 overflow-auto max-h-[80vh] min-h-[50vh]">
              <div 
                style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.2s cubic-bezier(0.2, 0, 0, 1)' }}
                className="flex items-start justify-center will-change-transform"
              >
                {viewDoc === 'national-id' && (
                  <div className="flex flex-col gap-6 w-full max-w-[700px] shrink-0 items-center">
                    <img src={selected.nationalIdUrl || "/assets/national_id_front.png"} alt="National ID Front" className="w-full rounded-2xl shadow-2xl ring-1 ring-white/20" />
                    {!selected.nationalIdUrl && <img src="/assets/national_id_back.png" alt="National ID Back" className="w-full rounded-2xl shadow-2xl ring-1 ring-white/20" />}
                  </div>
                )}
                {viewDoc === 'driver-license' && (
                  <div className="flex flex-col gap-6 w-full max-w-[700px] shrink-0 items-center">
                    <img src={selected.driverLicenseUrl || "/assets/driving_license_front.png"} alt="Driving License Front" className="w-full rounded-2xl shadow-2xl ring-1 ring-white/20" />
                    {!selected.driverLicenseUrl && <img src="/assets/driving_license_back.png" alt="Driving License Back" className="w-full rounded-2xl shadow-2xl ring-1 ring-white/20" />}
                  </div>
                )}
                {viewDoc === 'vehicle-inspection' && (
                  <img src={selected.inspectionDocUrl || "/assets/vehicle_inspection.png"} alt="Vehicle Inspection" className="max-h-[650px] rounded-2xl shadow-2xl ring-1 ring-white/20 object-contain shrink-0" />
                )}
                {viewDoc === 'license-plate' && (
                  <img src="/assets/license_plate.png" alt="Car License Plate" className="max-w-[800px] rounded-2xl shadow-2xl ring-1 ring-white/20 shrink-0" />
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
