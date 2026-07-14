'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft,
  Mail,
  Phone,
  CreditCard,
  Star,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Compass,
  Coins,
  Car
} from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';


export default function PassengerDetailPage({ params }: { params: { id: string } }) {
  const addToast = useUIStore((state) => state.addToast);
  const [passenger, setPassenger] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'rides' | 'payments' | 'complaints'>('rides');
  const [loading, setLoading] = useState(true);

  const fetchPassenger = async () => {
    setLoading(true);
    try {
      const [userRes, bookingsRes] = await Promise.all([
        api.get(`/api/users/${params.id}`),
        api.get('/api/bookings').catch(() => ({ data: [] })),
      ]);
      const u = userRes.data;
      const allBookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : (Array.isArray(bookingsRes.data?.data) ? bookingsRes.data.data : []);
      const userBookings = allBookings.filter((b: any) => b.passengerId === u.id);

      const rideHistory = userBookings.map((b: any) => {
        const dbStatus = (b.status || 'PENDING').toUpperCase();
        const status = dbStatus === 'COMPLETED' ? 'Completed' :
                       ['CANCELLED', 'REJECTED'].includes(dbStatus) ? 'Cancelled' : 'In Progress';
        return {
          id: b.id,
          date: b.createdAt ? b.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
          route: `${b.pickup || b.pickupAddress || 'Pickup'} → ${b.destination || b.destinationAddress || 'Destination'}`,
          distance: b.distance ? `${Number(b.distance).toFixed(1)} km` : b.distanceKm ? `${Number(b.distanceKm).toFixed(1)} km` : '0.0 km',
          fare: Number(b.fare || b.fareUSD || b.finalFare || 0),
          status,
        };
      });

      const paymentHistory = userBookings
        .filter((b: any) => ['COMPLETED', 'ACTIVE', 'PICKED_UP'].includes((b.status || '').toUpperCase()))
        .map((b: any, idx: number) => ({
          id: `TXN-${b.id || idx}`,
          date: b.createdAt ? b.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
          method: b.paymentMethod || 'KHQR',
          amount: Number(b.fare || b.fareUSD || b.finalFare || 0),
          status: 'Completed',
        }));

      const spent = paymentHistory.reduce((sum: number, p: any) => sum + p.amount, 0);
      const totalRides = rideHistory.filter((r: any) => r.status === 'Completed').length;

      setPassenger({
        id: u.id,
        name: u.name,
        email: u.email || `${u.phone}@rtntaxi.com`,
        phone: u.phone,
        signupDate: new Date(u.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        totalRides,
        spent,
        rating: 5.0,
        status: u.blocked ? 'Restricted' : 'Active',
        rideHistory,
        paymentHistory,
        complaints: [],
      });
    } catch (err) {
      console.error('Passenger detail fetch failed:', err);
      addToast({ title: 'Not Found', message: 'Passenger not found in backend.', type: 'error' });
      setPassenger(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPassenger();
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
      </div>
    );
  }

  if (!passenger) {
    return (
      <div className="space-y-6 pb-12 animate-fade-in w-full max-w-4xl mx-auto py-12 px-4">
        <Card className="p-8 text-center border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md">
          <div className="flex flex-col items-center justify-center gap-4">
            <AlertTriangle className="h-12 w-12 text-rose-500 animate-bounce" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Passenger Not Found</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              The passenger account matching ID <span className="font-mono font-bold text-slate-700 dark:text-slate-300">"{params.id}"</span> does not exist in our directory.
            </p>
            <Button asChild className="mt-4">
              <Link href="/admin/shared-rides?tab=passengers">
                <ArrowLeft className="mr-2 h-4 w-4" /> Return to Directory
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleToggleRestrict = async () => {
    const nextStatus = passenger.status === 'Active' ? 'Restricted' : 'Active';
    const blockedNext = nextStatus === 'Restricted';
    try {
      await api.put(`/api/users/${params.id}`, { blocked: blockedNext });
      setPassenger((prev: any) => ({ ...prev, status: nextStatus }));
      addToast({
        title: nextStatus === 'Restricted' ? 'Account Suspended' : 'Account Restored',
        message: `${passenger.name}'s account has been ${nextStatus === 'Restricted' ? 'suspended' : 'restored'} on backend.`,
        type: nextStatus === 'Restricted' ? 'warning' : 'success',
      });
    } catch (err) {
      console.error('Failed to toggle restrict on backend:', err);
      // Fallback local change
      setPassenger((prev: any) => ({ ...prev, status: nextStatus }));
      addToast({
        title: nextStatus === 'Restricted' ? 'Account Suspended (Local)' : 'Account Restored (Local)',
        message: `${passenger.name} status updated locally.`,
        type: nextStatus === 'Restricted' ? 'warning' : 'success',
      });
    }
  };

  const handleResolveComplaint = (complaintId: string) => {
    setPassenger((prev: any) => ({
      ...prev,
      complaints: prev.complaints.map((c: any) =>
        c.id === complaintId ? { ...c, status: c.status === 'Open' ? 'Resolved' : 'Open' } : c
      ),
    }));
    addToast({ title: 'Complaint Updated', message: 'Status updated successfully.', type: 'success' });
  };

  const statusColor =
    passenger.status === 'Active'
      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
      : 'bg-rose-500/10 border-rose-500/20 text-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.1)]';

  return (
    <div className="relative space-y-6 pb-12 animate-fade-in w-full">

      {/* ── Background glows (mesh gradient) ── */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none -z-10" />

      {/* ── Page Header & Navigation ────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <Link 
          href="/admin/shared-rides?tab=passengers" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition w-fit group mb-1"
        >
          <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform duration-200" />
          Back to Passenger Directory
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] relative flex">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-450 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <p className="text-xs uppercase tracking-[0.24em] text-emerald-500 font-semibold">CUSTOMER OPERATIONS</p>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
              Auditing Account: <span className="font-mono text-slate-500 dark:text-slate-450 font-semibold">{passenger.id}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Verify client transit routes, payment metrics, and manage security restrictions.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={handleToggleRestrict}
              variant={passenger.status === 'Active' ? 'destructive' : 'default'}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 transition active:scale-95 px-4"
            >
              {passenger.status === 'Active' ? (
                <><XCircle className="h-4 w-4 animate-pulse" /> Suspend Account</>
              ) : (
                <><CheckCircle2 className="h-4 w-4" /> Restore Account</>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ── Main Workspace Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Sidebar Column: Profile & Vitals */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Profile Card */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md overflow-hidden transition-all duration-300 hover:shadow-lg">
            <div className="relative h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-500 opacity-90" />
            <CardContent className="p-6 space-y-6">
              
              {/* Profile Details */}
              <div className="flex items-center gap-4">
                <div className="relative group shrink-0">
                  {/* Glowing rotating border ring */}
                  <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-500 to-sky-500 opacity-70 blur-[2px] group-hover:opacity-100 transition duration-1000 animate-spin" style={{ animationDuration: '8s' }} />
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-emerald-500 font-black text-xl shadow-inner border border-slate-800">
                    {passenger.name.charAt(0)}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-base text-slate-900 dark:text-white leading-snug">{passenger.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5 leading-none font-medium truncate">{passenger.email}</p>
                  <div className="flex items-center gap-2 mt-2.5">
                    <span className={cn(
                      'rounded-full px-2.5 py-0.5 text-[8px] font-black uppercase tracking-wider border relative flex items-center gap-1',
                      statusColor
                    )}>
                      <span className={cn('h-1 w-1 rounded-full relative flex', passenger.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500')}>
                        {passenger.status === 'Restricted' && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-450 opacity-75"></span>
                        )}
                      </span>
                      {passenger.status}
                    </span>
                    <span className="text-[10px] text-slate-450 dark:text-slate-500 font-mono font-semibold">Registered: {passenger.signupDate}</span>
                  </div>
                </div>
              </div>

              {/* Vitals Summary Grid */}
              <div className="grid grid-cols-1 gap-3 pt-1">
                {[
                  { 
                    label: 'Completed Rides', 
                    value: `${passenger.totalRides} trips`, 
                    desc: 'Matched bookings in transit',
                    icon: Car, 
                    iconColor: 'text-indigo-500', 
                    bgColor: 'bg-indigo-500/10 border-indigo-500/10',
                    hoverColor: 'hover:shadow-indigo-500/5 hover:border-indigo-500/20'
                  },
                  { 
                    label: 'Total Spending', 
                    value: `$${passenger.spent.toFixed(2)}`, 
                    desc: 'Aggregated checkout fares',
                    icon: Coins, 
                    iconColor: 'text-emerald-500', 
                    bgColor: 'bg-emerald-500/10 border-emerald-500/10',
                    hoverColor: 'hover:shadow-[#76e026]/5 hover:border-emerald-500/20'
                  },
                  { 
                    label: 'Open Complaints', 
                    value: `${passenger.complaints.filter((c: any) => c.status === 'Open').length} pending`, 
                    desc: 'Awaiting operator warnings',
                    icon: AlertTriangle, 
                    iconColor: 'text-rose-500', 
                    bgColor: 'bg-rose-500/10 border-rose-500/10',
                    hoverColor: 'hover:shadow-rose-500/5 hover:border-rose-500/20'
                  },
                ].map((s) => (
                  <div 
                    key={s.label} 
                    className={cn(
                      'p-4 rounded-xl border bg-slate-50/50 dark:bg-slate-900/20 flex items-start justify-between transition-all duration-300 hover:-translate-y-0.5',
                      s.hoverColor
                    )}
                  >
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 block uppercase tracking-wider">{s.label}</span>
                      <span className="text-base font-black mt-1.5 block leading-none font-mono text-slate-900 dark:text-white">{s.value}</span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-1 block font-medium">{s.desc}</span>
                    </div>
                    <div className={cn('p-2.5 rounded-xl border shrink-0', s.bgColor)}>
                      <s.icon className={cn('h-4 w-4', s.iconColor)} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Contact Information */}
              <div className="space-y-3 border-t border-slate-100 dark:border-slate-800/40 pt-5">
                <h5 className="font-bold text-[10px] text-slate-400 uppercase tracking-wider">Contact Details</h5>
                <div className="space-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-slate-50/80 dark:bg-[#03060f]/60 border border-slate-150/40 dark:border-slate-850/40 hover:border-slate-200 dark:hover:border-slate-800 transition">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="truncate">{passenger.email}</span>
                  </div>
                  <div className="flex items-center gap-2.5 py-2.5 px-3 rounded-xl bg-slate-50/80 dark:bg-[#03060f]/60 border border-slate-150/40 dark:border-slate-850/40 hover:border-slate-200 dark:hover:border-slate-800 transition">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span className="font-mono">{passenger.phone}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Column: Tab Tables */}
        <div className="lg:col-span-2 min-w-0">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md p-6 transition-all duration-300 hover:shadow-lg">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex flex-col w-full space-y-6">
              <TabsList className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900/70 h-11 shrink-0">
                <TabsTrigger value="rides" className="rounded-xl text-xs font-bold transition">Ride History</TabsTrigger>
                <TabsTrigger value="payments" className="rounded-xl text-xs font-bold transition">Payment History</TabsTrigger>
                <TabsTrigger value="complaints" className="rounded-xl text-xs font-bold transition">Complaints</TabsTrigger>
              </TabsList>

              {/* Ride History */}
              <TabsContent value="rides" className="focus-visible:outline-none animate-slide-up">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-slate-400 font-bold">Ride Logs</p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase text-slate-650 dark:bg-slate-800 dark:text-slate-300 font-mono">
                      {passenger.rideHistory.length} logs
                    </span>
                  </div>
                  {passenger.rideHistory.length === 0 ? (
                    <p className="text-center text-xs text-slate-450 dark:text-slate-500 py-12 font-sans border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No ride logs on record.</p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-150/60 dark:border-slate-800/80 bg-white dark:bg-[#03060f]/60">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-slate-100 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-950/20">
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Ride ID</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Date</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Route</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Distance</TableHead>
                            <TableHead className="py-3 text-right text-xs font-bold text-slate-500 dark:text-slate-400">Fare</TableHead>
                            <TableHead className="py-3 text-center text-xs font-bold text-slate-500 dark:text-slate-400">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {passenger.rideHistory.map((ride: any) => {
                            const [start, end] = ride.route.split('→').map((s: string) => s.trim());
                            return (
                              <TableRow key={ride.id} className="border-slate-100 hover:bg-slate-50/80 dark:border-slate-800/50 dark:hover:bg-slate-850/40 transition duration-150">
                                <TableCell className="font-semibold text-slate-500 dark:text-slate-400 font-mono text-xs">{ride.id}</TableCell>
                                <TableCell className="text-slate-700 dark:text-slate-350 font-medium text-xs whitespace-nowrap">{ride.date}</TableCell>
                                <TableCell className="text-slate-850 dark:text-slate-200">
                                  <div className="flex items-center gap-1.5 font-medium">
                                    <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-[#070e1b] border border-slate-150 dark:border-slate-800 text-[10px] text-slate-700 dark:text-slate-350">{start}</span>
                                    <span className="text-slate-400 font-mono text-[9px]">→</span>
                                    <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-[#070e1b] border border-slate-150 dark:border-slate-800 text-[10px] text-slate-700 dark:text-slate-350">{end}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="text-slate-550 dark:text-slate-400 font-medium text-xs whitespace-nowrap">{ride.distance}</TableCell>
                                <TableCell className="font-bold text-emerald-500 font-mono text-xs text-right">${ride.fare.toFixed(2)}</TableCell>
                                <TableCell className="text-center">
                                  <span className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border',
                                    ride.status === 'Completed'
                                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.06)]'
                                      : 'bg-rose-500/10 border-rose-500/20 text-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.06)]'
                                  )}>
                                    <span className={cn('h-1 w-1 rounded-full relative flex', ride.status === 'Completed' ? 'bg-emerald-500' : 'bg-rose-500')}>
                                      {ride.status === 'Completed' && (
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                      )}
                                    </span>
                                    {ride.status}
                                  </span>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Payment History */}
              <TabsContent value="payments" className="focus-visible:outline-none animate-slide-up">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-slate-400 font-bold">Transaction Logs</p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase text-slate-650 dark:bg-slate-800 dark:text-slate-300 font-mono">
                      {passenger.paymentHistory.length} logs
                    </span>
                  </div>
                  {passenger.paymentHistory.length === 0 ? (
                    <p className="text-center text-xs text-slate-450 dark:text-slate-500 py-12 font-sans border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No payment logs on record.</p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-150/60 dark:border-slate-800/80 bg-white dark:bg-[#03060f]/60">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-slate-100 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-950/20">
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Txn ID</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Date</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Method</TableHead>
                            <TableHead className="py-3 text-right text-xs font-bold text-slate-500 dark:text-slate-400">Amount</TableHead>
                            <TableHead className="py-3 text-center text-xs font-bold text-slate-500 dark:text-slate-400">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {passenger.paymentHistory.map((payment: any) => (
                            <TableRow key={payment.id} className="border-slate-100 hover:bg-slate-50/80 dark:border-slate-800/50 dark:hover:bg-slate-850/40 transition duration-150">
                              <TableCell className="font-semibold text-slate-500 dark:text-slate-400 font-mono text-xs">{payment.id}</TableCell>
                              <TableCell className="text-slate-700 dark:text-slate-350 font-medium text-xs whitespace-nowrap">{payment.date}</TableCell>
                              <TableCell>
                                <span className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[9px] font-bold bg-slate-50 dark:bg-[#070e1b] border border-slate-150/60 dark:border-slate-850/60 text-slate-700 dark:text-slate-300">
                                  <CreditCard className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                                  {payment.method}
                                </span>
                              </TableCell>
                              <TableCell className="font-bold text-emerald-500 font-mono text-xs text-right">${payment.amount.toFixed(2)}</TableCell>
                              <TableCell className="text-center">
                                <span className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border',
                                  payment.status === 'Completed'
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.06)]'
                                    : 'bg-amber-500/10 border-amber-500/20 text-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.06)]'
                                )}>
                                  <span className={cn('h-1 w-1 rounded-full relative flex', payment.status === 'Completed' ? 'bg-emerald-500' : 'bg-amber-500')}>
                                    {payment.status === 'Completed' && (
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-450 opacity-75"></span>
                                    )}
                                  </span>
                                  {payment.status}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Complaints */}
              <TabsContent value="complaints" className="focus-visible:outline-none animate-slide-up">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-slate-400 font-bold">Complaints Log</p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase text-slate-650 dark:bg-slate-800 dark:text-slate-300 font-mono">
                      {passenger.complaints.length} logs
                    </span>
                  </div>
                  {passenger.complaints.length === 0 ? (
                    <p className="text-center text-xs text-slate-450 dark:text-slate-500 py-12 font-sans border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No complaints on record.</p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-150/60 dark:border-slate-800/80 bg-white dark:bg-[#03060f]/60">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-slate-100 bg-slate-50/50 dark:border-slate-800/80 dark:bg-slate-950/20">
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Complaint ID</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Date</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Type</TableHead>
                            <TableHead className="py-3 text-xs font-bold text-slate-500 dark:text-slate-400">Summary</TableHead>
                            <TableHead className="py-3 text-center text-xs font-bold text-slate-500 dark:text-slate-400">Status</TableHead>
                            <TableHead className="py-3 text-right text-xs font-bold text-slate-500 dark:text-slate-400">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {passenger.complaints.map((c: any) => (
                            <TableRow key={c.id} className="border-slate-100 hover:bg-slate-50/80 dark:border-slate-800/50 dark:hover:bg-slate-850/40 transition duration-150">
                              <TableCell className="font-semibold text-slate-500 dark:text-slate-400 font-mono text-xs">{c.id}</TableCell>
                              <TableCell className="text-slate-700 dark:text-slate-350 font-medium text-xs whitespace-nowrap">{c.date}</TableCell>
                              <TableCell className="text-slate-850 dark:text-slate-200 font-bold text-xs">{c.type}</TableCell>
                              <TableCell className="text-slate-650 dark:text-slate-400 max-w-xs truncate text-xs" title={c.summary}>{c.summary}</TableCell>
                              <TableCell className="text-center">
                                <span className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border',
                                  c.status === 'Open'
                                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.06)]'
                                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.06)]'
                                )}>
                                  <span className={cn('h-1.5 w-1.5 rounded-full relative flex', c.status === 'Open' ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500')} />
                                  {c.status}
                                </span>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  size="sm"
                                  variant={c.status === 'Open' ? 'default' : 'secondary'}
                                  onClick={() => handleResolveComplaint(c.id)}
                                  className="h-8 rounded-xl text-[10px] font-bold shadow-sm"
                                >
                                  {c.status === 'Open' ? 'Mark Resolved' : 'Reopen'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

      </div>

    </div>
  );
}
