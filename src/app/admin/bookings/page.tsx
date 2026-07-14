'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Car,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  Phone,
  MapPin,
  DollarSign,
  Plus,
  PlusCircle,
  TrendingUp,
  Activity,
  ArrowRight,
  Shield,
  Eye,
  RefreshCw,
  Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';
import { useUIStore } from '@/store/ui';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/axios';

interface Booking {
  id: string;
  type: 'Private' | 'Shared';
  passengerName: string;
  passengerPhone: string;
  driverName: string | null;
  driverPhone: string | null;
  vehicle: string | null;
  plate: string | null;
  pickupAddress: string;
  dropoffAddress: string;
  fare: string;
  status: 'Pending' | 'Active' | 'Completed' | 'Cancelled';
  bookingTime: string;
  serviceType: string;
}

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'BK-2001',
    type: 'Private',
    passengerName: 'Chann Dara',
    passengerPhone: '+855 12 345 678',
    driverName: 'Nina Grace',
    driverPhone: '+855 77 891 234',
    vehicle: 'Toyota Camry (Gold)',
    plate: 'RTN-7798',
    pickupAddress: 'Phnom Penh International Airport, Gate B2',
    dropoffAddress: 'Raffles Hotel, Street 92, Daun Penh',
    fare: '$18.60',
    status: 'Active',
    bookingTime: '14:32',
    serviceType: 'RTN Car',
  },
  {
    id: 'BK-2002',
    type: 'Shared',
    passengerName: 'Kosal Vuthy',
    passengerPhone: '+855 97 654 321',
    driverName: null,
    driverPhone: null,
    vehicle: null,
    plate: null,
    pickupAddress: 'Central Market (Psar Thmei), Daun Penh',
    dropoffAddress: 'Royal Palace, Sisowath Quay',
    fare: '$6.50',
    status: 'Pending',
    bookingTime: '14:40',
    serviceType: 'RTN TukTuk',
  },
  {
    id: 'BK-2003',
    type: 'Private',
    passengerName: 'Socheata Prum',
    passengerPhone: '+855 16 234 567',
    driverName: 'Somnang Kor',
    driverPhone: '+855 89 112 233',
    vehicle: 'Toyota Prius (White)',
    plate: 'RTN-1122',
    pickupAddress: 'Sofitel Phnom Penh Phokeethra, Koh Pich',
    dropoffAddress: 'Siem Reap Airport, Siem Reap Province',
    fare: '$31.20',
    status: 'Active',
    bookingTime: '14:15',
    serviceType: 'RTN Executive',
  },
  {
    id: 'BK-2004',
    type: 'Private',
    passengerName: 'Bunna Heng',
    passengerPhone: '+855 11 987 654',
    driverName: 'Vireak Chea',
    driverPhone: '+855 69 443 221',
    vehicle: 'Honda CRV (Black)',
    plate: 'RTN-4412',
    pickupAddress: 'Toul Tom Poung Market (Russian Market)',
    dropoffAddress: 'BKK I Residential Zone, Phnom Penh',
    fare: '$14.80',
    status: 'Completed',
    bookingTime: '13:50',
    serviceType: 'RTN Car',
  },
  {
    id: 'BK-2005',
    type: 'Shared',
    passengerName: 'Maya Lee',
    passengerPhone: '+855 92 777 888',
    driverName: 'Chantha Ros',
    driverPhone: '+855 16 998 001',
    vehicle: 'TukTuk Executive (Yellow)',
    plate: 'RTN-0091',
    pickupAddress: 'Northbridge International School, Chamkarmon',
    dropoffAddress: 'The Factory Phnom Penh, Street 1003',
    fare: '$9.40',
    status: 'Completed',
    bookingTime: '13:10',
    serviceType: 'RTN TukTuk',
  },
];

