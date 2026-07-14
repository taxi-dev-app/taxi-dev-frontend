'use client';

import { useState, useEffect } from 'react';
import { 
  ClipboardList, Search, PlusCircle, Printer, CheckCircle2, Clock, XCircle, 
  Users, MapPin, DollarSign, CreditCard, Laptop, ShieldCheck, X, Car, Navigation,
  TrendingUp, Phone, AlertTriangle, CarFront, FileSpreadsheet, Eye
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

interface BookingRecord {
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
  date: string;
}

const DEFAULT_BOOKINGS: BookingRecord[] = [
  {
    id: 'BK-7001',
    type: 'Private',
    passengerName: 'Chann Dara',
    passengerPhone: '+855 12 345 678',
    driverName: 'Nina Grace',
    driverPhone: '+855 77 891 234',
    vehicle: 'Toyota Camry (Gold)',
    plate: 'RTN-7798',
    pickupAddress: 'Phnom Penh Airport, Gate B2',
    dropoffAddress: 'Raffles Hotel, Street 92, Daun Penh',
    fare: '$18.60',
    status: 'Active',
    bookingTime: '14:32',
    serviceType: 'RTN Car',
    date: '2026-06-30'
  },
  {
    id: 'BK-7002',
    type: 'Shared',
    passengerName: 'Kosal Vuthy',
    passengerPhone: '+855 97 654 321',
    driverName: null,
    driverPhone: null,
    vehicle: null,
    plate: null,
    pickupAddress: 'Central Market, Daun Penh',
    dropoffAddress: 'Royal Palace, Sisowath Quay',
    fare: '$6.50',
    status: 'Pending',
    bookingTime: '14:40',
    serviceType: 'RTN TukTuk',
    date: '2026-06-30'
  },
  {
    id: 'BK-7003',
    type: 'Private',
    passengerName: 'Socheata Prum',
    passengerPhone: '+855 16 234 567',
    driverName: 'Somnang Kor',
    driverPhone: '+855 89 112 233',
    vehicle: 'Toyota Prius (White)',
    plate: 'RTN-1122',
    pickupAddress: 'Sofitel Phokeethra, Koh Pich',
    dropoffAddress: 'Siem Reap Town Center',
    fare: '$31.20',
    status: 'Completed',
    bookingTime: '11:15',
    serviceType: 'RTN Executive',
    date: '2026-06-30'
  },
  {
    id: 'BK-7004',
    type: 'Shared',
    passengerName: 'Maya Lee',
    passengerPhone: '+855 92 777 888',
    driverName: 'Chantha Ros',
    driverPhone: '+855 16 998 001',
    vehicle: 'TukTuk Executive (Yellow)',
    plate: 'RTN-0091',
    pickupAddress: 'Northbridge School, Sen Sok',
    dropoffAddress: 'The Factory Phnom Penh',
    fare: '$9.40',
    status: 'Completed',
    bookingTime: '09:50',
    serviceType: 'RTN TukTuk',
    date: '2026-06-30'
  }
];

const AVAILABLE_DRIVERS = [
  { name: 'Socheata Ly', phone: '+855 92 111 222', vehicle: 'TukTuk Executive (Yellow)', plate: 'RTN-0091' },
  { name: 'Makara Chhun', phone: '+855 88 123 456', vehicle: 'Toyota Prius (White)', plate: 'RTN-1122' },
  { name: 'Vanna Pov', phone: '+855 15 999 888', vehicle: 'Toyota Camry (Blue)', plate: 'RTN-5533' }
];

const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-700 outline-none transition-all focus:border-emerald-500 bg-slate-50 dark:bg-white/[0.03] border border-slate-250 dark:border-white/10';
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';
const SELECT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 outline-none transition-all bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-800';

export default function CashierBookingsPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingRecord['status']>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Private' | 'Shared'>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  // Form Fields
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [bookingType, setBookingType] = useState<'Private' | 'Shared'>('Private');
  const [serviceType, setServiceType] = useState('RTN Car');
  const [farePrice, setFarePrice] = useState('18.00');
  const [assignedDriver, setAssignedDriver] = useState<string>('auto');

  useEffect(() => {
    const stored = localStorage.getItem('rtn_cashier_bookings');
    if (stored) {
      setBookings(JSON.parse(stored));
    } else {
      setBookings(DEFAULT_BOOKINGS);
      localStorage.setItem('rtn_cashier_bookings', JSON.stringify(DEFAULT_BOOKINGS));
    }
  }, []);

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passengerName || !passengerPhone || !pickupAddress || !dropoffAddress) {
      addToast({ title: 'Validation Error', message: 'All booking fields are required.', type: 'warning' });
      return;
    }

    const nextId = `BK-${Math.floor(7000 + Math.random() * 2999)}`;
    const now = new Date();
    
    let driverName = null;
    let driverPhone = null;
    let vehicle = null;
    let plate = null;

    if (assignedDriver !== 'auto') {
      const drv = AVAILABLE_DRIVERS.find(d => d.name === assignedDriver);
      if (drv) {
        driverName = drv.name;
        driverPhone = drv.phone;
        vehicle = drv.vehicle;
        plate = drv.plate;
      }
    }

    const newBooking: BookingRecord = {
      id: nextId,
      type: bookingType,
      passengerName,
      passengerPhone,
      driverName,
      driverPhone,
      vehicle,
      plate,
      pickupAddress,
      dropoffAddress,
      fare: `$${parseFloat(farePrice).toFixed(2)}`,
      status: 'Pending',
      bookingTime: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      serviceType,
      date: now.toISOString().split('T')[0]
    };

    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem('rtn_cashier_bookings', JSON.stringify(updated));
    setShowCreateModal(false);

    // Clear form fields
    setPassengerName('');
    setPassengerPhone('');
    setPickupAddress('');
    setDropoffAddress('');
    setBookingType('Private');
    setServiceType('RTN Car');
    setFarePrice('18.00');
    setAssignedDriver('auto');

    addToast({ title: 'Booking Created', message: `Booking ${nextId} dispatched successfully.`, type: 'success' });
  };

  const handleUpdateStatus = (id: string, newStatus: BookingRecord['status']) => {
    const updated = bookings.map(b => {
      if (b.id === id) {
        // If status changes to Active, randomly assign a driver if none is assigned
        let changes: Partial<BookingRecord> = { status: newStatus };
        if (newStatus === 'Active' && !b.driverName) {
          const drv = AVAILABLE_DRIVERS[Math.floor(Math.random() * AVAILABLE_DRIVERS.length)];
          changes = {
            ...changes,
            driverName: drv.name,
            driverPhone: drv.phone,
            vehicle: drv.vehicle,
            plate: drv.plate
          };
        }
        return { ...b, ...changes };
      }
      return b;
    });

    setBookings(updated);
    localStorage.setItem('rtn_cashier_bookings', JSON.stringify(updated));
    addToast({ title: 'Booking Updated', message: `Booking status changed to ${newStatus}.`, type: 'info' });
  };

  const handlePrintReceipt = (booking: BookingRecord) => {
    addToast({ title: 'Receipt Printed', message: `Receipt for ${booking.id} sent to counter printer.`, type: 'success' });
  };

  // Search & Filter Logical matches
  const filtered = bookings.filter(b => {
    const matchesSearch = 
      b.id.toLowerCase().includes(search.toLowerCase()) ||
      b.passengerName.toLowerCase().includes(search.toLowerCase()) ||
      b.passengerPhone.includes(search) ||
      (b.driverName || '').toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const matchesType = typeFilter === 'All' || b.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  // KPI calculations
  const stats = {
    total: filtered.length,
    pending: filtered.filter(b => b.status === 'Pending').length,
    active: filtered.filter(b => b.status === 'Active').length,
    completed: filtered.filter(b => b.status === 'Completed').length,
    revenue: filtered
      .filter(b => b.status === 'Completed')
      .reduce((acc, b) => acc + parseFloat(b.fare.replace('$', '')), 0)
      .toFixed(2)
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner Card */}
      <Card className="overflow-hidden border-0 bg-gradient-to-r from-[#2563eb] to-[#0284c7] shadow-md rounded-2xl relative text-white">
        <div className="absolute right-0 top-0 w-80 h-full bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
        <CardContent className="p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <ClipboardList className="h-7 w-7 text-white animate-pulse" />
              <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-sm">
                Counter Booking Manager
              </h1>
            </div>
            <p className="text-sm text-blue-100 font-medium">
              Create, dispatch, and review phone/walk-in dispatcher bookings. Synchronized live with dispatch drivers.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Button 
              onClick={() => setShowCreateModal(true)}
              className="bg-white hover:bg-slate-100 text-blue-700 font-bold px-4 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5"
            >
              <PlusCircle className="h-4.5 w-4.5" />
              New Booking
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Counter KPI Dashboard stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Counter Bookings', value: String(stats.total), icon: ClipboardList, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Pending Dispatch', value: String(stats.pending), icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Active Rides', value: String(stats.active), icon: Navigation, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Settled Revenue', value: `$${stats.revenue}`, icon: DollarSign, color: 'text-[#76e026]', bg: 'bg-[#76e026]/10' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#03060f]/80 p-4 flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
            <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl', bg)}>
              <Icon className={cn('h-5 w-5', color)} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">{label}</p>
              <p className="text-xl font-black text-slate-900 dark:text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Controls Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white dark:bg-[#03060f]/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800/50">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search passenger, phone or driver name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs outline-none focus:border-blue-500 transition-colors"
          />
        </div>
        
        <div className="flex items-center gap-2 shrink-0">
          <select 
            value={typeFilter} 
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="h-11 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 outline-none text-slate-700 dark:text-slate-350"
          >
            <option value="All">All Types</option>
            <option value="Private">Private</option>
            <option value="Shared">Shared</option>
          </select>

          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-11 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 outline-none text-slate-700 dark:text-slate-350"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Bookings Counter Data Table */}
      <Card className="border-slate-200 dark:border-brand-500/15 bg-white dark:bg-[#03060f]/80 shadow-sm rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/20">
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">ID / Type</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Passenger</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Route Map</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Driver / Vehicle</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Fare</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</th>
                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-400">
                    No counter bookings found matching your search.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/10 transition-colors">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-slate-900 dark:text-slate-100">{b.id}</span>
                        <span className={cn(
                          "inline-block text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md",
                          b.type === 'Private' ? 'bg-indigo-500/10 text-indigo-500' : 'bg-orange-500/10 text-orange-500'
                        )}>
                          {b.type}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-800 dark:text-slate-200">{b.passengerName}</span>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <span className="text-slate-550 font-mono text-[11px]">{b.passengerPhone}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap max-w-[280px]">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-350">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate" title={b.pickupAddress}>{b.pickupAddress.split(',')[0]}</span>
                        <span className="text-slate-400 font-bold mx-0.5 shrink-0">&rarr;</span>
                        <span className="font-extrabold text-slate-950 dark:text-white truncate" title={b.dropoffAddress}>{b.dropoffAddress.split(',')[0]}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-xs">
                      {b.driverName ? (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{b.driverName}</span>
                          <span className="text-slate-300 dark:text-slate-700">|</span>
                          <span className="text-slate-500 font-mono text-[11px]">{b.plate || b.vehicle}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-450 dark:text-slate-500 italic">Waiting dispatch...</span>
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-xs font-black text-slate-900 dark:text-white">
                      {b.fare}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                        b.status === 'Active' && "bg-emerald-500/10 border-emerald-500/20 text-emerald-500",
                        b.status === 'Pending' && "bg-amber-500/10 border-amber-500/20 text-amber-500 animate-pulse",
                        b.status === 'Completed' && "bg-blue-500/10 border-blue-500/20 text-blue-500",
                        b.status === 'Cancelled' && "bg-rose-500/10 border-rose-500/20 text-rose-500"
                      )}>
                        <span className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          b.status === 'Active' && "bg-emerald-500 animate-pulse",
                          b.status === 'Pending' && "bg-amber-500 animate-pulse",
                          b.status === 'Completed' && "bg-blue-500",
                          b.status === 'Cancelled' && "bg-rose-500"
                        )} />
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Eye details button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBooking(b);
                            setShowDetailModal(true);
                          }}
                          className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900/60 text-slate-450 hover:text-blue-500 transition-colors flex items-center justify-center p-0"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {/* Print Receipt button */}
                        <button
                          type="button"
                          onClick={() => handlePrintReceipt(b)}
                          className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900/60 text-slate-450 hover:text-indigo-500 transition-colors flex items-center justify-center p-0"
                          title="Print Receipt"
                        >
                          <Printer className="h-4 w-4" />
                        </button>

                        {/* Dispatch Button (Pending only) */}
                        {b.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(b.id, 'Active')}
                              className="h-8 w-8 rounded-xl border border-emerald-250 dark:border-emerald-900/35 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 transition-colors flex items-center justify-center p-0 font-bold"
                              title="Dispatch Booking"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(b.id, 'Cancelled')}
                              className="h-8 w-8 rounded-xl border border-rose-250 dark:border-rose-900/35 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 transition-colors flex items-center justify-center p-0"
                              title="Cancel/Void Booking"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}

                        {/* Complete Button (Active only) */}
                        {b.status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(b.id, 'Completed')}
                            className="h-8 w-8 rounded-xl border border-blue-250 dark:border-blue-900/35 hover:bg-blue-50 dark:hover:bg-blue-950/20 text-blue-600 dark:text-blue-400 transition-colors flex items-center justify-center p-0"
                            title="Mark as Completed"
                          >
                            <CheckCircle2 className="h-4 w-4" />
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
      </Card>

      {/* New Booking Form Dialog Modal overlay */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 px-6 py-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-blue-500" />
                <h3 className="font-black text-sm uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  New Counter Booking
                </h3>
              </div>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateBooking} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLS}>Passenger Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Passenger Phone</label>
                  <input
                    type="text"
                    required
                    placeholder="+855 12 345 678"
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLS}>Trip Configuration</label>
                  <select
                    value={bookingType}
                    onChange={(e) => setBookingType(e.target.value as any)}
                    className={SELECT_CLS}
                  >
                    <option value="Private">Private Dispatch</option>
                    <option value="Shared">Shared Commuter</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLS}>Service Class</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className={SELECT_CLS}
                  >
                    <option value="RTN Car">RTN Standard Car</option>
                    <option value="RTN TukTuk">RTN TukTuk Saver</option>
                    <option value="RTN Executive">RTN Executive Sedan</option>
                    <option value="RTN SUV">RTN SUV Family</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL_CLS}>Pickup Address</label>
                <input
                  type="text"
                  required
                  placeholder="Street name, landmark, gate info..."
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Dropoff Destination</label>
                <input
                  type="text"
                  required
                  placeholder="Hotel name, city district, terminal..."
                  value={dropoffAddress}
                  onChange={(e) => setDropoffAddress(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLS}>Counter Fare ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={farePrice}
                    onChange={(e) => setFarePrice(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Counter Driver Assignment</label>
                  <select
                    value={assignedDriver}
                    onChange={(e) => setAssignedDriver(e.target.value)}
                    className={SELECT_CLS}
                  >
                    <option value="auto">Auto-Assign (First Available)</option>
                    {AVAILABLE_DRIVERS.map(d => (
                      <option key={d.name} value={d.name}>{d.name} ({d.plate})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350 px-4 h-10 rounded-xl text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 h-10 rounded-xl text-xs font-bold shadow-md"
                >
                  Dispatch Booking
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Display Modal overlay */}
      {showDetailModal && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 px-6 py-4 bg-slate-50 dark:bg-slate-900/50">
              <div>
                <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">Booking Metadata</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Booking ID: {selectedBooking.id} • Date: {selectedBooking.date}</p>
              </div>
              <button 
                onClick={() => setShowDetailModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-slate-800 dark:text-slate-200">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 dark:border-slate-850 pb-4">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400 mb-1">Route Class</span>
                  <span className="inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500">
                    {selectedBooking.type} ({selectedBooking.serviceType})
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400 mb-1">Assigned Status</span>
                  <span className={cn(
                    "inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded",
                    selectedBooking.status === 'Active' && "bg-emerald-500/10 text-emerald-500",
                    selectedBooking.status === 'Pending' && "bg-amber-500/10 text-amber-500",
                    selectedBooking.status === 'Completed' && "bg-blue-500/10 text-blue-500",
                    selectedBooking.status === 'Cancelled' && "bg-rose-500/10 text-rose-500"
                  )}>
                    {selectedBooking.status}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400">Passenger Information</span>
                  <div className="text-xs font-bold mt-1 text-slate-900 dark:text-white">{selectedBooking.passengerName}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selectedBooking.passengerPhone}</div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-850 pt-3">
                  <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400">Operational Addresses</span>
                  <div className="mt-1.5 space-y-2">
                    <div className="text-xs flex gap-2">
                      <span className="text-[10px] text-slate-400 select-none font-bold">FROM:</span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{selectedBooking.pickupAddress}</span>
                    </div>
                    <div className="text-xs flex gap-2">
                      <span className="text-[10px] text-emerald-500 select-none font-bold">TO:</span>
                      <span className="text-slate-900 dark:text-white font-bold">{selectedBooking.dropoffAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-850 pt-3 grid grid-cols-2 gap-4">
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400">Assigned Driver</span>
                    {selectedBooking.driverName ? (
                      <div className="mt-1">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{selectedBooking.driverName}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{selectedBooking.driverPhone}</div>
                        <div className="text-[10px] text-slate-450 mt-0.5">{selectedBooking.vehicle} • {selectedBooking.plate}</div>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-450 italic mt-1 block">Unassigned</span>
                    )}
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider font-bold text-slate-400">Fare Payment</span>
                    <div className="text-lg font-black text-slate-900 dark:text-white mt-1">{selectedBooking.fare}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Counter Dispatched • {selectedBooking.bookingTime}</div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  onClick={() => setShowDetailModal(false)}
                  className="bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white px-5 h-9 rounded-xl text-xs font-bold"
                >
                  Close Metadata
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
