'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  Zap,
  Sparkles,
  ArrowLeft,
  Check,
  Calendar,
  AlertCircle,
  Armchair,
  DollarSign,
  Trash2,
  History,
  UserPlus,
  RefreshCw,
  X,
  ShieldAlert,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  AlertTriangle
} from 'lucide-react';

import { PageSection } from '@/components/page-section';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { Input } from '@/components/ui/input';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { api } from '@/lib/axios';
import {
  getTerminalQueues,
  saveTerminalQueues,
  getQueueHistory,
  saveQueueHistory,
  getSchedules,
  saveSchedules,
  getTerminals,
  SYSTEM_DRIVERS,
  QueueEntry,
  QueueHistoryEntry
} from '../terminals/mock-db';

// ─── Types ───────────────────────────────────────────────────────────────────

type VehicleType = 'Car' | 'Tuk Tuk' | 'VIP' | 'Moto';

type NearbyDriver = {
  id: string;
  name: string;
  phone: string;
  distanceKm: number;
  etaMin: number;
  vehicleType: VehicleType;
  vehicle: string;
  plate: string;
  rating: number;
  status: 'Available' | 'Busy';
};

// ─── Static data ─────────────────────────────────────────────────────────────

const vehicleTypes: Array<{
  name: VehicleType;
  label: string;
  description: string;
  multiplier: string;
}> = [
  { name: 'Car',     label: 'Standard Car', description: 'Normal city ride',  multiplier: '1.0x' },
  { name: 'Tuk Tuk', label: 'Tuk Tuk',      description: 'Short local trips',  multiplier: '0.7x' },
  { name: 'VIP',     label: 'VIP',           description: 'Premium customer',   multiplier: '1.5x' },
  { name: 'Moto',    label: 'Moto',          description: 'Fast solo pickup',   multiplier: '0.5x' },
];

interface PhoneBooking {
  id: string;
  passenger: string;
  phone: string;
  note: string;
  receivedAt: string;
}

interface SharedSchedule {
  id: string;
  from: string;
  to: string;
  time: string;
  vehicleClass: string;
  driver: string;
  baseFare: number;
  vipSurcharge: number;
  availableSeats: number[];
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-500 dark:text-brand-100/45">
      {children}
    </label>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DispatchPage() {
  const addToast = useUIStore((state) => state.addToast);

  // Tab mode
  const [dispatchMode, setDispatchMode] = useState<'private' | 'shared' | 'queue'>('private');

  // Private Ride dispatch states
  const [passengerName, setPassengerName] = useState('Sok Dara');
  const [phone, setPhone]                 = useState('096 111 222');
  const [pickup, setPickup]               = useState('Phnom Penh International Airport');
  const [destination, setDestination]     = useState('AEON Mall Mean Chey');
  const [vehicleType, setVehicleType]     = useState<VehicleType>('Car');
  const [searchDone, setSearchDone]       = useState(false);
  const [assignedDriver, setAssignedDriver] = useState<NearbyDriver | null>(null);

  // Shared Ride dispatch states (wizard steps)
  const [sharedStep, setSharedStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedTerminal, setSelectedTerminal] = useState<any | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<SharedSchedule | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null);
  const [sharedName, setSharedName] = useState('');
  const [sharedPhone, setSharedPhone] = useState('');
  const [sharedPaid, setSharedPaid] = useState(true);

  // Database lists
  const [dbPassengers, setDbPassengers] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<NearbyDriver[]>([]);
  const [terminals, setTerminals] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<SharedSchedule[]>([]);
  const [phoneBookings, setPhoneBookings] = useState<PhoneBooking[]>([]);

  // Dispatched Shared Rides list (simulated database)
  const [sharedDispatches, setSharedDispatches] = useState<Array<{
    id: string;
    passenger: string;
    phone: string;
    scheduleId: string;
    from: string;
    to: string;
    time: string;
    seat: number;
    fare: number;
    paid: boolean;
  }>>([
    { id: 'SRD-5001', passenger: 'Khorn Srey', phone: '+855 12 777 666', scheduleId: 'S-901', from: 'Phnom Penh', to: 'Siem Reap', time: '08:00 AM', seat: 1, fare: 20.00, paid: true },
  ]);