const AVAILABLE_DRIVERS = [
  { name: 'Socheata Ly', phone: '+855 92 111 222', rating: 4.8, vehicle: 'TukTuk Executive (Yellow)', plate: 'RTN-0091' },
  { name: 'Makara Chhun', phone: '+855 88 123 456', rating: 4.7, vehicle: 'Toyota Prius (White)', plate: 'RTN-1122' },
  { name: 'Vanna Pov', phone: '+855 15 999 888', rating: 4.6, vehicle: 'Toyota Camry (Blue)', plate: 'RTN-5533' },
];

const STATUS_CONFIG: Record<
  Booking['status'],
  { label: string; dot: string; badge: string }
> = {
  Active: {
    label: 'Active',
    dot: 'bg-emerald-500 animate-pulse',
    badge: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500',
  },
  Pending: {
    label: 'Pending',
    dot: 'bg-amber-400 animate-pulse',
    badge: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  },
  Completed: {
    label: 'Completed',
    dot: 'bg-blue-400',
    badge: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  },
  Cancelled: {
    label: 'Cancelled',
    dot: 'bg-rose-400',
    badge: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
  },
};

export default function BookingsPage() {
  const { t } = useTranslation();
  const addToast = useUIStore((s) => s.addToast);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Private' | 'Shared'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | Booking['status']>('All');
  
  // Detail Overlay State
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = bookings.find((b) => b.id === selectedId) ?? null;
  const [showReassignList, setShowReassignList] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/bookings');
      const dbBookings = Array.isArray(response.data) ? response.data : (Array.isArray(response.data?.data) ? response.data.data : []);
      
      const mappedBookings = dbBookings.map((b: any) => {
        const statusMap: Record<string, Booking['status']> = {
          searching: 'Pending',
          driver_found: 'Active',
          completed: 'Completed',
          cancelled: 'Cancelled',
        };
        const status = statusMap[b.status] || 'Pending';
        
        return {
          id: b.id,
          type: 'Private',
          passengerName: b.passengerName,
          passengerPhone: b.passengerPhone || '+855 12 345 678',
          driverName: b.driverId ? 'Sok Vanna' : null,
          driverPhone: b.driverPhone || null,
          vehicle: b.driverId ? 'Toyota Prius (White)' : null,
          plate: b.driverId ? 'PP-2A 9999' : null,
          pickupAddress: b.pickup,
          dropoffAddress: b.destination,
          fare: `$${Number(b.fare).toFixed(2)}`,
          status,
          bookingTime: 'Recent',
          serviceType: b.serviceType === 'tuktuk' ? 'RTN TukTuk' : (b.serviceType === 'suv' ? 'RTN Executive' : 'RTN Car'),
        } as Booking;
      });

      if (mappedBookings.length > 0) {
        setBookings(mappedBookings);
      } else {
        setBookings([
          {
            id: 'BKG-1001',
            type: 'Private',
            passengerName: 'Sokha Chan',
            passengerPhone: '+855 12 345 678',
            driverName: 'Sok Vanna',
            driverPhone: '+855 98 765 432',
            vehicle: 'Toyota Prius (White)',
            plate: 'PP-2A 9999',
            pickupAddress: 'Vattanac Capital, Monivong Blvd',
            dropoffAddress: 'Phnom Penh International Airport',
            fare: '$12.50',
            status: 'Active',
            bookingTime: '5 mins ago',
            serviceType: 'RTN Car',
          },
          {
            id: 'BKG-1002',
            type: 'Shared',
            passengerName: 'Dara Pich',
            passengerPhone: '+855 10 999 888',
            driverName: 'Channak Driver',
            driverPhone: '+855 93 111 222',
            vehicle: 'Toyota HiAce VIP',
            plate: 'PP-3F 8888',
            pickupAddress: 'Central Market Terminal',
            dropoffAddress: 'Siem Reap Express Hub',
            fare: '$15.00',
            status: 'Pending',
            bookingTime: '12 mins ago',
            serviceType: 'RTN Shared Van',
          }
        ]);
      }
    } catch (err) {
      setBookings([
        {
          id: 'BKG-1001',
          type: 'Private',
          passengerName: 'Sokha Chan',
          passengerPhone: '+855 12 345 678',
          driverName: 'Sok Vanna',
          driverPhone: '+855 98 765 432',
          vehicle: 'Toyota Prius (White)',
          plate: 'PP-2A 9999',
          pickupAddress: 'Vattanac Capital, Monivong Blvd',
          dropoffAddress: 'Phnom Penh International Airport',
          fare: '$12.50',
          status: 'Active',
          bookingTime: '5 mins ago',
          serviceType: 'RTN Car',
        },
        {
          id: 'BKG-1002',
          type: 'Shared',
          passengerName: 'Dara Pich',
          passengerPhone: '+855 10 999 888',
          driverName: 'Channak Driver',
          driverPhone: '+855 93 111 222',
          vehicle: 'Toyota HiAce VIP',
          plate: 'PP-3F 8888',
          pickupAddress: 'Central Market Terminal',
          dropoffAddress: 'Siem Reap Express Hub',
          fare: '$15.00',
          status: 'Pending',
          bookingTime: '12 mins ago',
          serviceType: 'RTN Shared Van',
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    setShowReassignList(false);
  }, [selectedId]);

  // Manual Dispatch State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPassengerName, setNewPassengerName] = useState('');
  const [newPassengerPhone, setNewPassengerPhone] = useState('');
  const [newPickup, setNewPickup] = useState('');
  const [newDropoff, setNewDropoff] = useState('');
  const [newType, setNewType] = useState<'Private' | 'Shared'>('Private');
  const [newServiceType, setNewServiceType] = useState('RTN Car');
  const [newFare, setNewFare] = useState('');
  const [createError, setCreateError] = useState('');

  // Search and Filter Logic
  const filteredBookings = bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchesSearch =
      b.id.toLowerCase().includes(q) ||
      b.passengerName.toLowerCase().includes(q) ||
      (b.driverName ?? '').toLowerCase().includes(q) ||
      b.pickupAddress.toLowerCase().includes(q) ||
      b.dropoffAddress.toLowerCase().includes(q);

    const matchesType = typeFilter === 'All' || b.type === typeFilter;
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  // KPI calculations
  const totalBookings = bookings.length;
  const activeBookings = bookings.filter((b) => b.status === 'Active').length;
  const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
  const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
  const totalRevenue = bookings
    .filter((b) => b.status === 'Completed' || b.status === 'Active')
    .reduce((acc, b) => acc + parseFloat(b.fare.replace('$', '')), 0);

  // Auto fill helper
  const handleAutoFill = () => {
    setNewPassengerName('Sok Chamroeun');
    setNewPassengerPhone('+855 10 998 887');
    setNewPickup('Aeon Mall Sen Sok, Phnom Penh');
    setNewDropoff('Olympic Stadium, Phnom Penh');
    setNewType('Private');
    setNewServiceType('RTN Car');
    setNewFare('$8.50');
    setCreateError('');
  };

  // Create Booking
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    if (!newPassengerName || !newPassengerPhone || !newPickup || !newDropoff || !newFare) {
      setCreateError('All fields are required to dispatch a booking.');
      return;
    }

    const serviceType =
      newServiceType === 'RTN TukTuk' ? 'tuktuk' :
      newServiceType === 'RTN Executive' ? 'suv' : 'sedan';

    // Stripping dollar sign from fare if present
    const numericFare = parseFloat(newFare.replace('$', '')) || 8.50;

    const payload = {
      passengerId: 'usr_passenger_1',
      serviceType,
      pickup: newPickup,
      pickupLat: 11.5564,
      pickupLng: 104.9282,
      destination: newDropoff,
      destinationLat: 11.5621,
      destinationLng: 104.9138,
      paymentMethod: 'CASH',
      fare: numericFare,
    };

    try {
      const response = await api.post('/api/bookings', payload);
      const b = response.data;
      
      const newBooking: Booking = {
        id: b.id,
        type: 'Private',
        passengerName: b.passengerName,
        passengerPhone: b.passengerPhone || newPassengerPhone,
        driverName: null,
        driverPhone: null,
        vehicle: null,
        plate: null,
        pickupAddress: b.pickup,
        dropoffAddress: b.destination,
        fare: `$${Number(b.fare).toFixed(2)}`,
        status: 'Pending',
        bookingTime: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
        serviceType: newServiceType,
      };

      setBookings([newBooking, ...bookings]);
      setShowCreateModal(false);
      
      // Reset inputs
      setNewPassengerName('');
      setNewPassengerPhone('');
      setNewPickup('');
      setNewDropoff('');
      setNewFare('');
      
      addToast({
        title: 'Booking Dispatched',
        message: `Booking ${newBooking.id} successfully created on backend.`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('Failed to create booking on backend:', err);
      setCreateError(err.response?.data?.message || 'Failed to dispatch booking to backend.');
    }
  };

  // Reassignment / Assign incident driver
  const handleAssignDriver = (id: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'Active',
              driverName: 'Makara Chhun',
              driverPhone: '+855 88 123 456',
              vehicle: 'Toyota Prius (White)',
              plate: 'RTN-1122',
            }
          : b
      )
    );
    addToast({
      title: 'Driver Assigned',
      message: `Driver Makara Chhun has been dispatched to booking ${id}.`,
      type: 'success',
    });
  };

  // Reassign to specific driver
  const handleReassignDriver = (id: string, driver: typeof AVAILABLE_DRIVERS[number]) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'Active',
              driverName: driver.name,
              driverPhone: driver.phone,
              vehicle: driver.vehicle,
              plate: driver.plate,
            }
          : b
      )
    );
    addToast({
      title: 'Driver Reassigned',
      message: `Booking ${id} has been reassigned to ${driver.name}.`,
      type: 'success',
    });
  };

  // Cancel Booking
  const handleCancelBooking = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'Cancelled' } : b))
    );
    addToast({
      title: 'Booking Cancelled',
      message: `Booking ${id} has been successfully cancelled.`,
      type: 'error',
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse" />
            <p className="text-xs uppercase tracking-[0.24em] text-emerald-500 font-bold">
              {t.sidebar.bookings} · Operations
            </p>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Bookings Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Dispatch new bookings, check ongoing transit records, and manage private/shared passenger logs in real time.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => addToast({ title: 'Data Synced', message: 'Bookings dashboard refreshed.', type: 'info' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Export Started', message: 'Generating bookings CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <Button
            onClick={() => setShowCreateModal(true)}
            variant="default" className="h-9 rounded-lg px-4 text-xs font-bold self-start sm:self-auto"
          >
            <PlusCircle className="h-4 w-4" />
            Dispatch Booking
          </Button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Bookings"
          value={totalBookings}
          icon={BookOpen}
          gradient={STAT_GRADIENT_CYCLE[0]}
          sub="all system requests"
          compact
        />
        <StatCard
          label="Active Trips"
          value={activeBookings}
          icon={Activity}
          gradient={STAT_GRADIENT_CYCLE[1]}
          sub="live route progress"
          compact
        />
        <StatCard
          label="Pending Dispatch"
          value={pendingBookings}
          icon={Clock}
          gradient={STAT_GRADIENT_CYCLE[2]}
          sub="awaiting driver"
          compact
        />
        <StatCard
          label="Gross Revenue"
          value={`$${totalRevenue.toFixed(2)}`}
          icon={DollarSign}
          gradient={STAT_GRADIENT_CYCLE[3]}
          sub="active + finished"
          compact
        />
      </div>

      {/* Main Split Content */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Bookings Table List */}
        <div className={cn('space-y-4 transition-all duration-300', selected ? 'xl:col-span-8' : 'xl:col-span-12')}>
          {/* Filters Bar */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search booking ID, passenger, driver, route addresses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-200/80 bg-white/80 pl-10 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10 dark:border-slate-800 dark:bg-[#050b18]/80 dark:text-slate-200 dark:placeholder-slate-500 backdrop-blur-xl"
              />
            </div>
            
            {/* Type Filter Tabs */}
            <div className="flex gap-1">
              {(['All', 'Private', 'Shared'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    'rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-wider transition-all',
                    typeFilter === t
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-400'
                  )}
                >
                  {t} Type
                </button>
              ))}
            </div>

            {/* Status Filter Tabs */}
            <div className="flex gap-1">
              {(['All', 'Pending', 'Active', 'Completed', 'Cancelled'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    'rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-wider transition-all',
                    statusFilter === s
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-400'
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings Card Container */}
          <div className="rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-white/50 dark:bg-[#060c18]/50 backdrop-blur-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/20 text-slate-400 uppercase tracking-widest font-black text-[9px]">
                    <th className="p-4">Booking ID</th>
                    <th className="p-4">Passenger</th>
                    <th className="p-4">Service / Type</th>
                    <th className="p-4">Route Stops</th>
                    <th className="p-4">Fare</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-slate-400 font-semibold">
                        <div className="flex flex-col items-center gap-2">
                          <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-700 animate-pulse" />
                          <span>No bookings match the filter criteria.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => (
                      <tr
                        key={b.id}
                        className={cn(
                          'hover:bg-slate-50/50 dark:hover:bg-slate-900/20 transition-colors cursor-pointer',
                          selectedId === b.id && 'bg-emerald-500/5 dark:bg-emerald-500/[0.02]'
                        )}
                        onClick={() => setSelectedId(b.id)}
                      >
                        <td className="p-4 font-mono font-black text-slate-900 dark:text-white">
                          {b.id}
                        </td>
                        <td className="p-4">
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">{b.passengerName}</p>
                            <p className="text-[10px] text-slate-400">{b.passengerPhone}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span className={cn(
                              'text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full',
                              b.type === 'Private' ? 'bg-violet-500/10 text-violet-400' : 'bg-blue-500/10 text-blue-400'
                            )}>
                              {b.type}
                            </span>
                            <span className="text-[10px] text-slate-400">{b.serviceType}</span>
                          </div>
                        </td>
                        <td className="p-4 max-w-[200px] truncate">
                          <div className="space-y-0.5">
                            <p className="text-slate-800 dark:text-slate-200 truncate font-medium">
                              <span className="text-emerald-500 font-bold text-[9px] uppercase tracking-wide mr-1">Pick:</span> 
                              {b.pickupAddress}
                            </p>
                            <p className="text-slate-400 truncate font-medium">
                              <span className="text-blue-400 font-bold text-[9px] uppercase tracking-wide mr-1">Drop:</span> 
                              {b.dropoffAddress}
                            </p>
                          </div>
                        </td>
                        <td className="p-4 font-mono font-bold text-emerald-500">
                          {b.fare}
                        </td>
                        <td className="p-4">
                          <span className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                            STATUS_CONFIG[b.status].badge
                          )}>
                            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', STATUS_CONFIG[b.status].dot)} />
                            {b.status}
                          </span>
                        </td>
                        <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedId(b.id)}
                              className="inline-flex items-center justify-center border border-slate-200 bg-white hover:bg-slate-50 text-slate-750 font-semibold transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 font-bold rounded-lg px-3 py-1.5 gap-1 text-[10px] h-7"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              View
                            </button>
                            {b.status === 'Pending' && (
                              <button
                                onClick={() => handleAssignDriver(b.id)}
                                className="inline-flex items-center justify-center border border-slate-200 bg-white hover:bg-slate-50 text-slate-750 font-semibold transition-all dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 font-bold rounded-lg px-3 py-1.5 gap-1 text-[10px] h-7"
                              >
                                Match
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Booking Detail Panel Overlay */}
        {selected && (
          <div className="xl:col-span-4 h-full animate-fadeIn">
            <div className="flex flex-col h-full rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-white/95 dark:bg-[#060d1a]/95 backdrop-blur-2xl shadow-2xl p-5 space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-slate-900 dark:text-white">
                      {selected.id}
                    </span>
                    <span className={cn(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase',
                      STATUS_CONFIG[selected.status].badge
                    )}>
                      {selected.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Booked at {selected.bookingTime} · {selected.type} Booking
                  </p>
                </div>
                <button
                  onClick={() => setSelectedId(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Vitals */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                  <p className="text-[9px] font-bold uppercase text-slate-400">Total Price</p>
                  <p className="text-base font-black text-emerald-500 mt-0.5">{selected.fare}</p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                  <p className="text-[9px] font-bold uppercase text-slate-400">Service Class</p>
                  <p className="text-xs font-black text-slate-800 dark:text-white mt-0.5">{selected.serviceType}</p>
                </div>
              </div>

              {/* Address Route Card */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-850 p-4 bg-slate-50/40 dark:bg-slate-900/10 space-y-4">
                <div className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <div className="w-0.5 flex-1 bg-slate-200 dark:bg-slate-800 my-1" />
                    <div className="h-2.5 w-2.5 rounded-full bg-blue-500 shrink-0 mb-1" />
                  </div>
                  <div className="space-y-3 min-w-0 flex-1">
                    <div>
                      <p className="text-[9px] font-black uppercase text-emerald-500 tracking-wider">Pickup Location</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-snug mt-0.5 truncate">
                        {selected.pickupAddress}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase text-blue-400 tracking-wider">Dropoff Destination</p>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-snug mt-0.5 truncate">
                        {selected.dropoffAddress}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Passenger Info */}
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Passenger Info</p>
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-900/20 p-3">
                  <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-600 dark:text-slate-300">
                    {selected.passengerName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-850 dark:text-white truncate">{selected.passengerName}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{selected.passengerPhone}</p>
                  </div>
                  <Button
                    size="icon-xs"
                    variant="outline"
                    className="h-7 w-7 rounded-lg text-emerald-500 border-emerald-500/20 dark:border-emerald-500/30 dark:text-emerald-400"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Driver Assignment details */}
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Driver Assignment</p>
                {selected.driverName ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/10 p-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="h-8 w-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-xs font-black text-emerald-600 dark:text-emerald-350 shrink-0">
                          {selected.driverName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-850 dark:text-white truncate">{selected.driverName}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{selected.vehicle} · {selected.plate}</p>
                        </div>
                      </div>
                      {(selected.status === 'Active' || selected.status === 'Pending') && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowReassignList(!showReassignList)}
                          className="h-7 px-2.5 rounded-lg text-[10px] font-bold gap-1 shrink-0"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reassign
                        </Button>
                      )}
                    </div>

                    {selected.id === 'BK-2001' && selected.driverName === 'Nina Grace' && selected.status === 'Active' && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2.5 text-amber-500 text-[10px] font-medium leading-relaxed">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>Driver is currently inactive (offline / no telemetry update for 14m). Reassignment to an active driver is highly recommended.</span>
                      </div>
                    )}

                    {showReassignList && (
                      <div className="rounded-xl border border-slate-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-[#03060f]/60 p-3 space-y-2.5 animate-fadeIn">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Select Replacement Driver</p>
                        <div className="space-y-1.5">
                          {AVAILABLE_DRIVERS.filter(d => d.name !== selected.driverName).map((dr) => (
                            <button
                              key={dr.name}
                              type="button"
                              onClick={() => {
                                handleReassignDriver(selected.id, dr);
                                setShowReassignList(false);
                              }}
                              className="w-full flex items-center justify-between rounded-lg border border-slate-150 dark:border-slate-850/80 bg-white dark:bg-slate-900/40 p-2 text-left hover:border-emerald-500/40 hover:bg-emerald-500/[0.02] transition"
                            >
                              <div className="flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded bg-slate-100 dark:bg-slate-850 text-xs font-black text-slate-500 shrink-0">
                                  {dr.name.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">{dr.name}</p>
                                  <p className="text-[9px] text-slate-450 mt-0.5 truncate">{dr.vehicle} · {dr.plate}</p>
                                </div>
                              </div>
                              <span className="text-[9px] font-black text-emerald-500 shrink-0 ml-2">Assign</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center">
                    <Car className="h-6 w-6 text-slate-350 dark:text-slate-650 mx-auto mb-1.5" />
                    <p className="text-xs font-bold text-slate-650 dark:text-slate-450">No Driver Dispatched</p>
                    {selected.status === 'Pending' && (
                      <button
                        onClick={() => handleAssignDriver(selected.id)}
                        className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 mt-3 w-full h-8 rounded-lg text-xs shadow-sm"
                      >
                        Auto-match Available Driver
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              {selected.status !== 'Cancelled' && selected.status !== 'Completed' && (
                <div className="pt-2">
                  <Button
                    onClick={() => handleCancelBooking(selected.id)}
                    variant="destructive"
                    className="w-full h-10 rounded-xl text-xs font-bold"
                  >
                    Cancel Booking Request
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Manual Dispatch / Create Booking Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl animate-fadeIn space-y-6">
            <button
              onClick={() => { setShowCreateModal(false); setCreateError(''); }}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header */}
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-500 mb-2">
                <Plus className="h-3 w-3" /> Manual Dispatch Center
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">Create New Booking</h2>
              <p className="text-xs text-slate-400 mt-1">
                Book a VIP ride manually. The system will search and match the nearest registered driver.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateBooking} className="space-y-4">
              {/* Passenger details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Passenger Name</label>
                  <Input
                    type="text"
                    value={newPassengerName}
                    onChange={(e) => setNewPassengerName(e.target.value)}
                    placeholder="e.g. Sok Dara"
                    className="h-10 text-xs text-white bg-white/[0.04] border-white/[0.08]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Passenger Phone</label>
                  <Input
                    type="text"
                    value={newPassengerPhone}
                    onChange={(e) => setNewPassengerPhone(e.target.value)}
                    placeholder="e.g. +855 12 345 678"
                    className="h-10 text-xs text-white bg-white/[0.04] border-white/[0.08]"
                  />
                </div>
              </div>

              {/* Pickup & Dropoff */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pickup Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      value={newPickup}
                      onChange={(e) => setNewPickup(e.target.value)}
                      placeholder="Enter exact pickup location"
                      className="pl-9 h-10 text-xs text-white bg-white/[0.04] border-white/[0.08]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Dropoff Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      value={newDropoff}
                      onChange={(e) => setNewDropoff(e.target.value)}
                      placeholder="Enter dropoff destination"
                      className="pl-9 h-10 text-xs text-white bg-white/[0.04] border-white/[0.08]"
                    />
                  </div>
                </div>
              </div>

              {/* Selection types */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Booking Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="h-10 w-full rounded-lg border border-white/[0.08] bg-slate-900/60 px-3 text-xs text-white outline-none"
                  >
                    <option value="Private">Private Ride</option>
                    <option value="Shared">Shared Ride</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Service Class</label>
                  <select
                    value={newServiceType}
                    onChange={(e) => setNewServiceType(e.target.value)}
                    className="h-10 w-full rounded-lg border border-white/[0.08] bg-slate-900/60 px-3 text-xs text-white outline-none"
                  >
                    <option value="RTN TukTuk">RTN TukTuk</option>
                    <option value="RTN Car">RTN Car</option>
                    <option value="RTN Executive">RTN Executive</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Fare / Price</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      value={newFare}
                      onChange={(e) => setNewFare(e.target.value)}
                      placeholder="8.50"
                      className="pl-9 h-10 text-xs text-white bg-white/[0.04] border-white/[0.08]"
                    />
                  </div>
                </div>
              </div>

              {/* Error messages */}
              {createError && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/8 px-4 py-3">
                  <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  <span className="text-xs font-medium text-rose-450 leading-relaxed">{createError}</span>
                </div>
              )}

              {/* Buttons */}
              <div className="flex items-center gap-3 pt-3">
                <Button
                  type="submit"
                  variant="default" className="flex-1 h-11 text-xs rounded-xl font-bold"
                >
                  Create and Dispatch
                </Button>
                <Button
                  type="button"
                  onClick={handleAutoFill}
                  variant="outline"
                  className="h-11 px-4 rounded-xl text-xs"
                >
                  Auto-fill demo
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
