'use client';

import { useState, useEffect } from 'react';
import { Navigation, MapPin, DollarSign, Star, CheckCircle2, Plus, Users } from 'lucide-react';
import { api } from '@/lib/axios';
import { useUIStore } from '@/store/ui';
import { DialogHeader, DialogTitle } from '../ui/dialog';

export function AddSharedRouteModal({
  data,
}: {
  data: {
    onSuccess?: () => void;
    closeModal: () => void;
  };
}) {
  const { onSuccess, closeModal } = data;
  const addToast = useUIStore((state) => state.addToast);

  const [terminals, setTerminals] = useState<{ id: string; name: string }[]>([]);
  const [routeName, setRouteName] = useState('');
  const [originTerminalId, setOriginTerminalId] = useState('');
  const [destTerminalId, setDestTerminalId] = useState('');
  const [distanceKm, setDistanceKm] = useState(150);
  const [fixedFare, setFixedFare] = useState(12.0);
  const [vipCharge, setVipCharge] = useState(3.5);
  const [maxSeats, setMaxSeats] = useState(6);

  useEffect(() => {
    const fetchTerminals = async () => {
      try {
        const termRes = await api.get('/api/terminals');
        setTerminals(termRes.data);
      } catch (e) {
        console.error('Failed to load terminals:', e);
      }
    };
    fetchTerminals();
  }, []);

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeName.trim() || !originTerminalId || !destTerminalId) {
      addToast({
        title: 'Validation Error',
        message: 'Please complete all required fields.',
        type: 'error',
      });
      return;
    }

    try {
      await api.post('/api/bookings/shared/routes', {
        name: routeName,
        distanceKm: Number(distanceKm),
        fixedFare: Number(fixedFare),
        vipCharge: Number(vipCharge),
        maxSeats: Number(maxSeats),
        waypoints: [
          { terminalId: originTerminalId, stopOrder: 1 },
          { terminalId: destTerminalId, stopOrder: 2 },
        ],
      });
      
      addToast({
        title: '✅ Route Created',
        message: `Successfully created shared route "${routeName}" with origin and destination waypoints.`,
        type: 'success',
      });
      
      if (onSuccess) onSuccess();
      closeModal();
    } catch (err) {
      console.error('Failed to create route:', err);
      addToast({
        title: 'Error',
        message: 'Could not create new shared route. Please verify parameters.',
        type: 'error',
      });
    }
  };

  return (
    <div className="overflow-hidden">
      {/* Modal Header */}
      <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-[#050b18] dark:via-[#0a1428] dark:to-[#050b18] px-10 py-10 border-b border-white/10 -mx-6 -mt-6 mb-8">
        <div className="flex items-start gap-6">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-emerald-500/20 border border-emerald-500/30 shadow-2xl">
            <Navigation className="h-10 w-10 text-emerald-400" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.25em] text-emerald-400/80 mb-2">Shared Ride Config</p>
            <DialogTitle className="text-3xl font-black text-white leading-tight">Add New Shared Route</DialogTitle>
            <p className="text-sm text-slate-400 mt-2 font-medium">Define a fixed transit corridor with fare structure and terminal waypoints.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleAddRoute}>
        <div className="space-y-8 px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Column: Core Info */}
            <div className="space-y-8">
              {/* Route Name */}
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Route Name <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Phnom Penh – Siem Reap Express"
                  value={routeName}
                  onChange={e => setRouteName(e.target.value)}
                  required
                  className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-5 py-4 text-lg font-bold text-slate-800 placeholder-slate-400 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-400/20 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder-slate-600 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
                />
              </div>

              {/* Terminals */}
              <div className="space-y-4">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-4">Waypoints <span className="text-rose-400">*</span></p>
                <div className="space-y-5 rounded-3xl border-2 border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-6">
                  <div className="space-y-2.5">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-500" /> Origin Terminal
                    </label>
                    <select
                      value={originTerminalId}
                      onChange={e => setOriginTerminalId(e.target.value)}
                      required
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-5 py-3.5 text-base font-semibold text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-emerald-500"
                    >
                      <option value="">Select origin...</option>
                      {terminals.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="flex justify-center -my-2 relative z-10">
                    <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center border-4 border-white dark:border-[#050b18]">
                      <Navigation className="h-3 w-3 text-slate-400 dark:text-slate-500 rotate-180" />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-sky-500" /> Destination Terminal
                    </label>
                    <select
                      value={destTerminalId}
                      onChange={e => setDestTerminalId(e.target.value)}
                      required
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-5 py-3.5 text-base font-semibold text-slate-800 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-400/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-sky-500"
                    >
                      <option value="">Select destination...</option>
                      {terminals.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Metrics */}
            <div className="space-y-6">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mb-4">Route Metrics</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <Navigation className="h-4 w-4 text-blue-500" /> Distance (km)
                  </label>
                  <input
                    type="number" min={1} value={distanceKm}
                    onChange={e => setDistanceKm(parseInt(e.target.value))}
                    required
                    className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-5 py-4 text-xl font-black text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-400/20 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:bg-slate-900"
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <Users className="h-4 w-4 text-amber-500" /> Seat Capacity
                  </label>
                  <input
                    type="number" min={1} max={20} value={maxSeats}
                    onChange={e => setMaxSeats(parseInt(e.target.value))}
                    required
                    className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-5 py-4 text-xl font-black text-slate-800 outline-none transition focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-400/20 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-amber-500 dark:focus:bg-slate-900"
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-emerald-500" /> Fare ($)
                  </label>
                  <input
                    type="number" min={0} step="0.01" value={fixedFare}
                    onChange={e => setFixedFare(parseFloat(e.target.value))}
                    required
                    className="w-full rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 px-5 py-4 text-xl font-black text-emerald-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-400/20 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400 dark:focus:border-emerald-500 dark:focus:bg-emerald-900/40"
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <Star className="h-4 w-4 text-violet-500" /> VIP (+$)
                  </label>
                  <input
                    type="number" min={0} step="0.01" value={vipCharge}
                    onChange={e => setVipCharge(parseFloat(e.target.value))}
                    required
                    className="w-full rounded-2xl border-2 border-violet-200 bg-violet-50/50 px-5 py-4 text-xl font-black text-violet-700 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-400/20 dark:border-violet-900/30 dark:bg-violet-950/20 dark:text-violet-400 dark:focus:border-violet-500 dark:focus:bg-violet-900/40"
                  />
                </div>
              </div>

              {/* Preview pill */}
              {routeName && originTerminalId && destTerminalId && (
                <div className="mt-8 flex items-start gap-4 rounded-3xl border-2 border-emerald-500/30 bg-emerald-500/10 dark:bg-emerald-500/10 p-6 shadow-xl shadow-emerald-500/5">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 shrink-0 mt-1" />
                  <div>
                    <h4 className="text-lg font-black text-emerald-700 dark:text-emerald-400 tracking-tight">Ready to Create</h4>
                    <p className="text-sm font-semibold text-emerald-700/80 dark:text-emerald-400/80 mt-1 leading-relaxed">
                      Route <span className="font-black text-emerald-900 dark:text-emerald-200">"{routeName}"</span> — {distanceKm} km · Fare <span className="font-black text-emerald-900 dark:text-emerald-200">${fixedFare.toFixed(2)}</span> + VIP <span className="font-black text-emerald-900 dark:text-emerald-200">${vipCharge.toFixed(2)}</span> · {maxSeats} seats
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-between gap-5 border-t-2 border-slate-100 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#060c1a]/80 px-10 py-7 -mx-6 -mb-6 mt-10 backdrop-blur-xl">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400"><span className="text-rose-400 font-black text-lg mr-1">*</span> Required fields</p>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-8 py-3.5 text-base font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all focus:ring-4 focus:ring-slate-200 dark:focus:ring-slate-700 outline-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black px-8 py-3.5 text-base shadow-xl shadow-emerald-500/30 transition-all flex items-center gap-2.5 focus:ring-4 focus:ring-emerald-500/30 outline-none"
            >
              <Plus className="h-5 w-5" />
              Create Route
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