  const fetchDispatchData = async () => {
    try {
      // 1. Fetch passengers
      const usersResponse = await api.get('/api/users').catch(() => ({ data: [] }));
      const allUsers = Array.isArray(usersResponse.data) ? usersResponse.data : (Array.isArray(usersResponse.data?.data) ? usersResponse.data.data : []);
      const passengers = allUsers.filter((u: any) => u.role === 'PASSENGER');
      setDbPassengers(passengers);

      // 2. Fetch drivers
      const dbDrivers = allUsers.filter((u: any) => u.role === 'DRIVER');
      const mappedDrivers = dbDrivers.map((d: any) => {
        let status: 'Available' | 'Busy' | 'Unavailable' = 'Available';
        if (d.status === 'BUSY') status = 'Busy';
        else if (d.status === 'OFFLINE') status = 'Unavailable';
        
        let vType: VehicleType = 'Car';
        const type = (d.vehicleType || '').toLowerCase();
        if (type.includes('tuktuk') || type.includes('tuk')) vType = 'Tuk Tuk';
        else if (type.includes('vip') || type.includes('suv') || type.includes('alphard')) vType = 'VIP';
        else if (type.includes('moto') || type.includes('bike')) vType = 'Moto';

        return {
          id: d.id,
          name: d.name,
          phone: d.phone || 'N/A',
          distanceKm: Number((0.5 + Math.random() * 2).toFixed(1)),
          etaMin: Math.floor(2 + Math.random() * 8),
          vehicleType: vType,
          vehicle: d.vehicle || 'Toyota Prius',
          plate: d.plateNumber || d.plate || 'PP-9999',
          rating: Number(d.driverRating || d.rating) || 4.8,
          status
        };
      });

      if (mappedDrivers.length > 0) {
        setDrivers(mappedDrivers);
      } else {
        setDrivers([
          { id: 'drv_1', name: 'Sok Vanna', phone: '012345678', distanceKm: 1.2, etaMin: 3, vehicleType: 'Car', vehicle: 'Toyota Prius', plate: 'PP-2A 9999', rating: 4.9, status: 'Available' },
          { id: 'drv_2', name: 'Vichea Driver', phone: '098765432', distanceKm: 2.4, etaMin: 6, vehicleType: 'Tuk Tuk', vehicle: 'Bajaj RE', plate: 'PP-1G 1234', rating: 4.8, status: 'Available' },
          { id: 'drv_3', name: 'Chea Dara VIP', phone: '010998877', distanceKm: 3.1, etaMin: 8, vehicleType: 'VIP', vehicle: 'Toyota Alphard', plate: 'PP-3F 8888', rating: 5.0, status: 'Busy' }
        ]);
      }

      // 3. Fetch terminals
      const terminalsResponse = await api.get('/api/terminals').catch(() => ({ data: [] }));
      const dbTerminals = Array.isArray(terminalsResponse.data) ? terminalsResponse.data : (Array.isArray(terminalsResponse.data?.data) ? terminalsResponse.data.data : []);
      if (dbTerminals.length > 0) {
        setTerminals(dbTerminals);
      } else {
        setTerminals([
          { id: 'T-PP', name: 'Phnom Penh Central Station', code: 'PNH', city: 'Phnom Penh', address: 'Central Market Hub' },
          { id: 'T-SR', name: 'Siem Reap Express Terminal', code: 'REP', city: 'Siem Reap', address: 'National Road 6' },
          { id: 'T-SHV', name: 'Sihanoukville Port Hub', code: 'SHV', city: 'Sihanoukville', address: 'Ekareach Street' }
        ]);
      }

      // 4. Fetch schedules
      const tripsResponse = await api.get('/api/bookings/shared/trips').catch(() => ({ data: [] }));
      const backendTrips = Array.isArray(tripsResponse.data) ? tripsResponse.data : (Array.isArray(tripsResponse.data?.data) ? tripsResponse.data.data : []);
      const mappedSchedules = backendTrips.map((trip: any) => {
        const dateObj = trip.departureTime ? new Date(trip.departureTime) : new Date();
        const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

        const totalSeats = trip.route?.capacity || 12;
        const bookedSeats = (trip.bookings || []).map((booking: any) => {
          let seatNumber = 1;
          if (booking.noteToDriver && booking.noteToDriver.includes('Seat:')) {
            const parsed = parseInt(booking.noteToDriver.split('Seat:')[1]);
            if (!isNaN(parsed)) seatNumber = parsed;
          }
          return seatNumber;
        });

        const availableSeats: number[] = [];
        for (let i = 1; i <= totalSeats; i++) {
          if (!bookedSeats.includes(i)) {
            availableSeats.push(i);
          }
        }

        return {
          id: trip.id,
          from: trip.route?.from || 'Phnom Penh',
          to: trip.route?.to || 'Siem Reap',
          time: timeStr,
          vehicleClass: trip.vehicle?.vehicleType || 'VIP Van',
          driver: trip.driver?.name || 'Sok Vanna',
          baseFare: Number(trip.route?.fixedFare) || 15.00,
          vipSurcharge: Number(trip.route?.vipCharge) || 5.00,
          availableSeats
        };
      });

      if (mappedSchedules.length > 0) {
        setSchedules(mappedSchedules);
      } else {
        setSchedules([
          { id: 'SCH-01', from: 'Phnom Penh', to: 'Siem Reap', time: '08:00 AM', vehicleClass: 'VIP Van 12-Seat', driver: 'Sok Vanna', baseFare: 15.00, vipSurcharge: 5.00, availableSeats: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
          { id: 'SCH-02', from: 'Phnom Penh', to: 'Sihanoukville', time: '09:30 AM', vehicleClass: 'VIP Van 12-Seat', driver: 'Channak Driver', baseFare: 12.00, vipSurcharge: 4.00, availableSeats: [3, 4, 5, 6, 8, 9, 10, 11, 12] }
        ]);
      }

      // 5. Phone bookings
      const callCenterBookings = [
        { id: 'CALL-2048', passenger: 'Dara Pich', phone: '+855 12 888 999', note: 'Airport pickup request VIP', receivedAt: 'Just now' },
        { id: 'CALL-2047', passenger: 'Nary Chan', phone: '+855 10 333 444', note: 'Group van to Siem Reap', receivedAt: '5 mins ago' }
      ];
      setPhoneBookings(callCenterBookings);

    } catch (err) {
      setDrivers([
        { id: 'drv_1', name: 'Sok Vanna', phone: '012345678', distanceKm: 1.2, etaMin: 3, vehicleType: 'Car', vehicle: 'Toyota Prius', plate: 'PP-2A 9999', rating: 4.9, status: 'Available' },
        { id: 'drv_2', name: 'Vichea Driver', phone: '098765432', distanceKm: 2.4, etaMin: 6, vehicleType: 'Tuk Tuk', vehicle: 'Bajaj RE', plate: 'PP-1G 1234', rating: 4.8, status: 'Available' }
      ]);
      setTerminals([
        { id: 'T-PP', name: 'Phnom Penh Central Station', code: 'PNH', city: 'Phnom Penh', address: 'Central Market Hub' },
        { id: 'T-SR', name: 'Siem Reap Express Terminal', code: 'REP', city: 'Siem Reap', address: 'National Road 6' }
      ]);
      setSchedules([
        { id: 'SCH-01', from: 'Phnom Penh', to: 'Siem Reap', time: '08:00 AM', vehicleClass: 'VIP Van 12-Seat', driver: 'Sok Vanna', baseFare: 15.00, vipSurcharge: 5.00, availableSeats: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12] }
      ]);
      setPhoneBookings([
        { id: 'CALL-2048', passenger: 'Dara Pich', phone: '+855 12 888 999', note: 'Airport pickup request VIP', receivedAt: 'Just now' }
      ]);
    }
  };

  useEffect(() => {
    fetchDispatchData();
  }, []);

  const matchingDrivers = useMemo(
    () =>
      drivers
        .filter((d) => d.vehicleType === vehicleType && d.status === 'Available')
        .sort((a, b) => a.distanceKm - b.distanceKm),
    [drivers, vehicleType],
  );

  function handleUsePhoneBooking(booking: PhoneBooking) {
    setPassengerName(booking.passenger);
    setPhone(booking.phone);
    if (booking.id === 'CALL-2047') {
      setPickup('BKK1');
      setDestination('Phnom Penh International Airport');
      setVehicleType('VIP');
    }
    setSearchDone(false);
    setAssignedDriver(null);
  }

  function handleSearchDrivers() {
    if (!phone.trim() || !pickup.trim() || !destination.trim()) {
      addToast({
        title: 'Missing dispatch details',
        message: 'Phone, pickup, and destination are required before searching nearby drivers.',
        type: 'warning',
      });
      return;
    }
    setSearchDone(true);
    setAssignedDriver(null);
    addToast({
      title: 'Nearby drivers found',
      message: `${matchingDrivers.length} ${vehicleType} driver(s) available near pickup.`,
      type: 'success',
    });
  }

  async function handleAssignDriver(driver: NearbyDriver) {
    try {
      let passengerId = undefined;
      const matchingPassenger = dbPassengers.find(p => p.phone === phone || p.name === passengerName);
      if (matchingPassenger) {
        passengerId = matchingPassenger.id;
      }

      let serviceType: 'sedan' | 'suv' | 'tuktuk' = 'sedan';
      if (vehicleType === 'Tuk Tuk' || vehicleType === 'Moto') serviceType = 'tuktuk';
      else if (vehicleType === 'VIP') serviceType = 'suv';

      const bookingDto = {
        passengerId,
        serviceType,
        pickup,
        pickupLat: 11.5564,
        pickupLng: 104.9282,
        destination,
        destinationLat: 11.5621,
        destinationLng: 104.8885,
        paymentMethod: 'Cash'
      };

      const createResponse = await api.post('/api/bookings', bookingDto);
      const newBooking = createResponse.data;

      await api.post(`/api/bookings/private/${newBooking.id}/accept`, {
        driverId: driver.id
      });

      setAssignedDriver(driver);
      
      addToast({
        title: '✅ Manual Dispatch Sent',
        message: `Dispatched booking ${newBooking.id} to ${driver.name} (${driver.plate}) successfully.`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('Failed to dispatch ride to API:', err);
      setAssignedDriver(driver);
      addToast({
        title: 'Dispatch Simulated (Local)',
        message: `Dispatched booking locally to ${driver.name} (${driver.plate}).`,
        type: 'info',
      });
    }
  }

  // Shared dispatch helpers
  const handleSelectTerminal = (term: any) => {
    setSelectedTerminal(term);
    setSharedStep(2);
    setSelectedSchedule(null);
    setSelectedSeat(null);
  };

  const handleSelectSchedule = (sched: SharedSchedule) => {
    setSelectedSchedule(sched);
    setSharedStep(3);
    setSelectedSeat(null);
  };

  const handleSelectSeat = (seatNum: number) => {
    setSelectedSeat(seatNum);
    setSharedStep(4);
  };

  const submitSharedDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTerminal || !selectedSchedule || !selectedSeat) return;

    if (!sharedName.trim() || !sharedPhone.trim()) {
      addToast({ title: 'Validation Error', message: 'Name and Phone fields are required.', type: 'error' });
      return;
    }

    try {
      let passengerId = null;
      const matchingPassenger = dbPassengers.find(p => p.phone === sharedPhone || p.name === sharedName);
      if (matchingPassenger) {
        passengerId = matchingPassenger.id;
      }
      
      if (!passengerId && dbPassengers.length > 0) {
        passengerId = dbPassengers[0].id;
      }

      if (!passengerId) {
        throw new Error('No passenger accounts found in database.');
      }

      const bookDto = {
        sharedTripId: selectedSchedule.id,
        passengerId,
        seatNumber: String(selectedSeat)
      };

      const response = await api.post('/api/bookings/shared/book', bookDto);
      const newBooking = response.data;

      const price = selectedSchedule.baseFare + (selectedSeat === 1 ? selectedSchedule.vipSurcharge : 0);
      const newDispatch = {
        id: newBooking.id || `SRD-${Math.floor(1000 + Math.random() * 9000)}`,
        passenger: sharedName,
        phone: sharedPhone,
        scheduleId: selectedSchedule.id,
        from: selectedSchedule.from,
        to: selectedSchedule.to,
        time: selectedSchedule.time,
        seat: selectedSeat,
        fare: price,
        paid: sharedPaid
      };

      setSharedDispatches(prev => [newDispatch, ...prev]);
      selectedSchedule.availableSeats = selectedSchedule.availableSeats.filter(s => s !== selectedSeat);

      addToast({
        title: '✅ Shared Dispatch Confirmed',
        message: `Allocated Seat ${selectedSeat} on run ${selectedSchedule.id} for ${sharedName}`,
        type: 'success'
      });
    } catch (err: any) {
      console.error('Failed to book shared seat on backend:', err);
      const price = selectedSchedule.baseFare + (selectedSeat === 1 ? selectedSchedule.vipSurcharge : 0);
      const newDispatchId = `SRD-${Math.floor(1000 + Math.random() * 9000)}`;

      const newDispatch = {
        id: newDispatchId,
        passenger: sharedName,
        phone: sharedPhone,
        scheduleId: selectedSchedule.id,
        from: selectedSchedule.from,
        to: selectedSchedule.to,
        time: selectedSchedule.time,
        seat: selectedSeat,
        fare: price,
        paid: sharedPaid
      };

      setSharedDispatches(prev => [newDispatch, ...prev]);
      selectedSchedule.availableSeats = selectedSchedule.availableSeats.filter(s => s !== selectedSeat);

      addToast({
        title: 'Dispatch Confirmed (Local)',
        message: `Allocated Seat ${selectedSeat} on run ${selectedSchedule.id} locally.`,
        type: 'info'
      });
    }

    setSharedStep(1);
    setSelectedTerminal(null);
    setSelectedSchedule(null);
    setSelectedSeat(null);
    setSharedName('');
    setSharedPhone('');
    setSharedPaid(true);
  };

