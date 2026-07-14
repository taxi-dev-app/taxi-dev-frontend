'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldAlert, AlertTriangle, AlertCircle, CheckCircle2, RotateCw, 
  Search, RefreshCw, Send, DollarSign, ArrowRightLeft, Landmark, 
  Bell, Clock, MapPin, X, Info, Phone, Mail, UserCheck
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { api } from '@/lib/axios';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { 
  getSchedules, saveSchedules, Schedule,
  getCompanyFaultIncidents, saveCompanyFaultIncidents, CompanyFaultIncident,
  getEmergencyRefundQueue, saveEmergencyRefundQueue, EmergencyRefundQueueItem,
  getEmergencyRescheduleQueue, saveEmergencyRescheduleQueue, EmergencyRescheduleQueueItem,
  getTransactions, saveTransactions, Transaction
} from '../terminals/mock-db';

interface NotificationLog {
  passengerName: string;
  phone: string;
  type: 'SMS' | 'Push Notification' | 'Email';
  status: 'Sent' | 'Delivered' | 'Pending';
  message: string;
  time: string;
}

export default function EmergencyControlPage() {
  const addToast = useUIStore((state) => state.addToast);

  // DB States
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [incidents, setIncidents] = useState<CompanyFaultIncident[]>([]);
  const [refundQueue, setRefundQueue] = useState<EmergencyRefundQueueItem[]>([]);
  const [rescheduleQueue, setRescheduleQueue] = useState<EmergencyRescheduleQueueItem[]>([]);

  // UI Tabs & Filters
  const [activeTab, setActiveTab] = useState<'logger' | 'refunds' | 'reschedules'>('logger');
  const [searchQuery, setSearchQuery] = useState('');
  const [refundFilter, setRefundFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [rescheduleFilter, setRescheduleFilter] = useState<'All' | 'Pending' | 'Completed'>('All');

  // Cancel & Fault Dialog State
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [incidentReason, setIncidentReason] = useState<CompanyFaultIncident['reason']>('Vehicle Breakdown');
  const [incidentDetails, setIncidentDetails] = useState('');
  const [isNotifying, setIsNotifying] = useState(false);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);

  // Payout Dialog State
  const [isPayoutDialogOpen, setIsPayoutDialogOpen] = useState(false);
  const [selectedRefundItem, setSelectedRefundItem] = useState<EmergencyRefundQueueItem | null>(null);
  const [payoutMethod, setPayoutMethod] = useState<EmergencyRefundQueueItem['method']>('ABA Instant');

  // Reschedule Dialog State
  const [isRescheduleDialogOpen, setIsRescheduleDialogOpen] = useState(false);
  const [selectedRescheduleItem, setSelectedRescheduleItem] = useState<EmergencyRescheduleQueueItem | null>(null);
  const [targetScheduleId, setTargetScheduleId] = useState('');
  const [targetSeatNumber, setTargetSeatNumber] = useState<number>(1);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await api.get('/api/bookings/shared/trips');
      const backendTrips = response.data || [];
      
      const mappedTrips = backendTrips.map((trip: any) => {
        const dateObj = trip.departureTime ? new Date(trip.departureTime) : new Date();
        const dateStr = dateObj.toISOString().split('T')[0];
        const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        
        let status = 'Scheduled';
        const dbStatus = (trip.status || 'scheduled').toLowerCase();
        if (dbStatus === 'in_transit') status = 'In Transit';
        else if (dbStatus === 'boarding') status = 'Boarding';
        else if (dbStatus === 'completed') status = 'Completed';
        else if (dbStatus === 'cancelled') status = 'Cancelled';
        
        const passengers = (trip.bookings || []).map((booking: any) => {
          let seatNumber = 1;
          if (booking.noteToDriver && booking.noteToDriver.includes('Seat:')) {
            const parsed = parseInt(booking.noteToDriver.split('Seat:')[1]);
            if (!isNaN(parsed)) seatNumber = parsed;
          }
          
          const bookingStatus = (booking.status || 'PENDING').toUpperCase();
          const boardingStatus = ['ARRIVED', 'PICKED_UP', 'COMPLETED'].includes(bookingStatus) ? 'Boarded' : 'Waiting';
          const paymentStatus = 'Paid';
          
          return {
            seatNumber,
            passengerName: booking.passengerUsers?.name || 'Passenger',
            phone: booking.passengerUsers?.phone || 'N/A',
            paymentStatus,
            boardingStatus,
            ticketPrice: Number(booking.fare) || 12.0,
            bookingId: booking.id
          };
        });
        
        return {
          id: trip.id,
          routeId: trip.routeId,
          from: trip.route?.from || 'Unknown Terminal',
          to: trip.route?.to || 'Unknown Terminal',
          time: timeStr,
          date: dateStr,
          vehicleClass: trip.vehicle?.vehicleType || 'VIP Van',
          driver: trip.driver?.name || 'Unassigned',
          seatsBooked: passengers.length,
          seatsTotal: trip.route?.capacity || 12,
          status,
          passengers
        };
      });
      
      const localSchedules = getSchedules();
      const mergedSchedules = [...mappedTrips];
      localSchedules.forEach((local: any) => {
        if (!mergedSchedules.some(m => m.id === local.id)) {
          mergedSchedules.push(local);
        }
      });
      
      setSchedules(mergedSchedules);
    } catch (err) {
      console.error('Failed to fetch shared trips from API:', err);
      setSchedules(getSchedules());
    }
    
    setIncidents(getCompanyFaultIncidents());
    setRefundQueue(getEmergencyRefundQueue());
    setRescheduleQueue(getEmergencyRescheduleQueue());
  };

  // ─── CANCEL TRIP LIFE-CYCLE (COMPANY FAULT) ───────────────────────────────
  const handleOpenCancelDialog = (schedule: Schedule) => {
    setSelectedSchedule(schedule);
    setIncidentReason('Vehicle Breakdown');
    setIncidentDetails('');
    setNotificationLogs([]);
    setIsNotifying(false);
    setIsCancelDialogOpen(true);
  };

  const executeCancelTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchedule) return;

    setIsNotifying(true);
    
    // Simulate notification broadcasting delays
    setTimeout(() => {
      // Execute the mock-db transition
      const updatedSchedules = getSchedules();
      const schedIndex = updatedSchedules.findIndex(s => s.id === selectedSchedule.id);
      if (schedIndex === -1) {
        setIsNotifying(false);
        setIsCancelDialogOpen(false);
        return;
      }

      updatedSchedules[schedIndex].status = 'Cancelled';
      saveSchedules(updatedSchedules);

      // Create new incident
      const currentIncidents = getCompanyFaultIncidents();
      const incidentId = `INC-${Math.floor(100 + Math.random() * 900)}`;
      const newIncident: CompanyFaultIncident = {
        id: incidentId,
        tripId: selectedSchedule.id,
        reason: incidentReason,
        details: incidentDetails,
        timestamp: new Date().toISOString(),
        passengersAffected: selectedSchedule.passengers.length
      };
      currentIncidents.unshift(newIncident);
      saveCompanyFaultIncidents(currentIncidents);

      // Populate queues for passengers
      const currentRefunds = getEmergencyRefundQueue();
      const currentReschedules = getEmergencyRescheduleQueue();

      const newLogs: NotificationLog[] = [];

      selectedSchedule.passengers.forEach(p => {
        const bookingId = p.bookingId || `${selectedSchedule.id}-Seat-${p.seatNumber}`;
        
        if (p.bookingId) {
          api.post(`/api/bookings/shared/cancel/${p.bookingId}`).catch(err => {
            console.error('Failed to cancel passenger booking via API:', err);
          });
        }
        
        // Add to Refund Queue if paid
        const refundItem: EmergencyRefundQueueItem = {
          id: `ERF-${Math.floor(1000 + Math.random() * 9000)}`,
          bookingId,
          passengerName: p.passengerName,
          phone: p.phone,
          amount: p.ticketPrice,
          tripId: selectedSchedule.id,
          route: `${selectedSchedule.from} ➔ ${selectedSchedule.to}`,
          reason: `${incidentReason}: ${incidentDetails}`,
          status: 'Pending',
          method: p.paymentStatus === 'Paid' ? 'ABA Instant' : 'Cash Manual',
          timestamp: new Date().toISOString()
        };
        currentRefunds.unshift(refundItem);

        // Add to Reschedule Queue
        const rescheduleItem: EmergencyRescheduleQueueItem = {
          id: `ERS-${Math.floor(1000 + Math.random() * 9000)}`,
          bookingId,
          passengerName: p.passengerName,
          phone: p.phone,
          ticketPrice: p.ticketPrice,
          tripId: selectedSchedule.id,
          routeId: selectedSchedule.routeId,
          from: selectedSchedule.from,
          to: selectedSchedule.to,
          seatNumber: p.seatNumber,
          reason: `${incidentReason}: ${incidentDetails}`,
          status: 'Pending',
          timestamp: new Date().toISOString()
        };
        currentReschedules.unshift(rescheduleItem);

        // Create logs representing passenger notifications
        newLogs.push({
          passengerName: p.passengerName,
          phone: p.phone,
          type: 'SMS',
          status: 'Delivered',
          message: `Dear ${p.passengerName}, your Trip ${selectedSchedule.id} is cancelled due to ${incidentReason}. You have been queued for a free reschedule or refund.`,
          time: 'Just now'
        });
        newLogs.push({
          passengerName: p.passengerName,
          phone: p.phone,
          type: 'Push Notification',
          status: 'Sent',
          message: `Trip ${selectedSchedule.id} cancelled. Open RTN App to reschedule free of charge.`,
          time: 'Just now'
        });
      });

      saveEmergencyRefundQueue(currentRefunds);
      saveEmergencyRescheduleQueue(currentReschedules);
      setNotificationLogs(newLogs);
      setIsNotifying(false);
      loadData();

      addToast({
        title: 'Trip Cancelled',
        message: `Trip ${selectedSchedule.id} cancelled. ${selectedSchedule.passengers.length} passengers notified and queued.`,
        type: 'success'
      });
    }, 1200);
  };

  // ─── PROCESS MANUAL REFUND ──────────────────────────────────────────────────
  const handleOpenPayoutDialog = (item: EmergencyRefundQueueItem) => {
    setSelectedRefundItem(item);
    setPayoutMethod(item.method);
    setIsPayoutDialogOpen(true);
  };

  const executeManualRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefundItem) return;

    const currentRefunds = getEmergencyRefundQueue();
    const index = currentRefunds.findIndex(r => r.id === selectedRefundItem.id);
    if (index === -1) return;

    // Update status
    currentRefunds[index].status = 'Completed';
    currentRefunds[index].method = payoutMethod;
    saveEmergencyRefundQueue(currentRefunds);

    // Integrate with central financial transactions ledger (Core Function 4)
    const currentTx = getTransactions();
    const newTx: Transaction = {
      id: `W-${Math.floor(100 + Math.random() * 900)}`,
      driver: `Pax Refund (${selectedRefundItem.passengerName})`,
      driverId: 'SYSTEM',
      amount: `-$${selectedRefundItem.amount.toFixed(2)}`,
      type: 'Payout',
      method: payoutMethod,
      status: 'Completed',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    currentTx.unshift(newTx);
    saveTransactions(currentTx);

    setIsPayoutDialogOpen(false);
    loadData();

    addToast({
      title: 'Refund Handled',
      message: `Manual payout of $${selectedRefundItem.amount.toFixed(2)} settled for ${selectedRefundItem.passengerName}.`,
      type: 'success'
    });
  };

  // ─── MOVE PASSENGER (FREE RESCHEDULE) ───────────────────────────────────────
  const handleOpenRescheduleDialog = (item: EmergencyRescheduleQueueItem) => {
    setSelectedRescheduleItem(item);
    
    // Find eligible schedules (same route, not cancelled, not completed)
    const eligible = schedules.filter(s => 
      s.routeId === item.routeId &&
      s.id !== item.tripId &&
      s.status !== 'Cancelled' &&
      s.status !== 'Completed'
    );

    if (eligible.length === 0) {
      addToast({
        title: 'No Alternative Runs',
        message: 'No active runs are scheduled on this route.',
        type: 'warning'
      });
      return;
    }

    const firstSched = eligible[0];
    setTargetScheduleId(firstSched.id);
    
    // Set seat selection
    const takenSeats = firstSched.passengers.map(p => p.seatNumber);
    let firstAvail = 1;
    for (let i = 1; i <= firstSched.seatsTotal; i++) {
      if (!takenSeats.includes(i)) {
        firstAvail = i;
        break;
      }
    }
    setTargetSeatNumber(firstAvail);
    setIsRescheduleDialogOpen(true);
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

  const executeReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRescheduleItem || !targetScheduleId) return;

    const currentSchedules = getSchedules();
    const targetSchedIndex = currentSchedules.findIndex(s => s.id === targetScheduleId);
    if (targetSchedIndex === -1) return;

    const targetSched = currentSchedules[targetSchedIndex];

    // Verify seat isn't taken
    const taken = targetSched.passengers.map(p => p.seatNumber);
    if (taken.includes(targetSeatNumber)) {
      addToast({
        title: 'Seat Taken',
        message: `Seat ${targetSeatNumber} has already been booked on Trip ${targetScheduleId}.`,
        type: 'warning'
      });
      return;
    }

    // Add passenger to new trip manifest (marked free reschedule)
    targetSched.passengers.push({
      seatNumber: targetSeatNumber,
      passengerName: selectedRescheduleItem.passengerName,
      phone: selectedRescheduleItem.phone,
      paymentStatus: 'Paid',
      boardingStatus: 'Waiting',
      ticketPrice: selectedRescheduleItem.ticketPrice
    });
    targetSched.seatsBooked = targetSched.passengers.length;
    currentSchedules[targetSchedIndex] = targetSched;
    saveSchedules(currentSchedules);

    // Mark rescheduling queue item completed
    const currentReschedules = getEmergencyRescheduleQueue();
    const qIndex = currentReschedules.findIndex(r => r.id === selectedRescheduleItem.id);
    if (qIndex !== -1) {
      currentReschedules[qIndex].status = 'Completed';
      saveEmergencyRescheduleQueue(currentReschedules);
    }

    setIsRescheduleDialogOpen(false);
    loadData();

    addToast({
      title: 'Relocated Successfully',
      message: `Relocated ${selectedRescheduleItem.passengerName} to Trip ${targetScheduleId} (Seat ${targetSeatNumber}).`,
      type: 'success'
    });
  };

  // Filter schedules
  const activeSchedules = schedules.filter(s => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = s.id.toLowerCase().includes(q) || 
                          s.from.toLowerCase().includes(q) || 
                          s.to.toLowerCase().includes(q) || 
                          s.driver.toLowerCase().includes(q);
    return matchesSearch;
  });

  // Filter Refund Queue
  const filteredRefunds = refundQueue.filter(item => {
    const matchesFilter = refundFilter === 'All' || item.status === refundFilter;
    const matchesSearch = item.passengerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.tripId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.phone.includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  // Filter Reschedule Queue
  const filteredReschedules = rescheduleQueue.filter(item => {
    const matchesFilter = rescheduleFilter === 'All' || item.status === rescheduleFilter;
    const matchesSearch = item.passengerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.tripId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.phone.includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  // Math Metrics
  const activeFaultsCount = incidents.length;
  const pendingRefundsCount = refundQueue.filter(r => r.status === 'Pending').length;
  const pendingReschedulesCount = rescheduleQueue.filter(r => r.status === 'Pending').length;
  const resolvedReschedulesCount = rescheduleQueue.filter(r => r.status === 'Completed').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Emergency Operations Panel</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Emergency Trip Control</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Suspend active runs, broadcast emergency passenger alerts, and process automatic payout refounds and free transfers.</p>
          <EcosystemSupport
            passenger="Service Cancellation Alerts (sends real-time notifications via SMS and push triggers, populating queues for immediate booking compensation)."
            driver="Incident Manifest Holds (halts driver schedules when route blocks or terminal fault claims are validated by platform operators)."
          />
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Platform Fault Events" value={activeFaultsCount.toString()} trend="logged incidents" icon={ShieldAlert} gradient="orange" sub="vehicle/driver breakdowns" />
        <StatCard label="Pending Refund Claims" value={pendingRefundsCount.toString()} trend="manual wire payouts" icon={DollarSign} gradient="green" sub="awaiting settlement" />
        <StatCard label="Reschedules Waiting" value={pendingReschedulesCount.toString()} trend="requires relocation" icon={ArrowRightLeft} gradient="blue" sub="displaced passengers" />
        <StatCard label="Successful Relocations" value={resolvedReschedulesCount.toString()} trend="rescheduled free" icon={UserCheck} gradient="purple" sub="passenger relocations completed" />
      </div>

      {/* Tab select bar */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80 pb-3 mt-4">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1">
          <button
            onClick={() => { setActiveTab('logger'); setSearchQuery(''); }}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
              activeTab === 'logger'
                ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350',
            )}
          >
            <AlertTriangle className="h-4 w-4" /> Incident Logger & Trip Cancellations
          </button>
          <button
            onClick={() => { setActiveTab('refunds'); setSearchQuery(''); }}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
              activeTab === 'refunds'
                ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350',
            )}
          >
            <Landmark className="h-4 w-4" /> Refund Queue ({pendingRefundsCount})
          </button>
          <button
            onClick={() => { setActiveTab('reschedules'); setSearchQuery(''); }}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
              activeTab === 'reschedules'
                ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350',
            )}
          >
            <ArrowRightLeft className="h-4 w-4" /> Reschedule Queue ({pendingReschedulesCount})
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      {activeTab === 'logger' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Scheduled Staging Runs</CardTitle>
              <CardDescription className="text-xs">Identify and log breakdowns or road obstacles to suspend schedules and trigger automated emergency queues.</CardDescription>
            </div>
            
            {/* Search */}
            <div className="relative w-full max-w-[280px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search run, driver, endpoints..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-100"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Trip ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Route</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Driver</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Vehicle</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Departure</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Seats Booked</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSchedules.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No scheduled runs found.</td>
                    </tr>
                  ) : (
                    activeSchedules.map((run) => (
                      <tr key={run.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                        <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{run.id}</td>
                        <td className="px-5 py-4 text-xs font-bold text-slate-850 dark:text-slate-200">{run.from} ➔ {run.to}</td>
                        <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">{run.driver}</td>
                        <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">{run.vehicleClass}</td>
                        <td className="px-5 py-4 text-xs font-semibold text-slate-600 dark:text-slate-350">
                          <div className="flex flex-col">
                            <span>{run.time}</span>
                            <span className="text-[10px] text-slate-400 font-normal">{run.date}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs font-black text-slate-900 dark:text-white">{run.passengers.length}/{run.seatsTotal}</td>
                        <td className="px-5 py-4 text-xs">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider",
                            run.status === 'Completed' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                            run.status === 'Boarding' && 'bg-amber-500/10 text-amber-500 border-amber-500/25',
                            run.status === 'In Transit' && 'bg-sky-500/10 text-sky-500 border-sky-500/25',
                            run.status === 'Scheduled' && 'bg-indigo-500/10 text-indigo-500 border-indigo-500/25',
                            run.status === 'Cancelled' && 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                          )}>
                            {run.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {run.status !== 'Cancelled' && run.status !== 'Completed' ? (
                            <Button 
                              onClick={() => handleOpenCancelDialog(run)}
                              variant="destructive" 
                              size="xs"
                              className="bg-rose-600 hover:bg-rose-500 hover:shadow-lg hover:shadow-rose-500/25 dark:bg-rose-700 dark:hover:bg-rose-600 font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-all duration-200 gap-1.5 h-7 px-3 text-white border-0"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" /> Log Fault & Cancel
                            </Button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">No Actions</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'refunds' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Emergency Refund Ledger</CardTitle>
              <CardDescription className="text-xs">Process manual cashbacks or wire settlements for passengers affected by platform cancellation events.</CardDescription>
            </div>
            
            {/* Filter and search */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search passenger, trip..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-48 rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-[11px] font-semibold text-slate-800 outline-none focus:border-brand-500 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-200"
                />
              </div>
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5">
                {(['All', 'Pending', 'Completed'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setRefundFilter(tab)}
                    className={cn(
                      "px-2.5 py-1 text-[10px] font-bold rounded-md transition-all",
                      refundFilter === tab 
                        ? "bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-350"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Refund ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Booking ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Route</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Refund Amount</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Reason</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Channel</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRefunds.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No refunds found matching conditions.</td>
                    </tr>
                  ) : (
                    filteredRefunds.map((refund) => (
                      <tr key={refund.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                        <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{refund.id}</td>
                        <td className="px-5 py-4 text-xs text-slate-550 dark:text-slate-350">{refund.bookingId}</td>
                        <td className="px-5 py-4 text-xs font-bold text-slate-850 dark:text-slate-200">
                          <div className="flex flex-col">
                            <span>{refund.passengerName}</span>
                            <span className="text-[10px] text-slate-400 font-normal">{refund.phone}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">{refund.route}</td>
                        <td className="px-5 py-4 text-xs font-black text-emerald-500">${refund.amount.toFixed(2)}</td>
                        <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400 max-w-[150px] truncate">{refund.reason}</td>
                        <td className="px-5 py-4 text-xs text-slate-550 dark:text-slate-400 font-bold">{refund.method}</td>
                        <td className="px-5 py-4 text-xs">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                            refund.status === 'Completed' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                            refund.status === 'Pending' && 'bg-blue-500/10 text-blue-500 border-blue-500/25',
                            refund.status === 'Failed' && 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                          )}>
                            {refund.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {refund.status === 'Pending' ? (
                            <Button
                              onClick={() => handleOpenPayoutDialog(refund)}
                              variant="outline"
                              size="xs"
                              className="text-emerald-500 border-emerald-500/35 hover:bg-emerald-500 hover:text-white font-bold text-[10px]"
                            >
                              Process Payout
                            </Button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">None</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'reschedules' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Emergency Reschedule Queue</CardTitle>
              <CardDescription className="text-xs">Rebook passengers to alternative departures on the same transit route free of charge.</CardDescription>
            </div>
            
            {/* Filter and search */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search passenger, trip..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-48 rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-[11px] font-semibold text-slate-800 outline-none focus:border-brand-500 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-200"
                />
              </div>
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5">
                {(['All', 'Pending', 'Completed'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setRescheduleFilter(tab)}
                    className={cn(
                      "px-2.5 py-1 text-[10px] font-bold rounded-md transition-all",
                      rescheduleFilter === tab 
                        ? "bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-350"
                    )}
                  >
                    {tab === 'Completed' ? 'Rescheduled' : tab}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Queue ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Original Trip</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Route</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Ticket Price</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Reason</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Time Queued</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReschedules.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No reschedule queue items found.</td>
                    </tr>
                  ) : (
                    filteredReschedules.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                        <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{item.id}</td>
                        <td className="px-5 py-4 text-xs font-bold text-slate-650 dark:text-slate-350">{item.tripId} (Seat {item.seatNumber})</td>
                        <td className="px-5 py-4 text-xs font-bold text-slate-850 dark:text-slate-200">
                          <div className="flex flex-col">
                            <span>{item.passengerName}</span>
                            <span className="text-[10px] text-slate-400 font-normal">{item.phone}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-350">{item.from} ➔ {item.to}</td>
                        <td className="px-5 py-4 text-xs font-black text-slate-800 dark:text-white">${item.ticketPrice.toFixed(2)}</td>
                        <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400 max-w-[150px] truncate">{item.reason}</td>
                        <td className="px-5 py-4 text-xs text-slate-400">{new Date(item.timestamp).toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'})}</td>
                        <td className="px-5 py-4 text-xs">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider",
                            item.status === 'Completed' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                            item.status === 'Pending' && 'bg-blue-500/10 text-blue-500 border-blue-500/25'
                          )}>
                            {item.status === 'Completed' ? 'Rescheduled' : item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {item.status === 'Pending' ? (
                            <Button
                              onClick={() => handleOpenRescheduleDialog(item)}
                              variant="outline"
                              size="xs"
                              className="text-indigo-500 border-indigo-500/35 hover:bg-indigo-500 hover:text-white font-bold text-[10px]"
                            >
                              Process Reschedule
                            </Button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Transferred</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ─── DIALOG: LOG FAULT & CANCEL ──────────────────────────────────────── */}
      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl p-6">
          <DialogHeader className="border-b dark:border-slate-850 pb-3 flex flex-row items-center justify-between">
            <DialogTitle className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-500" /> Log Company Fault Incident
            </DialogTitle>
          </DialogHeader>

          {selectedSchedule && (
            <form onSubmit={executeCancelTrip} className="mt-4 space-y-4">
              {/* Trip details box */}
              <div className="rounded-xl bg-rose-500/5 dark:bg-rose-500/[0.02] p-4 border border-rose-500/15 text-xs space-y-2 text-slate-700 dark:text-slate-350">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-slate-850 dark:text-white text-[13px]">{selectedSchedule.from} ➔ {selectedSchedule.to}</span>
                  <span className="font-mono font-bold bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded text-slate-500 dark:text-slate-400">{selectedSchedule.id}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-500">
                  <p>Driver: <strong className="text-slate-800 dark:text-slate-200">{selectedSchedule.driver}</strong></p>
                  <p>Vehicle: <strong className="text-slate-800 dark:text-slate-200 truncate block">{selectedSchedule.vehicleClass}</strong></p>
                  <p>Departure: <strong className="text-slate-800 dark:text-slate-200">{selectedSchedule.date} at {selectedSchedule.time}</strong></p>
                  <p>Booked Passengers: <strong className="text-rose-500 font-bold">{selectedSchedule.passengers.length} passengers</strong></p>
                </div>
              </div>

              {/* Form fields */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Incident Category</label>
                <select
                  value={incidentReason}
                  onChange={e => setIncidentReason(e.target.value as any)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-rose-500 dark:border-slate-850 dark:bg-slate-950 dark:text-white"
                  required
                >
                  <option value="Vehicle Breakdown">Vehicle Breakdown</option>
                  <option value="Driver Emergency">Driver Emergency</option>
                  <option value="Severe Weather">Severe Weather</option>
                  <option value="Road Closure">Road Closure</option>
                  <option value="Platform Error">Platform Error</option>
                  <option value="Other">Other (Operations Override)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Incident Description & Log Details</label>
                <textarea
                  value={incidentDetails}
                  onChange={e => setIncidentDetails(e.target.value)}
                  placeholder="Provide precise details of the technical breakdown, roadblock locations, or driver absence logic."
                  className="w-full h-24 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-rose-500 dark:border-slate-855 dark:bg-slate-950 dark:text-white resize-none"
                  required
                />
              </div>

              {/* Passenger notification status */}
              {selectedSchedule.passengers.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Emergency Communications Broadcast</p>
                  <div className="rounded-xl border border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-950 p-3 space-y-2 max-h-36 overflow-y-auto">
                    {isNotifying ? (
                      <div className="flex items-center justify-center py-4 gap-2 text-xs font-semibold text-slate-500">
                        <RotateCw className="h-4 w-4 animate-spin text-rose-500" />
                        <span>Broadcasting auto-alerts to customer phones...</span>
                      </div>
                    ) : notificationLogs.length > 0 ? (
                      <div className="space-y-1.5">
                        {notificationLogs.map((log, index) => (
                          <div key={index} className="flex items-start gap-2 text-[10px] leading-relaxed">
                            {log.type === 'SMS' ? (
                              <Phone className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                            ) : (
                              <Bell className="h-3 w-3 text-sky-500 mt-0.5 shrink-0" />
                            )}
                            <div>
                              <span className="font-bold text-slate-850 dark:text-slate-200">{log.passengerName} ({log.phone})</span>
                              <span className="text-slate-400"> &middot; {log.type} status: </span>
                              <span className="text-emerald-500 font-extrabold uppercase text-[8px] bg-emerald-500/10 px-1 rounded">{log.status}</span>
                              <p className="text-slate-450 italic mt-0.5">"{log.message}"</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic text-[10px] text-center py-3">Broadcast will launch automatically upon logging the fault incident.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-850">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsCancelDialogOpen(false)}
                  disabled={isNotifying}
                >
                  Close
                </Button>
                {notificationLogs.length === 0 && (
                  <Button 
                    type="submit" 
                    size="sm" 
                    className="bg-rose-500 hover:bg-rose-600 text-white font-bold border-0"
                    disabled={isNotifying}
                  >
                    {isNotifying ? 'Broadcasting Alert...' : 'Cancel Trip & Dispatch Alerts'}
                  </Button>
                )}
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: PROCESS REFUND PAYOUT ───────────────────────────────────── */}
      <Dialog open={isPayoutDialogOpen} onOpenChange={setIsPayoutDialogOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl p-6">
          <DialogHeader className="border-b dark:border-slate-850 pb-3">
            <DialogTitle className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Landmark className="h-5 w-5 text-emerald-500" /> Process Payout Settlement
            </DialogTitle>
          </DialogHeader>

          {selectedRefundItem && (
            <form onSubmit={executeManualRefund} className="mt-4 space-y-4">
              <div className="rounded-xl bg-emerald-500/5 dark:bg-emerald-500/[0.01] p-4 border border-emerald-500/15 text-xs space-y-1.5 text-slate-700 dark:text-slate-350">
                <p>Refund Recipient: <strong className="text-slate-850 dark:text-white">{selectedRefundItem.passengerName}</strong></p>
                <p>Contact Phone: <strong className="text-slate-850 dark:text-white">{selectedRefundItem.phone}</strong></p>
                <p>Cancelled Trip Reference: <strong className="text-slate-850 dark:text-white">{selectedRefundItem.tripId} ({selectedRefundItem.route})</strong></p>
                <p className="border-t pt-1.5 mt-1.5 text-sm font-black text-slate-850 dark:text-white flex justify-between">
                  Refund Amount: <span className="text-emerald-500">${selectedRefundItem.amount.toFixed(2)}</span>
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payout Wire Gateway / Channel</label>
                <select
                  value={payoutMethod}
                  onChange={e => setPayoutMethod(e.target.value as any)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-850 dark:bg-slate-950 dark:text-white"
                  required
                >
                  <option value="ABA Instant">ABA Bank Instant Transfer</option>
                  <option value="KHQR Auto-Pay">KHQR Auto-Cashback</option>
                  <option value="Wing Wallet">Wing Cash Outlet</option>
                  <option value="Cash Manual">Manual Ledger Adjustment</option>
                </select>
              </div>

              <div className="rounded-lg bg-amber-500/5 border border-amber-500/10 p-3 text-[10px] text-amber-500 flex gap-1.5">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <p>Completing this payout will instantly reconcile the refund queue item, mark the payment as processed, and record a Payout event inside the platform's core Transaction Ledger.</p>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-850">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsPayoutDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">
                  Confirm Payout Wire
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: PROCESS FREE RESCHEDULE ─────────────────────────────────── */}
      <Dialog open={isRescheduleDialogOpen} onOpenChange={setIsRescheduleDialogOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl p-6">
          <DialogHeader className="border-b dark:border-slate-850 pb-3">
            <DialogTitle className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-indigo-500" /> Relocate Displaced Passenger
            </DialogTitle>
          </DialogHeader>

          {selectedRescheduleItem && (
            <form onSubmit={executeReschedule} className="mt-4 space-y-4">
              <div className="rounded-xl bg-indigo-500/5 dark:bg-indigo-500/[0.01] p-4 border border-indigo-500/15 text-xs space-y-1.5 text-slate-700 dark:text-slate-350">
                <p>Passenger Name: <strong className="text-slate-850 dark:text-white">{selectedRescheduleItem.passengerName}</strong></p>
                <p>Contact Phone: <strong className="text-slate-850 dark:text-white">{selectedRescheduleItem.phone}</strong></p>
                <p>Displaced From: <strong className="text-slate-850 dark:text-white">{selectedRescheduleItem.tripId} (Seat {selectedRescheduleItem.seatNumber})</strong></p>
                <p>Route Requirement: <strong className="text-indigo-500">{selectedRescheduleItem.from} ➔ {selectedRescheduleItem.to}</strong></p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Alternative Run (Same Route)</label>
                <select
                  value={targetScheduleId}
                  onChange={e => handleTargetScheduleChange(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-850 dark:bg-slate-950 dark:text-white"
                  required
                >
                  {schedules
                    .filter(s => 
                      s.routeId === selectedRescheduleItem.routeId &&
                      s.id !== selectedRescheduleItem.tripId &&
                      s.status !== 'Cancelled' &&
                      s.status !== 'Completed'
                    )
                    .map(s => {
                      const avail = s.seatsTotal - s.passengers.length;
                      return (
                        <option key={s.id} value={s.id}>
                          {s.id} - {s.date} at {s.time} ({avail} seats free)
                        </option>
                      );
                    })}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Available Seat</label>
                <select
                  value={targetSeatNumber}
                  onChange={e => setTargetSeatNumber(parseInt(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-850 dark:bg-slate-950 dark:text-white"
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

              <div className="rounded-lg bg-indigo-500/5 border border-indigo-500/10 p-3 text-[10px] text-indigo-500 flex gap-1.5">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <p>Relocating this passenger completes a Free Reschedule transfer. Their details are safely copied over to the selected trip manifest, the corresponding seat is blocked, and their ticket is marked paid.</p>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-850">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsRescheduleDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">
                  Relocate Passenger
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
