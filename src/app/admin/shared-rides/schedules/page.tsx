'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Clock, Plus, MapPin, Grid, Users, ArrowRight, Eye, Calendar,
  CalendarDays, List, Radio, CheckCircle2, ChevronLeft, ChevronRight, Bell, Info,
  Search, ChevronDown, X, Trash2, Edit2, AlertTriangle, ShieldAlert, CheckCircle, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';
import {
  getSchedules, saveSchedules, Schedule,
  getRoutes, Route,
  STANDBY_DRIVERS, STANDBY_VEHICLES
} from '../../terminals/mock-db';

const STATUS_COLORS: Record<string, string> = {
  'In Transit': 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  'Boarding': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  'Scheduled': 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'Completed': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  'Cancelled': 'bg-rose-500/10 text-rose-500 border-rose-500/20'
};

const MOCK_ACTIVITY_FEED = [
  { id: '1', time: '08:15 AM', type: 'boarding', message: 'Bun Seng boarded S-901', sub: 'Phnom Penh Hub ➔ Siem Reap (Seat 1 - VIP)', driver: 'Chan Dara' },
  { id: '2', time: '08:02 AM', type: 'departure', message: 'VIP Van (S-901) departed PP Terminal', sub: 'Status updated to In Transit', driver: 'Chan Dara' },
  { id: '3', time: '07:45 AM', type: 'checkin', message: 'Lim Heng checked in luggage', sub: 'Phnom Penh Hub ➔ Siem Reap (Seat 5)', driver: 'Chan Dara' },
  { id: '4', time: '07:30 AM', type: 'boarding', message: 'Pich Linda boarded S-905', sub: 'Kampot Station ➔ Phnom Penh (Seat 1 - VIP)', driver: 'Chanthy Ros' },
  { id: '5', time: '07:00 AM', type: 'system', message: 'Schedule S-903 changed to In Transit', sub: 'Driver Virak Heng reported on road near Kampong Thom', driver: 'Virak Heng' },
  { id: '6', time: '06:45 AM', type: 'ticketing', message: 'Ly Sovann booked seat 2 on S-902', sub: 'Transaction #TX-8841 confirmed', driver: 'Sophea Keo' },
];

