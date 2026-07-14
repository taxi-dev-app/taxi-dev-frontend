'use client';

import { useState, useEffect } from 'react';
import { Users, MapPin, CreditCard, Edit, Save, X, Plus, Trash2, Sparkles, Car, Navigation, CheckCircle2, DollarSign, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { api } from '@/lib/axios';


interface SharedRoute {
  id: string;
  from: string;
  to: string;
  fixedFare: number;
  vipCharge: number;
  maxSeats: number;
  currency: string;
}

export default function SharedRidePricingPage() {
  const { addToast, openModal } = useUIStore((state) => ({
    addToast: state.addToast,
    openModal: state.openModal,
  }));
  const [routes, setRoutes] = useState<SharedRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<SharedRoute>>({});
  const [saved, setSaved] = useState(false);

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/bookings/shared/routes');
      const formatted = res.data.map((r: any) => {
        const sortedWp = [...r.waypoints].sort((a: any, b: any) => a.stopOrder - b.stopOrder);
        const fromName = sortedWp[0]?.name || 'N/A';
        const toName = sortedWp[sortedWp.length - 1]?.name || 'N/A';
        
        return {
          id: r.id,
          from: fromName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          to: toName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          fixedFare: Number(r.fixedFare ?? 12.00),
          vipCharge: Number(r.vipCharge ?? 3.50),
          maxSeats: Number(r.maxSeats ?? 6),
          currency: 'USD',
        };
      });
      setRoutes(formatted);
    } catch (e) {
      console.error('Failed to load shared routes:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  const startEdit = (route: SharedRoute) => {
    setEditingId(route.id);
    setEditValues(route);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      await api.put(`/api/bookings/shared/routes/${editingId}`, {
        fixedFare: editValues.fixedFare,
        vipCharge: editValues.vipCharge,
        maxSeats: editValues.maxSeats,
      });
      setEditingId(null);
      setSaved(true);
      addToast({ title: 'Pricing Updated', message: 'Shared ride pricing rules saved successfully', type: 'success' });
      setTimeout(() => setSaved(false), 2000);
      fetchRoutes();
    } catch (e) {
      console.error(e);
      addToast({ title: 'Error', message: 'Failed to save route pricing config', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 text-center">
        <Car className="h-10 w-10 text-slate-300 animate-bounce" />
        <p className="text-sm text-slate-500">Loading shared route pricing structures...</p>
      </div>
    );
  }

  const avgPrice = routes.length > 0 ? routes.reduce((s, r) => s + r.fixedFare, 0) / routes.length : 0;
  const avgVip = routes.length > 0 ? routes.reduce((s, r) => s + r.vipCharge, 0) / routes.length : 0;
  const highestTotalFare = routes.length > 0 ? Math.max(...routes.map(r => r.fixedFare + r.vipCharge)) : 0;

  return (
    <div className="space-y-6">
      {saved && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-600 shadow-2xl backdrop-blur-md dark:text-emerald-400">
          <Save className="h-4 w-4" /> Shared ride pricing saved
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Pricing & Config</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Shared Ride Pricing</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Configure base fares, VIP seat premiums, and passenger limits for key transit routes.</p>
          <EcosystemSupport
            passenger="Dynamic Ticket Pricing (defines the standard and VIP seat surcharge tiers passengers see at checkout)."
            driver="Wallet Payout Splits (adjusts gross ticket revenues that scale driver wallet balance earnings)."
          />
        </div>
        <Button 
          onClick={() => openModal('add-shared-route', { onSuccess: fetchRoutes, maxWidth: 'max-w-4xl' })}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
        >
          <Plus className="h-3.5 w-3.5" /> Add Route
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Routes" value={routes.length.toString()} trend="fixed routes" icon={MapPin} gradient="blue" sub="shared ride corridors" />
        <StatCard label="Avg Standard Fare" value={`$${avgPrice.toFixed(2)}`} trend="per seat" icon={CreditCard} gradient="green" sub="across all routes" />
        <StatCard label="Avg VIP Surcharge" value={`$${avgVip.toFixed(2)}`} trend="premium seats" icon={Sparkles} gradient="purple" sub="surcharge value" />
        <StatCard label="Highest Total Fare" value={`$${highestTotalFare.toFixed(2)}`} trend="VIP Max" icon={Users} gradient="orange" sub="premium seat limit" />
      </div>

      {/* Routes Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Route Tariff Settings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Route (From → To)</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Base Fixed Fare ($)</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">VIP Seat Surcharge ($)</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Max Cabin Seats</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Currency</th>
                <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route, i) => {
                const isEditing = editingId === route.id;
                return (
                  <tr key={route.id} className={cn('group border-b border-slate-100/30 dark:border-slate-800/20 hover:bg-slate-50/20 dark:hover:bg-slate-900/20 transition-colors', i === routes.length - 1 && 'border-b-0', isEditing && 'bg-sky-50/40 dark:bg-sky-900/10')}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10">
                          <MapPin className="h-3.5 w-3.5 text-violet-400" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{route.from} → {route.to}</span>
                      </div>
                    </td>
                    
                    {/* Fixed Fare */}
                    <td className="px-5 py-3">
                      {isEditing ? (
                        <input type="number" step="0.50" value={editValues.fixedFare ?? route.fixedFare}
                          onChange={e => setEditValues(prev => ({ ...prev, fixedFare: parseFloat(e.target.value) }))}
                          className="h-8 w-28 rounded-lg border border-sky-400/40 bg-white px-2 text-xs font-bold text-slate-800 outline-none dark:bg-[#070e1d] dark:text-slate-100" />
                      ) : (
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">${route.fixedFare.toFixed(2)}</span>
                      )}
                    </td>

                    {/* VIP Charge */}
                    <td className="px-5 py-3">
                      {isEditing ? (
                        <input type="number" step="0.50" value={editValues.vipCharge ?? route.vipCharge}
                          onChange={e => setEditValues(prev => ({ ...prev, vipCharge: parseFloat(e.target.value) }))}
                          className="h-8 w-28 rounded-lg border border-sky-400/40 bg-white px-2 text-xs font-bold text-slate-850 outline-none dark:bg-[#070e1d] dark:text-slate-100" />
                      ) : (
                        <span className="text-xs font-bold text-violet-500">+${route.vipCharge.toFixed(2)}</span>
                      )}
                    </td>

                    {/* Max Seats */}
                    <td className="px-5 py-3">
                      {isEditing ? (
                        <input type="number" value={editValues.maxSeats ?? route.maxSeats}
                          onChange={e => setEditValues(prev => ({ ...prev, maxSeats: parseInt(e.target.value) }))}
                          className="h-8 w-20 rounded-lg border border-sky-400/40 bg-white px-2 text-xs font-bold text-slate-805 outline-none dark:bg-[#070e1d] dark:text-slate-100" />
                      ) : (
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{route.maxSeats} Seats</span>
                      )}
                    </td>

                    <td className="px-5 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{route.currency}</td>
                    
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                        {isEditing ? (
                          <>
                            <Button variant="outline" size="icon-xs" onClick={saveEdit} className="text-emerald-500 dark:text-emerald-400">
                              <Save className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon-xs" onClick={() => setEditingId(null)}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button variant="ghost" size="icon-xs" onClick={() => startEdit(route)}>
                              <Edit className="h-3.5 w-3.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200" />
                            </Button>
                            <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Simulated Action', message: 'Delete is disabled.' })}>
                              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Route Revenue Estimate */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
        <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Capacity Revenue Estimate (Including 1 VIP seat)</CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <div className="space-y-3">
            {routes.map(route => {
              const fullCapacity = (route.fixedFare * (route.maxSeats - 1)) + (route.fixedFare + route.vipCharge);
              const maxRevenue = routes.length > 0 ? Math.max(...routes.map(r => (r.fixedFare * (r.maxSeats - 1)) + (r.fixedFare + r.vipCharge))) : 0;
              const pct = maxRevenue > 0 ? (fullCapacity / maxRevenue) * 100 : 0;
              return (
                <div key={route.id} className="flex items-center gap-3">
                  <div className="w-40 shrink-0 text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{route.from} → {route.to}</div>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500/60 transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="w-16 shrink-0 text-right text-xs font-bold text-slate-800 dark:text-slate-200">${fullCapacity.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
