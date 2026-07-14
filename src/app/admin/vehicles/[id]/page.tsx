'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, Wrench, ShieldAlert, Car, FileText, CheckCircle, 
  AlertTriangle, Calendar, Clock, Milestone, Shield, Activity, 
  MapPin, Star, User, Phone, Trash2, Settings, Edit, Armchair
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';

// Custom TukTuk Icon (inline SVG)
function TukTukIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M14 5H6a2 2 0 0 0-2 2v7h2" />
      <path d="M14 5l4 5h3v3h-2" />
      <path d="M13 5v10" />
      <path d="M10 15h5" />
      <circle cx="8" cy="16" r="2" />
      <circle cx="17" cy="16" r="2" />
      <path d="M16 11l-2-1" />
    </svg>
  );
}

const statusConfig: Record<string, { label: string; className: string; colorClass: string }> = {
  'active':      { label: 'Active',       className: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500', colorClass: 'bg-emerald-500' },
  'in-use':      { label: 'In Use',       className: 'bg-blue-500/10 border-blue-500/20 text-blue-500', colorClass: 'bg-blue-50' },
  'maintenance': { label: 'Maintenance',  className: 'bg-amber-500/10 border-amber-500/20 text-amber-500', colorClass: 'bg-amber-500' },
  'suspended':   { label: 'Suspended',    className: 'bg-red-500/10 border-red-500/20 text-red-500', colorClass: 'bg-red-500' },
};

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const addToast = useUIStore((state) => state.addToast);
  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [seats, setSeats] = useState<any[]>([]);
  const [selectedSeat, setSelectedSeat] = useState<any>(null);

  useEffect(() => {
    if (vehicle) {
      const seatCount = vehicle.type === 'car' ? 6 : 3;
      const initialSeats = Array.from({ length: seatCount }, (_, i) => ({
        id: i + 1,
        isVip: vehicle.type === 'car' && i === 0,
        status: 'available',
      }));
      setSeats(initialSeats);
    }
  }, [vehicle]);

  const handleToggleSeatService = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'available' ? 'disabled' : 'available';
    setSeats(prev => prev.map(s => s.id === id ? { ...s, status: nextStatus } : s));
    setSelectedSeat((prev: any) => prev && prev.id === id ? { ...prev, status: nextStatus } : prev);
    addToast({
      title: 'Seat Configuration Updated',
      message: `Seat ${id} is now ${nextStatus === 'disabled' ? 'Off-Service' : 'In-Service'}.`,
      type: 'success',
    });
  };

  useEffect(() => {
    const fetchVehicle = async () => {
      setLoading(true);
      try {
        // The vehicle ID is prefixed with 'v_' followed by driver user ID
        const driverId = params.id.startsWith('v_') ? params.id.slice(2) : params.id;
        const response = await api.get(`/api/users/${driverId}`);
        const u = response.data;
        setVehicle({
          id: params.id,
          plate: u.plateNumber || 'N/A',
          type: u.vehicleType === 'tuktuk' ? 'tuktuk' : 'car',
          make: u.vehicleType === 'tuktuk' ? 'Bajaj' : 'Toyota',
          model: u.vehicleType === 'tuktuk' ? 'RE' : 'Prius',
          year: 2022,
          color: u.vehicleType === 'tuktuk' ? 'Yellow/Black' : 'White',
          status: u.blocked ? 'suspended' : 'active',
          driverName: u.name,
          driverId: u.id,
          mileage: 12500,
          lastService: new Date().toISOString(),
        });
      } catch (err) {
        console.error('Failed to fetch vehicle from backend:', err);
        addToast({ title: 'Not Found', message: 'Vehicle not found in backend.', type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    fetchVehicle();
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-500" />
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="space-y-6 pb-12 animate-fade-in w-full max-w-4xl mx-auto py-12 px-4">
        <Card className="p-8 text-center border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md">
          <div className="flex flex-col items-center justify-center gap-4">
            <AlertTriangle className="h-12 w-12 text-rose-500 animate-bounce" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Vehicle Not Found</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              The vehicle with ID <span className="font-mono font-bold text-slate-700 dark:text-slate-300">"{params.id}"</span> does not exist in our system.
            </p>
            <Button asChild className="mt-4">
              <Link href="/admin/vehicles">
                <ArrowLeft className="mr-2 h-4 w-4" /> Return to Fleet List
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleToggleSuspend = () => {
    const nextStatus = vehicle.status === 'suspended' ? 'active' : 'suspended';
    setVehicle((prev: any) => ({ ...prev, status: nextStatus }));
    addToast({
      title: nextStatus === 'suspended' ? 'Vehicle Suspended' : 'Vehicle Restored',
      message: `Vehicle ${vehicle.plate} has been ${nextStatus === 'suspended' ? 'suspended' : 'activated'}.`,
      type: nextStatus === 'suspended' ? 'warning' : 'success',
    });
  };

  const handleScheduleMaintenance = () => {
    setVehicle((prev: any) => ({ ...prev, status: 'maintenance' }));
    addToast({
      title: 'Maintenance Scheduled',
      message: `Vehicle ${vehicle.make} ${vehicle.model} (${vehicle.plate}) has been sent for servicing.`,
      type: 'info',
    });
  };

  const cfg = statusConfig[vehicle.status] ?? statusConfig['active'];

  const renderSeatButton = (seat: any) => {
    if (!seat) return null;
    const isSelected = selectedSeat?.id === seat.id;
    const isDisabled = seat.status === 'disabled';
    const isVip = seat.isVip;

    let buttonColor = "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20";
    if (isDisabled) buttonColor = "bg-slate-100 border-slate-350 text-slate-400 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-600";
    else if (isVip) buttonColor = "bg-violet-500/10 border-violet-500/45 text-violet-500 hover:bg-violet-500/20";

    return (
      <div className="flex flex-col items-center" key={seat.id}>
        <button
          onClick={() => setSelectedSeat(seat)}
          className={cn(
            "h-12 w-12 rounded-xl border-2 flex flex-col items-center justify-center transition-all relative",
            buttonColor,
            isSelected && "ring-2 ring-blue-500 dark:ring-offset-slate-900 ring-offset-2 scale-105"
          )}
        >
          <Armchair className="h-4.5 w-4.5" />
          <span className="text-[9px] font-black mt-0.5">{seat.id}</span>
          {isVip && <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-violet-500 text-[8px] font-black text-white shadow-md">V</span>}
        </button>
        <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wide">
          {isDisabled ? 'Off-Service' : isVip ? 'VIP' : 'Std'}
        </span>
      </div>
    );
  };

  return (
    <div className="relative space-y-6 pb-12 animate-fade-in w-full">
      {/* Glow backgrounds */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 blur-[120px] rounded-full pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none -z-10" />

      {/* Navigation and Breadcrumbs */}
      <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800 pb-5">
        <Link 
          href="/admin/vehicles" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition w-fit group mb-1"
        >
          <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform duration-200" />
          Back to Vehicle Fleet
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_#3b82f6]" />
              <p className="text-xs uppercase tracking-[0.2em] text-blue-500 font-semibold">Fleet Operations</p>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              Vehicle Detail: <span className="font-mono text-slate-500 dark:text-slate-400 font-medium">{vehicle.plate}</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Audit registration indices, maintenance logs, and driver configurations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleScheduleMaintenance}
              disabled={vehicle.status === 'maintenance'}
              variant="outline"
              className="h-10 rounded-xl text-xs font-bold gap-1.5 transition active:scale-95 px-4 h-9"
            >
              <Wrench className="h-4 w-4" /> Schedule Maintenance
            </Button>
            <Button
              onClick={handleToggleSuspend}
              variant={vehicle.status === 'suspended' ? 'default' : 'destructive'}
              className="h-10 rounded-xl text-xs font-bold gap-1.5 transition active:scale-95 px-4 h-9"
            >
              {vehicle.status === 'suspended' ? (
                <>Activate Vehicle</>
              ) : (
                <><ShieldAlert className="h-4 w-4" /> Suspend Vehicle</>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Vehicle Profile & Health Check */}
        <div className="space-y-6 lg:col-span-2">
          {/* Overview Info Card */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md overflow-hidden">
            <div className="relative h-1.5 bg-gradient-to-r from-blue-400 via-emerald-400 to-emerald-500" />
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Car className="h-4 w-4 text-emerald-500" /> Technical Specifications
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-5 mb-5">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-xl bg-slate-900 text-emerald-500 border border-slate-800 flex items-center justify-center">
                    {vehicle.type === 'car' ? (
                      <Car className="h-7 w-7" />
                    ) : (
                      <TukTukIcon className="h-7 w-7" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white leading-tight">
                      {vehicle.make} {vehicle.model}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold uppercase tracking-wide">
                      {vehicle.year} · {vehicle.color} · {vehicle.type}
                    </p>
                  </div>
                </div>

                <span className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border uppercase tracking-wider',
                  cfg.className
                )}>
                  <span className={cn('h-1.5 w-1.5 rounded-full', cfg.colorClass, vehicle.status === 'in-use' && 'animate-pulse')} />
                  {cfg.label}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Plate Number</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 mt-1.5 block text-sm tracking-wider">{vehicle.plate}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Mileage</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 mt-1.5 block text-sm font-mono">{vehicle.mileage.toLocaleString()} km</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Last Servicing</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 mt-1.5 block text-sm">
                    {new Date(vehicle.lastService).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Unique Vehicle ID</span>
                  <span className="font-mono text-slate-550 dark:text-slate-400 mt-1.5 block text-xs font-semibold">{vehicle.id}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Fuel Type</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 mt-1.5 block text-sm">Gasoline / EFI</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Registration Expiry</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 mt-1.5 block text-sm">2027-02-15</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Operational Checks */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" /> Operational Health Checklist
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  { name: 'Vehicle Insurance Certificate', desc: 'Valid until Feb 2027', status: 'valid' },
                  { name: 'Annual Road Tax Checkout', desc: 'Paid for current operational year', status: 'valid' },
                  { name: 'Mechanical Safety Inspection', desc: 'Passed on March 2025', status: 'valid' },
                  { name: 'GPS Tracking Telemetry', desc: 'Broadcasting live signal coords', status: 'valid' },
                  { name: 'Onboard Safety Kit & Fire Extinguisher', desc: 'Stocked and functional', status: 'valid' },
                  { name: 'Emissions Standard Validation', desc: 'Approved standard EFI compliance', status: 'valid' },
                ].map((check) => (
                  <div key={check.name} className="flex gap-3 items-start p-3.5 rounded-xl border border-slate-150/40 bg-slate-50/50 dark:border-slate-850 dark:bg-slate-900/10">
                    <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-850 dark:text-slate-200">{check.name}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">{check.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Cabin Seat Configuration Card */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Armchair className="h-4 w-4 text-emerald-500" /> Cabin Seat Configuration
              </CardTitle>
              <CardDescription className="text-xs">
                Manage active seat service status, passenger standard/VIP classifications, and cabin availability.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* Visual Cabin */}
                <div className="flex flex-col items-center justify-center p-4 bg-slate-50/30 dark:bg-slate-900/10 rounded-2xl border border-slate-100 dark:border-slate-850">
                  {vehicle.type === 'car' ? (
                    <div className="relative w-full max-w-[280px] rounded-3xl border-[6px] border-slate-350 dark:border-slate-800 bg-[#fafbfc] dark:bg-[#03060c] px-6 py-8 shadow-2xl flex flex-col gap-5 mx-auto">
                      {/* Windshield Indicator */}
                      <div className="absolute -top-[6px] left-[15%] right-[15%] h-2 bg-slate-400 dark:bg-slate-700 rounded-b-xl border-x-2 border-b-2 border-slate-350 dark:border-slate-800" />
                      
                      {/* Dashboard / Steering Wheel Row */}
                      <div className="flex items-center justify-between px-3 pb-3 border-b border-slate-200/50 dark:border-slate-800/40">
                        <div className="flex flex-col items-center">
                          <div className="h-6 w-6 rounded-full border border-dashed border-slate-400 dark:border-slate-650 flex items-center justify-center animate-spin-slow">
                            <div className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-650" />
                          </div>
                          <span className="text-[8px] font-bold text-slate-450 uppercase mt-0.5">Dashboard</span>
                        </div>
                        <div className="text-[9px] font-black text-emerald-500 tracking-widest uppercase">FRONT</div>
                      </div>

                      {/* Cabin Grid Layout */}
                      <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                        {/* Row 1: Driver Seat & Seat 1 (VIP) */}
                        <div className="flex flex-col items-center">
                          <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 cursor-not-allowed">
                            <User className="h-4.5 w-4.5" />
                            <span className="text-[8px] font-black uppercase mt-0.5">Driver</span>
                          </div>
                          <span className="text-[8px] font-bold text-slate-400 mt-0.5 uppercase tracking-wide">Active</span>
                        </div>

                        {/* Seat 1 (VIP) */}
                        {renderSeatButton(seats.find(s => s.id === 1))}

                        {/* Row 2: Seat 2 & Seat 3 */}
                        {renderSeatButton(seats.find(s => s.id === 2))}
                        {renderSeatButton(seats.find(s => s.id === 3))}

                        {/* Row 3: Seat 4 & Seat 5 */}
                        {renderSeatButton(seats.find(s => s.id === 4))}
                        {renderSeatButton(seats.find(s => s.id === 5))}
                      </div>

                      {/* Back Row Special Center Layout for Seat 6 */}
                      <div className="flex justify-center border-t border-slate-150/40 dark:border-slate-850 pt-4">
                        {renderSeatButton(seats.find(s => s.id === 6))}
                      </div>

                      {/* Rear bumper indicator */}
                      <div className="absolute -bottom-[6px] left-[35%] right-[35%] h-1.5 bg-slate-350 dark:bg-slate-800 rounded-t-xl" />
                    </div>
                  ) : (
                    <div className="relative w-full max-w-[280px] rounded-3xl border-[6px] border-slate-350 dark:border-slate-800 bg-[#fafbfc] dark:bg-[#03060c] px-6 py-8 shadow-2xl flex flex-col gap-5 mx-auto">
                      {/* Windshield Indicator */}
                      <div className="absolute -top-[6px] left-[25%] right-[25%] h-2 bg-slate-400 dark:bg-slate-700 rounded-b-xl border-x-2 border-b-2 border-slate-350 dark:border-slate-800" />
                      
                      {/* Dashboard / Steering Wheel Row */}
                      <div className="flex items-center justify-between px-3 pb-3 border-b border-slate-200/50 dark:border-slate-800/40">
                        <div className="flex flex-col items-center">
                          <div className="h-6 w-6 rounded-full border border-dashed border-slate-400 dark:border-slate-650 flex items-center justify-center animate-spin-slow">
                            <div className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-650" />
                          </div>
                          <span className="text-[8px] font-bold text-slate-450 uppercase mt-0.5">Dashboard</span>
                        </div>
                        <div className="text-[9px] font-black text-emerald-500 tracking-widest uppercase">FRONT</div>
                      </div>

                      {/* Front Row (centered): Driver Seat */}
                      <div className="flex justify-center">
                        <div className="flex flex-col items-center">
                          <div className="h-12 w-12 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 cursor-not-allowed">
                            <User className="h-4.5 w-4.5" />
                            <span className="text-[8px] font-black uppercase mt-0.5">Driver</span>
                          </div>
                          <span className="text-[8px] font-bold text-slate-400 mt-0.5 uppercase tracking-wide">Active</span>
                        </div>
                      </div>

                      {/* Rear Row: 3 columns for Seat 1, Seat 2, Seat 3 side-by-side */}
                      <div className="grid grid-cols-3 gap-3 border-t border-slate-150/40 dark:border-slate-850 pt-4">
                        {renderSeatButton(seats.find(s => s.id === 1))}
                        {renderSeatButton(seats.find(s => s.id === 2))}
                        {renderSeatButton(seats.find(s => s.id === 3))}
                      </div>

                      {/* Rear bumper indicator */}
                      <div className="absolute -bottom-[6px] left-[35%] right-[35%] h-1.5 bg-slate-350 dark:bg-slate-800 rounded-t-xl" />
                    </div>
                  )}
                  
                  {/* Color Legend */}
                  <div className="mt-6 flex flex-wrap justify-center gap-4 text-[10px] font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <div className="h-3.5 w-3.5 rounded bg-emerald-500/10 border border-emerald-500/40" />
                      <span className="text-slate-650 dark:text-slate-400">Available</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3.5 w-3.5 rounded bg-violet-500/10 border border-violet-500/40" />
                      <span className="text-slate-650 dark:text-slate-400">VIP Upgrade</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3.5 w-3.5 rounded bg-slate-100 border border-slate-350 dark:bg-slate-800/40 dark:border-slate-800" />
                      <span className="text-slate-650 dark:text-slate-400">Off-Service</span>
                    </div>
                  </div>
                </div>

                {/* Operations Console */}
                <div className="flex flex-col">
                  {!selectedSeat ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/30 dark:bg-slate-900/10 p-6 h-full">
                      <div className="h-10 w-10 rounded-full bg-slate-150/40 dark:bg-slate-850 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-3">
                        <Armchair className="h-5 w-5" />
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">No Seat Selected</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-[200px]">Click on any passenger seat in the vehicle layout to manage operations.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 border border-slate-150/40 dark:border-slate-850 rounded-2xl bg-white dark:bg-[#070e1e]/40 p-5 h-full flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3 mb-3">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                              Seat {selectedSeat.id}
                              {selectedSeat.isVip && (
                                <span className="inline-flex items-center rounded-full bg-violet-500/10 border border-violet-500/30 px-1.5 py-0.5 text-[8px] font-black uppercase text-violet-400 tracking-wider">
                                  VIP Upgrade
                                </span>
                              )}
                            </h3>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Classification: <span className="font-semibold text-slate-700 dark:text-slate-350">{selectedSeat.isVip ? 'VIP' : 'Standard'}</span>
                            </p>
                          </div>

                          <span className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold border uppercase tracking-wider",
                            selectedSeat.status === 'disabled'
                              ? "bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-850 dark:border-slate-800 dark:text-slate-400"
                              : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                          )}>
                            <span className={cn("h-1 w-1 rounded-full", selectedSeat.status === 'disabled' ? "bg-slate-400" : "bg-emerald-500")} />
                            {selectedSeat.status === 'disabled' ? 'Off-Service' : 'In-Service'}
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-slate-850 dark:bg-slate-900/10">
                            <h4 className="text-[10px] font-bold text-slate-800 dark:text-slate-300 uppercase tracking-wider mb-1">Seat Specs</h4>
                            <p className="text-[11px] text-slate-550 dark:text-slate-400 leading-relaxed">
                              {selectedSeat.isVip 
                                ? "Premium comfort seat with extra legroom, reclining options, and complimentary amenities."
                                : "Standard passenger seat equipped with seatbelt, adjustable headrest, and USB charging port."}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[9px] uppercase font-bold text-slate-450 dark:text-slate-500 block tracking-wider">Status Console Actions</span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                              Admins can toggle the seat service state. Off-service seats cannot be booked or allocated to any ride schedules until restored.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 dark:border-slate-850">
                        <Button
                          onClick={() => handleToggleSeatService(selectedSeat.id, selectedSeat.status)}
                          className={cn(
                            "w-full text-xs font-bold gap-1.5 transition active:scale-95 py-2 rounded-xl h-9 border",
                            selectedSeat.status === 'disabled'
                              ? "bg-emerald-600 hover:bg-emerald-500 text-white border-transparent"
                              : "bg-rose-650 hover:bg-rose-600 text-white border-transparent"
                          )}
                        >
                          {selectedSeat.status === 'disabled' ? (
                            <>Set to In-Service (Available)</>
                          ) : (
                            <>Set to Off-Service (Disabled)</>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Driver & Maintenance Timeline */}
        <div className="space-y-6 lg:col-span-1">
          {/* Driver Card */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-500" /> Assigned Operator
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {vehicle.driverName === 'Unassigned' ? (
                <div className="text-center py-8">
                  <div className="h-12 w-12 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center mx-auto mb-3">
                    <User className="h-6 w-6 text-slate-400" />
                  </div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">No Driver Assigned</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[200px] mx-auto">
                    This vehicle is currently on staging standby and has no active dispatch operator.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 rounded-full bg-slate-900 text-emerald-500 border border-slate-800 flex items-center justify-center font-bold text-lg">
                      {vehicle.driverName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white leading-tight">{vehicle.driverName}</h4>
                      <p className="text-[10px] text-slate-450 dark:text-slate-500 font-semibold mt-1">OPERATOR ID: {vehicle.driverId}</p>
                    </div>
                  </div>

                  <div className="space-y-3.5 border-t border-slate-100 dark:border-slate-850 pt-4 text-xs font-semibold">
                    <div className="flex justify-between">
                      <span className="text-slate-450 dark:text-slate-550">Licensing Validation</span>
                      <span className="text-emerald-500 flex items-center gap-1 font-bold">
                        <CheckCircle className="h-3.5 w-3.5" /> Class B Approved
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-450 dark:text-slate-550">Operator Rating</span>
                      <span className="text-slate-900 dark:text-white flex items-center gap-1 font-extrabold">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 border-0" /> 4.8 / 5.0
                      </span>
                    </div>
                  </div>

                  <Button asChild variant="outline" className="w-full text-xs font-bold gap-1 rounded-xl h-9">
                    <Link href="/admin/drivers">
                      <FileText className="h-3.5 w-3.5" /> View Driver Profile
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Servicing Logs */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl shadow-md">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-500" /> Maintenance Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="relative pl-6 space-y-5 border-l-2 border-slate-100 dark:border-slate-850">
                {[
                  { title: 'Regular Servicing', date: 'March 10, 2025', desc: 'Engine oil replacement, oil filter checkout, general diagnostics.', iconColor: 'bg-emerald-500' },
                  { title: 'Tire Alignment & Rotation', date: 'Jan 22, 2025', desc: 'Checked tire pressure tread and balanced all wheels.', iconColor: 'bg-blue-500' },
                  { title: 'Brake Pad Replacement', date: 'Nov 14, 2024', desc: 'Installed new heavy-duty carbon brake liners.', iconColor: 'bg-indigo-500' },
                ].map((log) => (
                  <div key={log.title} className="relative text-xs">
                    <span className={cn('absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-slate-950', log.iconColor)} />
                    <h5 className="font-extrabold text-slate-900 dark:text-white">{log.title}</h5>
                    <p className="text-[9px] text-emerald-500 font-bold uppercase tracking-wider mt-0.5">{log.date}</p>
                    <p className="text-slate-500 mt-1 leading-relaxed text-[11px] font-medium">{log.desc}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
