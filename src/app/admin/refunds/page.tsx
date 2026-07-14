'use client';

import { useState } from 'react';
import { 
  ArrowRightLeft, AlertCircle, CheckCircle2, XCircle, Search, 
  RotateCw, Plus, DollarSign, Filter, RefreshCcw, Landmark, ReceiptText
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';

interface RefundLog {
  id: string;
  bookingId: string;
  passengerName: string;
  amount: number;
  status: 'Completed' | 'Pending' | 'Failed';
  reason: 'Cancelled by Driver' | 'Route Change' | 'App Bug' | 'System Delay' | 'Customer Cancelled';
  method: 'KHQR Auto-Pay' | 'Wing Wallet' | 'ABA Instant' | 'Cash Manual';
  time: string;
}

const INITIAL_REFUNDS: RefundLog[] = [
  { id: 'REF-3001', bookingId: 'BK-8802', passengerName: 'Keo Piseth', amount: 15.00, status: 'Completed', reason: 'Cancelled by Driver', method: 'KHQR Auto-Pay', time: '10m ago' },
  { id: 'REF-3002', bookingId: 'BK-9912', passengerName: 'Sok Dara', amount: 12.00, status: 'Pending', reason: 'Route Change', method: 'ABA Instant', time: '45m ago' },
  { id: 'REF-3003', bookingId: 'BK-7704', passengerName: 'Chan Thy', amount: 10.00, status: 'Failed', reason: 'App Bug', method: 'Wing Wallet', time: '2h ago' },
  { id: 'REF-3004', bookingId: 'BK-4421', passengerName: 'Bun Seng', amount: 20.00, status: 'Completed', reason: 'System Delay', method: 'KHQR Auto-Pay', time: '5h ago' },
  { id: 'REF-3005', bookingId: 'BK-1234', passengerName: 'Lim Heng', amount: 15.00, status: 'Completed', reason: 'Customer Cancelled', method: 'Cash Manual', time: '1d ago' },
];

export default function RefundsPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [refunds, setRefunds] = useState<RefundLog[]>(INITIAL_REFUNDS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Completed' | 'Pending' | 'Failed'>('All');
  
  // New Refund Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBookingId, setNewBookingId] = useState('');
  const [newPassengerName, setNewPassengerName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newReason, setNewReason] = useState<RefundLog['reason']>('Cancelled by Driver');
  const [newMethod, setNewMethod] = useState<RefundLog['method']>('KHQR Auto-Pay');

  const handleRetryRefund = (id: string) => {
    setRefunds(prev => prev.map(r => {
      if (r.id === id) {
        addToast({ title: 'Refund Processed', message: `Successfully re-routed payment for ${r.passengerName}. Status: Completed`, type: 'success' });
        return { ...r, status: 'Completed' };
      }
      return r;
    }));
  };

  const handleManualTrigger = (id: string) => {
    setRefunds(prev => prev.map(r => {
      if (r.id === id) {
        addToast({ title: 'Manual Overrides Completed', message: `Manual wire payout marked as settled for ${r.passengerName}`, type: 'success' });
        return { ...r, status: 'Completed', method: 'Cash Manual' };
      }
      return r;
    }));
  };

  const handleAddRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookingId || !newPassengerName || !newAmount) {
      addToast({ title: 'Validation Error', message: 'Please fill out all booking fields.', type: 'error' });
      return;
    }

    const price = parseFloat(newAmount);
    if (isNaN(price) || price <= 0) {
      addToast({ title: 'Validation Error', message: 'Please enter a valid refund amount.', type: 'error' });
      return;
    }

    const newLog: RefundLog = {
      id: `REF-${Math.floor(3006 + Math.random() * 1000)}`,
      bookingId: newBookingId,
      passengerName: newPassengerName,
      amount: price,
      status: 'Pending',
      reason: newReason,
      method: newMethod,
      time: 'Just now'
    };

    setRefunds(prev => [newLog, ...prev]);
    setShowAddForm(false);
    
    // Clear fields
    setNewBookingId('');
    setNewPassengerName('');
    setNewAmount('');

    addToast({ title: 'Refund Logged', message: `Simulated refund claim filed for ${newPassengerName}`, type: 'success' });
  };

  // Filter lists
  const filteredRefunds = refunds.filter(r => {
    const matchesSearch = r.passengerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          r.bookingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // KPI math
  const totalRefunded = refunds.filter(r => r.status === 'Completed').reduce((sum, r) => sum + r.amount, 0);
  const pendingRefundsTotal = refunds.filter(r => r.status === 'Pending').reduce((sum, r) => sum + r.amount, 0);
  const failedCount = refunds.filter(r => r.status === 'Failed').length;
  const successRate = refunds.length > 0 ? (refunds.filter(r => r.status === 'Completed').length / refunds.length) * 100 : 100;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Financial Auditing</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Auto Refund Logs</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track and manage automated cashbacks, failed transaction retries, and manual overrides.</p>
          <EcosystemSupport
            passenger="Automatic Payout Credits (processes instant wallet refunds to passengers when schedules are cancelled or duplicate charges occur)."
            driver="Trip Balance Adjustments (corrects driver ledger deductions matching cancellation policies)."
          />
        </div>
        <Button 
          onClick={() => setShowAddForm(true)}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Simulate Refund Claim
        </Button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Refunded Amount" value={`$${totalRefunded.toFixed(2)}`} trend="settled" icon={DollarSign} gradient="green" sub="completed paybacks" />
        <StatCard label="Pending Claims" value={`$${pendingRefundsTotal.toFixed(2)}`} trend="escrow" icon={Landmark} gradient="blue" sub="processing in line" />
        <StatCard label="Failed Auto-Gateway" value={failedCount.toString()} trend="requires manual" icon={AlertCircle} gradient="orange" sub="gateway error state" />
        <StatCard label="Auto-Refund Success Rate" value={`${successRate.toFixed(1)}%`} trend="gateway SLA" icon={ArrowRightLeft} gradient="purple" sub="optimal target > 95%" />
      </div>

      {/* Form simulation Drawer/Box */}
      {showAddForm && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-3">
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">File Refund Claim (Simulated)</CardTitle>
              <CardDescription className="text-xs">Create a new simulated passenger cancel or route detour refund event.</CardDescription>
            </div>
            <Button variant="ghost" size="icon-xs" onClick={() => setShowAddForm(false)}>
              <XCircle className="h-4 w-4 text-slate-500" />
            </Button>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleAddRefund} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Booking ID</label>
                <input 
                  type="text" 
                  placeholder="e.g. BK-2030"
                  value={newBookingId}
                  onChange={(e) => setNewBookingId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-850 outline-none dark:border-slate-850 dark:bg-[#070e1d] dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Passenger Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Khorn Srey"
                  value={newPassengerName}
                  onChange={(e) => setNewPassengerName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-850 outline-none dark:border-slate-850 dark:bg-[#070e1d] dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Refund Amount ($)</label>
                <input 
                  type="text" 
                  placeholder="e.g. 15.00"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-850 outline-none dark:border-slate-850 dark:bg-[#070e1d] dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Cancellation Reason</label>
                <select 
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-850 outline-none dark:border-slate-850 dark:bg-[#070e1d] dark:text-slate-100"
                >
                  <option value="Cancelled by Driver">Cancelled by Driver</option>
                  <option value="Route Change">Route Change</option>
                  <option value="App Bug">App Bug</option>
                  <option value="System Delay">System Delay</option>
                  <option value="Customer Cancelled">Customer Cancelled</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Payout Gateway / Channel</label>
                <select 
                  value={newMethod}
                  onChange={(e) => setNewMethod(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-850 outline-none dark:border-slate-850 dark:bg-[#070e1d] dark:text-slate-100"
                >
                  <option value="KHQR Auto-Pay">KHQR Auto-Pay</option>
                  <option value="Wing Wallet">Wing Wallet</option>
                  <option value="ABA Instant">ABA Instant</option>
                  <option value="Cash Manual">Cash Manual</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" variant="default" className="w-full font-bold h-9 rounded-lg text-xs">
                  File Payout Log
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Refunds Log Card Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-slate-400" />
            <div>
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Ledger of Automations</CardTitle>
              <CardDescription className="text-xs">Real-time state logs representing KHQR, Wing, and manual wire handoffs.</CardDescription>
            </div>
          </div>

          {/* Filtering row */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Search bar */}
            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search refund..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-44 rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-[11px] font-semibold text-slate-800 outline-none focus:border-brand-500 dark:border-slate-850 dark:bg-[#070e1e] dark:text-slate-200"
              />
            </div>
            
            {/* Tab switch filter */}
            <div className="flex rounded-lg bg-slate-100 dark:bg-slate-900 p-0.5">
              {(['All', 'Completed', 'Pending', 'Failed'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={cn(
                    "px-2.5 py-1 text-[10px] font-bold rounded-md transition-all",
                    statusFilter === tab 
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
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Booking Link</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Passenger</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Amount</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Reason</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Gateway method</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Time</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRefunds.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                      No refund logs matching criteria found.
                    </td>
                  </tr>
                ) : (
                  filteredRefunds.map((refund) => (
                    <tr key={refund.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                      <td className="px-5 py-3 text-xs font-mono font-bold text-slate-450">{refund.id}</td>
                      <td className="px-5 py-3 text-xs font-bold text-slate-650 dark:text-slate-350">{refund.bookingId}</td>
                      <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">{refund.passengerName}</td>
                      <td className="px-5 py-3 text-xs font-black text-slate-900 dark:text-white">${refund.amount.toFixed(2)}</td>
                      <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{refund.reason}</td>
                      <td className="px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-1">
                          <Landmark className="h-3.5 w-3.5 text-slate-400" />
                          {refund.method}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-400">{refund.time}</td>
                      <td className="px-5 py-3 text-xs">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                          refund.status === 'Completed' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                          refund.status === 'Pending' && 'bg-blue-500/10 text-blue-500 border-blue-500/25',
                          refund.status === 'Failed' && 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                        )}>
                          {refund.status === 'Completed' && <CheckCircle2 className="h-3 w-3" />}
                          {refund.status === 'Pending' && <RotateCw className="h-3 w-3 animate-spin" />}
                          {refund.status === 'Failed' && <XCircle className="h-3 w-3" />}
                          {refund.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {refund.status === 'Failed' && (
                            <Button 
                              onClick={() => handleRetryRefund(refund.id)}
                              variant="outline" 
                              size="xs" 
                              className="gap-1 text-[10px] font-bold text-emerald-500 dark:text-emerald-400 border-emerald-500/25 h-7"
                            >
                              <RefreshCcw className="h-3 w-3" /> Retry Auto
                            </Button>
                          )}
                          {refund.status === 'Pending' && (
                            <Button 
                              onClick={() => handleManualTrigger(refund.id)}
                              variant="outline" 
                              size="xs" 
                              className="gap-1 text-[10px] font-bold text-amber-500 dark:text-amber-450 border-amber-500/25 h-7"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Settlement
                            </Button>
                          )}
                          {refund.status === 'Completed' && (
                            <span className="text-[10px] text-slate-400 italic">None</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
