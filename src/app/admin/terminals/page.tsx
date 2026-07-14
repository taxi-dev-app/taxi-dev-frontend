'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MapPin, Plus, Edit, Trash2, Search, X, Eye,
  Map, BarChart3, Building2, Navigation, CheckCircle, AlertCircle,
  Wifi, WifiOff, TrendingUp, Route as RouteIcon, Clock, Users,
  ArrowUp, ArrowDown, Shield, ShieldOff, Layers, Globe, Mail, Phone,
  ChevronRight, Landmark, SlidersHorizontal
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { EcosystemSupport } from '@/components/ecosystem-support';
import {
  getProvinces, saveProvinces, Province,
  getTerminals, Terminal,
  getRoutes, Route, Waypoint,
  getCashiers, Cashier
} from './mock-db';
import { api } from '@/lib/axios';


type MainTab = 'terminals' | 'provinces' | 'routes' | 'cashiers' | 'map' | 'coverage';

// ─── Cambodia SVG Mini Map ────────────────────────────────────────────────────
const TERMINAL_MAP_POSITIONS: Record<string, { x: number; y: number }> = {
  'T-001': { x: 310, y: 270 }, // Phnom Penh
  'T-002': { x: 200, y: 100 }, // Siem Reap
  'T-003': { x: 230, y: 355 }, // Sihanoukville
  'T-004': { x: 100, y: 130 }, // Battambang
  'T-005': { x: 290, y: 345 }, // Kampot
};

// Fallback dynamic positions for newly created terminals using simple projection
function getMapPos(terminal: Terminal): { x: number; y: number } {
  if (TERMINAL_MAP_POSITIONS[terminal.id]) {
    return TERMINAL_MAP_POSITIONS[terminal.id];
  }
  // Cambodia bounding box projection
  // Lat: 10.4 - 14.7 (4.3 degree range) -> mapped to y: 390 to 20
  // Lng: 102.3 - 107.7 (5.4 degree range) -> mapped to x: 40 to 460
  const lat = Math.max(10.4, Math.min(14.7, terminal.latitude));
  const lng = Math.max(102.3, Math.min(107.7, terminal.longitude));
  const x = 40 + ((lng - 102.3) / 5.4) * 420;
  const y = 390 - ((lat - 10.4) / 4.3) * 370;
  return { x, y };
}

