'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Armchair, User, Phone, DollarSign, Check, X, ShieldAlert,
  ArrowLeft, Calendar, Clock, MapPin, Sparkles, CheckCircle, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';

interface Passenger {
  name: string;
  phone: string;
  paid: boolean;
  ticketPrice: number;
}

interface Seat {
  id: number;
  label: string;
  status: 'available' | 'booked' | 'disabled';
  isVip: boolean;
  passenger?: Passenger;
}

interface ScheduleData {
  id: string;
  from: string;
  to: string;
  time: string;
  date: string;
  vehicleClass: string;
  driver: string;
  baseFare: number;
  vipSurcharge: number;
  seats: Seat[];
}

const INITIAL_SCHEDULES_DATA: Record<string, ScheduleData> = {
  'S-901': {
    id: 'S-901',
    from: 'Phnom Penh',
    to: 'Siem Reap',
    time: '08:00 AM',
    date: '2026-06-10',
    vehicleClass: 'VIP Van (Alphard)',
    driver: 'Chan Dara',
    baseFare: 15.00,
    vipSurcharge: 5.00,
    seats: [
      { id: 1, label: 'Seat 1 (VIP)', status: 'booked', isVip: true, passenger: { name: 'Bun Seng', phone: '+855 88 123 4567', paid: true, ticketPrice: 20.00 } },
      { id: 2, label: 'Seat 2', status: 'booked', isVip: false, passenger: { name: 'Sok Mean', phone: '+855 12 888 999', paid: true, ticketPrice: 15.00 } },
      { id: 3, label: 'Seat 3', status: 'booked', isVip: false, passenger: { name: 'Keo Piseth', phone: '+855 99 777 666', paid: false, ticketPrice: 15.00 } },
      { id: 4, label: 'Seat 4', status: 'available', isVip: false },
      { id: 5, label: 'Seat 5', status: 'booked', isVip: false, passenger: { name: 'Lim Heng', phone: '+855 15 555 444', paid: true, ticketPrice: 15.00 } },
      { id: 6, label: 'Seat 6', status: 'disabled', isVip: false },
    ]
  },
  'S-902': {
    id: 'S-902',
    from: 'Phnom Penh',
    to: 'Siem Reap',
    time: '01:00 PM',
    date: '2026-06-10',
    vehicleClass: 'Standard Van (Hiace)',
    driver: 'Sophea Keo',
    baseFare: 15.00,
    vipSurcharge: 0.00,
    seats: [
      { id: 1, label: 'Seat 1', status: 'available', isVip: false },
      { id: 2, label: 'Seat 2', status: 'booked', isVip: false, passenger: { name: 'Chan Thy', phone: '+855 92 111 222', paid: true, ticketPrice: 15.00 } },
      { id: 3, label: 'Seat 3', status: 'booked', isVip: false, passenger: { name: 'Ouk Vanna', phone: '+855 77 333 444', paid: true, ticketPrice: 15.00 } },
      { id: 4, label: 'Seat 4', status: 'available', isVip: false },
      { id: 5, label: 'Seat 5', status: 'available', isVip: false },
      { id: 6, label: 'Seat 6', status: 'available', isVip: false },
    ]
  },
  'S-903': {
    id: 'S-903',
    from: 'Phnom Penh',
    to: 'Battambang',
    time: '09:00 AM',
    date: '2026-06-10',
    vehicleClass: 'Standard Van (Hiace)',
    driver: 'Virak Heng',
    baseFare: 12.00,
    vipSurcharge: 3.50,
    seats: [
      { id: 1, label: 'Seat 1 (VIP)', status: 'booked', isVip: true, passenger: { name: 'Chhim Borey', phone: '+855 10 999 888', paid: true, ticketPrice: 15.50 } },
      { id: 2, label: 'Seat 2', status: 'booked', isVip: false, passenger: { name: 'Noun Chamroeun', phone: '+855 11 222 333', paid: true, ticketPrice: 12.00 } },
      { id: 3, label: 'Seat 3', status: 'booked', isVip: false, passenger: { name: 'Som Ath', phone: '+855 12 444 555', paid: false, ticketPrice: 12.00 } },
      { id: 4, label: 'Seat 4', status: 'booked', isVip: false, passenger: { name: 'Tep Sreypov', phone: '+855 93 555 666', paid: true, ticketPrice: 12.00 } },
      { id: 5, label: 'Seat 5', status: 'booked', isVip: false, passenger: { name: 'Chea Phalla', phone: '+855 17 666 777', paid: true, ticketPrice: 12.00 } },
      { id: 6, label: 'Seat 6', status: 'available', isVip: false },
    ]
  },
  'S-904': {
    id: 'S-904',
    from: 'Phnom Penh',
    to: 'Sihanoukville',
    time: '02:30 PM',
    date: '2026-06-10',
    vehicleClass: 'VIP Van (Staria)',
    driver: 'Bunna Yem',
    baseFare: 14.00,
    vipSurcharge: 4.00,
    seats: [
      { id: 1, label: 'Seat 1 (VIP)', status: 'available', isVip: true },
      { id: 2, label: 'Seat 2', status: 'available', isVip: false },
      { id: 3, label: 'Seat 3', status: 'available', isVip: false },
      { id: 4, label: 'Seat 4', status: 'available', isVip: false },
      { id: 5, label: 'Seat 5', status: 'available', isVip: false },
      { id: 6, label: 'Seat 6', status: 'available', isVip: false },
    ]
  },
  'S-905': {
    id: 'S-905',
    from: 'Phnom Penh',
    to: 'Kampot',
    time: '07:30 AM',
    date: '2026-06-10',
    vehicleClass: 'Standard Van (Hiace)',
    driver: 'Chanthy Ros',
    baseFare: 10.00,
    vipSurcharge: 2.00,
    seats: [
      { id: 1, label: 'Seat 1 (VIP)', status: 'booked', isVip: true, passenger: { name: 'Pich Linda', phone: '+855 12 777 666', paid: true, ticketPrice: 12.00 } },
      { id: 2, label: 'Seat 2', status: 'booked', isVip: false, passenger: { name: 'Khorn Srey', phone: '+855 15 444 333', paid: true, ticketPrice: 10.00 } },
      { id: 3, label: 'Seat 3', status: 'booked', isVip: false, passenger: { name: 'Samnang Nou', phone: '+855 16 333 222', paid: true, ticketPrice: 10.00 } },
      { id: 4, label: 'Seat 4', status: 'booked', isVip: false, passenger: { name: 'Thy Sophorn', phone: '+855 98 222 111', paid: true, ticketPrice: 10.00 } },
      { id: 5, label: 'Seat 5', status: 'booked', isVip: false, passenger: { name: 'Chhay Kim', phone: '+855 87 111 000', paid: true, ticketPrice: 10.00 } },
      { id: 6, label: 'Seat 6', status: 'booked', isVip: false, passenger: { name: 'Lay Huot', phone: '+855 77 999 888', paid: true, ticketPrice: 10.00 } },
    ]
  }
};

function SeatLayoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const addToast = useUIStore((state) => state.addToast);

  const queryScheduleId = searchParams.get('scheduleId') || 'S-901';
  const [selectedScheduleId, setSelectedScheduleId] = useState(queryScheduleId);
  const [schedules, setSchedules] = useState<Record<string, ScheduleData>>(INITIAL_SCHEDULES_DATA);
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);

  // Booking Form State
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<boolean>(true);

  const currentSchedule = schedules[selectedScheduleId] || schedules['S-901'];

  useEffect(() => {
    if (searchParams.get('scheduleId')) {
      setSelectedScheduleId(searchParams.get('scheduleId')!);
    }
  }, [searchParams]);

  // Keep selection synced when changing schedule
  const handleScheduleChange = (id: string) => {
    setSelectedScheduleId(id);
    setSelectedSeat(null);
    router.replace(`/admin/shared-rides/seat-layout?scheduleId=${id}`);
  };

  const handleSeatClick = (seat: Seat) => {
    setSelectedSeat(seat);
    if (seat.status === 'booked' && seat.passenger) {
      setPassengerName(seat.passenger.name);
      setPassengerPhone(seat.passenger.phone);
      setPaymentStatus(seat.passenger.paid);
    } else {
      setPassengerName('');
      setPassengerPhone('');
      setPaymentStatus(true);
    }
  };

  const calculatePrice = (seat: Seat) => {
    return currentSchedule.baseFare + (seat.isVip ? currentSchedule.vipSurcharge : 0);
  };

  const handleBookSeat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeat) return;

    if (!passengerName.trim() || !passengerPhone.trim()) {
      addToast({ title: 'Validation Error', message: 'Please fill out all fields.', type: 'error' });
      return;
    }

    const price = calculatePrice(selectedSeat);

    setSchedules(prev => {
      const schedule = { ...prev[selectedScheduleId] };
      schedule.seats = schedule.seats.map(s => {
        if (s.id === selectedSeat.id) {
          const updatedSeat: Seat = {
            ...s,
            status: 'booked',
            passenger: {
              name: passengerName,
              phone: passengerPhone,
              paid: paymentStatus,
              ticketPrice: price
            }
          };
          // Update details panel selection
          setSelectedSeat(updatedSeat);
          return updatedSeat;
        }
        return s;
      });
      return { ...prev, [selectedScheduleId]: schedule };
    });

    addToast({ 
      title: 'Booking Confirmed', 
      message: `Seat ${selectedSeat.id} successfully reserved for ${passengerName}`, 
      type: 'success' 
    });
  };

  const handleCancelBooking = () => {
    if (!selectedSeat) return;

    setSchedules(prev => {
      const schedule = { ...prev[selectedScheduleId] };
      schedule.seats = schedule.seats.map(s => {
        if (s.id === selectedSeat.id) {
          const updatedSeat: Seat = {
            ...s,
            status: 'available',
            passenger: undefined
          };
          setSelectedSeat(updatedSeat);
          return updatedSeat;
        }
        return s;
      });
      return { ...prev, [selectedScheduleId]: schedule };
    });

    addToast({ 
      title: 'Booking Cancelled', 
      message: `Booking for Seat ${selectedSeat.id} has been released.`, 
      type: 'success' 
    });
  };

  const handleTogglePayment = () => {
    if (!selectedSeat || !selectedSeat.passenger) return;

    const nextPaidStatus = !selectedSeat.passenger.paid;

    setSchedules(prev => {
      const schedule = { ...prev[selectedScheduleId] };
      schedule.seats = schedule.seats.map(s => {
        if (s.id === selectedSeat.id) {
          const updatedSeat: Seat = {
            ...s,
            passenger: {
              ...s.passenger!,
              paid: nextPaidStatus
            }
          };
          setSelectedSeat(updatedSeat);
          return updatedSeat;
        }
        return s;
      });
      return { ...prev, [selectedScheduleId]: schedule };
    });

    addToast({ 
      title: 'Payment Status Updated', 
      message: `Payment status for Seat ${selectedSeat.id} is now ${nextPaidStatus ? 'Paid' : 'Unpaid'}.`, 
      type: 'success' 
    });
  };

  const handleToggleSeatService = (status: 'available' | 'disabled') => {
    if (!selectedSeat) return;

    setSchedules(prev => {
      const schedule = { ...prev[selectedScheduleId] };
      schedule.seats = schedule.seats.map(s => {
        if (s.id === selectedSeat.id) {
          const updatedSeat: Seat = {
            ...s,
            status,
            passenger: undefined
          };
          setSelectedSeat(updatedSeat);
          return updatedSeat;
        }
        return s;
      });
      return { ...prev, [selectedScheduleId]: schedule };
    });

    addToast({ 
      title: 'Seat Configuration Updated', 
      message: `Seat ${selectedSeat.id} is now ${status === 'disabled' ? 'Off-Service' : 'In-Service'}.`, 
      type: 'success' 
    });
  };

  // KPIs
  const totalSeats = currentSchedule.seats.length;
  const bookedSeatsCount = currentSchedule.seats.filter(s => s.status === 'booked').length;
  const disabledSeatsCount = currentSchedule.seats.filter(s => s.status === 'disabled').length;
  const activeSeatsCount = totalSeats - disabledSeatsCount;
  const occupancyRate = activeSeatsCount > 0 ? (bookedSeatsCount / activeSeatsCount) * 100 : 0;
  
  const revenueBooked = currentSchedule.seats.reduce((sum, s) => {
    if (s.status === 'booked' && s.passenger) {
      return sum + s.passenger.ticketPrice;
    }
    return sum;
  }, 0);

  const pendingRevenue = currentSchedule.seats.reduce((sum, s) => {
    if (s.status === 'booked' && s.passenger && !s.passenger.paid) {
      return sum + s.passenger.ticketPrice;
    }
    return sum;
  }, 0);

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
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Interactive Seat Layout</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">View real-time seat configuration, manage passenger bookings, and set seat service states.</p>
          <EcosystemSupport
            passenger="Interactive Cabin View (allows passengers to visualize and pick their specific preferred seat numbers)."
            driver="Seating Map Assist (helps drivers verify seating allocations when passengers board the vehicle)."
          />
        </div>

        {/* Schedule Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Select Run:</label>
          <select 
            value={selectedScheduleId}
            onChange={(e) => handleScheduleChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200"
          >
            {Object.keys(schedules).map(id => (
              <option key={id} value={id}>
                {id} - {schedules[id].from} ➔ {schedules[id].to} ({schedules[id].time})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Schedule Summary Bar */}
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
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>Vehicle: <strong className="text-slate-900 dark:text-white">{currentSchedule.vehicleClass}</strong></span>
        </div>
        <span className="hidden sm:inline text-slate-300">|</span>
        <div>
          <span>Driver: <strong className="text-slate-900 dark:text-white">{currentSchedule.driver}</strong></span>
        </div>
      </div>

      {/* KPI stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Booked Occupancy" value={`${bookedSeatsCount} / ${activeSeatsCount}`} trend={`${occupancyRate.toFixed(0)}%`} icon={Armchair} gradient="blue" sub={`${disabledSeatsCount} Seat(s) Off-Service`} />
        <StatCard label="Est. Trip Revenue" value={`$${revenueBooked.toFixed(2)}`} trend="Realized" icon={DollarSign} gradient="green" sub="based on ticket values" />
        <StatCard label="Pending Payments" value={`$${pendingRevenue.toFixed(2)}`} trend="Collect" icon={DollarSign} gradient="orange" sub="unpaid booked seats" />
        <StatCard label="Base Fare Per Seat" value={`$${currentSchedule.baseFare.toFixed(2)}`} trend={currentSchedule.vipSurcharge > 0 ? `+$${currentSchedule.vipSurcharge.toFixed(2)} VIP` : 'Standard'} icon={Sparkles} gradient="purple" sub="fixed tariff" />
      </div>

      {/* Main Grid: Seat Visualizer + Booking Form */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Visual Cabin */}
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl lg:col-span-6 xl:col-span-7">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vehicle Cabin Map (6-Seater)</CardTitle>
            <CardDescription className="text-xs">Click a seat below to manage booking status, toggle off-service mode, or view passenger manifest.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center p-6 sm:p-10">
            {/* The Cabin Container */}
            <div className="relative w-full max-w-[320px] rounded-3xl border-[6px] border-slate-300 dark:border-slate-800 bg-[#fafbfc] dark:bg-[#03060c] px-6 py-10 shadow-2xl flex flex-col gap-6">
              
              {/* Windshield Indicator */}
              <div className="absolute -top-[6px] left-[15%] right-[15%] h-2 bg-slate-400 dark:bg-slate-700 rounded-b-xl border-x-2 border-b-2 border-slate-300 dark:border-slate-800" />
              
              {/* Dashboard / Steering Wheel Row */}
              <div className="flex items-center justify-between px-3 pb-3 border-b border-slate-200/50 dark:border-slate-800/40">
                <div className="flex flex-col items-center">
                  <div className="h-7 w-7 rounded-full border-2 border-dashed border-slate-400 dark:border-slate-600 flex items-center justify-center animate-spin-slow">
                    <div className="h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
                  </div>
                  <span className="text-[9px] font-bold text-slate-450 uppercase mt-1">Dashboard</span>
                </div>
                <div className="text-[10px] font-black text-emerald-500 tracking-widest uppercase">FRONT</div>
              </div>

              {/* Cabin Grid Layout */}
              <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                
                {/* Row 1: Driver Seat & Seat 1 (VIP) */}
                <div className="flex flex-col items-center">
                  <div className="h-14 w-14 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 flex flex-col items-center justify-center text-slate-400 dark:text-slate-650 cursor-not-allowed">
                    <User className="h-5 w-5" />
                    <span className="text-[9px] font-black uppercase mt-1">Driver</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 mt-1">Chan Dara</span>
                </div>

                {/* Seat 1 (VIP) */}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 1)!)}

                {/* Row 2: Seat 2 & Seat 3 */}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 2)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 3)!)}

                {/* Row 3: Seat 4, Seat 5, Seat 6 (Since grid is 2 cols, let's put 4 & 5 here and Seat 6 as a special span or back row) */}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 4)!)}
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 5)!)}

              </div>

              {/* Back Row Special Center Layout for Seat 6 */}
              <div className="flex justify-center border-t border-slate-100 dark:border-slate-900 pt-6">
                {renderSeatButton(currentSchedule.seats.find(s => s.id === 6)!)}
              </div>

              {/* Rear bumper indicator */}
              <div className="absolute -bottom-[6px] left-[35%] right-[35%] h-1.5 bg-slate-300 dark:bg-slate-800 rounded-t-xl" />
            </div>

            {/* Color Legend */}
            <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <div className="h-4.5 w-4.5 rounded-lg border bg-emerald-500/10 border-emerald-500/40" />
                <span className="text-slate-700 dark:text-slate-300">Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-4.5 w-4.5 rounded-lg border bg-sky-500/10 border-sky-500/40" />
                <span className="text-slate-700 dark:text-slate-300">Booked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-4.5 w-4.5 rounded-lg border bg-slate-200/50 border-slate-350 dark:bg-slate-800/40 dark:border-slate-700" />
                <span className="text-slate-700 dark:text-slate-300">Off-Service</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-4.5 w-4.5 rounded-lg border border-violet-500/60 bg-violet-500/10 text-violet-500" />
                <span className="text-slate-700 dark:text-slate-300">VIP Upgrade</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Seat Detail / Booking Form */}
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl lg:col-span-6 xl:col-span-5">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Seat Operations Console</CardTitle>
            <CardDescription className="text-xs">Select any seat on the left cabin map to configure bookings or set status.</CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedSeat ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-3">
                  <Armchair className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-250">No Seat Selected</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[240px]">Click on any passenger seat in the vehicle layout to load details.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Seat badge detail */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {selectedSeat.label}
                      {selectedSeat.isVip && (
                        <span className="inline-flex items-center rounded-full bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 text-[10px] font-black uppercase text-violet-400 tracking-wider">
                          VIP Upgrade
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Status: <strong className={cn(
                        "uppercase tracking-wider",
                        selectedSeat.status === 'booked' && 'text-sky-500',
                        selectedSeat.status === 'available' && 'text-emerald-500',
                        selectedSeat.status === 'disabled' && 'text-slate-400'
                      )}>{selectedSeat.status}</strong>
                    </p>
                  </div>

                  <span className="text-2xl font-black text-slate-800 dark:text-white">
                    ${calculatePrice(selectedSeat).toFixed(2)}
                  </span>
                </div>

                {selectedSeat.status === 'available' && (
                  <form onSubmit={handleBookSeat} className="space-y-4">
                    <div className="space-y-3 rounded-xl border border-dashed border-emerald-500/20 bg-emerald-500/5 p-4">
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle className="h-4 w-4" /> Ready to Dispatch
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        This seat is unoccupied. Enter details to dispatch instantly. Price includes base fare {selectedSeat.isVip && `($${currentSchedule.baseFare}) + VIP surcharge ($${currentSchedule.vipSurcharge})`}.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Passenger Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input 
                          type="text" 
                          placeholder="e.g. Chan Dara"
                          value={passengerName}
                          onChange={(e) => setPassengerName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-350">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input 
                          type="text" 
                          placeholder="e.g. +855 12 345 678"
                          value={passengerPhone}
                          onChange={(e) => setPassengerPhone(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-750 dark:text-slate-300">Payment Confirmed</span>
                        <span className="text-[10px] text-slate-450 mt-0.5">Collect now or pay on boarding</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setPaymentStatus(!paymentStatus)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                          paymentStatus ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-800"
                        )}
                      >
                        <span className={cn(
                          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                          paymentStatus ? "translate-x-5" : "translate-x-0"
                        )} />
                      </button>
                    </div>

                    <div className="pt-2 flex flex-col gap-2">
                      <Button type="submit" variant="default" className="w-full font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5">
                        <Check className="h-4 w-4" /> Book & Allocate Seat
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => handleToggleSeatService('disabled')}
                        className="w-full text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 text-xs font-bold py-2.5 rounded-xl border-slate-200 dark:border-slate-800"
                      >
                        Disable Seat (Off-Service)
                      </Button>
                    </div>
                  </form>
                )}

                {selectedSeat.status === 'booked' && selectedSeat.passenger && (
                  <div className="space-y-5">
                    {/* Passenger details card */}
                    <div className="rounded-xl border border-slate-200/50 bg-slate-50/50 p-4 dark:border-slate-850 dark:bg-[#070e1d] space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Passenger Ticket Info</span>
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border",
                          selectedSeat.passenger.paid
                            ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500"
                            : "bg-rose-500/10 border-rose-500/35 text-rose-500"
                        )}>
                          {selectedSeat.passenger.paid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Passenger Name</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{selectedSeat.passenger.name}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-350 mt-0.5">{selectedSeat.passenger.phone}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Fare Charged</p>
                          <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">${selectedSeat.passenger.ticketPrice.toFixed(2)}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Dispatch Type</p>
                          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-0.5">Admin Manual</p>
                        </div>
                      </div>
                    </div>

                    {/* Quick actions */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status Overrides</h4>
                      
                      <div className="flex flex-col gap-2">
                        <Button 
                          onClick={handleTogglePayment}
                          variant="outline" 
                          className="w-full text-xs font-bold py-2.5 rounded-xl border-slate-200 dark:border-slate-850 justify-start gap-2 text-slate-750 dark:text-slate-300"
                        >
                          <DollarSign className="h-4 w-4 text-emerald-500" />
                          {selectedSeat.passenger.paid ? 'Mark as UNPAID' : 'Mark as PAID'}
                        </Button>
                        
                        <Button 
                          onClick={handleCancelBooking}
                          variant="destructive" 
                          className="w-full text-xs font-bold py-2.5 rounded-xl justify-start gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                          Cancel Reservation (Release Seat)
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {selectedSeat.status === 'disabled' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 flex gap-3">
                      <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-250">Seat Off-Service</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                          This seat has been disabled by dispatch control. Passengers cannot book or sit in this seat.
                        </p>
                      </div>
                    </div>

                    <Button 
                      onClick={() => handleToggleSeatService('available')}
                      variant="default" className="w-full font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                    >
                      <Check className="h-4 w-4" /> Restore to In-Service Mode
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Helper render function for seats
  function renderSeatButton(seat: Seat) {
    if (!seat) return null;

    const isBooked = seat.status === 'booked';
    const isDisabled = seat.status === 'disabled';
    const isVip = seat.isVip;

    let buttonColor = "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20";
    if (isBooked) {
      buttonColor = "bg-sky-500/10 border-sky-500/45 text-sky-500 hover:bg-sky-500/20";
    } else if (isDisabled) {
      buttonColor = "bg-slate-100 border-slate-300 text-slate-400 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-600";
    } else if (isVip) {
      buttonColor = "bg-violet-500/10 border-violet-500/45 text-violet-500 hover:bg-violet-500/20";
    }

    const isSelected = selectedSeat?.id === seat.id;

    return (
      <div className="flex flex-col items-center">
        <button
          onClick={() => handleSeatClick(seat)}
          className={cn(
            "h-14 w-14 rounded-xl border-2 flex flex-col items-center justify-center transition-all relative",
            buttonColor,
            isSelected && "ring-2 ring-brand-500 dark:ring-offset-slate-900 ring-offset-2 scale-105"
          )}
        >
          <Armchair className="h-5 w-5" />
          <span className="text-[10px] font-black mt-0.5">{seat.id}</span>
          
          {isVip && (
            <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-violet-500 text-[8px] font-black text-white shadow-md">
              V
            </span>
          )}
        </button>
        <span className="text-[10px] font-bold text-slate-500 mt-1 dark:text-slate-400">
          {isBooked ? seat.passenger?.name : isVip ? 'VIP Seat' : 'Standard'}
        </span>
      </div>
    );
  }
}

export default function SeatLayoutPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[400px] items-center justify-center">
        <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
      </div>
    }>
      <SeatLayoutContent />
    </Suspense>
  );
}