export default function ScheduleListPage() {
  const addToast = useUIStore((state) => state.addToast);

  // States from mock-db
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [activeTab, setActiveTab] = useState<'list' | 'calendar' | 'feed'>('list');

  // Filters & Calendar
  const [plannerSearch, setPlannerSearch] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState('2026-06-10');

  // Create wizard dialog
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [wizardRouteId, setWizardRouteId] = useState('');
  const [wizardTime, setWizardTime] = useState('08:00 AM');
  const [wizardDate, setWizardDate] = useState('2026-06-10');
  const [wizardRecurrence, setWizardRecurrence] = useState<'single' | 'daily' | 'weekly' | 'monthly'>('single');
  const [wizardVehicle, setWizardVehicle] = useState(STANDBY_VEHICLES[0]);
  const [wizardDriver, setWizardDriver] = useState(STANDBY_DRIVERS[0]);
  const [wizardCapacity, setWizardCapacity] = useState('6');

  // Operator Replacement Dialogs
  const [isReplaceVehicleOpen, setIsReplaceVehicleOpen] = useState(false);
  const [isReplaceDriverOpen, setIsReplaceDriverOpen] = useState(false);
  const [chosenNewVehicle, setChosenNewVehicle] = useState('');
  const [chosenNewDriver, setChosenNewDriver] = useState('');

  useEffect(() => {
    setSchedules(getSchedules());
    const fetchedRoutes = getRoutes().filter(r => r.status === 'Active');
    setRoutes(fetchedRoutes);
    if (fetchedRoutes.length > 0) {
      setWizardRouteId(fetchedRoutes[0].id);
    }
  }, []);

  const getSelectedDayData = (dateStr: string) => {
    let activeDateStr = dateStr;
    if (!activeDateStr || isNaN(Date.parse(activeDateStr))) {
      activeDateStr = '2026-06-10';
    }
    const d = new Date(activeDateStr);
    const isoDate = d.toISOString().split('T')[0];

    const formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const formattedDayLong = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const isToday = isoDate === '2026-06-10';

    const daySchedules = schedules.filter(s => s.date === isoDate);

    return {
      name: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: formattedDate,
      dateLong: formattedDayLong,
      dateStr: isoDate,
      isToday,
      schedules: daySchedules
    };
  };

  const selectedDayData = getSelectedDayData(selectedDate);
  const selectedSchedule = schedules.find(s => s.id === selectedScheduleId) || null;

  const tabs = [
    { id: 'list', label: 'Run List View' },
    { id: 'calendar', label: 'Single-Day Card View' },
    { id: 'feed', label: 'Operations Activity' }
  ] as const;

  const daySchedules = schedules.filter(s => s.date === selectedDate);
  const weeklyTotalRuns = daySchedules.length;
  const weeklyCompletedRuns = daySchedules.filter(s => s.status === 'Completed').length;
  const weeklyActiveRuns = daySchedules.filter(s => s.status === 'Boarding' || s.status === 'In Transit').length;
  const totalSeats = daySchedules.reduce((acc, curr) => acc + curr.seatsTotal, 0);
  const totalBooked = daySchedules.reduce((acc, curr) => acc + curr.passengers.length, 0);
  const weeklySeatUtilization = totalSeats > 0 ? Math.round((totalBooked / totalSeats) * 100) : 0;

  // ─── Actions ───────────────────────────────────────────────────────────────
  
  // Wizard Schedule Generation (Recurring Schedule Builder)
  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const route = routes.find(r => r.id === wizardRouteId);
    if (!route) {
      addToast({ title: 'Route Required', message: 'Please select an active route.', type: 'warning' });
      return;
    }

    const capacityNum = parseInt(wizardCapacity) || 6;
    const dateObj = new Date(wizardDate);
    const runsToCreate: { date: string; id: string }[] = [];

    // Auto-generate serial IDs based on current schedules count
    const baseIdNum = Math.max(...schedules.map(s => parseInt(s.id.replace('S-', '')) || 900)) + 1;

    if (wizardRecurrence === 'single') {
      runsToCreate.push({
        date: wizardDate,
        id: `S-${baseIdNum}`
      });
    } else if (wizardRecurrence === 'daily') {
      // Create runs for the next 5 days
      for (let i = 0; i < 5; i++) {
        const nextDate = new Date(dateObj);
        nextDate.setDate(nextDate.getDate() + i);
        runsToCreate.push({
          date: nextDate.toISOString().split('T')[0],
          id: `S-${baseIdNum + i}`
        });
      }
    } else if (wizardRecurrence === 'weekly') {
      // Create runs once a week for 4 weeks
      for (let i = 0; i < 4; i++) {
        const nextDate = new Date(dateObj);
        nextDate.setDate(nextDate.getDate() + (i * 7));
        runsToCreate.push({
          date: nextDate.toISOString().split('T')[0],
          id: `S-${baseIdNum + i}`
        });
      }
    } else if (wizardRecurrence === 'monthly') {
      // Create runs once a month for 3 months
      for (let i = 0; i < 3; i++) {
        const nextDate = new Date(dateObj);
        nextDate.setMonth(nextDate.getMonth() + i);
        runsToCreate.push({
          date: nextDate.toISOString().split('T')[0],
          id: `S-${baseIdNum + i}`
        });
      }
    }

    const newSchedules: Schedule[] = runsToCreate.map(run => ({
      id: run.id,
      routeId: route.id,
      from: route.from,
      to: route.to,
      time: wizardTime,
      date: run.date,
      vehicleClass: wizardVehicle,
      driver: wizardDriver,
      seatsBooked: 0,
      seatsTotal: capacityNum,
      status: 'Scheduled',
      passengers: []
    }));

    const updatedList = [...schedules, ...newSchedules];
    setSchedules(updatedList);
    saveSchedules(updatedList);
    setIsAddOpen(false);

    addToast({
      title: 'Schedules Generated',
      message: `Successfully created ${newSchedules.length} run(s) with unique bound Trip IDs (e.g. ${newSchedules[0].id}).`,
      type: 'success'
    });
  };

  // Replace Driver
  const handleOpenReplaceDriver = () => {
    if (!selectedSchedule) return;
    setChosenNewDriver(selectedSchedule.driver);
    setIsReplaceDriverOpen(true);
  };

  const handleReplaceDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchedule) return;

    const updated = schedules.map(s => {
      if (s.id === selectedSchedule.id) {
        return { ...s, driver: chosenNewDriver };
      }
      return s;
    });

    setSchedules(updated);
    saveSchedules(updated);
    setIsReplaceDriverOpen(false);
    addToast({ title: 'Driver Replaced', message: `Operator has been swapped to ${chosenNewDriver}.`, type: 'success' });
  };

  // Replace Vehicle
  const handleOpenReplaceVehicle = () => {
    if (!selectedSchedule) return;
    setChosenNewVehicle(selectedSchedule.vehicleClass);
    setIsReplaceVehicleOpen(true);
  };

  const handleReplaceVehicleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchedule) return;

    const updated = schedules.map(s => {
      if (s.id === selectedSchedule.id) {
        return { ...s, vehicleClass: chosenNewVehicle };
      }
      return s;
    });

    setSchedules(updated);
    saveSchedules(updated);
    setIsReplaceVehicleOpen(false);
    addToast({ title: 'Vehicle Replaced', message: `Vehicle asset reassigned to ${chosenNewVehicle}.`, type: 'success' });
  };

  // Cancel Trip Lifecycle
  const handleCancelTrip = () => {
    if (!selectedSchedule) return;

    if (confirm(`Are you sure you want to cancel Trip ${selectedSchedule.id}? This will suspend bookings.`)) {
      const updated = schedules.map(s => {
        if (s.id === selectedSchedule.id) {
          return { ...s, status: 'Cancelled' as const };
        }
        return s;
      });

      setSchedules(updated);
      saveSchedules(updated);
      addToast({
        title: 'Trip Cancelled',
        message: `Trip ${selectedSchedule.id} status is now Cancelled. Seat booking suspended.`,
        type: 'warning'
      });
    }
  };

  const filterSchedule = (s: Schedule) => {
    const q = plannerSearch.toLowerCase();
    const matchesSearch =
      s.id.toLowerCase().includes(q) ||
      s.driver.toLowerCase().includes(q) ||
      s.from.toLowerCase().includes(q) ||
      s.to.toLowerCase().includes(q);
    const matchesDest =
      destinationFilter === 'All' ||
      s.to.toLowerCase() === destinationFilter.toLowerCase();
    return matchesSearch && matchesDest;
  };

  const renderPlannerCard = (s: Schedule) => {
    const isSelected = selectedScheduleId === s.id;
    const occupancyRate = s.seatsTotal > 0 ? s.passengers.length / s.seatsTotal : 0;
    const occupancyColor = 
      occupancyRate >= 0.8 ? 'bg-emerald-500' :
      occupancyRate >= 0.5 ? 'bg-blue-500' :
      'bg-slate-400';

    return (
      <div
        key={s.id}
        onClick={() => setSelectedScheduleId(isSelected ? null : s.id)}
        className={cn(
          "p-3 rounded-xl border border-slate-150/60 bg-slate-50/50 dark:border-slate-850 dark:bg-slate-900/30 hover:border-slate-305 dark:hover:border-slate-705 transition-all select-none cursor-pointer flex flex-col justify-between hover:scale-[1.01] hover:shadow-sm",
          isSelected && "border-emerald-500 dark:border-emerald-500 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.01]"
        )}
      >
        <div className="flex items-center justify-between gap-1 mb-1">
          <span className="font-mono text-[9px] font-black text-slate-400">{s.id}</span>
          <span className={cn('text-[7px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full border', STATUS_COLORS[s.status])}>{s.status}</span>
        </div>
        <p className="text-[11px] font-extrabold text-slate-850 dark:text-white leading-tight">
          {s.from} ➔ {s.to}
        </p>
        <p className="text-[8px] text-slate-400 truncate mt-0.5">{s.driver}</p>
        
        <div className="mt-2 flex items-center justify-between text-[8px] text-slate-400 font-semibold gap-1.5">
          <div className="flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" />
            <span>{s.time}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <div className="w-8 bg-slate-200 dark:bg-slate-800 h-1 rounded-full overflow-hidden">
              <div className={cn("h-full rounded-full", occupancyColor)} style={{ width: `${occupancyRate * 100}%` }} />
            </div>
            <span>{s.passengers.length}/{s.seatsTotal}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderScheduleInspector = (s: Schedule) => {
    const occupancyRate = s.seatsTotal > 0 ? (s.passengers.length / s.seatsTotal) * 100 : 0;
    return (
      <div className="flex flex-col rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-white/95 dark:bg-[#060d1a]/95 backdrop-blur-2xl shadow-2xl p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-black text-slate-900 dark:text-white">{s.id}</span>
              <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-bold uppercase', STATUS_COLORS[s.status])}>
                {s.status}
              </span>
            </div>
            <p className="text-[10px] text-slate-450 mt-1">
              Date: {s.date} · Departure {s.time}
            </p>
          </div>
          <button
            onClick={() => setSelectedScheduleId(null)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Route stops */}
        <div className="rounded-xl border border-slate-100 dark:border-slate-850 p-3 bg-slate-50/40 dark:bg-slate-900/10 space-y-2">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Route & Hubs</p>
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-500" />
              <span>{s.from}</span>
            </div>
            <span className="text-slate-400">➔</span>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-500" />
              <span>{s.to}</span>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-150/40 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3">
            <p className="text-[9px] font-bold uppercase text-slate-400">Vehicle Assigned</p>
            <p className="text-xs font-black text-slate-800 dark:text-white mt-0.5 truncate">{s.vehicleClass}</p>
          </div>
          <div className="rounded-xl border border-slate-150/40 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3">
            <p className="text-[9px] font-bold uppercase text-slate-400">Assigned Driver</p>
            <p className="text-xs font-black text-slate-800 dark:text-white mt-0.5 truncate">{s.driver}</p>
          </div>
        </div>

        {/* Seat Utilization */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-slate-400">
            <span>Seat Occupancy</span>
            <span className="text-slate-850 dark:text-white font-bold">{s.passengers.length} / {s.seatsTotal} ({occupancyRate.toFixed(0)}%)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-850 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                occupancyRate >= 80 ? "bg-emerald-500" : occupancyRate >= 50 ? "bg-blue-500" : "bg-amber-500"
              )}
              style={{ width: `${occupancyRate}%` }}
            />
          </div>
        </div>

        {/* Console operational buttons */}
        <div className="pt-2 space-y-2 border-t dark:border-slate-850">
          <div className="text-[9px] font-black uppercase tracking-widest text-slate-400">Operations Console</div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenReplaceDriver}
              disabled={s.status === 'Completed' || s.status === 'Cancelled'}
              className="text-[10px] font-bold py-2 rounded-xl h-9"
            >
              Replace Driver
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleOpenReplaceVehicle}
              disabled={s.status === 'Completed' || s.status === 'Cancelled'}
              className="text-[10px] font-bold py-2 rounded-xl h-9"
            >
              Replace Vehicle
            </Button>
          </div>

          <Button
            type="button"
            variant="destructive"
            onClick={handleCancelTrip}
            disabled={s.status === 'Completed' || s.status === 'Cancelled'}
            className="w-full text-xs font-bold py-2.5 rounded-xl h-9 bg-rose-500/10 border border-rose-500/35 text-rose-500 hover:bg-rose-500 hover:text-white"
          >
            Cancel Trip
          </Button>

          <Link href={`/admin/shared-rides/manifest?scheduleId=${s.id}`} className="block w-full pt-1">
            <Button
              type="button"
              variant="outline"
              className="w-full text-xs font-black py-2.5 rounded-xl h-9 border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-500"
            >
              Inspect Passenger Manifest ({s.passengers.length})
            </Button>
          </Link>
        </div>
      </div>
    );
  };

  const filteredSchedules = schedules.filter(filterSchedule);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Shared Ride Management</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Active Schedule Runs</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Dispatch schedules, track active driver assignments, and inspect seat bookings.</p>
          <EcosystemSupport
            passenger="Booking Departure Choice (provides lists of daily schedule time slots passengers select from)."
            driver="Assigned Run Roster (defines daily scheduled runs drivers accept and complete)."
          />
        </div>
        <Button 
          onClick={() => {
            setIsAddOpen(true);
            setWizardRouteId(routes[0]?.id || '');
          }}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Create Schedule
        </Button>
      </div>

      {/* KPI stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Hub Runs" value={schedules.length.toString()} trend="Active Dispatch" icon={Calendar} gradient="blue" sub="RTN staging calendar" />
        <StatCard label="Boarding Runs" value={schedules.filter(s => s.status === 'Boarding').length.toString()} trend="Staging desk" icon={Clock} gradient="green" sub="Accepting boarding pax" />
        <StatCard label="In Transit runs" value={schedules.filter(s => s.status === 'In Transit').length.toString()} trend="En route" icon={MapPin} gradient="purple" sub="On highway corridors" />
        <StatCard label="Cancelled Trips" value={schedules.filter(s => s.status === 'Cancelled').length.toString()} trend="Offline" icon={AlertTriangle} gradient="orange" sub="Suspended dispatch runs" />
      </div>

      {/* View Switcher Tabs */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80 pb-3 mt-4">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
                activeTab === tab.id
                  ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350',
              )}
            >
              {tab.label === 'Run List View' ? <List className="h-4 w-4" /> : tab.label === 'Single-Day Card View' ? <CalendarDays className="h-4 w-4" /> : <Radio className="h-4 w-4" />}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB CONTENT: SCHEDULES TABLE */}
      {activeTab === 'list' && (
        <div className="grid gap-5 xl:grid-cols-12 items-start animate-fade-in">
          <div className={cn("transition-all duration-300", selectedSchedule ? "xl:col-span-8" : "xl:col-span-12")}>
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Scheduled Shared Rides</h2>
                <div className="flex items-center gap-2">
                  <div className="relative w-full max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search ID, driver..."
                      value={plannerSearch}
                      onChange={e => setPlannerSearch(e.target.value)}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                      {['Schedule ID', 'Transit Path', 'Date', 'Departure Time', 'Vehicle Class', 'Driver Assigned', 'Seats booked', 'Run Status', 'Interactions'].map((h, i) => (
                        <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400", i === 8 && 'text-right')}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSchedules.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-5 py-8 text-center text-xs text-slate-400 italic">No schedules found.</td>
                      </tr>
                    ) : filteredSchedules.map(s => (
                      <tr key={s.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                        <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{s.id}</td>
                        <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-emerald-500 shrink-0" />
                            <span>{s.from}</span>
                            <span className="text-slate-400">➔</span>
                            <span>{s.to}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">{s.date}</td>
                        <td className="px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {s.time}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 truncate max-w-[130px]">{s.vehicleClass}</td>
                        <td className="px-5 py-3 text-xs text-slate-800 dark:text-slate-200 font-semibold">{s.driver}</td>
                        <td className="px-5 py-3 text-xs font-bold text-slate-700 dark:text-slate-350">
                          {s.passengers.length} / {s.seatsTotal}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${STATUS_COLORS[s.status]}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button variant="ghost" size="icon-xs" onClick={() => setSelectedScheduleId(s.id)}>
                              <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          
          {selectedSchedule && (
            <div className="xl:col-span-4 h-full animate-fadeIn">
              {renderScheduleInspector(selectedSchedule)}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: CALENDAR VIEW */}
      {activeTab === 'calendar' && (
        <div className="space-y-5 animate-fade-in">
          {/* Daily Health KPI strip */}
          <div className="grid gap-3 grid-cols-2 md:grid-cols-4 bg-slate-50/50 dark:bg-[#040813]/30 border border-slate-200/50 dark:border-slate-800/60 rounded-2xl p-4">
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Day Run Count</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 dark:text-white">{weeklyTotalRuns} Runs</span>
              </div>
            </div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Completed Runs</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 dark:text-white">{weeklyCompletedRuns}</span>
              </div>
            </div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Active Operations</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 dark:text-white">{weeklyActiveRuns} Live</span>
              </div>
            </div>
            <div className="space-y-1 border-l border-slate-200/60 dark:border-slate-800/60 pl-4">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Day Seat Utilization</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-slate-900 dark:text-white">{weeklySeatUtilization}%</span>
              </div>
            </div>
          </div>

          {/* Planner Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white/40 dark:bg-transparent backdrop-blur-md rounded-2xl border border-slate-100 dark:border-slate-900/40 p-1">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by ID, driver, destination..."
                  value={plannerSearch}
                  onChange={(e) => setPlannerSearch(e.target.value)}
                  className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs placeholder-slate-400 outline-none transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                />
              </div>

              <div className="relative">
                <select
                  value={destinationFilter}
                  onChange={(e) => setDestinationFilter(e.target.value)}
                  className="h-9 w-full sm:w-44 appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-8 text-xs font-semibold text-slate-650 outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All">All Hub Destinations</option>
                  <option value="Siem Reap">Siem Reap</option>
                  <option value="Kampot">Kampot</option>
                  <option value="Battambang">Battambang</option>
                  <option value="Sihanoukville">Sihanoukville</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>

              <div className="relative flex items-center">
                <Calendar className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-9 w-full sm:w-40 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-semibold outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-2 font-semibold">
                {selectedDayData.dateLong}
              </span>
              <button
                type="button"
                onClick={() => {
                  const current = new Date(selectedDate);
                  current.setDate(current.getDate() - 1);
                  setSelectedDate(current.toISOString().split('T')[0]);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const current = new Date(selectedDate);
                  current.setDate(current.getDate() + 1);
                  setSelectedDate(current.toISOString().split('T')[0]);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Main Grid / Split View */}
          <div className="grid gap-5 xl:grid-cols-12 items-start">
            <div className={cn("transition-all duration-300", selectedSchedule ? "xl:col-span-8" : "xl:col-span-12")}>
              <Card
                className={cn(
                  "border-slate-200/60 dark:border-slate-800/40 bg-white/70 dark:bg-[#050b18]/80 min-h-[400px] flex flex-col p-5 transition-all duration-200",
                  selectedDayData.isToday && "ring-1 ring-slate-200 dark:ring-slate-800 bg-emerald-500/[0.02] dark:bg-emerald-500/[0.01] border-transparent"
                )}
                padding="none"
              >
                <div className="border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 leading-none">{selectedDayData.name} · Selected Day</p>
                    <h3 className="text-sm font-black text-slate-800 dark:text-white mt-1 leading-none">{selectedDayData.dateLong}</h3>
                  </div>
                  {selectedDayData.isToday && (
                    <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[7px] font-bold text-emerald-500 animate-pulse">TODAY</span>
                  )}
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto max-h-[500px] scrollbar-none">
                  {filteredSchedules.length === 0 ? (
                    <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-[10px] text-slate-400 italic text-center px-4 py-8 space-y-2">
                      <Calendar className="h-8 w-8 text-slate-300" />
                      <span>No active runs scheduled for this day</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* AM Block */}
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1.5 border-l-2 border-emerald-500">Morning AM</p>
                        {filteredSchedules.filter(s => s.time.includes('AM')).length === 0 ? (
                          <div className="text-[9px] text-slate-400 italic pl-1.5">No morning runs</div>
                        ) : (
                          <div className="space-y-2">
                            {filteredSchedules.filter(s => s.time.includes('AM')).map(s => renderPlannerCard(s))}
                          </div>
                        )}
                      </div>

                      {/* PM Block */}
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1.5 border-l-2 border-violet-500">Afternoon PM</p>
                        {filteredSchedules.filter(s => s.time.includes('PM')).length === 0 ? (
                          <div className="text-[9px] text-slate-400 italic pl-1.5">No afternoon runs</div>
                        ) : (
                          <div className="space-y-2">
                            {filteredSchedules.filter(s => s.time.includes('PM')).map(s => renderPlannerCard(s))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {selectedSchedule && (
              <div className="xl:col-span-4 h-full animate-fadeIn">
                {renderScheduleInspector(selectedSchedule)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: OPERATIONS ACTIVITY FEED */}
      {activeTab === 'feed' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in">
          <CardHeader className="border-b border-slate-100/60 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Radio className="h-4 w-4 text-emerald-500 animate-pulse" /> Live Operational Activity Stream
            </CardTitle>
            <CardDescription className="text-[10px]">Real-time boarding actions, dispatch changes, and customer bookings logged across terminal nodes.</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800/60">
              {MOCK_ACTIVITY_FEED.map((feed) => {
                const bulletColor = 
                  feed.type === 'boarding' ? 'bg-amber-500' :
                  feed.type === 'departure' ? 'bg-sky-500' :
                  feed.type === 'checkin' ? 'bg-blue-500' :
                  feed.type === 'ticketing' ? 'bg-emerald-500' :
                  'bg-slate-400';

                return (
                  <div key={feed.id} className="relative group">
                    <div className={cn("absolute -left-[22px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#06091a] flex items-center justify-center", bulletColor)} />
                    
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 bg-slate-50/50 dark:bg-slate-900/20 p-3 rounded-xl border border-slate-100/40 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-800 transition-all">
                      <div>
                        <p className="text-xs font-extrabold text-slate-800 dark:text-white">{feed.message}</p>
                        <p className="text-[10px] text-slate-455 mt-0.5">{feed.sub}</p>
                        <span className="text-[9px] text-emerald-500 font-bold block mt-1">Driver Assigned: {feed.driver}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 self-end sm:self-start">{feed.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Add Schedule Wizard (Recurring builder) ── */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">Recurring Schedule Builder</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSchedule} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Transit Corridor</label>
              <select
                value={wizardRouteId}
                onChange={e => setWizardRouteId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                required
              >
                {routes.map(r => (
                  <option key={r.id} value={r.id}>{r.id}: {r.from} ➔ {r.to} (${r.fixedFare})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Departure Time</label>
                <Input placeholder="e.g. 08:00 AM" value={wizardTime} onChange={e => setWizardTime(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seat Capacity</label>
                <Input type="number" placeholder="6" value={wizardCapacity} onChange={e => setWizardCapacity(e.target.value)} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Start Date</label>
                <Input type="date" value={wizardDate} onChange={e => setWizardDate(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recurrence Builder</label>
                <select
                  value={wizardRecurrence}
                  onChange={e => setWizardRecurrence(e.target.value as any)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  <option value="single">Single Run (One-time)</option>
                  <option value="daily">Daily Recurrence (Next 5 Days)</option>
                  <option value="weekly">Weekly Recurrence (Next 4 Weeks)</option>
                  <option value="monthly">Monthly Recurrence (Next 3 Months)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assign Vehicle Asset</label>
              <select
                value={wizardVehicle}
                onChange={e => setWizardVehicle(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              >
                {STANDBY_VEHICLES.map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assign Driver / Operator</label>
              <select
                value={wizardDriver}
                onChange={e => setWizardDriver(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              >
                {STANDBY_DRIVERS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">Generate & Bind Runs</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Replace Driver Dialog ── */}
      <Dialog open={isReplaceDriverOpen} onOpenChange={setIsReplaceDriverOpen}>
        <DialogContent className="max-w-xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider font-bold">Swap Driver Operator</DialogTitle>
          </DialogHeader>
          {selectedSchedule && (
            <form onSubmit={handleReplaceDriverSubmit} className="mt-4 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Currently Assigned: <strong>{selectedSchedule.driver}</strong>
              </p>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Standby Operator</label>
                <select
                  value={chosenNewDriver}
                  onChange={e => setChosenNewDriver(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {STANDBY_DRIVERS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsReplaceDriverOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">Swap Operator</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Replace Vehicle Dialog ── */}
      <Dialog open={isReplaceVehicleOpen} onOpenChange={setIsReplaceVehicleOpen}>
        <DialogContent className="max-w-xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider font-bold">Reassign Vehicle Asset</DialogTitle>
          </DialogHeader>
          {selectedSchedule && (
            <form onSubmit={handleReplaceVehicleSubmit} className="mt-4 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Currently Assigned: <strong>{selectedSchedule.vehicleClass}</strong>
              </p>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Standby Fleet Asset</label>
                <select
                  value={chosenNewVehicle}
                  onChange={e => setChosenNewVehicle(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {STANDBY_VEHICLES.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsReplaceVehicleOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">Swap Fleet Asset</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
