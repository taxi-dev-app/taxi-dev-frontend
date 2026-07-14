'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ScrollText, Plus, MapPin, Clock, Navigation, Trash2, Edit, CheckCircle, Compass, Milestone, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { getRoutes, saveRoutes, Route } from '../../terminals/mock-db';

export default function SharedRoutesPage() {
  const router = useRouter();
  const addToast = useUIStore((state) => state.addToast);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [activeTab, setActiveTab] = useState<'table' | 'visual'>('table');
  const [selectedVisualRouteId, setSelectedVisualRouteId] = useState<string>('R-101');

  useEffect(() => {
    const fetched = getRoutes();
    setRoutes(fetched);
    if (fetched.length > 0) {
      setSelectedVisualRouteId(fetched[0].id);
    }
  }, []);

  const selectedRoute = routes.find(r => r.id === selectedVisualRouteId) || routes[0];

  const handleToggleStatus = (id: string) => {
    const updated = routes.map(r => {
      if (r.id === id) {
        const nextStatus = (r.status === 'Active' ? 'Inactive' : 'Active') as 'Active' | 'Inactive';
        addToast({ title: 'Route Status Updated', message: `Route is now ${nextStatus}`, type: 'success' });
        return { ...r, status: nextStatus };
      }
      return r;
    });
    setRoutes(updated);
    saveRoutes(updated);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Shared Ride Config</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Transit Route List</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Configure fixed pricing, distances, and run times for key transit corridors.</p>
          <EcosystemSupport
            passenger="Search & Estimate Fares (defines the geographic route options passengers search for in their booking layout)."
            driver="Navigation Pathing (defines the inter-city highway corridors and routes drivers travel during active schedule runs)."
          />
        </div>
        <Button 
          onClick={() => {
            addToast({ title: 'Navigating to Dashboard', message: 'Redirecting to central Network & Route configuration panel.', type: 'info' });
            router.push('/admin/terminals');
          }}
          variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Manage Routes
        </Button>
      </div>

      {/* Stats row */}
      {routes.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Route Lines" value={routes.length.toString()} trend="Lines" icon={ScrollText} gradient="blue" sub="Active corridors" />
          <StatCard label="Avg. Fixed Fare" value={`$${(routes.reduce((s, r) => s + r.fixedFare, 0) / routes.length).toFixed(2)}`} trend="Fixed" icon={ScrollText} gradient="green" sub="Per standard seat" />
          <StatCard label="Total Active Vans" value={routes.reduce((s, r) => s + r.activeVans, 0).toString()} trend="In Service" icon={Navigation} gradient="purple" sub="Across network" />
          <StatCard label="Highest VIP Surcharge" value={`$${Math.max(...routes.map(r => r.vipCharge)).toFixed(2)}`} trend="Premium" icon={ScrollText} gradient="orange" sub="Extra charge per VIP seat" />
        </div>
      )}

      {/* Navigation sub-tabs */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800 pb-3 mt-4">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('table')}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
              activeTab === 'table'
                ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-400',
            )}
          >
            Route Settings Table
          </button>
          <button
            onClick={() => setActiveTab('visual')}
            className={cn(
              'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
              activeTab === 'visual'
                ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-400',
            )}
          >
            Checkpoint Waypoint Visualizer
          </button>
        </div>
      </div>

      {/* TAB CONTENT 1: TABLE */}
      {activeTab === 'table' && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in" padding="none">
          <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Transit Corridors</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Route ID</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Transit Path</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Distance</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Est. Time</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Fixed Fare</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">VIP Upgrade</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Fleet Count</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                  <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {routes.map(r => (
                  <tr key={r.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                    <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{r.id}</td>
                    <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-emerald-500" />
                        <span>{r.from}</span>
                        <span className="text-slate-400">➔</span>
                        <span>{r.to}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold">{r.distanceKm} km</td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {r.durationHours} hrs
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">${r.fixedFare.toFixed(2)}</td>
                    <td className="px-5 py-3 text-xs font-bold text-violet-500">+${r.vipCharge.toFixed(2)}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-300">{r.activeVans} Vans active</td>
                    <td className="px-5 py-3 text-xs">
                      <button 
                        onClick={() => handleToggleStatus(r.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border transition-all",
                          r.status === 'Active' 
                            ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" 
                            : "bg-rose-500/10 border-rose-500/35 text-rose-500"
                        )}
                      >
                        {r.status === 'Active' ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon-xs" onClick={() => {
                          addToast({ title: 'Redirecting', message: 'Opening central configuration panel.', type: 'info' });
                          router.push('/admin/terminals');
                        }}>
                          <Edit className="h-3.5 w-3.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB CONTENT 2: ROUTE VISUALIZATION */}
      {activeTab === 'visual' && selectedRoute && (
        <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-emerald-500" /> Staging Waypoint Progression
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Select a highway corridor to inspect physical terminal staging coordinates.</p>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-slate-400">Selected:</span>
              <select 
                value={selectedVisualRouteId} 
                onChange={(e) => setSelectedVisualRouteId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-880 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200"
              >
                {routes.map(r => <option key={r.id} value={r.id}>{r.id} ({r.from} ➔ {r.to})</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-8 py-5">
            {/* Visual Highway Map Corridor */}
            <div className="relative">
              {/* Connector line */}
              <div className="absolute top-[18px] left-[20px] right-[20px] h-[3px] bg-gradient-to-r from-emerald-500 via-sky-400 to-emerald-500 dark:opacity-70" />
              
              {/* Waypoints Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 relative z-10">
                {selectedRoute.checkpoints.map((cp, idx) => (
                  <div key={cp.name} className="flex flex-col items-center text-center group">
                    <div className="h-10 w-10 rounded-full bg-white dark:bg-[#080f1d] border-2 border-emerald-500 dark:border-sky-400 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Milestone className="h-4 w-4 text-emerald-500" />
                    </div>
                    
                    <div className="mt-3">
                      <span className="text-[9px] font-black uppercase text-emerald-500 block">{cp.timeOffset}</span>
                      <h4 className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight mt-0.5">{cp.name}</h4>
                      <span className="text-[9px] font-mono text-slate-500 mt-1 block">{cp.distanceOffset} km from origin</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* General summary panel */}
            <div className="mt-8 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Info className="h-5 w-5 text-emerald-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">Corridor Highway Specifications</h4>
                  <p className="text-[10px] text-slate-500">Total Distance: <strong>{selectedRoute.distanceKm} km</strong> &middot; Estimated Travel Duration: <strong>{selectedRoute.durationHours} hours</strong></p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-[10px] font-semibold text-slate-500">
                <span>Base Fare Per Seat: <strong className="text-slate-900 dark:text-white">${selectedRoute.fixedFare.toFixed(2)}</strong></span>
                <span>VIP Premium: <strong className="text-violet-500">+${selectedRoute.vipCharge.toFixed(2)}</strong></span>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
