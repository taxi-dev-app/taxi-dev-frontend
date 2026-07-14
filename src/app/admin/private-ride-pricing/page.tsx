'use client';

import { useState, useEffect } from 'react';
import { CreditCard, Car, Zap, Edit, Save, X, Plus, Trash2, RefreshCw, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { api } from '@/lib/axios';
import { useUIStore } from '@/store/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface PricingRule {
  id: string;
  vehicleType: string;
  baseFare: number;
  perKm: number;
  perMin: number;
  minFare: number;
  currency: string;
}

export default function PrivateRidePricingPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [detourSurcharge, setDetourSurcharge] = useState(0.50);
  const [maxDetourKm, setMaxDetourKm] = useState(2);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<PricingRule>>({});
  const [saved, setSaved] = useState(false);

  // Add Vehicle Type state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCapacity, setNewCapacity] = useState(4);
  const [newBaseFare, setNewBaseFare] = useState(1.0);
  const [newPerKm, setNewPerKm] = useState(0.4);
  const [newPerMin, setNewPerMin] = useState(0.05);
  const [newMinFare, setNewMinFare] = useState(3.0);

  const handleAddVehicleType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      await api.post('/api/fleet/vehicle-types', {
        name: newName,
        capacity: Number(newCapacity),
        baseFareUSD: Number(newBaseFare),
        pricePerKmUSD: Number(newPerKm),
        pricePerMinuteUSD: Number(newPerMin),
        minFareUSD: Number(newMinFare)
      });
      setIsAddOpen(false);
      setNewName('');
      setNewCapacity(4);
      setNewBaseFare(1.0);
      setNewPerKm(0.4);
      setNewPerMin(0.05);
      setNewMinFare(3.0);
      
      fetchConfigs();
      
      addToast({
        title: '✅ Vehicle Type Created',
        message: `Successfully created vehicle type ${newName} and generated pricing configs.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Failed to create vehicle type:', err);
      addToast({
        title: 'Error',
        message: 'Could not create new vehicle type. Please verify parameters.',
        type: 'error'
      });
    }
  };

  const fetchConfigs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/fleet/pricing-configs');
      const privateRules = res.data
        .filter((c: any) => c.serviceTypeId === 'short_trip')
        .map((c: any) => {
          let vehicleType = 'Sedan';
          if (c.vehicleType?.name) {
            vehicleType = c.vehicleType.name
              .split('_')
              .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' ');
            if (c.vehicleType.name === 'tuktuk_bajaj') vehicleType = 'TukTuk';
            if (c.vehicleType.name === 'highlander') vehicleType = 'SUV';
          }

          return {
            id: c.id,
            vehicleType,
            baseFare: Number(c.baseFareUSD ?? 0),
            perKm: Number(c.pricePerKmUSD ?? 0),
            perMin: Number(c.pricePerMinuteUSD ?? 0),
            minFare: Number(c.minFareUSD ?? 0),
            currency: 'USD',
          };
        });
      setRules(privateRules);

      const sysRes = await api.get('/api/fleet/system-configs');
      setDetourSurcharge(Number(sysRes.data.detourSurchargeUSD ?? 0.50));
      setMaxDetourKm(Number(sysRes.data.maxDetourKm ?? 2));
    } catch (e) {
      console.error('Failed to load pricing configs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigs();
  }, []);

  const startEdit = (rule: PricingRule) => {
    setEditingId(rule.id);
    setEditValues(rule);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      await api.put(`/api/fleet/pricing-configs/${editingId}`, {
        baseFareUSD: editValues.baseFare,
        pricePerKmUSD: editValues.perKm,
        pricePerMinuteUSD: editValues.perMin,
        minFareUSD: editValues.minFare,
      });
      setEditingId(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      fetchConfigs();
    } catch (e) {
      console.error('Failed to save config:', e);
    }
  };

  const minBaseFare = rules.length > 0 ? Math.min(...rules.map(r => r.baseFare)) : 0;
  const maxBaseFare = rules.length > 0 ? Math.max(...rules.map(r => r.baseFare)) : 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 text-center">
        <Car className="h-10 w-10 text-slate-300 animate-bounce" />
        <p className="text-sm text-slate-500">Loading private ride pricing configs...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {saved && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-600 shadow-2xl backdrop-blur-md dark:text-emerald-400">
          <Save className="h-4 w-4" /> Pricing rules saved successfully
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Pricing & Config</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Private Ride Pricing</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Configure base fares, per-km rates, and per-minute rates for each private vehicle type.</p>
          <EcosystemSupport
            passenger="Fare Estimates (calculates checkout pricing for on-demand private ride bookings)."
            driver="Trip Payouts (sets the baseline multipliers that calculate driver wallet earnings per completed kilometer and minute)."
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button 
            onClick={() => { fetchConfigs(); addToast({ title: 'Data Synced', message: 'Pricing configurations updated.', type: 'info' }); }}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button 
            onClick={() => addToast({ title: 'Export Started', message: 'Generating pricing matrix CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <button 
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-lg px-4 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Vehicle Type
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Vehicle Types" value={rules.length.toString()} trend="configured" icon={Car} gradient="blue" sub="pricing tiers" />
        <StatCard label="Min Base Fare" value={`$${minBaseFare.toFixed(2)}`} trend="TukTuk" icon={CreditCard} gradient="green" sub="lowest tier" />
        <StatCard label="Max Base Fare" value={`$${maxBaseFare.toFixed(2)}`} trend="Premium" icon={CreditCard} gradient="purple" sub="highest tier" />
        <StatCard label="Detour Surcharge" value={`$${detourSurcharge.toFixed(2)}/km`} trend={`max ${maxDetourKm}km`} icon={Zap} gradient="orange" sub="extra distance" />
      </div>

      {/* Pricing Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Per Vehicle Type Pricing</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                {['Vehicle Type', 'Base Fare ($)', 'Per Km ($)', 'Per Min ($)', 'Min Fare ($)', 'Currency', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rules.map((rule, i) => {
                const isEditing = editingId === rule.id;
                return (
                  <tr key={rule.id} className={cn('group border-b border-slate-100/30 transition-colors dark:border-slate-800/20', i === rules.length - 1 && 'border-b-0', isEditing && 'bg-sky-50/40 dark:bg-sky-900/10')}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10">
                          <Car className="h-3.5 w-3.5 text-sky-400" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{rule.vehicleType}</span>
                      </div>
                    </td>
                    {(['baseFare', 'perKm', 'perMin', 'minFare'] as const).map(field => (
                      <td key={field} className="px-4 py-3">
                        {isEditing ? (
                          <input type="number" step="0.01" value={editValues[field] ?? rule[field]}
                            onChange={e => setEditValues(prev => ({ ...prev, [field]: parseFloat(e.target.value) }))}
                            className="h-8 w-24 rounded-lg border border-sky-400/40 bg-white px-2 text-xs font-bold text-slate-800 outline-none focus:border-sky-400 dark:bg-slate-900 dark:text-slate-100" />
                        ) : (
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{rule[field].toFixed(2)}</span>
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{rule.currency}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                        {isEditing ? (
                          <>
                            <button onClick={saveEdit} className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">
                              <Save className="h-3 w-3" />
                            </button>
                            <button onClick={() => setEditingId(null)} className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
                              <X className="h-3 w-3" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => startEdit(rule)} className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-100">
                              <Edit className="h-3 w-3" />
                            </button>
                            <button className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-500/10 text-rose-500 hover:bg-rose-500/20">
                              <Trash2 className="h-3 w-3" />
                            </button>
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

      {/* Surcharge Settings */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Detour Surcharge</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Surcharge per km</p>
                <p className="text-xs text-slate-400">Applied when driver deviates from the optimal route</p>
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-white">${detourSurcharge.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Maximum Detour Radius</p>
                <p className="text-xs text-slate-400">Beyond this, the surcharge no longer applies</p>
              </div>
              <span className="text-xl font-black text-slate-900 dark:text-white">{maxDetourKm} km</span>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">System Settings</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            {[
              { label: 'Allow Cash Payment', enabled: true },
              { label: 'Allow KHQR Payment', enabled: true },
              { label: 'Auto Assign Driver', enabled: true },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200/60 bg-slate-50/50 px-4 py-3 dark:border-slate-800/50 dark:bg-slate-900/30">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{s.label}</span>
                <div className={cn('relative h-5 w-9 rounded-full transition-colors', s.enabled ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700')}>
                  <div className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', s.enabled ? 'translate-x-4' : 'translate-x-0.5')} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Dialog: Add Vehicle Type */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase tracking-wider text-slate-850 dark:text-slate-100">Add Vehicle Type</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddVehicleType} className="mt-4 space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Vehicle Type Name</label>
              <input 
                type="text" 
                placeholder="e.g. SUV, Comfort, Lux" 
                value={newName} 
                onChange={e => setNewName(e.target.value)} 
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Capacity (seats)</label>
                <input 
                  type="number" 
                  value={newCapacity} 
                  onChange={e => setNewCapacity(parseInt(e.target.value))} 
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Base Fare ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newBaseFare} 
                  onChange={e => setNewBaseFare(parseFloat(e.target.value))} 
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Per Km ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newPerKm} 
                  onChange={e => setNewPerKm(parseFloat(e.target.value))} 
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Per Min ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newPerMin} 
                  onChange={e => setNewPerMin(parseFloat(e.target.value))} 
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Min Fare ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newMinFare} 
                  onChange={e => setNewMinFare(parseFloat(e.target.value))} 
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-855 outline-none focus:border-slate-400 dark:border-slate-850 dark:bg-[#070e1c] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-850">
              <button 
                type="button" 
                onClick={() => setIsAddOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-850 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="rounded-xl bg-slate-900 text-white font-bold px-4 py-2 text-xs hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
              >
                Create Tier
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
