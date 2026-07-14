'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Users, UserCheck, UserMinus, DollarSign, Check, X, ShieldAlert,
  ArrowLeft, Calendar, Clock, MapPin, Search, RefreshCw, Grid, Printer, Download
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';
import {
  getSchedules, saveSchedules, Schedule, PassengerManifestItem
} from '../../terminals/mock-db';

function ManifestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addToast = useUIStore((state) => state.addToast);

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog state for rescheduling
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [reschedulePassenger, setReschedulePassenger] = useState<PassengerManifestItem | null>(null);
  const [targetScheduleId, setTargetScheduleId] = useState<string>('');
  const [targetSeatNumber, setTargetSeatNumber] = useState<number>(1);

  // Load schedules from localStorage / mock database
  useEffect(() => {
    const list = getSchedules();
    setSchedules(list);

    const urlScheduleId = searchParams.get('scheduleId');
    if (urlScheduleId) {
      setSelectedScheduleId(urlScheduleId);
    } else if (list.length > 0) {
      setSelectedScheduleId(list[0].id);
    }
  }, [searchParams]);

  const currentSchedule = schedules.find(s => s.id === selectedScheduleId) || schedules[0] || null;

  const handleScheduleChange = (id: string) => {
    setSelectedScheduleId(id);
    router.replace(`/admin/shared-rides/manifest?scheduleId=${id}`);
  };

  const togglePaymentStatus = (seatNumber: number) => {
    if (!currentSchedule) return;
    const updated = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        const updatedPassengers = s.passengers.map(p => {
          if (p.seatNumber === seatNumber) {
            const nextStatus = p.paymentStatus === 'Paid' ? 'Unpaid' as const : 'Paid' as const;
            addToast({ title: 'Payment Updated', message: `${p.passengerName} is now marked as ${nextStatus}`, type: 'success' });
            return { ...p, paymentStatus: nextStatus };
          }
          return p;
        });
        return { ...s, passengers: updatedPassengers };
      }
      return s;
    });
    setSchedules(updated);
    saveSchedules(updated);
  };

  const changeBoardingStatus = (seatNumber: number, status: 'Waiting' | 'Boarded' | 'No Show') => {
    if (!currentSchedule) return;
    const updated = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        const updatedPassengers = s.passengers.map(p => {
          if (p.seatNumber === seatNumber) {
            addToast({ title: 'Boarding Updated', message: `${p.passengerName} set to ${status}`, type: 'success' });
            return { ...p, boardingStatus: status };
          }
          return p;
        });
        return { ...s, passengers: updatedPassengers };
      }
      return s;
    });
    setSchedules(updated);
    saveSchedules(updated);
  };

  // Rescheduling Operations
  const handleOpenReschedule = (passenger: PassengerManifestItem) => {
    setReschedulePassenger(passenger);
    // Find eligible schedules for the same route, excluding the current schedule
    const eligible = schedules.filter(s => 
      s.routeId === currentSchedule?.routeId && 
      s.id !== selectedScheduleId &&
      s.status !== 'Cancelled' &&
      s.status !== 'Completed'
    );
    if (eligible.length === 0) {
      addToast({ 
        title: 'No Alternative Runs', 
        message: 'There are no other active runs scheduled for this route.', 
        type: 'warning' 
      });
      return;
    }
    
    // Set initial targets
    const targetSched = eligible[0];
    setTargetScheduleId(targetSched.id);
    
    // Find first available seat on the target schedule
    const takenSeats = targetSched.passengers.map(p => p.seatNumber);
    let firstAvail = 1;
    for (let i = 1; i <= targetSched.seatsTotal; i++) {
      if (!takenSeats.includes(i)) {
        firstAvail = i;
        break;
      }
    }
    setTargetSeatNumber(firstAvail);
    setIsRescheduleOpen(true);
  };

  const handleTargetScheduleChange = (schedId: string) => {
    setTargetScheduleId(schedId);
    const targetSched = schedules.find(s => s.id === schedId);
    if (targetSched) {
      const takenSeats = targetSched.passengers.map(p => p.seatNumber);
      let firstAvail = 1;
      for (let i = 1; i <= targetSched.seatsTotal; i++) {
        if (!takenSeats.includes(i)) {
          firstAvail = i;
          break;
        }
      }
      setTargetSeatNumber(firstAvail);
    }
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSchedule || !reschedulePassenger || !targetScheduleId) return;

    const targetSched = schedules.find(s => s.id === targetScheduleId);
    if (!targetSched) return;

    // Double check seat availability
    const takenSeats = targetSched.passengers.map(p => p.seatNumber);
    if (takenSeats.includes(targetSeatNumber)) {
      addToast({ title: 'Seat Taken', message: `Seat ${targetSeatNumber} is already booked on run ${targetScheduleId}.`, type: 'warning' });
      return;
    }

    if (targetSched.passengers.length >= targetSched.seatsTotal) {
      addToast({ title: 'Run Full', message: `Run ${targetScheduleId} is at maximum capacity.`, type: 'warning' });
      return;
    }

    // Perform the transfer
    const updated = schedules.map(s => {
      if (s.id === selectedScheduleId) {
        // Remove passenger from current run
        const pList = s.passengers.filter(p => p.seatNumber !== reschedulePassenger.seatNumber);
        return {
          ...s,
          passengers: pList,
          seatsBooked: pList.length
        };
      }
      if (s.id === targetScheduleId) {
        // Add passenger to target run
        const newPassenger: PassengerManifestItem = {
          ...reschedulePassenger,
          seatNumber: targetSeatNumber,
          boardingStatus: 'Waiting' // Reset boarding status for the new run
        };
        const pList = [...s.passengers, newPassenger];
        return {
          ...s,
          passengers: pList,
          seatsBooked: pList.length
        };
      }
      return s;
    });

    setSchedules(updated);
    saveSchedules(updated);
    setIsRescheduleOpen(false);
    addToast({
      title: 'Passenger Rescheduled',
      message: `Successfully moved ${reschedulePassenger.passengerName} to ${targetScheduleId} (Seat ${targetSeatNumber}).`,
      type: 'success'
    });
  };

  // CSV Export Manifest
  const handleExportCSV = () => {
    if (!currentSchedule) return;
    const headers = ['Seat Number', 'Passenger Name', 'Phone', 'Payment Status', 'Boarding Status', 'Ticket Price'];
    const rows = currentSchedule.passengers.map(p => [
      p.seatNumber,
      `"${p.passengerName.replace(/"/g, '""')}"`,
      `"${p.phone}"`,
      p.paymentStatus,
      p.boardingStatus,
      p.ticketPrice
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `manifest_${currentSchedule.id}_${currentSchedule.date}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({ title: 'Export Successful', message: `Manifest CSV exported for ${currentSchedule.id}.`, type: 'success' });
  };

  // Print Manifest
  const handlePrintManifest = () => {
    if (!currentSchedule) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      addToast({ title: 'Print Error', message: 'Popup blocked. Please allow popups to print.', type: 'warning' });
      return;
    }
    
    const html = `
      <html>
        <head>
          <title>Passenger Manifest - ${currentSchedule.id}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 40px; color: #111; }
            h1 { margin-bottom: 5px; font-size: 24px; }
            h2 { margin-top: 0; font-size: 16px; color: #666; margin-bottom: 20px; }
            .info-grid { display: grid; grid-template-cols: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; border-bottom: 2px solid #eee; padding-bottom: 20px; }
            .info-item { font-size: 12px; }
            .info-label { font-weight: bold; color: #888; text-transform: uppercase; font-size: 10px; }
            .info-value { font-size: 14px; font-weight: 600; margin-top: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { border-bottom: 2px solid #ddd; padding: 10px; text-align: left; font-size: 11px; text-transform: uppercase; color: #666; }
            td { border-bottom: 1px solid #eee; padding: 12px 10px; font-size: 13px; }
            .seat-badge { display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; background: #eee; border-radius: 4px; font-weight: bold; }
            .status-badge { display: inline-block; padding: 3px 8px; border-radius: 12px; font-size: 10px; font-weight: bold; text-transform: uppercase; border: 1px solid; }
            .Paid { background-color: #d1fae5; color: #065f46; border-color: #a7f3d0; }
            .Unpaid { background-color: #fee2e2; color: #991b1b; border-color: #fca5a5; }
            .Boarded { background-color: #d1fae5; color: #065f46; border-color: #a7f3d0; }
            .Waiting { background-color: #fef3c7; color: #92400e; border-color: #fde68a; }
            .No-Show { background-color: #fee2e2; color: #991b1b; border-color: #fca5a5; }
            @media print {
              body { padding: 0; }
              button { display: none; }
            }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: center;">
             <div>
               <h1>Passenger Manifest</h1>
               <h2>Trip ID: ${currentSchedule.id} &middot; Route: ${currentSchedule.from} ➔ ${currentSchedule.to}</h2>
             </div>
             <button onclick="window.print();" style="padding: 8px 16px; background: #000; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">Print</button>
          </div>
          
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Departure Date & Time</div>
              <div class="info-value">${currentSchedule.date} at ${currentSchedule.time}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Assigned Driver</div>
              <div class="info-value">${currentSchedule.driver}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Vehicle Details</div>
              <div class="info-value">${currentSchedule.vehicleClass}</div>
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th style="width: 80px;">Seat</th>
                <th>Passenger Name</th>
                <th>Phone Number</th>
                <th>Ticket Price</th>
                <th>Payment Status</th>
                <th>Boarding Status</th>
              </tr>
            </thead>
            <tbody>
              ${currentSchedule.passengers.length === 0 
                ? `<tr><td colspan="6" style="text-align: center; color: #888; font-style: italic; padding: 30px;">No passengers checked in for this run.</td></tr>`
                : currentSchedule.passengers.sort((a,b) => a.seatNumber - b.seatNumber).map(p => `
                    <tr>
                      <td><span class="seat-badge">${p.seatNumber}</span></td>
                      <td style="font-weight: 600;">${p.passengerName}</td>
                      <td>${p.phone}</td>
                      <td style="font-weight: 600;">$${p.ticketPrice.toFixed(2)}</td>
                      <td><span class="status-badge ${p.paymentStatus}">${p.paymentStatus}</span></td>
                      <td><span class="status-badge ${p.boardingStatus.replace(' ', '-')}">${p.boardingStatus}</span></td>
                    </tr>
                  `).join('')
              }
            </tbody>
          </table>
          
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 500);
            };
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  if (!currentSchedule) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  // Filter passengers
  const filteredPassengers = currentSchedule.passengers.filter(p => 
    p.passengerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.phone.includes(searchQuery) ||
    p.seatNumber.toString() === searchQuery
  );

  // Statistics
  const totalBooked = currentSchedule.passengers.length;
  const boardedCount = currentSchedule.passengers.filter(p => p.boardingStatus === 'Boarded').length;
  const waitingCount = currentSchedule.passengers.filter(p => p.boardingStatus === 'Waiting').length;
  const noShowCount = currentSchedule.passengers.filter(p => p.boardingStatus === 'No Show').length;
  const totalPaidRevenue = currentSchedule.passengers
    .filter(p => p.paymentStatus === 'Paid')
    .reduce((sum, p) => sum + p.ticketPrice, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/admin/shared-rides/schedules">
              <Button variant="ghost" size="icon-xs" className="h-7 w-7 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Operations Center</p>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Passenger Manifest</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Boarding log, payment validations, and passenger lists for transit van departures.</p>
          <EcosystemSupport
            passenger="Boarding Audits (verifies passenger check-in states to dynamically finalize checkout transactions)."
            driver="Terminal Manifest Checklist (provides digital verification sheets to confirm passenger check-ins and boardings before departing)."
          />
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select 
            value={selectedScheduleId}
            onChange={(e) => handleScheduleChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200"
          >
            {schedules.map(s => (
              <option key={s.id} value={s.id}>
                {s.id} - {s.from} ➔ {s.to} ({s.time} - {s.date})
              </option>
            ))}
          </select>
          <Button 
            onClick={handleExportCSV}
            variant="outline" 
            className="gap-1.5 text-xs font-bold h-9 border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-500"
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button 
            onClick={handlePrintManifest}
            variant="outline" 
            className="gap-1.5 text-xs font-bold h-9"
          >
            <Printer className="h-4 w-4" /> Print Manifest
          </Button>
        </div>
      </div>

      {/* Schedule Info Panel */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200/50 bg-slate-50/50 p-4 text-xs font-semibold text-slate-650 dark:border-slate-850 dark:bg-[#060c19] dark:text-slate-455">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-emerald-500" />
          <span>Route: <strong className="text-slate-900 dark:text-white">{currentSchedule.from} ➔ {currentSchedule.to}</strong></span>
        </div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-violet-500" />
          <span>Date: <strong className="text-slate-900 dark:text-white">{currentSchedule.date}</strong></span>
        </div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-sky-500" />
          <span>Departure: <strong className="text-slate-900 dark:text-white">{currentSchedule.time}</strong></span>
        </div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div>
          <span>Driver: <strong className="text-slate-900 dark:text-white">{currentSchedule.driver}</strong></span>
        </div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div>
          <span>Vehicle: <strong className="text-slate-900 dark:text-white">{currentSchedule.vehicleClass}</strong></span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Bookings" value={totalBooked.toString()} trend="Passengers" icon={Users} gradient="blue" sub="seats booked" />
        <StatCard label="Boarded Status" value={`${boardedCount} / ${totalBooked}`} trend="On Board" icon={UserCheck} gradient="green" sub={`${waitingCount} waiting, ${noShowCount} no-shows`} />
        <StatCard label="Realized Earnings" value={`$${totalPaidRevenue.toFixed(2)}`} trend="Collected" icon={DollarSign} gradient="purple" sub="paid ticket revenue" />
        <StatCard label="Trip Status" value={boardedCount === totalBooked && totalBooked > 0 ? 'Ready' : 'Boarding'} trend="Current state" icon={RefreshCw} gradient="orange" sub="dispatch checklist" />
      </div>

      {/* Manifest Card Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
          <div>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Passenger Manifest List</CardTitle>
            <CardDescription className="text-xs">Verify payment status and check-in boarding records.</CardDescription>
          </div>

          {/* Search bar */}
          <div className="relative w-full max-w-[280px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name, phone or seat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-100"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredPassengers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Users className="h-10 w-10 text-slate-300" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-250 mt-2">No Passengers Logged</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[260px]">
                {searchQuery ? 'Try adjusting your search filters.' : 'This schedule run currently has no active passenger reservations.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Seat</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Phone</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Price</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Payment</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Boarding Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Handoff Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPassengers.sort((a,b) => a.seatNumber - b.seatNumber).map((item) => (
                    <tr key={item.seatNumber} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                      <td className="px-5 py-4">
                        <div className={cn(
                          "h-8 w-8 rounded-lg flex items-center justify-center text-xs font-black",
                          item.seatNumber === 1 
                            ? "bg-violet-500/10 border border-violet-500/30 text-violet-500" 
                            : "bg-slate-100 dark:bg-slate-855 text-slate-700 dark:text-slate-300"
                        )}>
                          {item.seatNumber}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-850 dark:text-slate-200">
                        {item.passengerName}
                        {item.seatNumber === 1 && (
                          <span className="ml-1.5 inline-flex items-center rounded-full bg-violet-500/10 px-1.5 py-0.2 text-[8px] font-black text-violet-400 uppercase tracking-wider">
                            VIP Seat
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">{item.phone}</td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-800 dark:text-slate-200">${item.ticketPrice.toFixed(2)}</td>
                      <td className="px-5 py-4">
                        <button 
                          onClick={() => togglePaymentStatus(item.seatNumber)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border transition-all",
                            item.paymentStatus === 'Paid' 
                              ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" 
                              : "bg-rose-500/10 border-rose-500/35 text-rose-500"
                          )}
                        >
                          {item.paymentStatus}
                        </button>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider",
                          item.boardingStatus === 'Boarded' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                          item.boardingStatus === 'Waiting' && 'bg-amber-500/10 text-amber-500 border-amber-500/25',
                          item.boardingStatus === 'No Show' && 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                        )}>
                          <span className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            item.boardingStatus === 'Boarded' && 'bg-emerald-500',
                            item.boardingStatus === 'Waiting' && 'bg-amber-500 animate-pulse',
                            item.boardingStatus === 'No Show' && 'bg-rose-500'
                          )} />
                          {item.boardingStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button 
                            variant="ghost" 
                            size="xs" 
                            onClick={() => changeBoardingStatus(item.seatNumber, 'Boarded')}
                            disabled={item.boardingStatus === 'Boarded'}
                            className="text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10 text-[10px] font-bold h-7 px-2"
                          >
                            <UserCheck className="h-3.5 w-3.5 mr-0.5" /> Board
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="xs" 
                            onClick={() => changeBoardingStatus(item.seatNumber, 'No Show')}
                            disabled={item.boardingStatus === 'No Show'}
                            className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 text-[10px] font-bold h-7 px-2"
                          >
                            <UserMinus className="h-3.5 w-3.5 mr-0.5" /> No Show
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="xs" 
                            onClick={() => handleOpenReschedule(item)}
                            className="text-indigo-500 hover:text-indigo-650 hover:bg-indigo-500/10 text-[10px] font-bold h-7 px-2"
                          >
                            <RefreshCw className="h-3.5 w-3.5 mr-0.5" /> Reschedule
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reschedule Passenger Dialog */}
      <Dialog open={isRescheduleOpen} onOpenChange={setIsRescheduleOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Reschedule Passenger
            </DialogTitle>
          </DialogHeader>
          {reschedulePassenger && (
            <form onSubmit={handleRescheduleSubmit} className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/40 p-3 border border-slate-100 dark:border-slate-800/60 text-xs space-y-1 text-slate-700 dark:text-slate-300">
                <p>Passenger: <strong className="text-slate-900 dark:text-white">{reschedulePassenger.passengerName}</strong></p>
                <p>Current Seat: <strong className="text-slate-900 dark:text-white">{reschedulePassenger.seatNumber}</strong></p>
                <p>Current Run: <strong className="text-slate-900 dark:text-white">{currentSchedule?.id} ({currentSchedule?.time})</strong></p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Destination Run</label>
                <select
                  value={targetScheduleId}
                  onChange={e => handleTargetScheduleChange(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                  required
                >
                  {schedules
                    .filter(s => 
                      s.routeId === currentSchedule?.routeId && 
                      s.id !== selectedScheduleId &&
                      s.status !== 'Cancelled' &&
                      s.status !== 'Completed'
                    )
                    .map(s => {
                      const availCount = s.seatsTotal - s.passengers.length;
                      return (
                        <option key={s.id} value={s.id}>
                          {s.id} - {s.date} at {s.time} ({availCount} seats available)
                        </option>
                      );
                    })
                  }
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Available Seat</label>
                <select
                  value={targetSeatNumber}
                  onChange={e => setTargetSeatNumber(parseInt(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                  required
                >
                  {(() => {
                    const targetSched = schedules.find(s => s.id === targetScheduleId);
                    if (!targetSched) return null;
                    const taken = targetSched.passengers.map(p => p.seatNumber);
                    const list = [];
                    for (let i = 1; i <= targetSched.seatsTotal; i++) {
                      if (!taken.includes(i)) {
                        list.push(i);
                      }
                    }
                    return list.map(seat => (
                      <option key={seat} value={seat}>Seat {seat}</option>
                    ));
                  })()}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsRescheduleOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">
                  Reschedule Passenger
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PassengerManifestPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[400px] items-center justify-center">
        <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
      </div>
    }>
      <ManifestContent />
    </Suspense>
  );
}
