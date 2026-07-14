'use client';

import { useState, useEffect } from 'react';
import { 
  DollarSign, Activity, AlertTriangle, ScrollText, Clock, Landmark, 
  MapPin, CheckCircle2, AlertCircle, Play, FileText, Printer, ArrowRightLeft,
  ChevronRight, Save, Lock
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface CashierShift {
  status: 'Open' | 'Closed' | 'Audited';
  cashExpected: number;
  cashDeclared: number;
  digitalExpected: number;
  handoverNotes: string;
}

export default function CashierDashboardPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  const user = useAuthStore((state) => state.user);

  // Shift Register State
  const [shift, setShift] = useState<CashierShift>({
    status: 'Open',
    cashExpected: 42.00,
    cashDeclared: 0.00,
    digitalExpected: 26.00,
    handoverNotes: ''
  });

  const [inputDeclared, setInputDeclared] = useState('');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    const declaredAmt = parseFloat(inputDeclared) || 0;
    
    setShift(prev => ({
      ...prev,
      status: 'Closed',
      cashDeclared: declaredAmt,
    }));
    
    addToast({ 
      title: 'Shift Register Closed', 
      message: 'Shift handover report dispatched to terminal manager for auditing.', 
      type: 'success' 
    });
    setIsSubmitOpen(false);
  };

  const handleOpenShift = () => {
    setShift({
      status: 'Open',
      cashExpected: 0.00,
      cashDeclared: 0.00,
      digitalExpected: 0.00,
      handoverNotes: ''
    });
    setInputDeclared('');
    addToast({ title: 'New Shift Opened', message: 'Cashier drawer initialized to $0.00.', type: 'info' });
  };

  const expectedTotal = shift.cashExpected + shift.digitalExpected;
  const discrepancy = shift.status === 'Open' ? 0 : shift.cashDeclared - shift.cashExpected;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Shift Desk Console</p>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Register & Cash Handover</h1>
        <p className="text-[13px] text-slate-650 dark:text-slate-400 mt-1.5">
          Manage your physical register, track ticket sales, log expected cash balances, and declare physical cash drawer handovers.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="System Expected Cash" value={`$${shift.cashExpected.toFixed(2)}`} sub="Cash ticket sales" icon={DollarSign} gradient="blue" />
        <StatCard label="Declared Drawer Cash" value={shift.status === 'Open' ? 'Register Open' : `$${shift.cashDeclared.toFixed(2)}`} sub="Physical cash counted" icon={ScrollText} gradient="purple" />
        <StatCard label="Net Discrepancy" value={shift.status === 'Open' ? '$0.00' : `$${discrepancy.toFixed(2)}`} sub="System vs. physical cash" icon={AlertTriangle} gradient={discrepancy < 0 ? 'orange' : 'green'} />
        <StatCard label="Register Status" value={shift.status.toUpperCase()} sub="Desk checkout status" icon={Activity} gradient={shift.status === 'Open' ? 'green' : 'amber'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Handover Box */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-450 mb-4">Daily Terminal Run summary</h2>
            
            {shift.status === 'Open' ? (
              <div className="space-y-4">
                <div className="flex gap-3 rounded-2xl p-4 bg-slate-500/5 border border-slate-200/40 dark:border-slate-200/10 text-slate-600 dark:text-slate-400 text-xs">
                  <Clock className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">Active Register Staging Session</p>
                    <p className="mt-0.5 leading-normal">
                      Your register drawer is currently active. Every ticket printed using the walk-in sales panel compiles into this expected balance.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Cash Ticket Receipts</p>
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white">${shift.cashExpected.toFixed(2)}</p>
                  </div>
                  <div className="rounded-xl p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Digital Sales (ABA/KHQR)</p>
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white">${shift.digitalExpected.toFixed(2)}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex justify-end">
                  <Button onClick={() => setIsSubmitOpen(true)} className="bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" /> Close Register & Declare Cash
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex gap-3 rounded-2xl p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold uppercase tracking-wider text-slate-800 dark:text-white">Shift Handover Record Registered</p>
                    <p className="mt-0.5 leading-normal text-slate-500 dark:text-slate-400">
                      Your cashier drawer has been closed. Physical cash handover of <strong>${shift.cashDeclared.toFixed(2)}</strong> is locked and pending manager audit review.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl p-4 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#000000]/10 space-y-2">
                  <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-450 tracking-wider">Dispatched Shift Audits Sheet</p>
                  <div className="grid grid-cols-2 gap-y-2 text-xs font-mono">
                    <span className="text-slate-500">System Cash Expected:</span>
                    <span className="text-slate-850 dark:text-white text-right">${shift.cashExpected.toFixed(2)}</span>
                    <span className="text-slate-500">Declared Handover:</span>
                    <span className="text-slate-850 dark:text-white text-right">${shift.cashDeclared.toFixed(2)}</span>
                    <span className="text-slate-500">Discrepancy Variance:</span>
                    <span className={cn("text-right font-bold", discrepancy < 0 ? 'text-rose-500' : 'text-emerald-500')}>
                      ${discrepancy.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex justify-end">
                  <Button onClick={handleOpenShift} className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5" /> Open New Staging Register
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right Info Box */}
        <div className="space-y-6">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Staging Desk Guidelines</h3>
            
            <div className="space-y-3 text-xs leading-relaxed text-slate-500">
              <div className="flex gap-2">
                <span className="text-emerald-500 font-bold">1.</span>
                <p>Ensure all physical ticket purchases are recorded instantly to secure ticket printer audits.</p>
              </div>
              <div className="flex gap-2">
                <span className="text-emerald-500 font-bold">2.</span>
                <p>For card or bank transfers (ABA/Bakong), prompt the passenger to scan the dynamic KHQR code on screen.</p>
              </div>
              <div className="flex gap-2">
                <span className="text-emerald-500 font-bold">3.</span>
                <p>When closing shifts, double-check your counted drawer cash before locking reports.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Declare Drawer Modal Dialog */}
      <Dialog open={isSubmitOpen} onOpenChange={setIsSubmitOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={{ background: '#090f1d', border: '1px solid rgba(255,255,255,0.08)' }}>
          <DialogHeader style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '16px' }}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-400" />
              Declare Shift Handover
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCloseShift} className="space-y-4">
            <div className="rounded-xl p-4 bg-white/[0.02] border border-white/5 text-xs text-slate-450 leading-relaxed">
              System expects <strong>${shift.cashExpected.toFixed(2)}</strong> inside the cash drawer. Declare physical count below.
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Counted Drawer Cash ($)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-450">$</span>
                <input type="number" step="0.01" placeholder="e.g. 42.00" value={inputDeclared} onChange={e => setInputDeclared(e.target.value)} 
                  className="w-full h-10 rounded-xl pl-7 pr-3 text-xs outline-none bg-white/[0.03] border border-white/10 text-white focus:border-emerald-500" required />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Handover Notes</label>
              <textarea placeholder="e.g. Minor cash discrepancy reconciled with physical count..." value={shift.handoverNotes} onChange={e => setShift(prev => ({ ...prev, handoverNotes: e.target.value }))}
                className="w-full h-20 rounded-xl p-3 text-xs outline-none bg-white/[0.03] border border-white/10 text-white focus:border-emerald-500 resize-none" />
            </div>

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setIsSubmitOpen(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-350 transition-all border border-white/5 bg-transparent">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-amber-500 hover:bg-amber-600">
                Confirm Handover Close
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
