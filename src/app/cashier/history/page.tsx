'use client';

import { useState, useEffect } from 'react';
import { 
  History, Search, Printer, RotateCcw, AlertTriangle, ArrowLeftRight,
  User, Phone, Mail, MapPin, Receipt, ShieldAlert, CheckCircle2, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

interface PastTicket {
  id: string;
  passenger: string;
  phone: string;
  from: string;
  to: string;
  seats: number;
  fare: number;
  payment: 'Cash' | 'KHQR' | 'ABA';
  status: 'Issued' | 'Refunded' | 'Cancelled';
  date: string;
  time: string;
  printed: boolean;
  notes?: string;
}

const HISTORICAL_TICKETS: PastTicket[] = [
  { id: 'TK-4819', passenger: 'Sok Dara', phone: '+855 12 300 400', from: 'Phnom Penh', to: 'Sihanoukville', seats: 2, fare: 28.00, payment: 'Cash', status: 'Issued', date: '2026-06-29', time: '14:30 PM', printed: true },
  { id: 'TK-4752', passenger: 'Chan Sophal', phone: '+855 77 999 111', from: 'Phnom Penh', to: 'Kampot', seats: 1, fare: 12.00, payment: 'KHQR', status: 'Refunded', date: '2026-06-29', time: '10:00 AM', printed: true, notes: 'Passenger request cancellation due to schedule conflict.' },
  { id: 'TK-4712', passenger: 'Keo Sophea', phone: '+855 99 222 555', from: 'Phnom Penh', to: 'Siem Reap', seats: 1, fare: 15.00, payment: 'ABA', status: 'Cancelled', date: '2026-06-28', time: '08:30 AM', printed: false, notes: 'System timeout during payment validation.' },
  { id: 'TK-4691', passenger: 'Oung Vanna', phone: '+855 16 444 888', from: 'Siem Reap', to: 'Phnom Penh', seats: 3, fare: 45.00, payment: 'Cash', status: 'Issued', date: '2026-06-28', time: '13:00 PM', printed: true },
];

export default function CashierHistoryPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  const [tickets, setTickets] = useState<PastTicket[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Selected ticket for details dialog
  const [selectedTicket, setSelectedTicket] = useState<PastTicket | null>(null);
  
  // Refund state
  const [isRefundOpen, setIsRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('rtn_cashier_history_tickets');
    if (stored) {
      setTickets(JSON.parse(stored));
    } else {
      setTickets(HISTORICAL_TICKETS);
      localStorage.setItem('rtn_cashier_history_tickets', JSON.stringify(HISTORICAL_TICKETS));
    }
  }, []);

  const handlePrint = (id: string) => {
    addToast({ title: 'Reprint Spooled', message: `Sending duplicate boarding pass for ${id} to counter printer.`, type: 'success' });
  };

  const handleOpenRefund = (ticket: PastTicket) => {
    setSelectedTicket(ticket);
    setRefundReason('');
    setIsRefundOpen(true);
  };

  const handleConfirmRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    const updated = tickets.map(t => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          status: 'Refunded' as const,
          notes: refundReason || 'Counter cash refund processed.'
        };
      }
      return t;
    });

    setTickets(updated);
    localStorage.setItem('rtn_cashier_history_tickets', JSON.stringify(updated));
    addToast({ title: 'Refund Completed', message: `Ticket ${selectedTicket.id} has been refunded at desk register.`, type: 'success' });
    setIsRefundOpen(false);
    setSelectedTicket(null);
  };

  const filtered = tickets.filter(t => {
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchSearch = search === '' || 
                        t.passenger.toLowerCase().includes(search.toLowerCase()) || 
                        t.id.toLowerCase().includes(search.toLowerCase()) ||
                        t.phone.includes(search);
    return matchStatus && matchSearch;
  });

  const totalSales = tickets.filter(t => t.status === 'Issued').reduce((s, t) => s + t.fare, 0);
  const refundSales = tickets.filter(t => t.status === 'Refunded').reduce((s, t) => s + t.fare, 0);

  const STATUS_BG: Record<string, string> = {
    'Issued': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    'Refunded': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    'Cancelled': 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  };

  const DIALOG_STYLE = { background: '#090f1d', border: '1px solid rgba(255,255,255,0.08)' };
  const DIALOG_HEADER_STYLE = { borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '16px' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Audit Ledger</p>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Counter Sales Archive</h1>
        <p className="text-[13px] text-slate-655 dark:text-slate-400 mt-1.5">Search historically printed receipts, verify ticket logs, reprint duplicate seat passes, and issue cash refunds.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total Counter Audited" value={`$${totalSales.toFixed(2)}`} sub="Archived counter revenue" icon={Receipt} gradient="blue" />
        <StatCard label="Total Desk Cash Refunds" value={`$${refundSales.toFixed(2)}`} sub="Voided & returned transactions" icon={RotateCcw} gradient="purple" />
        <StatCard label="Historical Records" value={tickets.length.toString()} sub="Stored system transactions" icon={History} gradient="green" />
      </div>

      {/* Roster Table Card */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Transactions Archive</h2>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="h-8 appearance-none rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-3 pr-7 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none dark:border-slate-800">
                <option value="All">All Statuses</option>
                <option value="Issued">Issued</option>
                <option value="Refunded">Refunded</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search passenger or phone..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-3 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-450 outline-none transition-all dark:border-slate-800" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100/45 dark:border-slate-800/30">
                {['Ticket ID', 'Passenger & Contact', 'Travel Corridor', 'Seats', 'Fare Charged', 'Payment', 'Status', 'Actions'].map((h, i) => (
                  <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500", i === 7 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    No matching historical transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((t, idx) => (
                  <tr key={t.id} className={cn(
                    "group border-b border-slate-100/30 dark:border-slate-800/20 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all",
                    idx === filtered.length - 1 && "border-b-0"
                  )}>
                    <td className="px-5 py-3.5 text-xs font-mono font-bold text-slate-500">{t.id}</td>
                    <td className="px-5 py-3.5">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{t.passenger}</p>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5">{t.phone}</p>
                      </div>
                    </td>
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
                        STATUS_BG[t.status]
                      )}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handlePrint(t.id)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-indigo-400 transition-colors" title="Reprint Duplicate Boarding Pass">
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {t.status === 'Issued' && (
                          <button onClick={() => handleOpenRefund(t)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-450 hover:text-rose-450 transition-colors" title="Issue cash refund">
                            <RotateCcw className="h-3.5 w-3.5" />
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

      {/* Cash Desk Refund Modal Dialog */}
      <Dialog open={isRefundOpen} onOpenChange={setIsRefundOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={DIALOG_STYLE}>
          <DialogHeader style={DIALOG_HEADER_STYLE}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-emerald-400" />
              Issue Cash Refund &bull; {selectedTicket?.id}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleConfirmRefund} className="space-y-4">
            <div className="rounded-xl p-4 bg-white/[0.02] border border-white/5 text-xs text-slate-450 leading-relaxed">
              <div className="flex justify-between font-mono mb-1">
                <span>Passenger:</span>
                <span className="text-white font-bold">{selectedTicket?.passenger}</span>
              </div>
              <div className="flex justify-between font-mono">
                <span>Refunding Fare Amount:</span>
                <span className="text-emerald-400 font-extrabold">${selectedTicket?.fare.toFixed(2)}</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Void / Refund Reason</label>
              <textarea placeholder="e.g. Schedule delay, customer cancelled journey..." value={refundReason} onChange={e => setRefundReason(e.target.value)}
                className="w-full h-20 rounded-xl p-3 text-xs outline-none bg-white/[0.03] border border-white/10 text-white focus:border-emerald-500 resize-none" required />
            </div>

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setIsRefundOpen(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-350 transition-all border border-white/5 bg-transparent">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-rose-500 hover:bg-rose-600">
                Confirm Cash Refund
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