function TerminalMapView({ terminals }: { terminals: Terminal[] }) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
      <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cambodia Terminal Network</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">Geographical distribution of all RTN dispatch hubs across Cambodia</p>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-bold">
          <span className="flex items-center gap-1.5 text-emerald-500"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Active</span>
          <span className="flex items-center gap-1.5 text-rose-450"><span className="h-2.5 w-2.5 rounded-full bg-rose-400" />Inactive</span>
        </div>
      </div>

      <div className="p-6">
        <div className="relative w-full bg-slate-50 dark:bg-[#040912] rounded-2xl border border-slate-200/50 dark:border-slate-800/60 overflow-hidden" style={{ paddingTop: '56%' }}>
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 500 400"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="mapgrid" width="25" height="25" patternUnits="userSpaceOnUse">
                <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#94a3b8" strokeWidth="0.3" opacity="0.3" />
              </pattern>
              <radialGradient id="glow-green" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glow-red" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="500" height="400" fill="url(#mapgrid)" />

            {/* Cambodia outline (simplified polygon) */}
            <polygon
              points="70,60 120,30 200,20 280,15 360,35 430,70 460,120 470,180 450,240 420,300 380,370 330,390 260,395 180,380 110,340 60,280 40,210 50,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="4,3"
              opacity="0.4"
            />

            {/* Tonle Sap Lake */}
            <ellipse cx="230" cy="170" rx="60" ry="35" fill="#1e3a5f" opacity="0.15" stroke="#3b82f6" strokeWidth="0.8" strokeDasharray="3,2" />
            <text x="230" y="175" textAnchor="middle" fill="#64748b" fontSize="7" opacity="0.6">Tonle Sap</text>

            {/* Mekong River */}
            <path d="M 390,10 Q 380,100 360,180 Q 340,240 320,300 Q 305,340 300,380" fill="none" stroke="#3b82f6" strokeWidth="2" opacity="0.2" />

            {/* Route connections */}
            {terminals.filter(t => t.status === 'Active').map(t => {
              const pos = getMapPos(t);
              return terminals.filter(t2 => t2.status === 'Active' && t2.id !== t.id && t2.id > t.id).map(t2 => {
                const pos2 = getMapPos(t2);
                return (
                  <line
                    key={`${t.id}-${t2.id}`}
                    x1={pos.x} y1={pos.y}
                    x2={pos2.x} y2={pos2.y}
                    stroke="#10b981"
                    strokeWidth="1"
                    strokeDasharray="4,3"
                    opacity="0.25"
                  />
                );
              });
            })}

            {/* Terminal pins */}
            {terminals.map(t => {
              const pos = getMapPos(t);
              const isActive = t.status === 'Active';
              const isHovered = hovered === t.id;
              return (
                <g
                  key={t.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onMouseEnter={() => setHovered(t.id)}
                  onMouseLeave={() => setHovered(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {isActive ? (
                    <circle r={isHovered ? 18 : 14} fill={`url(#glow-green)`} opacity={isHovered ? 0.9 : 0.6} />
                  ) : (
                    <circle r={isHovered ? 16 : 12} fill={`url(#glow-red)`} opacity={isHovered ? 0.8 : 0.4} />
                  )}

                  {isActive && (
                    <circle r="10" fill="none" stroke="#10b981" strokeWidth="1.5" opacity="0.4">
                      <animate attributeName="r" from="8" to="16" dur="2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" from="0.5" to="0" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}

                  <circle
                    r="7"
                    fill={isActive ? '#76e026' : '#f43f5e'}
                    stroke="white"
                    strokeWidth="2"
                    filter={isHovered ? 'drop-shadow(0 0 6px rgba(118,224,38,0.8))' : 'none'}
                  />

                  <text
                    y="20"
                    textAnchor="middle"
                    fill={isActive ? '#76e026' : '#f43f5e'}
                    fontSize="7.5"
                    fontWeight="bold"
                    opacity={isHovered ? 1 : 0.85}
                  >
                    {t.province.split(' ')[0]}
                  </text>

                  {isHovered && (
                    <g transform="translate(12, -40)">
                      <rect x="0" y="0" width="130" height="40" rx="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
                      <text x="8" y="14" fill="white" fontSize="8" fontWeight="bold">{t.name}</text>
                      <text x="8" y="25" fill="#94a3b8" fontSize="7">{t.address.substring(0, 28)}…</text>
                      <text x="8" y="35" fill={isActive ? '#76e026' : '#f43f5e'} fontSize="7" fontWeight="bold">
                        {isActive ? `✓ Active · ${t.activeRoutes} routes` : '✗ Inactive'}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Legend */}
            <g transform="translate(12, 355)">
              <rect x="0" y="0" width="140" height="38" rx="6" fill="#0f172a" fillOpacity="0.7" stroke="#334155" strokeWidth="0.8" />
              <text x="8" y="13" fill="#94a3b8" fontSize="7" fontWeight="bold">RTN TERMINAL NETWORK</text>
              <circle cx="12" cy="23" r="4" fill="#10b981" />
              <text x="20" y="26" fill="#94a3b8" fontSize="6.5">Active Hub</text>
              <circle cx="62" cy="23" r="4" fill="#f43f5e" />
              <text x="70" y="26" fill="#94a3b8" fontSize="6.5">Inactive</text>
              <line x1="8" y1="33" x2="30" y2="33" stroke="#10b981" strokeWidth="1" strokeDasharray="3,2" opacity="0.5" />
              <text x="35" y="36" fill="#94a3b8" fontSize="6.5">Route Link</text>
            </g>
          </svg>
        </div>

        {/* Terminal card summary row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5">
          {terminals.map(t => (
            <div key={t.id}
              className={cn("rounded-xl border p-3 space-y-1.5 transition-all cursor-default",
                t.status === 'Active'
                  ? "border-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/10"
                  : "border-rose-500/15 bg-rose-50/20 dark:bg-rose-950/10"
              )}>
              <div className="flex items-center gap-1.5">
                <div className={cn("h-2 w-2 rounded-full", t.status === 'Active' ? "bg-emerald-500 animate-pulse" : "bg-rose-400")} />
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">{t.id}</span>
              </div>
              <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight">{t.name}</p>
              <p className="text-[9px] text-slate-400">{t.province}</p>
              <div className="flex items-center gap-2 text-[9px] font-semibold text-slate-500">
                <span className="flex items-center gap-0.5"><RouteIcon className="h-2.5 w-2.5" />{t.activeRoutes}</span>
                <span className="flex items-center gap-0.5"><Users className="h-2.5 w-2.5" />{t.dailyPassengers}/day</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ─── Coverage Tab ─────────────────────────────────────────────────────────────
function CoverageTab({ terminals, routes }: { terminals: Terminal[]; routes: Route[] }) {
  const totalPassengers = terminals.reduce((s, t) => s + t.dailyPassengers, 0);
  const totalRoutes = routes.filter(r => r.status === 'Active').length;

  const PROVINCE_STATS = [
    { province: 'Phnom Penh', coverage: 95, routes: 4, terminals: 1, icon: '🏙️' },
    { province: 'Siem Reap', coverage: 72, routes: 2, terminals: 1, icon: '🏛️' },
    { province: 'Preah Sihanouk', coverage: 58, routes: 1, terminals: 1, icon: '🌊' },
    { province: 'Battambang', coverage: 20, routes: 0, terminals: 1, icon: '🌾' },
    { province: 'Kampot', coverage: 45, routes: 1, terminals: 1, icon: '🌿' },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Network Coverage" value="5 Provinces" trend="+1 pending" icon={MapPin} gradient="blue" sub="Cambodia RTN hubs" />
        <StatCard label="Active Routes" value={totalRoutes.toString()} trend="Operational" icon={RouteIcon} gradient="green" sub="Inter-city corridors" />
        <StatCard label="Daily Passengers" value={totalPassengers.toLocaleString()} trend="+8.3%" icon={Users} gradient="purple" sub="Across all terminals" />
        <StatCard label="Avg. Utilization" value="63.5%" trend="Target: 80%" icon={TrendingUp} gradient="orange" sub="Fleet occupancy rate" />
      </div>

      {/* Province Coverage */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Province Coverage Breakdown</h2>
          <p className="text-[10px] text-slate-400 mt-0.5">Coverage percentage reflects terminal density, route frequency, and passenger volume per province</p>
        </div>
        <div className="p-5 space-y-4">
          {PROVINCE_STATS.map((p) => (
            <div key={p.province} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-base leading-none">{p.icon}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{p.province}</span>
                  <span className={cn("text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full",
                    p.coverage >= 70 ? "bg-emerald-500/10 text-emerald-500" :
                    p.coverage >= 40 ? "bg-amber-500/10 text-amber-400" :
                    "bg-rose-500/10 text-rose-400"
                  )}>
                    {p.routes > 0 ? `${p.routes} routes` : 'Suspended'}
                  </span>
                </div>
                <span className={cn("font-black tabular-nums",
                  p.coverage >= 70 ? "text-emerald-500" :
                  p.coverage >= 40 ? "text-amber-400" :
                  "text-rose-400"
                )}>{p.coverage}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-700",
                    p.coverage >= 70 ? "bg-gradient-to-r from-emerald-500 to-emerald-500" :
                    p.coverage >= 40 ? "bg-gradient-to-r from-amber-400 to-orange-400" :
                    "bg-gradient-to-r from-rose-400 to-rose-500"
                  )}
                  style={{ width: `${p.coverage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function TerminalManagementPage() {
  const addToast = useUIStore((state) => state.addToast);

  // States loaded from central mock-db
  const [terminals, setTerminals] = useState<Terminal[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);

  const [activeTab, setActiveTab] = useState<MainTab>('terminals');

  const fetchTerminals = async () => {
    try {
      const res = await api.get('/api/terminals');
      setTerminals(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRoutes = async () => {
    try {
      const res = await api.get('/api/admin/routes').catch(() =>
        api.get('/api/bookings/shared/routes').catch(() => ({ data: [] }))
      );
      const data = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : []);
      const formatted = data.map((r: any) => {
        const sortedWp = [...(r.waypoints || [])].sort((a: any, b: any) => a.stopOrder - b.stopOrder);
        const fromName = sortedWp[0]?.name || r.from || 'N/A';
        const toName = sortedWp[sortedWp.length - 1]?.name || r.to || 'N/A';
        return {
          id: r.id,
          from: fromName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          to: toName.replace(' Central Terminal', '').replace(' Hub Terminal', '').replace(' Hub', ''),
          distanceKm: Number(r.distanceKm ?? 150),
          durationHours: Math.round(Number(r.distanceKm ?? 150) / 60 * 10) / 10,
          fixedFare: Number(r.fixedFare ?? 12.00),
          vipCharge: Number(r.vipCharge ?? 3.50),
          activeVans: r.sharedTrips?.filter((t: any) => t.status === 'active').length || 0,
          status: r.isActive ? 'Active' : 'Inactive',
          checkpoints: r.waypoints || r.checkpoints || [],
        };
      });
      setRoutes(formatted.length > 0 ? formatted : getRoutes());
    } catch (e) {
      console.error(e);
      setRoutes(getRoutes());
    }
  };

  const fetchCashiers = async () => {
    try {
      const res = await api.get('/api/users?role=CASHIER');
      const allUsers = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : []);
      const mapped = allUsers.map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email || `${u.phone}@rtntaxi.com`,
        phone: u.phone,
        terminalId: u.terminalId || 'T-001',
        status: u.blocked ? 'Inactive' : 'Active',
      }));
      setCashiers(mapped.length > 0 ? mapped : getCashiers());
    } catch (e) {
      console.error(e);
      setCashiers(getCashiers());
    }
  };

  useEffect(() => {
    fetchTerminals();
    setProvinces(getProvinces());
    fetchRoutes();
    fetchCashiers();
  }, []);

  // ─── Search Queries ────────────────────────────────────────────────────────
  const [searchTerminal, setSearchTerminal] = useState('');
  const [searchProvince, setSearchProvince] = useState('');
  const [searchRoute, setSearchRoute] = useState('');
  const [searchCashier, setSearchCashier] = useState('');
  const [selectedCashierTerminal, setSelectedCashierTerminal] = useState('All');

  // ─── Terminal Form States ──────────────────────────────────────────────────
  const [isTermOpen, setIsTermOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState<Terminal | null>(null);
  const [termForm, setTermForm] = useState({
    name: '', province: 'Phnom Penh', address: '',
    latitude: '', longitude: '', manager: '', phone: '',
    openHours: '05:00 AM – 09:00 PM', capacity: '10'
  });

  // ─── Province Form States ──────────────────────────────────────────────────
  const [isProvOpen, setIsProvOpen] = useState(false);
  const [editingProv, setEditingProv] = useState<Province | null>(null);
  const [provForm, setProvForm] = useState({ name: '', regionCode: '' });

  // ─── Cashier Form States ───────────────────────────────────────────────────
  const [isCashierOpen, setIsCashierOpen] = useState(false);
  const [editingCashier, setEditingCashier] = useState<Cashier | null>(null);
  const [cashierForm, setCashierForm] = useState({ name: '', email: '', phone: '', terminalId: '' });

  // ─── Route Form States ─────────────────────────────────────────────────────
  const [isRouteOpen, setIsRouteOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [routeForm, setRouteForm] = useState({
    from: 'Phnom Penh', to: 'Siem Reap', distanceKm: '',
    durationHours: '', fixedFare: '', vipCharge: '',
    routeType: 'direct' // 'direct' or 'waypoint'
  });
  // Dynamic checkpoints/waypoints in form
  const [formWaypoints, setFormWaypoints] = useState<Waypoint[]>([]);

  // ─── Stats ─────────────────────────────────────────────────────────────────
  const activeCount = terminals.filter(t => t.status === 'Active').length;
  const inactiveCount = terminals.filter(t => t.status === 'Inactive').length;

  const tabs: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'terminals', label: 'Terminals', icon: <Building2 className="h-4 w-4" /> },
    { id: 'provinces', label: 'Provinces', icon: <Landmark className="h-4 w-4" /> },
    { id: 'routes', label: 'Routes & Waypoints', icon: <RouteIcon className="h-4 w-4" /> },
    { id: 'cashiers', label: 'Staff Assignment', icon: <Users className="h-4 w-4" /> },
    { id: 'map', label: 'Map View', icon: <Map className="h-4 w-4" /> },
    { id: 'coverage', label: 'Coverage', icon: <BarChart3 className="h-4 w-4" /> },
  ];

  // ─── Terminal Actions ──────────────────────────────────────────────────────
  const handleOpenAddTerm = () => {
    setEditingTerm(null);
    setTermForm({
      name: '', province: provinces[0]?.name || 'Phnom Penh', address: '',
      latitude: '11.5712', longitude: '104.9215', manager: '', phone: '',
      openHours: '05:00 AM – 09:00 PM', capacity: '10'
    });
    setIsTermOpen(true);
  };

  const handleOpenEditTerm = (t: Terminal) => {
    setEditingTerm(t);
    setTermForm({
      name: t.name, province: t.province, address: t.address,
      latitude: t.latitude.toString(), longitude: t.longitude.toString(),
      manager: t.manager, phone: t.phone, openHours: t.openHours,
      capacity: t.capacity.toString()
    });
    setIsTermOpen(true);
  };

  const handleSaveTerminal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termForm.name || !termForm.address || !termForm.latitude || !termForm.longitude) {
      addToast({ title: 'Validation Failed', message: 'Please fill in all terminal fields.', type: 'warning' });
      return;
    }

    try {
      const payload = {
        name: termForm.name,
        province: termForm.province,
        address: termForm.address,
        latitude: parseFloat(termForm.latitude) || 0,
        longitude: parseFloat(termForm.longitude) || 0,
        manager: termForm.manager,
        phone: termForm.phone,
        openHours: termForm.openHours,
        capacity: parseInt(termForm.capacity) || 0
      };

      if (editingTerm) {
        await api.put(`/api/terminals/${editingTerm.id}`, payload);
        addToast({ title: 'Terminal Updated', message: `${termForm.name} parameters have been updated.`, type: 'success' });
      } else {
        const id = `T-00${terminals.length + 1}`;
        await api.post('/api/terminals', { id, ...payload, status: 'Active' });
        addToast({ title: 'Terminal Created', message: `${termForm.name} has been added to dispatch network.`, type: 'success' });
      }
      fetchTerminals();
      setIsTermOpen(false);
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Saving Terminal', message: err.response?.data?.message || 'Something went wrong', type: 'error' });
    }
  };

  const toggleTermStatus = async (id: string) => {
    const t = terminals.find(x => x.id === id);
    if (!t) return;
    const nextStatus = t.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.put(`/api/terminals/${id}`, { status: nextStatus });
      addToast({ title: nextStatus === 'Active' ? 'Terminal Activated' : 'Terminal Disabled', message: `${t.name} is now ${nextStatus}.`, type: 'success' });
      fetchTerminals();
    } catch (err) {
      console.error(err);
      addToast({ title: 'Error', message: 'Failed to toggle status', type: 'error' });
    }
  };

  const deleteTerminal = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete terminal ${name}?`)) {
      try {
        await api.delete(`/api/terminals/${id}`);
        addToast({ title: 'Terminal Deleted', message: `${name} has been removed.`, type: 'info' });
        fetchTerminals();
      } catch (err) {
        console.error(err);
        addToast({ title: 'Error', message: 'Failed to delete terminal', type: 'error' });
      }
    }
  };

  // ─── Province Actions ──────────────────────────────────────────────────────
  const handleOpenAddProv = () => {
    setEditingProv(null);
    setProvForm({ name: '', regionCode: '' });
    setIsProvOpen(true);
  };

  const handleOpenEditProv = (p: Province) => {
    setEditingProv(p);
    setProvForm({ name: p.name, regionCode: p.regionCode });
    setIsProvOpen(true);
  };

  const handleSaveProvince = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provForm.name || !provForm.regionCode) {
      addToast({ title: 'Required Fields', message: 'Name and Code are required.', type: 'warning' });
      return;
    }

    let updatedList: Province[] = [];
    if (editingProv) {
      updatedList = provinces.map(p => p.id === editingProv.id ? {
        ...p,
        name: provForm.name,
        regionCode: provForm.regionCode.toUpperCase()
      } : p);
      addToast({ title: 'Province Updated', message: `Province details saved.`, type: 'success' });
    } else {
      const newProv: Province = {
        id: `P-00${provinces.length + 1}`,
        name: provForm.name,
        regionCode: provForm.regionCode.toUpperCase(),
        status: 'Active'
      };
      updatedList = [...provinces, newProv];
      addToast({ title: 'Province Created', message: `${provForm.name} has been added.`, type: 'success' });
    }

    setProvinces(updatedList);
    saveProvinces(updatedList);
    setIsProvOpen(false);
  };

  const toggleProvStatus = (id: string) => {
    const updated = provinces.map(p => {
      if (p.id === id) {
        const next = (p.status === 'Active' ? 'Inactive' : 'Active') as 'Active' | 'Inactive';
        addToast({ title: next === 'Active' ? 'Province Enabled' : 'Province Disabled', message: `${p.name} status is now ${next}.`, type: 'success' });
        return { ...p, status: next };
      }
      return p;
    });
    setProvinces(updated);
    saveProvinces(updated);
  };

  // ─── Cashier Actions ───────────────────────────────────────────────────────
  const handleOpenAddCashier = () => {
    setEditingCashier(null);
    setCashierForm({ name: '', email: '', phone: '', terminalId: terminals[0]?.id || '' });
    setIsCashierOpen(true);
  };

  const handleOpenEditCashier = (c: Cashier) => {
    setEditingCashier(c);
    setCashierForm({ name: c.name, email: c.email, phone: c.phone, terminalId: c.terminalId });
    setIsCashierOpen(true);
  };

  const handleSaveCashier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashierForm.name || !cashierForm.email || !cashierForm.phone) {
      addToast({ title: 'Required Fields', message: 'Name, Email, and Phone are required.', type: 'warning' });
      return;
    }

    try {
      if (editingCashier) {
        await api.put(`/api/users/${editingCashier.id}`, {
          name: cashierForm.name,
          email: cashierForm.email,
          phone: cashierForm.phone,
          terminalId: cashierForm.terminalId
        });
        addToast({ title: 'Cashier Account Updated', message: `${cashierForm.name} has been updated.`, type: 'success' });
      } else {
        await api.post('/api/users', {
          name: cashierForm.name,
          email: cashierForm.email,
          phone: cashierForm.phone,
          role: 'CASHIER',
          terminalId: cashierForm.terminalId
        });
        addToast({ title: 'Cashier Account Created', message: `${cashierForm.name} is now registered.`, type: 'success' });
      }
      fetchCashiers();
      setIsCashierOpen(false);
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Saving Cashier', message: err.response?.data?.message || 'Could not save cashier', type: 'error' });
    }
  };

  const toggleCashierStatus = async (id: string) => {
    const c = cashiers.find(x => x.id === id);
    if (!c) return;
    const next = c.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.put(`/api/users/${id}`, { blocked: next === 'Inactive' });
      addToast({ title: next === 'Active' ? 'Access Restored' : 'Access Suspended', message: `Cashier account is now ${next.toLowerCase()}.`, type: 'success' });
      fetchCashiers();
    } catch (err) {
      console.error(err);
      addToast({ title: 'Error', message: 'Failed to update access status', type: 'error' });
    }
  };

  // ─── Route & Waypoint Actions ──────────────────────────────────────────────
  const handleOpenAddRoute = () => {
    setEditingRoute(null);
    setRouteForm({
      from: provinces[0]?.name || 'Phnom Penh',
      to: provinces[1]?.name || 'Siem Reap',
      distanceKm: '', durationHours: '', fixedFare: '', vipCharge: '',
      routeType: 'direct'
    });
    setFormWaypoints([]);
    setIsRouteOpen(true);
  };

  const handleOpenEditRoute = (r: Route) => {
    setEditingRoute(r);
    setRouteForm({
      from: r.from,
      to: r.to,
      distanceKm: r.distanceKm.toString(),
      durationHours: r.durationHours.toString(),
      fixedFare: r.fixedFare.toString(),
      vipCharge: r.vipCharge.toString(),
      routeType: r.checkpoints.length > 2 ? 'waypoint' : 'direct'
    });
    setFormWaypoints(r.checkpoints);
    setIsRouteOpen(true);
  };

  const handleAddWaypointField = () => {
    const newWp: Waypoint = {
      name: '',
      distanceOffset: 0,
      timeOffset: '1:00h'
    };
    setFormWaypoints([...formWaypoints, newWp]);
  };

  const handleRemoveWaypointField = (idx: number) => {
    setFormWaypoints(formWaypoints.filter((_, i) => i !== idx));
  };

  const updateWaypointVal = (idx: number, key: keyof Waypoint, value: any) => {
    const updated = formWaypoints.map((w, i) => {
      if (i === idx) {
        return { ...w, [key]: value };
      }
      return w;
    });
    setFormWaypoints(updated);
  };

  // Reorder waypoints (Configure Route Sequence)
  const moveWaypoint = (idx: number, direction: 'up' | 'down') => {
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === formWaypoints.length - 1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const reordered = [...formWaypoints];
    const temp = reordered[idx];
    reordered[idx] = reordered[targetIdx];
    reordered[targetIdx] = temp;
    setFormWaypoints(reordered);
  };

  const handleSaveRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeForm.distanceKm || !routeForm.durationHours || !routeForm.fixedFare) {
      addToast({ title: 'Validation Error', message: 'Please enter distance, duration, and fixed fare.', type: 'warning' });
      return;
    }

    try {
      const routeName = `${routeForm.from} - ${routeForm.to}`;
      const distance = parseInt(routeForm.distanceKm) || 0;
      if (editingRoute) {
        await api.put(`/api/admin/routes/${editingRoute.id}`, { name: routeName, distanceKm: distance });
        addToast({ title: 'Route Updated', message: `Route parameters successfully synchronized.`, type: 'success' });
      } else {
        await api.post('/api/admin/routes', { name: routeName, distanceKm: distance });
        addToast({ title: 'Route Sequence Created', message: `${routeForm.from} ➔ ${routeForm.to} route setup completed.`, type: 'success' });
      }
      fetchRoutes();
      setIsRouteOpen(false);
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Saving Route', message: err.response?.data?.message || 'Could not save route config.', type: 'error' });
    }
  };

  const toggleRouteStatus = async (id: string) => {
    const r = routes.find(x => x.id === id);
    if (!r) return;
    const nextActiveState = r.status !== 'Active';
    try {
      await api.put(`/api/admin/routes/${id}`, { isActive: nextActiveState });
      addToast({ title: nextActiveState ? 'Route Activated' : 'Route Deactivated', message: `${r.from} ➔ ${r.to} corridor status updated.`, type: 'success' });
      fetchRoutes();
    } catch (err) {
      console.error(err);
      addToast({ title: 'Error', message: 'Failed to update route status tag', type: 'error' });
    }
  };

  // ─── Filtered Lists ────────────────────────────────────────────────────────
  const filteredTerminals = terminals.filter(t =>
    t.name.toLowerCase().includes(searchTerminal.toLowerCase()) ||
    t.province.toLowerCase().includes(searchTerminal.toLowerCase()) ||
    t.address.toLowerCase().includes(searchTerminal.toLowerCase())
  );

  const filteredProvinces = provinces.filter(p =>
    p.name.toLowerCase().includes(searchProvince.toLowerCase()) ||
    p.regionCode.toLowerCase().includes(searchProvince.toLowerCase())
  );

  const filteredRoutes = routes.filter(r =>
    r.from.toLowerCase().includes(searchRoute.toLowerCase()) ||
    r.to.toLowerCase().includes(searchRoute.toLowerCase()) ||
    r.id.toLowerCase().includes(searchRoute.toLowerCase())
  );

  const filteredCashiers = cashiers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchCashier.toLowerCase()) ||
      c.email.toLowerCase().includes(searchCashier.toLowerCase()) ||
      c.phone.toLowerCase().includes(searchCashier.toLowerCase());
    
    const matchesTerminal = selectedCashierTerminal === 'All' || c.terminalId === selectedCashierTerminal;
    return matchesSearch && matchesTerminal;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Fleet Operations</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">Network & Terminal Panel</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Configure regional dispatch hubs, provinces, cashier staff, waypoints, and shared routes.</p>
          <EcosystemSupport
            passenger="Booking Point Selection (defines physical terminal hubs where passengers select boarding and dropoff stations)."
            driver="Terminal Dispatch Hub (defines the staging terminals where drivers check active schedules and coordinate inter-city runs)."
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Terminals" value={terminals.length.toString()} trend="Hubs" icon={MapPin} gradient="blue" sub="Cambodia network" />
        <StatCard label="Active Provinces" value={provinces.filter(p => p.status === 'Active').length.toString()} trend="Covered" icon={Globe} gradient="green" sub="Dispatch regions" />
        <StatCard label="Configured Routes" value={routes.length.toString()} trend="Transit paths" icon={RouteIcon} gradient="purple" sub="Corridor links" />
        <StatCard label="Cashier Operators" value={cashiers.length.toString()} trend="Online desk" icon={Users} gradient="orange" sub="Assigned to hubs" />
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1 overflow-x-auto scrollbar-none">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap',
                activeTab === tab.id
                  ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300',
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content ── Terminals */}
      {activeTab === 'terminals' && (
        <div className="space-y-5 animate-fade-in">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Terminal Dispatch Hubs</h2>
              <div className="flex items-center gap-2">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, province..."
                    value={searchTerminal}
                    onChange={e => setSearchTerminal(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-750 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>
                <Button
                  onClick={handleOpenAddTerm}
                  variant="default" className="font-bold rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Hub
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    {['Hub ID', 'Name', 'Province', 'GPS Coordinates', 'Desk Manager', 'Phone', 'Desk Hours', 'Status', 'Actions'].map((h, i) => (
                      <th key={h} className={cn("px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400", i === 8 && 'text-right')}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTerminals.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-8 text-center text-xs text-slate-400 italic">No terminals found.</td>
                    </tr>
                  ) : filteredTerminals.map(t => (
                    <tr key={t.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                      <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{t.id}</td>
                      <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <div className="flex items-center gap-2">
                          <MapPin className={cn("h-4 w-4 shrink-0", t.status === 'Active' ? 'text-emerald-500' : 'text-slate-400')} />
                          {t.name}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">{t.province}</td>
                      <td className="px-5 py-3 text-xs font-mono font-semibold text-slate-500 dark:text-slate-300">{t.latitude.toFixed(5)}, {t.longitude.toFixed(5)}</td>
                      <td className="px-5 py-3 text-xs text-slate-755 dark:text-slate-300 font-medium">{t.manager || '—'}</td>
                      <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 font-mono">{t.phone || '—'}</td>
                      <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{t.openHours || '—'}</td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => toggleTermStatus(t.id)}
                          className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider border transition-all",
                            t.status === 'Active'
                              ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500 hover:bg-emerald-500/25"
                              : "bg-rose-500/10 border-rose-500/35 text-rose-555 hover:bg-rose-500/25"
                          )}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", t.status === 'Active' ? "bg-emerald-500 animate-pulse" : "bg-rose-455")} />
                          {t.status}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/terminals/${t.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-900 font-bold px-2.5 py-1 text-[10px] transition-all ">
                            <Eye className="h-3 w-3" /> View
                          </Link>
                          <Button variant="ghost" size="icon-xs" onClick={() => handleOpenEditTerm(t)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon-xs" onClick={() => deleteTerminal(t.id, t.name)} className="text-rose-500 hover:bg-rose-500/10">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab Content ── Provinces */}
      {activeTab === 'provinces' && (
        <div className="space-y-5 animate-fade-in">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Province & Regional Dispatch Boundaries</h2>
              <div className="flex items-center gap-2">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, code..."
                    value={searchProvince}
                    onChange={e => setSearchProvince(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-750 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>
                <Button
                  onClick={handleOpenAddProv}
                  variant="default" className="font-bold rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Province
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Province Name</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Region Tag Code</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Network Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProvinces.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-400 italic">No provinces configured.</td>
                    </tr>
                  ) : filteredProvinces.map(p => (
                    <tr key={p.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                      <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{p.id}</td>
                      <td className="px-5 py-3 text-xs font-bold text-slate-800 dark:text-slate-200">{p.name}</td>
                      <td className="px-5 py-3 text-xs font-mono font-bold text-blue-500">{p.regionCode}</td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => toggleProvStatus(p.id)}
                          className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider border transition-all",
                            p.status === 'Active'
                              ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500 hover:bg-emerald-500/20"
                              : "bg-rose-500/10 border-rose-500/35 text-rose-500 hover:bg-rose-500/20"
                          )}>
                          {p.status === 'Active' ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon-xs" onClick={() => handleOpenEditProv(p)} className="text-slate-550 hover:text-slate-905">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab Content ── Routes & Waypoints */}
      {activeTab === 'routes' && (
        <div className="space-y-5 animate-fade-in">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Shared Ride Corridors & Sequence Control</h2>
              <div className="flex items-center gap-2">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search routes..."
                    value={searchRoute}
                    onChange={e => setSearchRoute(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-750 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>
                <Button
                  onClick={handleOpenAddRoute}
                  variant="default" className="font-bold rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Route corridor
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Origin ➔ Destination</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Distance</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Total Duration</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Base Fare</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">VIP Premium</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Waypoints Sequence</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-8 text-center text-xs text-slate-400 italic">No routes found.</td>
                    </tr>
                  ) : filteredRoutes.map(r => (
                    <tr key={r.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                      <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{r.id}</td>
                      <td className="px-5 py-3 text-xs font-bold text-slate-850 dark:text-white">
                        <div className="flex items-center gap-1.5">
                          <span className="text-emerald-500">{r.from}</span>
                          <span className="text-slate-400">➔</span>
                          <span className="text-emerald-500">{r.to}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold">{r.distanceKm} km</td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-500 dark:text-slate-400">{r.durationHours} hrs</td>
                      <td className="px-5 py-3 text-xs font-extrabold text-slate-900 dark:text-white">${r.fixedFare.toFixed(2)}</td>
                      <td className="px-5 py-3 text-xs font-extrabold text-violet-500">+${r.vipCharge.toFixed(2)}</td>
                      <td className="px-5 py-3 text-xs">
                        <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                          {r.checkpoints.map((w, idx) => (
                            <span key={w.name} className="inline-flex items-center text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-200/50 dark:border-slate-700/50">
                              {idx + 1}. {w.name.replace(' Hub Terminal', '').replace(' Terminal', '')}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => toggleRouteStatus(r.id)}
                          className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border transition-all",
                            r.status === 'Active'
                              ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500"
                              : "bg-rose-500/10 border-rose-500/35 text-rose-500"
                          )}>
                          {r.status}
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon-xs" onClick={() => handleOpenEditRoute(r)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab Content ── Cashier Staff */}
      {activeTab === 'cashiers' && (
        <div className="space-y-5 animate-fade-in">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl animate-fade-in" padding="none">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Terminal Cashier Operators</h2>
                <p className="text-[10px] text-slate-400 mt-0.5">Assign desk staff to physical terminal stations, reassign when necessary, or disable login permissions.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    value={selectedCashierTerminal}
                    onChange={e => setSelectedCashierTerminal(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none dark:border-slate-800 dark:bg-[#070e1e] dark:text-slate-200"
                  >
                    <option value="All">Filter: All Terminals</option>
                    {terminals.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, phone..."
                    value={searchCashier}
                    onChange={e => setSearchCashier(e.target.value)}
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-750 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  />
                </div>
                <Button
                  onClick={handleOpenAddCashier}
                  variant="default" className="font-bold rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Cashier
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Cashier ID</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Operator Name</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Email Address</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Phone</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Assigned Staging Station</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Access</th>
                    <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCashiers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-400 italic">No cashiers registered or match filters.</td>
                    </tr>
                  ) : filteredCashiers.map(c => {
                    const assignedTerm = terminals.find(t => t.id === c.terminalId);
                    return (
                      <tr key={c.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                        <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{c.id}</td>
                        <td className="px-5 py-3 text-xs font-bold text-slate-850 dark:text-white">{c.name}</td>
                        <td className="px-5 py-3 text-xs font-mono text-slate-500 dark:text-slate-400">{c.email}</td>
                        <td className="px-5 py-3 text-xs font-mono text-slate-500 dark:text-slate-400">{c.phone}</td>
                        <td className="px-5 py-3 text-xs font-bold">
                          {assignedTerm ? (
                            <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                              <Building2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                              {assignedTerm.name}
                            </span>
                          ) : (
                            <span className="text-amber-500 italic">Floating / Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <button
                            onClick={() => toggleCashierStatus(c.id)}
                            className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border transition-all",
                              c.status === 'Active'
                                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500 hover:bg-emerald-500/20"
                                : "bg-rose-500/10 border-rose-500/35 text-rose-500 hover:bg-rose-500/20"
                            )}>
                            {c.status}
                          </button>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon-xs" onClick={() => handleOpenEditCashier(c)} className="text-slate-550 hover:text-slate-905">
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab Content ── Map View */}
      {activeTab === 'map' && <TerminalMapView terminals={terminals} />}

      {/* Tab Content ── Coverage */}
      {activeTab === 'coverage' && <CoverageTab terminals={terminals} routes={routes} />}

      {/* ── Add/Edit Terminal Dialog ── */}
      <Dialog open={isTermOpen} onOpenChange={setIsTermOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {editingTerm ? 'Edit Dispatch Terminal' : 'Add New Dispatch Terminal'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTerminal} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Terminal Name</label>
              <Input placeholder="e.g. Phnom Penh Central Hub" value={termForm.name} onChange={e => setTermForm({ ...termForm, name: e.target.value })} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Province / Region</label>
                <select
                  value={termForm.province}
                  onChange={e => setTermForm({ ...termForm, province: e.target.value })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {provinces.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Parking Capacity (Vans)</label>
                <Input type="number" placeholder="10" value={termForm.capacity} onChange={e => setTermForm({ ...termForm, capacity: e.target.value })} required />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Address Location</label>
              <Input placeholder="Street, landmark, town" value={termForm.address} onChange={e => setTermForm({ ...termForm, address: e.target.value })} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latitude (GPS Coords)</label>
                <Input type="number" step="any" placeholder="11.5712" value={termForm.latitude} onChange={e => setTermForm({ ...termForm, latitude: e.target.value })} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Longitude (GPS Coords)</label>
                <Input type="number" step="any" placeholder="104.9215" value={termForm.longitude} onChange={e => setTermForm({ ...termForm, longitude: e.target.value })} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Hub Desk Manager</label>
                <Input placeholder="Sovann Keo" value={termForm.manager} onChange={e => setTermForm({ ...termForm, manager: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Contact Hotline</label>
                <Input placeholder="+855 23 991 122" value={termForm.phone} onChange={e => setTermForm({ ...termForm, phone: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Operational Hours</label>
              <Input placeholder="05:00 AM – 09:00 PM" value={termForm.openHours} onChange={e => setTermForm({ ...termForm, openHours: e.target.value })} />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsTermOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">Save Hub</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add/Edit Province Dialog ── */}
      <Dialog open={isProvOpen} onOpenChange={setIsProvOpen}>
        <DialogContent className="max-w-xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {editingProv ? 'Edit Province' : 'Add New Province'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProvince} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Province Name</label>
              <Input placeholder="e.g. Kandal" value={provForm.name} onChange={e => setProvForm({ ...provForm, name: e.target.value })} required />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Region Tag Code (2-3 chars)</label>
              <Input placeholder="e.g. KD" maxLength={3} value={provForm.regionCode} onChange={e => setProvForm({ ...provForm, regionCode: e.target.value })} required />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsProvOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">Save Province</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add/Edit Cashier Dialog ── */}
      <Dialog open={isCashierOpen} onOpenChange={setIsCashierOpen}>
        <DialogContent className="max-w-2xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {editingCashier ? 'Edit Cashier operator' : 'Create Cashier Account'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCashier} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Operator Full Name</label>
              <Input placeholder="e.g. Sophorn Sok" value={cashierForm.name} onChange={e => setCashierForm({ ...cashierForm, name: e.target.value })} required />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address (Login ID)</label>
              <Input type="email" placeholder="e.g. sophorn.sok@rtn.com" value={cashierForm.email} onChange={e => setCashierForm({ ...cashierForm, email: e.target.value })} required />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Hotline</label>
              <Input placeholder="e.g. +855 12 888 777" value={cashierForm.phone} onChange={e => setCashierForm({ ...cashierForm, phone: e.target.value })} required />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assign to Terminal Staging Hub</label>
              <select
                value={cashierForm.terminalId}
                onChange={e => setCashierForm({ ...cashierForm, terminalId: e.target.value })}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              >
                <option value="">No Terminal Assigned (Floating Desk)</option>
                {terminals.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCashierOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">Save Operator</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add/Edit Route Dialog ── */}
      <Dialog open={isRouteOpen} onOpenChange={setIsRouteOpen}>
        <DialogContent className="max-w-3xl border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {editingRoute ? 'Configure Route sequence' : 'Create Transit Route Corridor'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRoute} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Origin Region / Province</label>
                <select
                  value={routeForm.from}
                  onChange={e => setRouteForm({ ...routeForm, from: e.target.value })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {provinces.filter(p => p.status === 'Active').map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Destination Region / Province</label>
                <select
                  value={routeForm.to}
                  onChange={e => setRouteForm({ ...routeForm, to: e.target.value })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {provinces.filter(p => p.status === 'Active').map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Distance (km)</label>
                <Input type="number" placeholder="e.g. 318" value={routeForm.distanceKm} onChange={e => setRouteForm({ ...routeForm, distanceKm: e.target.value })} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Est. Travel Duration (hrs)</label>
                <Input type="number" step="any" placeholder="e.g. 5.5" value={routeForm.durationHours} onChange={e => setRouteForm({ ...routeForm, durationHours: e.target.value })} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Base Standard Seat Fare ($)</label>
                <Input type="number" step="any" placeholder="e.g. 15.00" value={routeForm.fixedFare} onChange={e => setRouteForm({ ...routeForm, fixedFare: e.target.value })} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">VIP Upgrade Premium ($)</label>
                <Input type="number" step="any" placeholder="e.g. 5.00" value={routeForm.vipCharge} onChange={e => setRouteForm({ ...routeForm, vipCharge: e.target.value })} required />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Route Structure</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="routeType"
                    value="direct"
                    checked={routeForm.routeType === 'direct'}
                    onChange={() => setRouteForm({ ...routeForm, routeType: 'direct' })}
                  />
                  Direct Route (Point-to-Point)
                </label>
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="radio"
                    name="routeType"
                    value="waypoint"
                    checked={routeForm.routeType === 'waypoint'}
                    onChange={() => {
                      setRouteForm({ ...routeForm, routeType: 'waypoint' });
                      if (formWaypoints.length === 0) {
                        // Seed basic terminals as start/end
                        setFormWaypoints([
                          { name: `${routeForm.from} Hub Terminal`, distanceOffset: 0, timeOffset: '0:00h' },
                          { name: `${routeForm.to} Terminal`, distanceOffset: parseInt(routeForm.distanceKm) || 300, timeOffset: `${routeForm.durationHours || 5}h` }
                        ]);
                      }
                    }}
                  />
                  Waypoint Route (Multi-Stop Sequence)
                </label>
              </div>
            </div>

            {/* Dynamic Waypoint sequence configure */}
            {routeForm.routeType === 'waypoint' && (
              <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/60 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-450">Configure Route Sequence</span>
                  <Button type="button" variant="outline" size="xs" onClick={handleAddWaypointField} className="h-6 text-[10px] font-bold">
                    <Plus className="h-3 w-3 mr-1" /> Add Waypoint Stop
                  </Button>
                </div>

                <div className="space-y-2">
                  {formWaypoints.map((wp, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-white dark:bg-[#070e1a] p-2.5 rounded-lg border border-slate-150 dark:border-slate-800">
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveWaypoint(idx, 'up')}
                          disabled={idx === 0}
                          className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30 dark:hover:text-white"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWaypoint(idx, 'down')}
                          disabled={idx === formWaypoints.length - 1}
                          className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-30 dark:hover:text-white"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-xs font-mono font-bold text-slate-400 w-5 text-center">{idx + 1}.</span>

                      <div className="grid grid-cols-12 gap-2 flex-1">
                        <div className="col-span-6">
                          <Input
                            placeholder="Waypoint name (e.g. Pursat Stop)"
                            value={wp.name}
                            onChange={e => updateWaypointVal(idx, 'name', e.target.value)}
                            className="h-8 text-xs"
                            required
                          />
                        </div>
                        <div className="col-span-3">
                          <Input
                            type="number"
                            placeholder="Dist (km)"
                            value={wp.distanceOffset || ''}
                            onChange={e => updateWaypointVal(idx, 'distanceOffset', parseInt(e.target.value) || 0)}
                            className="h-8 text-xs font-mono"
                            required
                          />
                        </div>
                        <div className="col-span-3">
                          <Input
                            placeholder="Time (e.g. 2:30h)"
                            value={wp.timeOffset}
                            onChange={e => updateWaypointVal(idx, 'timeOffset', e.target.value)}
                            className="h-8 text-xs font-mono"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveWaypointField(idx)}
                        className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-1 rounded"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsRouteOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">Save Route Sequence</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