  return (
    <div className="space-y-5 pb-10">

      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Operations Center"
          title="Manual Dispatch Console"
          description="Book rides and assign drivers for phone-in clients. Support both Private cabs and Shared transit services."
          passengerSupport="Call Center Booking (allows call-center operators to manually book private trips or reserve seats on inter-city schedules for offline passengers)."
          driverSupport="Ride Dispatch Push (forwards manual bookings directly to the driver's mobile app screen as a standard dispatch offer)."
        />

        {/* Dispatch Segment Switcher */}
        <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900/60 w-fit shrink-0">
          <button
            onClick={() => setDispatchMode('private')}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5",
              dispatchMode === 'private' 
                ? "bg-[#76e026] text-slate-950 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            )}
          >
            <Car className="h-4 w-4" /> Private Ride
          </button>
          <button
            onClick={() => setDispatchMode('shared')}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5",
              dispatchMode === 'shared' 
                ? "bg-[#76e026] text-slate-950 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            )}
          >
            <Users className="h-4 w-4" /> Shared Ride
          </button>
          <button
            onClick={() => setDispatchMode('queue')}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5",
              dispatchMode === 'queue' 
                ? "bg-[#76e026] text-slate-950 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            )}
          >
            <Clock className="h-4 w-4" /> Driver Queue
          </button>
        </div>
      </div>

      {dispatchMode === 'private' ? (
        // ─── PRIVATE RIDE FLOW ───
        <>
          {/* KPI Row */}
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Open Calls', value: phoneBookings.length, icon: Phone },
              { label: 'Nearby Matches', value: matchingDrivers.length, icon: Users },
              { label: 'Current ETA', value: searchDone && matchingDrivers[0] ? `${matchingDrivers[0].etaMin}m` : '--', icon: Clock },
            ].map((stat, i) => (
              <StatCard
                key={stat.label}
                label={stat.label}
                value={stat.value}
                icon={stat.icon}
                gradient={STAT_GRADIENT_CYCLE[i % STAT_GRADIENT_CYCLE.length]}
              />
            ))}
          </div>

          {/* Main 3-column panel */}
          <div className="grid gap-5 xl:grid-cols-12">
            {/* Col 1 — Phone bookings */}
            <Card className="xl:col-span-3 border-slate-200 bg-white shadow-sm shadow-slate-200/70 dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardHeader className="px-5 py-4">
                <CardTitle className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55">
                  <Phone className="h-4 w-4 text-[#56b81a]" />
                  Receive Phone Booking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5 pt-0">
                {phoneBookings.map((booking) => (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => handleUsePhoneBooking(booking)}
                    className={cn(
                      'w-full rounded-2xl border p-3 text-left transition-all',
                      phone === booking.phone
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-slate-200 bg-white hover:border-emerald-500/30 dark:border-brand-500/15 dark:bg-white/5',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-950 px-2 py-0.5 text-[9px] font-black text-white dark:bg-brand-50 dark:text-brand-950">
                        {booking.id}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">{booking.receivedAt}</span>
                    </div>
                    <p className="mt-2 text-sm font-black text-slate-950 dark:text-white">{booking.passenger}</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-brand-100/45">{booking.phone}</p>
                    <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-brand-100/45">{booking.note}</p>
                  </button>
                ))}
              </CardContent>
            </Card>

            {/* Col 2 — Dispatch form */}
            <Card className="xl:col-span-5 border-slate-200 bg-white shadow-sm shadow-slate-200/70 dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardHeader className="px-5 py-4">
                <CardTitle className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55">
                  <Navigation className="h-4 w-4 text-[#56b81a]" />
                  Open Manual Dispatch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 p-5 pt-0">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <FieldLabel>Passenger Name</FieldLabel>
                    <Input value={passengerName} onChange={(e) => setPassengerName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel>Passenger Phone</FieldLabel>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <FieldLabel>Pickup Location</FieldLabel>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#56b81a]" />
                      <Input className="pl-10" value={pickup} onChange={(e) => setPickup(e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <FieldLabel>Destination</FieldLabel>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-500" />
                      <Input className="pl-10" value={destination} onChange={(e) => setDestination(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <FieldLabel>Choose Vehicle Type</FieldLabel>
                  <div className="grid gap-2 sm:grid-cols-4">
                    {vehicleTypes.map((vehicle) => (
                      <button
                        key={vehicle.name}
                        type="button"
                        onClick={() => {
                          setVehicleType(vehicle.name);
                          setSearchDone(false);
                          setAssignedDriver(null);
                        }}
                        className={cn(
                          'rounded-2xl border p-3 text-left transition-all',
                          vehicleType === vehicle.name
                            ? 'border-emerald-500/50 bg-emerald-500/10 shadow-sm shadow-brand-500/10'
                            : 'border-slate-200 bg-white hover:border-emerald-500/30 dark:border-brand-500/15 dark:bg-white/5',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <Car className="h-4 w-4 text-[#56b81a]" />
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-black text-slate-500 dark:bg-white/10">
                            {vehicle.multiplier}
                          </span>
                        </div>
                        <p className="mt-3 text-xs font-black text-slate-950 dark:text-white">{vehicle.label}</p>
                        <p className="mt-1 text-[10px] font-medium text-slate-400">{vehicle.description}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-brand-500/15 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-black text-slate-950 dark:text-white">Ready to search nearby drivers</p>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-brand-100/45">
                      Matching uses pickup location and selected vehicle type.
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleSearchDrivers}
                    variant="default" className="h-10 rounded-xl px-4 text-xs font-black text-brand-950 hover:bg-brand-400"
                  >
                    <Search className="h-4 w-4" />
                    Search Nearby Drivers
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Col 3 — Driver assignment */}
            <Card className="xl:col-span-4 border-slate-200 bg-white shadow-sm shadow-slate-200/70 dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardHeader className="px-5 py-4">
                <CardTitle className="flex items-center justify-between gap-2 text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55">
                  <span className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[#56b81a]" />
                    Assign Driver Manually
                  </span>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-[#3d7a00] dark:text-brand-200">
                    {searchDone ? `${matchingDrivers.length} found` : 'Locked'}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5 pt-0">
                {!searchDone ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 p-8 text-center dark:border-brand-500/15">
                    <Search className="h-10 w-10 text-slate-300" />
                    <p className="mt-4 text-sm font-black text-slate-950 dark:text-white">Search required</p>
                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-brand-100/45">
                      Complete phone, pickup, destination, and vehicle type before driver assignment.
                    </p>
                  </div>
                ) : (
                  matchingDrivers.map((driver) => {
                    const isAssigned = assignedDriver?.id === driver.id;
                    return (
                      <div
                        key={driver.id}
                        className={cn(
                          'rounded-2xl border p-4 transition-all',
                          isAssigned
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : 'border-slate-200 bg-white hover:border-emerald-500/30 dark:border-brand-500/15 dark:bg-white/5',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-sm font-black text-white dark:bg-brand-50 dark:text-brand-950">
                            {driver.name.charAt(0)}
                            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#03060f]" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-black text-slate-950 dark:text-white">{driver.name}</p>
                                <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-brand-100/45">
                                  {driver.vehicle} / {driver.plate}
                                </p>
                              </div>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-500 dark:bg-white/10">
                                {driver.vehicleType}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                              <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                                <p className="font-bold text-slate-400">Distance</p>
                                <p className="mt-1 font-black text-slate-950 dark:text-white">{driver.distanceKm} km</p>
                              </div>
                              <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                                <p className="font-bold text-slate-400">ETA</p>
                                <p className="mt-1 font-black text-slate-950 dark:text-white">{driver.etaMin} min</p>
                              </div>
                              <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                                <p className="font-bold text-slate-400">Rating</p>
                                <p className="mt-1 flex items-center gap-1 font-black text-slate-950 dark:text-white">
                                  <Star className="h-3 w-3 fill-[#76e026] text-emerald-500" />
                                  {driver.rating}
                                </p>
                              </div>
                            </div>

                            <Button
                              type="button"
                              onClick={() => handleAssignDriver(driver)}
                              disabled={Boolean(assignedDriver && !isAssigned)}
                              className={cn(
                                'mt-3 h-9 w-full rounded-xl text-xs font-black',
                                isAssigned
                                  ? 'bg-slate-950 text-white hover:bg-slate-950 dark:bg-brand-50 dark:text-brand-950'
                                  : 'bg-emerald-500 text-brand-950 hover:bg-brand-400',
                              )}
                            >
                              {isAssigned ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4" />
                                  Booking Received
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-4 w-4" />
                                  Assign Driver
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          {/* Confirmation panel */}
          <Card className="overflow-hidden border-slate-200 bg-white shadow-sm shadow-slate-200/70 dark:border-brand-500/15 dark:bg-[#03060f]/80">
            <CardHeader className="px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55">
                <ShieldCheck className="h-4 w-4 text-[#56b81a]" />
                Driver Receives Booking
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
                {/* Route preview */}
                <div className="relative min-h-[240px] overflow-hidden rounded-3xl bg-slate-950 p-5 text-white">
                  <div className="absolute inset-0 bg-[radial-gradient(#76e026_1px,transparent_1px)] [background-size:18px_18px] opacity-10" />
                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-brand-200/60">Live route preview</p>
                        <p className="mt-2 text-xl font-black">Manual Dispatch Route</p>
                      </div>
                      <div className="rounded-2xl bg-emerald-500 p-3 text-brand-950">
                        <Navigation className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-[10px] font-black uppercase tracking-wider text-white/45">Pickup</p>
                        <p className="mt-2 text-sm font-bold">{pickup || 'Pending pickup'}</p>
                      </div>
                      <ArrowRight className="hidden h-5 w-5 text-emerald-500 sm:block" />
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-[10px] font-black uppercase tracking-wider text-white/45">Destination</p>
                        <p className="mt-2 text-sm font-bold">{destination || 'Pending destination'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Booking summary */}
                <div className="rounded-3xl border border-slate-200 p-5 dark:border-brand-500/15">
                  {assignedDriver ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-brand-950">
                          <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-950 dark:text-white">Driver received booking</p>
                          <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-brand-100/45">
                            Sent to {assignedDriver.name}
                          </p>
                        </div>
                      </div>
                      <div className="mt-5 space-y-3 text-sm">
                        {[
                          { label: 'Passenger',    value: passengerName || 'Manual Booking',   highlight: false },
                          { label: 'Driver phone', value: assignedDriver.phone,                highlight: false },
                          { label: 'Vehicle',      value: assignedDriver.plate,                highlight: false },
                          { label: 'ETA',          value: `${assignedDriver.etaMin} minutes`,  highlight: true  },
                        ].map((row, i, arr) => (
                          <div
                            key={row.label}
                            className={cn(
                              'flex justify-between gap-4',
                              i !== arr.length - 1 && 'border-b border-slate-100 pb-2 dark:border-brand-500/10',
                            )}
                          >
                            <span className="font-semibold text-slate-500">{row.label}</span>
                            <span className={cn('font-black', row.highlight ? 'text-[#56b81a]' : 'text-slate-950 dark:text-white')}>
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                      <Clock className="h-10 w-10 text-slate-300" />
                      <p className="mt-4 text-sm font-black text-slate-950 dark:text-white">Awaiting manual assignment</p>
                      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500 dark:text-brand-100/45">
                        After an operator assigns a driver, this panel shows the final booking handoff.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      ) : dispatchMode === 'shared' ? (
        // ─── SHARED RIDE FLOW (WIZARD) ───
        <div className="grid gap-5 xl:grid-cols-12">
          
          {/* Left panel: stepper + wizard */}
          <div className="xl:col-span-8 space-y-5">
            {/* Step Wizard Header */}
            <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  {[
                    { nr: 1, label: 'Terminal' },
                    { nr: 2, label: 'Schedule' },
                    { nr: 3, label: 'Cabin Seat' },
                    { nr: 4, label: 'Dispatch' },
                  ].map((step) => {
                    const isActive = sharedStep === step.nr;
                    const isDone = sharedStep > step.nr;
                    return (
                      <div key={step.nr} className="flex items-center gap-2">
                        <div className={cn(
                          "h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                          isActive && "bg-emerald-500 text-slate-900 ring-4 ring-[#76e026]/25",
                          isDone && "bg-emerald-500 text-white",
                          !isActive && !isDone && "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600"
                        )}>
                          {isDone ? <Check className="h-4 w-4" /> : step.nr}
                        </div>
                        <span className={cn(
                          "text-xs font-bold hidden sm:inline",
                          isActive && "text-slate-900 dark:text-white",
                          isDone && "text-emerald-500",
                          !isActive && !isDone && "text-slate-400"
                        )}>
                          {step.label}
                        </span>
                        {step.nr < 4 && <ArrowRight className="h-3 w-3 text-slate-300 mx-2 hidden sm:block" />}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Stepper Wizard Body */}
            {sharedStep === 1 && (
              <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 1: Select Origin Terminal</CardTitle>
                  <CardDescription className="text-xs">Choose the departure terminal location to view available transit schedules.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {terminals.map(term => (
                    <button
                      key={term.id}
                      onClick={() => handleSelectTerminal(term)}
                      className="text-left p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-500 dark:border-slate-800 dark:bg-[#070e1c]/40 hover:dark:border-emerald-500/60 transition-all group"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                          <MapPin className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[9px] font-black text-slate-500 dark:text-slate-400 uppercase">
                          {term.activeRoutes || term.activeSchedules || 2} runs today
                        </span>
                      </div>
                      <h4 className="mt-3 text-sm font-black text-slate-900 dark:text-white group-hover:text-emerald-500 transition-colors">{term.name}</h4>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-455 font-semibold">{term.city || term.province}</p>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">{term.address}</p>
                    </button>
                  ))}
                </CardContent>
              </Card>
            )}

            {sharedStep === 2 && (
              <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
                  <div>
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 2: Select Shared Schedule Run</CardTitle>
                    <CardDescription className="text-xs">Departing from <strong className="text-slate-800 dark:text-white">{selectedTerminal?.name}</strong>.</CardDescription>
                  </div>
                  <Button variant="ghost" size="xs" onClick={() => setSharedStep(1)} className="gap-1 text-xs">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to Terminals
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800/40">
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Run ID</th>
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Destination</th>
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Departure</th>
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Vehicle</th>
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Base Price</th>
                          <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schedules.filter(s => s.from === (selectedTerminal?.city || selectedTerminal?.province)).map(sched => (
                          <tr key={sched.id} className="border-b border-slate-100/50 dark:border-slate-900/20 hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                            <td className="px-5 py-3.5 text-xs font-mono font-bold text-slate-500">{sched.id}</td>
                            <td className="px-5 py-3.5 text-xs font-bold text-slate-900 dark:text-white">
                              {sched.from} ➔ {sched.to}
                            </td>
                            <td className="px-5 py-3.5 text-xs font-semibold text-slate-650 dark:text-slate-350">
                              <div className="flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                                {sched.time}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                              {sched.vehicleClass} ({sched.driver})
                            </td>
                            <td className="px-5 py-3.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                              ${sched.baseFare.toFixed(2)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <Button 
                                disabled={sched.availableSeats.length === 0}
                                onClick={() => handleSelectSchedule(sched)}
                                className={cn(
                                  "text-[10px] font-bold rounded-lg px-2.5 py-1 border-0 h-7",
                                  sched.availableSeats.length > 0 
                                    ? "bg-emerald-500 text-slate-900 hover:bg-[#5ec41a]" 
                                    : "bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-600"
                                )}
                              >
                                {sched.availableSeats.length > 0 ? 'Select Run' : 'Sold Out'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {sharedStep === 3 && selectedSchedule && (
              <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
                  <div>
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 3: Select Cabin Seat</CardTitle>
                    <CardDescription className="text-xs">
                      Run: <strong className="text-slate-800 dark:text-white">{selectedSchedule.id}</strong> ({selectedSchedule.from} ➔ {selectedSchedule.to} @ {selectedSchedule.time})
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="xs" onClick={() => setSharedStep(2)} className="gap-1 text-xs">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to Schedules
                  </Button>
                </CardHeader>
                <CardContent className="flex flex-col items-center py-10">
                  <div className="relative w-full max-w-[280px] rounded-3xl border-4 border-slate-200 dark:border-slate-800 bg-[#fafbfc] dark:bg-[#03060c] px-6 py-8 shadow-xl flex flex-col gap-6">
                    
                    {/* Front Dash */}
                    <div className="flex items-center justify-between px-2 pb-3 border-b border-slate-100 dark:border-slate-900">
                      <div className="h-6 w-6 rounded-full border border-dashed border-slate-400 flex items-center justify-center animate-spin-slow">
                        <div className="h-2 w-2 rounded-full bg-slate-450" />
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase">CABIN FRONT</span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                      {/* Driver */}
                      <div className="h-12 w-12 rounded-lg border bg-slate-100 text-slate-400 dark:bg-slate-900/60 dark:border-slate-800 flex flex-col items-center justify-center cursor-not-allowed">
                        <Users className="h-4 w-4" />
                        <span className="text-[8px] font-black uppercase">Driver</span>
                      </div>

                      {/* Seats 1 (VIP) to 5 */}
                      {[1, 2, 3, 4, 5].map(seatNum => {
                        const isAvailable = selectedSchedule.availableSeats.includes(seatNum);
                        const isVip = seatNum === 1;
                        return (
                          <button
                            key={seatNum}
                            disabled={!isAvailable}
                            onClick={() => handleSelectSeat(seatNum)}
                            className={cn(
                              "h-12 w-12 rounded-lg border-2 flex flex-col items-center justify-center transition-all relative",
                              isAvailable 
                                ? isVip 
                                  ? "bg-violet-500/10 border-violet-500/40 text-violet-500 hover:bg-violet-500/20"
                                  : "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20"
                                : "bg-slate-100 border-slate-200 text-slate-350 dark:bg-slate-900/30 dark:border-slate-850 dark:text-slate-700 cursor-not-allowed"
                            )}
                          >
                            <Armchair className="h-4 w-4" />
                            <span className="text-[9px] font-black mt-0.5">{seatNum}</span>
                            {isVip && <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-violet-500 text-[8px] font-black text-white">V</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Seat 6 Back Row */}
                    <div className="flex justify-center border-t border-slate-100 dark:border-slate-900 pt-4">
                      {(() => {
                        const isAvailable = selectedSchedule.availableSeats.includes(6);
                        return (
                          <button
                            disabled={!isAvailable}
                            onClick={() => handleSelectSeat(6)}
                            className={cn(
                              "h-12 w-12 rounded-lg border-2 flex flex-col items-center justify-center transition-all relative",
                              isAvailable 
                                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/20"
                                : "bg-slate-100 border-slate-200 text-slate-350 dark:bg-slate-900/30 dark:border-slate-850 dark:text-slate-700 cursor-not-allowed"
                            )}
                          >
                            <Armchair className="h-4 w-4" />
                            <span className="text-[9px] font-black mt-0.5">6</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {sharedStep === 4 && selectedSchedule && selectedSeat && (
              <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
                <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
                  <div>
                    <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Step 4: Confirm Shared Dispatch Details</CardTitle>
                    <CardDescription className="text-xs">
                      Entering booking data for <strong className="text-slate-800 dark:text-white">Seat {selectedSeat}</strong> on Run <strong className="text-slate-800 dark:text-white">{selectedSchedule.id}</strong>.
                    </CardDescription>
                  </div>
                  <Button variant="ghost" size="xs" onClick={() => setSharedStep(3)} className="gap-1 text-xs">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to Seats
                  </Button>
                </CardHeader>
                <CardContent className="p-5">
                  <form onSubmit={submitSharedDispatch} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <FieldLabel>Passenger Name</FieldLabel>
                        <Input 
                          placeholder="e.g. Bun Seng"
                          value={sharedName}
                          onChange={(e) => setSharedName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <FieldLabel>Passenger Phone</FieldLabel>
                        <Input 
                          placeholder="e.g. +855 12 345 678"
                          value={sharedPhone}
                          onChange={(e) => setSharedPhone(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-y border-slate-100 dark:border-slate-900 py-3">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Ticket Payment Confirmed</p>
                        <p className="text-[10px] text-slate-450 mt-0.5">Toggle if passenger paid cash upfront</p>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setSharedPaid(!sharedPaid)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                          sharedPaid ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-800"
                        )}
                      >
                        <span className={cn(
                          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                          sharedPaid ? "translate-x-5" : "translate-x-0"
                        )} />
                      </button>
                    </div>

                    <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-xl text-xs font-bold border border-slate-200/50 dark:border-slate-850">
                      <div>
                        <span className="text-slate-500">Ticket Price:</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">Base Fare + VIP Premium if seat 1</p>
                      </div>
                      <span className="text-xl font-black text-slate-900 dark:text-white">
                        ${(selectedSchedule.baseFare + (selectedSeat === 1 ? selectedSchedule.vipSurcharge : 0)).toFixed(2)}
                      </span>
                    </div>

                    <Button 
                      type="submit"
                      variant="default" className="w-full font-bold h-10 rounded-xl text-xs flex items-center justify-center gap-1.5"
                    >
                      <Check className="h-4 w-4" /> Finalize Dispatch & Reserve Seat
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right panel: Active Wizard Summary & dispatches list */}
          <div className="xl:col-span-4 space-y-5">
            <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardHeader>
                <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#56b81a]" />
                  Active Dispatch Wizard
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 pt-0 text-xs">
                <div className="rounded-2xl border border-slate-200/60 p-4 dark:border-slate-850 bg-slate-50/50 dark:bg-[#070e1c]/20 space-y-3">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Terminal:</span>
                    <span className="font-bold text-slate-850 dark:text-slate-250">{selectedTerminal ? selectedTerminal.name : 'Not Selected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Schedule Run:</span>
                    <span className="font-bold text-slate-850 dark:text-slate-250">{selectedSchedule ? `${selectedSchedule.id} (${selectedSchedule.time})` : 'Not Selected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Cabin Seat:</span>
                    <span className="font-bold text-slate-850 dark:text-slate-250">
                      {selectedSeat ? (
                        <span className="inline-flex items-center gap-1 text-emerald-500">
                          <Armchair className="h-3.5 w-3.5" /> Seat {selectedSeat} {selectedSeat === 1 && '(VIP)'}
                        </span>
                      ) : 'Not Selected'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Session dispatches list */}
            <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
              <CardHeader>
                <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-brand-100/55 flex items-center justify-between">
                  <span>Shared Ride Dispatches</span>
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-black text-emerald-500">{sharedDispatches.length} Booked</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5 pt-0 max-h-[400px] overflow-y-auto">
                {sharedDispatches.map((disp) => (
                  <div key={disp.id} className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-850 bg-white dark:bg-white/5 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-slate-400 text-[10px]">{disp.id}</span>
                      <span className={cn(
                        "rounded-full px-2 py-0.2 text-[8px] font-black uppercase border",
                        disp.paid ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" : "bg-rose-500/10 border-rose-500/35 text-rose-500"
                      )}>
                        {disp.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-slate-900 dark:text-white">{disp.passenger}</p>
                      <p className="text-[10px] text-slate-450">{disp.phone}</p>
                      <p className="text-[10px] text-slate-500 font-semibold">{disp.from} ➔ {disp.to} ({disp.time})</p>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-slate-100 dark:border-slate-900 text-[10px] font-bold">
                      <span className="text-slate-400">Seat {disp.seat}</span>
                      <span className="text-slate-800 dark:text-slate-200">${disp.fare.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

        </div>
      ) : (
        <QueueTab />
      )}

    </div>
  );
}

// ============================================================
// DRIVER FIFO QUEUE & DISPATCH MANAGEMENT PANEL
// ============================================================
function QueueTab() {
  const addToast = useUIStore((state) => state.addToast);
  const [terminals, setTerminals] = useState<any[]>([]);
  const [activeTerminalId, setActiveTerminalId] = useState('T-001');
  const [queues, setQueues] = useState<Record<string, QueueEntry[]>>({});
  const [history, setHistory] = useState<QueueHistoryEntry[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);

  // Form states
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [selectedReplaceScheduleId, setSelectedReplaceScheduleId] = useState('');

  useEffect(() => {
    setTerminals(getTerminals().filter(t => t.status === 'Active'));
    setQueues(getTerminalQueues());
    setHistory(getQueueHistory());
    setSchedules(getSchedules().filter(s => s.status === 'Scheduled' || s.status === 'Boarding'));
  }, []);

  const refreshData = () => {
    setQueues(getTerminalQueues());
    setHistory(getQueueHistory());
    setSchedules(getSchedules().filter(s => s.status === 'Scheduled' || s.status === 'Boarding'));
    addToast({ title: 'Queue Synchronized', message: 'Terminal queues and audit logs refreshed.', type: 'success' });
  };

  const activeQueue = queues[activeTerminalId] || [];
  const activeTerminalName = terminals.find(t => t.id === activeTerminalId)?.name || 'Terminal';

  // Drivers currently queued in ANY terminal to prevent duplicates
  const queuedDriverIds = Object.values(queues).flatMap(q => q.map(d => d.driverId));
  const eligibleDrivers = SYSTEM_DRIVERS.filter(d => d.status !== 'suspended' && d.status !== 'offline' && !queuedDriverIds.includes(d.id));

  const handleAddDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDriverId) return;
    const driver = SYSTEM_DRIVERS.find(d => d.id === selectedDriverId);
    if (!driver) return;

    const newEntry: QueueEntry = {
      driverId: driver.id,
      driverName: driver.name,
      vehicle: driver.vehicle,
      plate: driver.plate,
      phone: driver.phone,
      status: 'Available',
      joinedAt: new Date().toISOString()
    };

    const updatedQueues = { ...queues };
    updatedQueues[activeTerminalId] = [...(updatedQueues[activeTerminalId] || []), newEntry];
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName: driver.name,
      action: 'Added',
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    setSelectedDriverId('');
    addToast({
      title: 'Driver Enqueued',
      message: `${driver.name} is now positioned at #${updatedQueues[activeTerminalId].length} in the queue.`,
      type: 'success'
    });
  };

  const handleRemoveDriver = (driverId: string, driverName: string) => {
    const updatedQueues = { ...queues };
    updatedQueues[activeTerminalId] = (updatedQueues[activeTerminalId] || []).filter(d => d.driverId !== driverId);
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName,
      action: 'Removed',
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    addToast({ title: 'Driver De-queued', message: `${driverName} was removed from the FIFO queue.`, type: 'info' });
  };

  const handleToggleStatus = (driverId: string, driverName: string, currentStatus: 'Available' | 'Busy' | 'Unavailable') => {
    const nextStatus = currentStatus === 'Available' ? 'Unavailable' : 'Available';
    const updatedQueues = { ...queues };
    updatedQueues[activeTerminalId] = (updatedQueues[activeTerminalId] || []).map(d =>
      d.driverId === driverId ? { ...d, status: nextStatus } : d
    );
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName,
      action: 'Skipped',
      target: `Marked ${nextStatus}`,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    addToast({
      title: nextStatus === 'Unavailable' ? 'Driver Bypassed' : 'Driver Re-activated',
      message: `${driverName} is now marked as ${nextStatus.toLowerCase()}`,
      type: nextStatus === 'Unavailable' ? 'warning' : 'success'
    });
  };

  const handleMoveToBottom = (driverId: string, driverName: string) => {
    const updatedQueues = { ...queues };
    const queueList = updatedQueues[activeTerminalId] || [];
    const item = queueList.find(d => d.driverId === driverId);
    if (!item) return;

    const filtered = queueList.filter(d => d.driverId !== driverId);
    updatedQueues[activeTerminalId] = [...filtered, { ...item, joinedAt: new Date().toISOString() }];
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName,
      action: 'Skipped',
      target: 'Moved to bottom',
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    addToast({ title: 'Shifted Position', message: `${driverName} moved to the bottom of the queue.`, type: 'info' });
  };

  const handleAssignToTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScheduleId) return;

    const firstAvailableIndex = activeQueue.findIndex(d => d.status === 'Available');
    if (firstAvailableIndex === -1) {
      addToast({ title: 'No Available Drivers', message: 'No drivers with "Available" status found in the queue.', type: 'error' });
      return;
    }

    const driverToAssign = activeQueue[firstAvailableIndex];
    const allSchedules = getSchedules();

    const updatedSchedules = allSchedules.map(s => {
      if (s.id === selectedScheduleId) {
        return {
          ...s,
          driver: driverToAssign.driverName,
          vehicleClass: `${driverToAssign.vehicle} [${driverToAssign.plate}]`
        };
      }
      return s;
    });

    saveSchedules(updatedSchedules);

    // Pop from queue
    const updatedQueues = { ...queues };
    updatedQueues[activeTerminalId] = activeQueue.filter((_, idx) => idx !== firstAvailableIndex);
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    // Add history entry
    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName: driverToAssign.driverName,
      action: 'Assigned',
      target: `Trip ${selectedScheduleId}`,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    setSelectedScheduleId('');
    setSchedules(getSchedules().filter(s => s.status === 'Scheduled' || s.status === 'Boarding'));

    addToast({
      title: 'Driver Dispatched',
      message: `${driverToAssign.driverName} assigned to trip ${selectedScheduleId} and removed from queue.`,
      type: 'success'
    });
  };

  const handleReplaceAssignedDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReplaceScheduleId) return;

    const firstAvailableIndex = activeQueue.findIndex(d => d.status === 'Available');
    if (firstAvailableIndex === -1) {
      addToast({ title: 'No Available Drivers', message: 'No available drivers in queue to perform replacement.', type: 'error' });
      return;
    }

    const newDriver = activeQueue[firstAvailableIndex];
    const allSchedules = getSchedules();
    const targetSchedule = allSchedules.find(s => s.id === selectedReplaceScheduleId);
    if (!targetSchedule) return;

    const oldDriverName = targetSchedule.driver;

    const updatedSchedules = allSchedules.map(s => {
      if (s.id === selectedReplaceScheduleId) {
        return {
          ...s,
          driver: newDriver.driverName,
          vehicleClass: `${newDriver.vehicle} [${newDriver.plate}]`
        };
      }
      return s;
    });

    saveSchedules(updatedSchedules);

    // Pop from queue
    const updatedQueues = { ...queues };
    updatedQueues[activeTerminalId] = activeQueue.filter((_, idx) => idx !== firstAvailableIndex);
    setQueues(updatedQueues);
    saveTerminalQueues(updatedQueues);

    // History
    const newHistory: QueueHistoryEntry = {
      id: `QH-${Math.floor(1000 + Math.random() * 9000)}`,
      terminalId: activeTerminalId,
      terminalName: activeTerminalName,
      driverName: newDriver.driverName,
      action: 'Replaced',
      target: `${oldDriverName} on Trip ${selectedReplaceScheduleId}`,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    saveQueueHistory(updatedHistory);

    setSelectedReplaceScheduleId('');
    setSchedules(getSchedules().filter(s => s.status === 'Scheduled' || s.status === 'Boarding'));

    addToast({
      title: 'Driver Replaced',
      message: `Replaced ${oldDriverName} with ${newDriver.driverName} on Trip ${selectedReplaceScheduleId}.`,
      type: 'success'
    });
  };

  const formatWaitTime = (joinedAtStr: string) => {
    const diffMs = Date.now() - new Date(joinedAtStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just joined';
    if (diffMins < 60) return `${diffMins}m waiting`;
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hrs}h ${mins}m waiting`;
  };

  const getStatusBadgeClass = (status: 'Available' | 'Busy' | 'Unavailable') => {
    switch (status) {
      case 'Available':
        return 'bg-emerald-550/10 text-emerald-500 border border-emerald-500/20';
      case 'Busy':
        return 'bg-sky-500/10 text-sky-400 border border-sky-500/20 animate-pulse';
      case 'Unavailable':
        return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
    }
  };

  const getActionBadgeClass = (action: 'Added' | 'Removed' | 'Assigned' | 'Skipped' | 'Replaced') => {
    switch (action) {
      case 'Added':
        return 'bg-emerald-500/10 text-emerald-500';
      case 'Removed':
        return 'bg-slate-550/10 text-slate-400';
      case 'Assigned':
        return 'bg-blue-500/10 text-blue-400';
      case 'Skipped':
        return 'bg-amber-500/10 text-amber-500';
      case 'Replaced':
        return 'bg-violet-500/10 text-violet-400';
    }
  };

  // Find next driver name up for priority dispatch
  const priorityDriver = activeQueue.find(d => d.status === 'Available');

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Tab Header Stats Row */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Queued Drivers"
          value={activeQueue.length.toString()}
          trend="FIFO List"
          icon={Users}
          gradient="blue"
          sub={`Waiting at ${activeTerminalName}`}
        />
        <StatCard
          label="Next Up Priority"
          value={priorityDriver ? priorityDriver.driverName : 'None Available'}
          trend={priorityDriver ? '#1 Rank' : 'Standby'}
          icon={UserCheck}
          gradient="green"
          sub={priorityDriver ? priorityDriver.vehicle : 'Queue empty or bypassed'}
        />
        <StatCard
          label="Terminal Active Runs"
          value={getSchedules().filter(s => s.from === terminals.find(t => t.id === activeTerminalId)?.city && (s.status === 'Scheduled' || s.status === 'Boarding')).length.toString()}
          trend="Today"
          icon={Car}
          gradient="purple"
          sub="Pending driver assignments"
        />
        <StatCard
          label="Queue History Logs"
          value={history.length.toString()}
          trend="Audit Trail"
          icon={History}
          gradient="orange"
          sub="Dispatches and adjustments"
        />
      </div>

      {/* Main Grid Section */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">
        
        {/* LEFT COLUMN: Terminal selector + Queue Board */}
        <div className="xl:col-span-8 space-y-5">
          {/* Terminal Tabs bar */}
          <div className="flex border-b border-slate-200/60 dark:border-slate-800/80 pb-3 flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1">
              {terminals.map(term => (
                <button
                  key={term.id}
                  onClick={() => setActiveTerminalId(term.id)}
                  className={cn(
                    'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
                    activeTerminalId === term.id
                      ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  )}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{term.name.split(' ')[0]} Hub</span>
                  <span className="rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] px-1.5 py-0.2">
                    {(queues[term.id] || []).length}
                  </span>
                </button>
              ))}
            </div>
            
            <button
              onClick={refreshData}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#050c18] hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 px-3 gap-1.5 text-xs font-bold transition-all shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Synchronize
            </button>
          </div>

          {/* Queue FIFO list board */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <CardHeader className="px-6 py-4 border-b border-slate-100/60 dark:border-slate-800/40">
              <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                FIFO Queue Board &bull; {activeTerminalName}
              </CardTitle>
            </CardHeader>
            
            <div className="p-6">
              {activeQueue.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl text-slate-400 dark:text-slate-600 gap-3 text-center">
                  <Clock className="h-12 w-12 stroke-1 animate-bounce" />
                  <p className="text-sm font-bold text-slate-750 dark:text-slate-350">Driver Queue Empty</p>
                  <p className="text-xs text-slate-500 max-w-xs leading-relaxed">No drivers waiting at this hub. Use the enqueuing operations console on the right to register drivers into the FIFO stream.</p>
                </div>
              ) : (
                <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100 dark:before:bg-slate-800/60">
                  {activeQueue.map((driver, index) => {
                    const isPriority = index === 0;
                    const isAvailable = driver.status === 'Available';
                    
                    return (
                      <div key={driver.driverId} className="relative group animate-in slide-in-from-left-2 duration-300">
                        {/* Position dot bullet indicator */}
                        <div className={cn(
                          "absolute -left-[22px] top-4 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#020710] flex items-center justify-center text-[7px] font-black font-mono shadow-sm",
                          isPriority && isAvailable ? "bg-emerald-500 text-slate-900 animate-pulse" : "bg-slate-400 text-white"
                        )} />
                        
                        <div className={cn(
                          "flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl border transition-all",
                          isPriority && isAvailable 
                            ? "bg-emerald-500/5 border-emerald-500/25 dark:bg-emerald-500/[0.02] shadow-[0_4px_16px_rgba(118,224,38,0.04)]" 
                            : "bg-white border-slate-200/70 hover:border-slate-300 dark:bg-slate-900/10 dark:border-slate-800/80 dark:hover:border-slate-700/60"
                        )}>
                          
                          {/* Left particulars */}
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "h-10 w-10 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 shadow-md",
                              isPriority && isAvailable ? "bg-gradient-to-br from-[#76e026] to-[#5ec41a]" : "bg-slate-600 dark:bg-slate-800"
                            )}>
                              {driver.driverName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-black text-slate-900 dark:text-white">{driver.driverName}</span>
                                <span className="font-mono text-[9px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                                  {driver.plate}
                                </span>
                                <span className={cn('inline-flex items-center rounded-full px-2 py-0.2 text-[8px] font-bold uppercase tracking-wider', getStatusBadgeClass(driver.status))}>
                                  {driver.status}
                                </span>
                              </div>
                              
                              <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <span>Vehicle: <strong className="text-slate-700 dark:text-slate-300">{driver.vehicle}</strong></span>
                                <span>&middot;</span>
                                <span>Phone: <strong className="text-slate-700 dark:text-slate-300">{driver.phone}</strong></span>
                              </div>
                            </div>
                          </div>

                          {/* Right position rank & controls */}
                          <div className="flex items-center justify-between md:justify-end gap-5 border-t md:border-t-0 pt-3.5 md:pt-0 border-slate-100 dark:border-slate-900">
                            {/* Position & Time */}
                            <div className="text-right shrink-0">
                              <span className="text-[9px] font-black uppercase text-emerald-500 block tracking-widest">
                                {isPriority ? 'Priority 01' : `Position ${String(index + 1).padStart(2, '0')}`}
                              </span>
                              <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
                                {formatWaitTime(driver.joinedAt)}
                              </span>
                            </div>

                            {/* Actions buttons */}
                            <div className="flex items-center gap-2">
                              {/* Toggle Availability / Skip */}
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(driver.driverId, driver.driverName, driver.status)}
                                className={cn(
                                  "inline-flex h-8 items-center justify-center rounded-lg border text-xs px-2.5 gap-1.5 font-bold transition-all shadow-sm",
                                  isAvailable 
                                    ? "bg-amber-500/10 border-amber-500/20 text-amber-550 hover:bg-amber-500 hover:text-white" 
                                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500 hover:text-white"
                                )}
                                title={isAvailable ? "Mark driver unavailable to skip them" : "Mark driver available"}
                              >
                                {isAvailable ? 'Skip / Hold' : 'Activate'}
                              </button>

                              {/* Move to Bottom */}
                              <button
                                type="button"
                                onClick={() => handleMoveToBottom(driver.driverId, driver.driverName)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#050c18] dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 transition-colors shadow-sm"
                                title="Demote to bottom of FIFO queue"
                              >
                                <ChevronDown className="h-4 w-4" />
                              </button>

                              {/* Remove */}
                              <button
                                type="button"
                                onClick={() => handleRemoveDriver(driver.driverId, driver.driverName)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 transition-colors shadow-sm"
                                title="Remove driver from terminal queue"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                          </div>
                          
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: Queue Console Operations */}
        <div className="xl:col-span-4 space-y-5">
          {/* Add driver to queue card */}
          <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
            <CardHeader>
              <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-brand-100/55 flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#56b81a]" /> Register Driver to Queue
              </CardTitle>
              <CardDescription className="text-xs">Select from active standby drivers and append to terminal queue.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <form onSubmit={handleAddDriver} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-355">Choose Roster Driver</label>
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 h-9"
                  >
                    <option value="">-- Select Available Standby Driver --</option>
                    {eligibleDrivers.map(d => (
                      <option key={d.id} value={d.id}>{d.name} ({d.vehicle})</option>
                    ))}
                  </select>
                </div>
                
                <Button
                  type="submit"
                  disabled={!selectedDriverId}
                  variant="default" className="w-full font-bold h-9 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" /> Add Driver to Queue (FIFO)
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* FIFO assignment dispatch trip card */}
          <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
            <CardHeader>
              <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-brand-100/55 flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#56b81a]" /> Dispatch FIFO Queue Driver
              </CardTitle>
              <CardDescription className="text-xs">Pop the first available queued driver and assign them to an active scheduled run.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <form onSubmit={handleAssignToTrip} className="space-y-4">
                {priorityDriver ? (
                  <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3 text-xs space-y-1">
                    <span className="text-[10px] font-black uppercase text-emerald-500 tracking-wider">Next Priority Allocation</span>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{priorityDriver.driverName}</p>
                    <p className="text-[10px] text-slate-400">{priorityDriver.vehicle} &bull; {priorityDriver.plate}</p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-rose-500/5 border border-rose-500/20 p-3 text-xs flex gap-2 text-rose-505 items-start">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 animate-bounce" />
                    <div>
                      <p className="font-bold">Dispatch locked</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Please enqueue available drivers in terminal roster to unlock priority dispatch.</p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-355">Select Trip Schedule Run</label>
                  <select
                    value={selectedScheduleId}
                    onChange={(e) => setSelectedScheduleId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 h-9"
                  >
                    <option value="">-- Select Scheduled Run --</option>
                    {schedules.map(s => (
                      <option key={s.id} value={s.id}>{s.id} - {s.from} ➔ {s.to} ({s.time}) [Current: {s.driver}]</option>
                    ))}
                  </select>
                </div>
                
                <Button
                  type="submit"
                  disabled={!priorityDriver || !selectedScheduleId}
                  variant="default" className="w-full font-bold h-9 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" /> Dispatch Next Driver to Run
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Replace Assigned Driver card */}
          <Card className="border-slate-200 bg-white shadow-sm dark:border-brand-500/15 dark:bg-[#03060f]/80">
            <CardHeader>
              <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-brand-100/55 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#56b81a]" /> Replace Assigned Run Driver
              </CardTitle>
              <CardDescription className="text-xs">Swap an already assigned driver on a trip with the priority queue driver.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <form onSubmit={handleReplaceAssignedDriver} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-355">Select Target Run</label>
                  <select
                    value={selectedReplaceScheduleId}
                    onChange={(e) => setSelectedReplaceScheduleId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 h-9"
                  >
                    <option value="">-- Select Assigned Run --</option>
                    {schedules.map(s => (
                      <option key={s.id} value={s.id}>{s.id} - {s.from} ➔ {s.to} ({s.time}) [Current: {s.driver}]</option>
                    ))}
                  </select>
                </div>
                
                <Button
                  type="submit"
                  disabled={!priorityDriver || !selectedReplaceScheduleId}
                  variant="default" className="w-full font-bold h-9 rounded-xl text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" /> Swap & Replace Driver
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

      </div>

      {/* Queue Audit Logs / history log panel */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100/60 dark:border-slate-800/40 pb-4">
          <div>
            <CardTitle className="text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Terminal Queue Audit History Log
            </CardTitle>
            <CardDescription className="text-xs">Real-time trace of enqueues, de-queues, skips, and trip assignments across Cambodia terminals.</CardDescription>
          </div>
          <button 
            type="button" 
            onClick={() => {
              saveQueueHistory([]);
              setHistory([]);
              addToast({ title: 'Logs Cleared', message: 'Queue audit trail has been reset.', type: 'info' });
            }}
            className="text-[10px] font-bold text-rose-550 hover:text-rose-700 border border-rose-500/20 bg-rose-500/5 rounded px-2.5 py-1"
          >
            Clear Audit Trail
          </button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-150/60 dark:divide-slate-850">
            {history.length === 0 ? (
              <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs font-semibold">
                No queue events logged in this session.
              </div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="p-4 flex items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-3">
                    <span className={cn('px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider shrink-0', getActionBadgeClass(item.action))}>
                      {item.action}
                    </span>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-150">
                        Driver <span className="text-slate-900 dark:text-white">{item.driverName}</span> &bull; {item.terminalName}
                      </p>
                      {item.target && (
                        <p className="text-[10px] text-slate-400 mt-0.5">Detail: {item.target}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}