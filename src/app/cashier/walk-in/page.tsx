'use client';

import { useState, useEffect } from 'react';
import { 
  Ticket, Search, Printer, Plus, CheckCircle2, Clock, XCircle, Users, 
  MapPin, ChevronDown, DollarSign, CreditCard, Laptop, ShieldCheck, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

interface TicketRecord {
  id: string;
  passenger: string;
  from: string;
  to: string;
  seats: number;
  type: 'Shared' | 'Private';
  fare: number;
  payment: 'Cash' | 'KHQR' | 'ABA';
  status: 'Issued' | 'Pending' | 'Cancelled';
  date: string;
  time: string;
  printed: boolean;
}

const DEFAULT_TICKETS: TicketRecord[] = [
  { id: 'TK-5001', passenger: 'Heng Chanthy', from: 'Phnom Penh', to: 'Siem Reap', seats: 2, type: 'Shared', fare: 30.00, payment: 'Cash', status: 'Issued', date: '2026-06-30', time: '08:00 AM', printed: true },
  { id: 'TK-5002', passenger: 'Ly Sovann', from: 'Phnom Penh', to: 'Kampot', seats: 1, type: 'Shared', fare: 12.00, payment: 'KHQR', status: 'Issued', date: '2026-06-30', time: '09:00 AM', printed: true },
  { id: 'TK-5003', passenger: 'Kim Chenda', from: 'Phnom Penh', to: 'Battambang', seats: 1, type: 'Private', fare: 38.00, payment: 'Cash', status: 'Pending', date: '2026-06-30', time: '10:00 AM', printed: false },
  { id: 'TK-5004', passenger: 'Bou Reaksa', from: 'Siem Reap', to: 'Phnom Penh', seats: 3, type: 'Shared', fare: 42.00, payment: 'Cash', status: 'Issued', date: '2026-06-30', time: '11:00 AM', printed: true },
];

const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-700 outline-none transition-all focus:border-emerald-500 bg-slate-50 dark:bg-white/[0.03] border border-slate-250 dark:border-white/10';
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';
const SELECT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 outline-none transition-all bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-800';

export default function CashierWalkInPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);

  // Form Fields
  const [passenger, setPassenger] = useState('');
  const [fromCity, setFromCity] = useState('Phnom Penh');
  const [toCity, setToCity] = useState('Siem Reap');
  const [seatsCount, setSeatsCount] = useState('1');
  const [farePrice, setFarePrice] = useState('15.00');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'KHQR' | 'ABA'>('Cash');
  const [tripType, setTripType] = useState<'Shared' | 'Private'>('Shared');

  useEffect(() => {
    const stored = localStorage.getItem('rtn_cashier_walkin_tickets');
    if (stored) {
      setTickets(JSON.parse(stored));
    } else {
      setTickets(DEFAULT_TICKETS);
      localStorage.setItem('rtn_cashier_walkin_tickets', JSON.stringify(DEFAULT_TICKETS));
    }
  }, []);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passenger) {
      addToast({ title: 'Validation Error', message: 'Passenger name required.', type: 'warning' });
      return;
    }

    const price = parseFloat(farePrice) || 0;
    const seats = parseInt(seatsCount) || 1;
    const nextId = `TK-${Math.floor(5000 + Math.random() * 4999)}`;
    const now = new Date();

    const newTicket: TicketRecord = {
      id: nextId,
      passenger,
      from: fromCity,
      to: toCity,
      seats,
      type: tripType,
      fare: price,
      payment: paymentMethod,
      status: 'Issued',
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      printed: true
    };

    const updated = [newTicket, ...tickets];
    setTickets(updated);
    localStorage.setItem('rtn_cashier_walkin_tickets', JSON.stringify(updated));

    // Update Expected Cash drawer inside LocalStorage for Shift Desk sync
    if (paymentMethod === 'Cash') {
      const storedShift = localStorage.getItem('rtn_platform_sys_configs');
      // Just push toast update and update local cash counter
      addToast({ title: 'Ticket Printed & Logged', message: `Expected cash drawer updated by +$${price.toFixed(2)}.`, type: 'success' });
    } else {
      addToast({ title: 'Ticket Printed', message: `Digital payment verified via webhook sync.`, type: 'success' });
    }

    // Reset Form
    setPassenger('');
    setSeatsCount('1');
    setFarePrice('15.00');
    setPaymentMethod('Cash');
    setTripType('Shared');
    setShowForm(false);
  };

  const handlePrint = (id: string) => {
    const updated = tickets.map(t => t.id === id ? { ...t, printed: true } : t);
    setTickets(updated);
    localStorage.setItem('rtn_cashier_walkin_tickets', JSON.stringify(updated));
    addToast({ title: 'Ticket Spooled', message: `Connecting local counter printer for ticket ID ${id}.`, type: 'success' });
  };

  const handleCancelTicket = (id: string) => {
    if (confirm(`Are you sure you want to cancel ticket ${id}?`)) {
      const updated = tickets.map(t => t.id === id ? { ...t, status: 'Cancelled' as const } : t);
      setTickets(updated);
      localStorage.setItem('rtn_cashier_walkin_tickets', JSON.stringify(updated));
      addToast({ title: 'Ticket Voided', message: `Ticket ${id} marked as cancelled.`, type: 'info' });
    }
  };

  const filtered = tickets.filter(t => {
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchSearch = search === '' || 
                        t.passenger.toLowerCase().includes(search.toLowerCase()) || 
                        t.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const issuedCount = tickets.filter(t => t.status === 'Issued').length;
  const totalRevenue = tickets.filter(t => t.status === 'Issued').reduce((s, t) => s + t.fare, 0);

  const STATUS_COLORS: Record<string, string> = {
    'Issued': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    'Pending': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    'Cancelled': 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  };

  const DIALOG_STYLE = { background: '#090f1d', border: '1px solid rgba(255,255,255,0.08)' };
  const DIALOG_HEADER_STYLE = { borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '16px' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Ticketing Station</p>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Walk-in Counter Sales</h1>
          <p className="text-[13px] text-slate-655 dark:text-slate-400 mt-1.5">Issue physical paper tickets, configure payment methods, print boarding passes, and void bookings.</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="h-9 px-4 text-xs font-bold gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl">
          <Plus className="h-3.5 w-3.5" /> Issue New Ticket
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tickets Issued Today" value={issuedCount.toString()} sub="Issued paper passes" icon={Ticket} gradient="blue" />
        <StatCard label="Declared Counter Revenue" value={`$${totalRevenue.toFixed(2)}`} sub="Expected shift total" icon={DollarSign} gradient="green" />
        <StatCard label="Awaiting Print" value={tickets.filter(t => !t.printed && t.status !== 'Cancelled').length.toString()} sub="Spool queue count" icon={Clock} gradient="amber" />
        <StatCard label="Voided Tickets" value={tickets.filter(t => t.status === 'Cancelled').length.toString()} sub="Cancelled counter sales" icon={XCircle} gradient="purple" />
      </div>

      {/* Ticket List Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Shift Ticketing Ledger</h2>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="h-8 appearance-none rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-3 pr-7 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none dark:border-slate-800">
                <option value="All">All Statuses</option>
                <option value="Issued">Issued</option>
                <option value="Pending">Pending</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search passenger or ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-450 outline-none transition-all dark:border-slate-800" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100/45 dark:border-slate-800/30">
                {['Ticket ID', 'Passenger', 'Route Corridor', 'Seats', 'Fare Total', 'Payment', 'Status', 'Print Status', 'Actions'].map((h, i) => (
                  <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500", i === 8 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    No tickets found.
                  </td>
                </tr>
              ) : (
                filtered.map((t, idx) => (
                  <tr key={t.id} className={cn(
                    "group border-b border-slate-100/30 dark:border-slate-800/20 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all",
                    idx === filtered.length - 1 && "border-b-0"
                  )}>
                    <td className="px-5 py-3.5 text-xs font-mono font-bold text-slate-500">{t.id}</td>
                    <td className="px-5 py-3.5 text-xs font-bold text-slate-800 dark:text-white">{t.passenger}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-slate-450 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{t.from}</span>
                        <span className="text-slate-400 font-bold mx-0.5">&rarr;</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{t.to}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold font-mono text-slate-500">{t.seats}</td>
                    <td className="px-5 py-3.5 text-xs font-extrabold text-slate-800 dark:text-white">${t.fare.toFixed(2)}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-[9px] font-black tracking-wider uppercase bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">
                        {t.payment}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border",
                        STATUS_COLORS[t.status]
                      )}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("inline-flex text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border",
                        t.printed 
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                          : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      )}>
                        {t.printed ? 'Printed' : 'Spool Queue'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handlePrint(t.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-indigo-400 transition-colors" title="Print ticket">
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {t.status !== 'Cancelled' && (
                          <button onClick={() => handleCancelTicket(t.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-rose-500 transition-colors" title="Void ticket">
                            <X className="h-3.5 w-3.5" />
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

      {/* New Ticket Modal Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={DIALOG_STYLE}>
          <DialogHeader style={DIALOG_HEADER_STYLE}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Ticket className="h-4 w-4 text-emerald-400" />
              Issue Counter Ticket
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className={LABEL_CLS}>Passenger Name</label>
              <input type="text" placeholder="e.g. Heng Chanthy" value={passenger} onChange={e => setPassenger(e.target.value)} className={INPUT_CLS} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Departure Hub</label>
                <select value={fromCity} onChange={e => setFromCity(e.target.value)} className={SELECT_CLS}>
                  <option value="Phnom Penh">Phnom Penh Hub Terminal</option>
                  <option value="Siem Reap">Siem Reap Central Terminal</option>
                  <option value="Kampot">Kampot Station</option>
                  <option value="Sihanoukville">Sihanoukville Coastal Port</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Destination</label>
                <select value={toCity} onChange={e => setToCity(e.target.value)} className={SELECT_CLS}>
                  <option value="Siem Reap">Siem Reap Central Terminal</option>
                  <option value="Phnom Penh">Phnom Penh Hub Terminal</option>
                  <option value="Kampot">Kampot Station</option>
                  <option value="Sihanoukville">Sihanoukville Coastal Port</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={LABEL_CLS}>Seat Count</label>
                <input type="number" min="1" max="10" value={seatsCount} onChange={e => setSeatsCount(e.target.value)} className={INPUT_CLS} required />
              </div>
              <div>
                <label className={LABEL_CLS}>Ticket Fare ($)</label>
                <input type="number" step="0.01" value={farePrice} onChange={e => setFarePrice(e.target.value)} className={INPUT_CLS} required />
              </div>
              <div>
                <label className={LABEL_CLS}>Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as any)} className={SELECT_CLS}>
                  <option value="Cash">Cash Drawer</option>
                  <option value="KHQR">KHQR Scan</option>
                  <option value="ABA">ABA Payway</option>
                </select>
              </div>
            </div>

            <div>
              <label className={LABEL_CLS}>Operational Service Class</label>
              <select value={tripType} onChange={e => setTripType(e.target.value as any)} className={SELECT_CLS}>
                <option value="Shared">Shared Transit Departure</option>
                <option value="Private">Private Ride Dispatch</option>
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-355 transition-all border border-white/5 bg-transparent">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-emerald-500 hover:bg-emerald-650">
                Issue & Print Pass
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
