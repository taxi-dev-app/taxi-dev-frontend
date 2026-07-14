'use client';

import { useState, useEffect } from 'react';
import { 
  Package, Search, Plus, Printer, CheckCircle2, Clock, 
  MapPin, User, Scale, DollarSign, ShieldCheck, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

interface ParcelRecord {
  id: string;
  sender: string;
  receiver: string;
  receiverPhone: string;
  from: string;
  to: string;
  weightKg: number;
  deliveryFee: number;
  payment: 'Cash' | 'KHQR';
  status: 'Received' | 'Loaded' | 'Delivered' | 'Cancelled';
  date: string;
  printed: boolean;
}

const DEFAULT_PARCELS: ParcelRecord[] = [
  { id: 'PKG-7019', sender: 'Chan Dara', receiver: 'Meng Sreng', receiverPhone: '+855 12 888 999', from: 'Phnom Penh', to: 'Siem Reap', weightKg: 12.5, deliveryFee: 8.50, payment: 'Cash', status: 'Received', date: '2026-06-30', printed: true },
  { id: 'PKG-7020', sender: 'Sophea Lim', receiver: 'Nita Long', receiverPhone: '+855 77 444 333', from: 'Phnom Penh', to: 'Kampot', weightKg: 4.0, deliveryFee: 4.00, payment: 'KHQR', status: 'Loaded', date: '2026-06-30', printed: true },
  { id: 'PKG-7021', sender: 'Keo Piseth', receiver: 'Chan Sophea', receiverPhone: '+855 88 111 222', from: 'Phnom Penh', to: 'Battambang', weightKg: 25.0, deliveryFee: 15.00, payment: 'Cash', status: 'Received', date: '2026-06-30', printed: false },
];

const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-700 outline-none transition-all focus:border-emerald-500 bg-slate-50 dark:bg-white/[0.03] border border-slate-250 dark:border-white/10';
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5';
const SELECT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-800 dark:text-slate-200 outline-none transition-all bg-slate-50 dark:bg-slate-900 border border-slate-250 dark:border-slate-800';

export default function CashierCargoPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  const [parcels, setParcels] = useState<ParcelRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);

  // Form Fields
  const [sender, setSender] = useState('');
  const [receiver, setReceiver] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [fromCity, setFromCity] = useState('Phnom Penh');
  const [toCity, setToCity] = useState('Siem Reap');
  const [weight, setWeight] = useState('5.0');
  const [payment, setPayment] = useState<'Cash' | 'KHQR'>('Cash');

  useEffect(() => {
    const stored = localStorage.getItem('rtn_cashier_cargo_parcels');
    if (stored) {
      setParcels(JSON.parse(stored));
    } else {
      setParcels(DEFAULT_PARCELS);
      localStorage.setItem('rtn_cashier_cargo_parcels', JSON.stringify(DEFAULT_PARCELS));
    }
  }, []);

  const handleCreateParcel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sender || !receiver || !receiverPhone) {
      addToast({ title: 'Validation Error', message: 'Sender and Receiver info required.', type: 'warning' });
      return;
    }

    const wt = parseFloat(weight) || 0;
    const fee = wt * 0.5 + 2.0; // Simple pricing calculation: $0.50 per kg + $2 base fee
    const nextId = `PKG-${Math.floor(7000 + Math.random() * 2999)}`;
    const now = new Date();

    const newParcel: ParcelRecord = {
      id: nextId,
      sender,
      receiver,
      receiverPhone,
      from: fromCity,
      to: toCity,
      weightKg: wt,
      deliveryFee: fee,
      payment,
      status: 'Received',
      date: now.toISOString().split('T')[0],
      printed: true
    };

    const updated = [newParcel, ...parcels];
    setParcels(updated);
    localStorage.setItem('rtn_cashier_cargo_parcels', JSON.stringify(updated));

    addToast({ title: 'Cargo Logged & Printed', message: `Cargo tag printed for package ID ${nextId}.`, type: 'success' });

    // Reset Form
    setSender('');
    setReceiver('');
    setReceiverPhone('');
    setWeight('5.0');
    setPayment('Cash');
    setShowForm(false);
  };

  const handlePrint = (id: string) => {
    const updated = parcels.map(p => p.id === id ? { ...p, printed: true } : p);
    setParcels(updated);
    localStorage.setItem('rtn_cashier_cargo_parcels', JSON.stringify(updated));
    addToast({ title: 'Cargo Tag Printed', message: `Connecting label printer for cargo tag ${id}.`, type: 'success' });
  };

  const handleCancelParcel = (id: string) => {
    if (confirm(`Are you sure you want to cancel parcel booking ${id}?`)) {
      const updated = parcels.map(p => p.id === id ? { ...p, status: 'Cancelled' as const } : p);
      setParcels(updated);
      localStorage.setItem('rtn_cashier_cargo_parcels', JSON.stringify(updated));
      addToast({ title: 'Booking Cancelled', message: `Parcel booking ${id} marked as cancelled.`, type: 'info' });
    }
  };

  const filtered = parcels.filter(p => {
    const matchStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchSearch = search === '' || 
                        p.sender.toLowerCase().includes(search.toLowerCase()) || 
                        p.receiver.toLowerCase().includes(search.toLowerCase()) ||
                        p.id.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const activeCount = parcels.filter(p => p.status === 'Received' || p.status === 'Loaded').length;
  const totalRevenue = parcels.filter(p => p.status !== 'Cancelled').reduce((s, p) => s + p.deliveryFee, 0);

  const STATUS_BG: Record<string, string> = {
    'Received': 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    'Loaded': 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    'Delivered': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
    'Cancelled': 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  };

  const DIALOG_STYLE = { background: '#090f1d', border: '1px solid rgba(255,255,255,0.08)' };
  const DIALOG_HEADER_STYLE = { borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '16px' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Counter Cargo Console</p>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Cargo & Parcel drop-offs</h1>
          <p className="text-[13px] text-slate-655 dark:text-slate-400 mt-1.5">Book walk-in passenger parcels, record package weights, calculate delivery fees, and print cargo labels.</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="h-9 px-4 text-xs font-bold gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl">
          <Plus className="h-3.5 w-3.5" /> Book Parcel Cargo
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Active Parcels" value={activeCount.toString()} sub="Awaiting loading or in-transit" icon={Package} gradient="blue" />
        <StatCard label="Cargo Fees Collected" value={`$${totalRevenue.toFixed(2)}`} sub="Expected cargo sales" icon={DollarSign} gradient="green" />
        <StatCard label="Received Packages" value={parcels.filter(p => p.status === 'Received').length.toString()} sub="Waiting in warehouse" icon={Clock} gradient="amber" />
      </div>

      {/* Cargo List Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cargo Staging Register</h2>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="h-8 appearance-none rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-3 pr-7 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none dark:border-slate-800">
                <option value="All">All Statuses</option>
                <option value="Received">Received</option>
                <option value="Loaded">Loaded</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search sender/receiver or ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-450 outline-none transition-all dark:border-slate-800" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100/45 dark:border-slate-800/30">
                {['Package ID', 'Sender', 'Receiver Info', 'Route Corridor', 'Weight (KG)', 'Delivery Fee', 'Status', 'Print', 'Actions'].map((h, i) => (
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
                    No parcels found.
                  </td>
                </tr>
              ) : (
                filtered.map((p, idx) => (
                  <tr key={p.id} className={cn(
                    "group border-b border-slate-100/30 dark:border-slate-800/20 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all",
                    idx === filtered.length - 1 && "border-b-0"
                  )}>
                    <td className="px-5 py-3.5 text-xs font-mono font-bold text-slate-500">{p.id}</td>
                    <td className="px-5 py-3.5 text-xs font-bold text-slate-800 dark:text-white">{p.sender}</td>
                    <td className="px-5 py-3.5">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{p.receiver}</p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">{p.receiverPhone}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-slate-450 shrink-0" />
                        <span className="font-bold text-slate-800 dark:text-slate-200">{p.from}</span>
                        <span className="text-slate-400 font-bold mx-0.5">&rarr;</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{p.to}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold font-mono text-slate-500">{p.weightKg.toFixed(1)} kg</td>
                    <td className="px-5 py-3.5 text-xs font-extrabold text-slate-800 dark:text-white">${p.deliveryFee.toFixed(2)}</td>
                    <td className="px-5 py-3.5">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border",
                        STATUS_BG[p.status]
                      )}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={cn("inline-flex text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border",
                        p.printed 
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                          : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      )}>
                        {p.printed ? 'Printed' : 'Awaiting'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handlePrint(p.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-indigo-400 transition-colors" title="Print cargo label tag">
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {p.status !== 'Cancelled' && (
                          <button onClick={() => handleCancelParcel(p.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-rose-500 transition-colors" title="Cancel booking">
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

      {/* New Cargo Drop Modal Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={DIALOG_STYLE}>
          <DialogHeader style={DIALOG_HEADER_STYLE}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Package className="h-4 w-4 text-emerald-400" />
              Book Cargo Parcel
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateParcel} className="space-y-4">
            <div>
              <label className={LABEL_CLS}>Sender Full Name</label>
              <input type="text" placeholder="e.g. Chan Dara" value={sender} onChange={e => setSender(e.target.value)} className={INPUT_CLS} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Receiver Name</label>
                <input type="text" placeholder="e.g. Meng Sreng" value={receiver} onChange={e => setReceiver(e.target.value)} className={INPUT_CLS} required />
              </div>
              <div>
                <label className={LABEL_CLS}>Receiver Contact Phone</label>
                <input type="text" placeholder="e.g. +855 12 888 999" value={receiverPhone} onChange={e => setReceiverPhone(e.target.value)} className={INPUT_CLS} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Origin Hub</label>
                <select value={fromCity} onChange={e => setFromCity(e.target.value)} className={SELECT_CLS}>
                  <option value="Phnom Penh">Phnom Penh Hub Terminal</option>
                  <option value="Siem Reap">Siem Reap Central Terminal</option>
                  <option value="Kampot">Kampot Station</option>
                  <option value="Sihanoukville">Sihanoukville Coastal Port</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Receiver Station</label>
                <select value={toCity} onChange={e => setToCity(e.target.value)} className={SELECT_CLS}>
                  <option value="Siem Reap">Siem Reap Central Terminal</option>
                  <option value="Phnom Penh">Phnom Penh Hub Terminal</option>
                  <option value="Kampot">Kampot Station</option>
                  <option value="Sihanoukville">Sihanoukville Coastal Port</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Package Weight (KG)</label>
                <input type="number" step="0.1" min="0.1" value={weight} onChange={e => setWeight(e.target.value)} className={INPUT_CLS} required />
              </div>
              <div>
                <label className={LABEL_CLS}>Payment Method</label>
                <select value={payment} onChange={e => setPayment(e.target.value as any)} className={SELECT_CLS}>
                  <option value="Cash">Cash Counter</option>
                  <option value="KHQR">KHQR Scan</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-355 transition-all border border-white/5 bg-transparent">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-emerald-500 hover:bg-emerald-650">
                Generate Tag & Print
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
