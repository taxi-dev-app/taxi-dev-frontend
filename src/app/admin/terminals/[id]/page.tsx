'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin, ArrowLeft, Edit, CheckCircle, XCircle, Route as RouteIcon, Users,
  Clock, Car, Navigation, TrendingUp, AlertTriangle, Activity,
  PhoneCall, Save, ChevronRight, BarChart3, Plus, X, Edit2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';
import { Terminal, Cashier } from '../mock-db';

// ─── Per-terminal detailed schedule data ─────────────────────────────────────
const TERMINAL_SCHEDULES: Record<string, { id: string; route: string; time: string; driver: string; vehicle: string; seats: string; status: string }[]> = {
  'T-001': [
    { id: 'S-901', route: 'PP → Siem Reap', time: '08:00 AM', driver: 'Chan Dara', vehicle: 'VIP Van (Alphard)', seats: '4/6', status: 'Boarding' },
    { id: 'S-902', route: 'PP → Siem Reap', time: '01:00 PM', driver: 'Sophea Keo', vehicle: 'Standard Van (Hiace)', seats: '2/6', status: 'Scheduled' },
    { id: 'S-903', route: 'PP → Battambang', time: '09:00 AM', driver: 'Virak Heng', vehicle: 'Standard Van (Hiace)', seats: '5/6', status: 'In Transit' },
    { id: 'S-904', route: 'PP → Sihanoukville', time: '02:30 PM', driver: 'Bunna Yem', vehicle: 'VIP Van (Staria)', seats: '0/6', status: 'Scheduled' },
    { id: 'S-905', route: 'PP → Kampot', time: '07:30 AM', driver: 'Chanthy Ros', vehicle: 'Standard Van (Hiace)', seats: '6/6', status: 'Completed' },
  ],
  'T-002': [
    { id: 'S-911', route: 'SR → Phnom Penh', time: '07:00 AM', driver: 'Vanna Rath', vehicle: 'VIP Van (Alphard)', seats: '3/6', status: 'In Transit' },
    { id: 'S-912', route: 'SR → Battambang', time: '10:00 AM', driver: 'Dara Keo', vehicle: 'Standard Van (Hiace)', seats: '2/6', status: 'Scheduled' },
  ],
  'T-003': [
    { id: 'S-921', route: 'SHV → Phnom Penh', time: '07:30 AM', driver: 'Ly Sophal', vehicle: 'Standard Van (Hiace)', seats: '4/6', status: 'In Transit' },
  ],
  'T-004': [],
  'T-005': [
    { id: 'S-931', route: 'KPT → Phnom Penh', time: '07:00 AM', driver: 'Mao Rith', vehicle: 'Standard Van (Hiace)', seats: '5/6', status: 'In Transit' },
  ],
};

// ─── Per-terminal driver list ─────────────────────────────────────────────────
const TERMINAL_DRIVERS: Record<string, { name: string; phone: string; vehicle: string; plate: string; status: string; rating: number; trips: number }[]> = {
  'T-001': [
    { name: 'Chan Dara', phone: '+855 12 111 222', vehicle: 'VIP Van (Alphard)', plate: 'RTN-1001', status: 'On Duty', rating: 4.9, trips: 312 },
    { name: 'Sophea Keo', phone: '+855 77 333 444', vehicle: 'Standard Van (Hiace)', plate: 'RTN-2002', status: 'Standby', rating: 4.7, trips: 218 },
    { name: 'Virak Heng', phone: '+855 99 555 666', vehicle: 'Standard Van (Hiace)', plate: 'RTN-3003', status: 'On Duty', rating: 4.8, trips: 275 },
    { name: 'Bunna Yem', phone: '+855 16 777 888', vehicle: 'VIP Van (Staria)', plate: 'RTN-4004', status: 'Standby', rating: 4.6, trips: 189 },
    { name: 'Chanthy Ros', phone: '+855 88 999 000', vehicle: 'Standard Van (Hiace)', plate: 'RTN-5005', status: 'Off Duty', rating: 4.9, trips: 401 },
  ],
  'T-002': [
    { name: 'Vanna Rath', phone: '+855 12 222 333', vehicle: 'VIP Van (Alphard)', plate: 'RTN-2201', status: 'On Duty', rating: 4.8, trips: 198 },
    { name: 'Dara Keo', phone: '+855 77 444 555', vehicle: 'Standard Van (Hiace)', plate: 'RTN-2202', status: 'Standby', rating: 4.6, trips: 142 },
  ],
  'T-003': [
    { name: 'Ly Sophal', phone: '+855 34 111 222', vehicle: 'Standard Van (Hiace)', plate: 'RTN-3301', status: 'On Duty', rating: 4.7, trips: 156 },
  ],
  'T-004': [],
  'T-005': [
    { name: 'Mao Rith', phone: '+855 33 222 333', vehicle: 'Standard Van (Hiace)', plate: 'RTN-5501', status: 'On Duty', rating: 4.8, trips: 112 },
  ],
};

const SCHED_COLORS: Record<string, string> = {
  'Boarding':   'bg-amber-500/10 text-amber-400 border-amber-500/25',
  'Scheduled':  'bg-violet-500/10 text-violet-400 border-violet-500/25',
  'In Transit': 'bg-sky-500/10 text-sky-400 border-sky-500/25',
  'Completed':  'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
};

const DRIVER_STATUS_COLORS: Record<string, string> = {
  'On Duty':  'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
  'Standby':  'bg-amber-500/10 text-amber-400 border-amber-500/25',
  'Off Duty': 'bg-slate-500/10 text-slate-400 border-slate-500/25',
};

// ─── Tiny SVG Pin Map ─────────────────────────────────────────────────────────
function PinMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const x = ((lng - 102.3) / (107.7 - 102.3)) * 100;
  const y = ((14.7 - lat) / (14.7 - 10.4)) * 100;

  return (
    <div className="relative w-full bg-slate-50 dark:bg-[#040912] rounded-2xl border border-slate-200/50 dark:border-slate-800/60 overflow-hidden" style={{ paddingTop: '45%' }}>
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="detailgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#94a3b8" strokeWidth="0.3" opacity="0.25" />
          </pattern>
          <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="200" fill="url(#detailgrid)" />
        <polygon
          points="55,30 90,15 155,10 220,8 285,20 340,45 370,80 380,120 360,160 320,190 250,198 180,192 100,170 55,130 35,90 42,55"
          fill="rgba(30,58,138,0.06)" stroke="#334155" strokeWidth="1.2" strokeDasharray="4,3" opacity="0.5"
        />
        <ellipse cx="185" cy="85" rx="48" ry="26" fill="#1e3a5f" opacity="0.1" stroke="#3b82f6" strokeWidth="0.7" strokeDasharray="2,2" />
        <text x="185" y="90" textAnchor="middle" fill="#64748b" fontSize="6" opacity="0.5">Tonle Sap</text>
        <circle cx={`${x * 3.6}%`} cy={`${y * 1.8}%`} r="18" fill="url(#pinGlow)" opacity="0.8" />
        <circle cx={`${x * 3.6}%`} cy={`${y * 1.8}%`} r="14" fill="none" stroke="#10b981" strokeWidth="1.5" opacity="0.4">
          <animate attributeName="r" from="10" to="22" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" from="0.6" to="0" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle cx={`${x * 3.6}%`} cy={`${y * 1.8}%`} r="7" fill="#10b981" stroke="white" strokeWidth="2.5" />
        <text x={`${x * 3.6}%`} y={`${y * 1.8 + 14}%`} textAnchor="middle" fill="#10b981" fontSize="8" fontWeight="bold" opacity="0.9">{name.split(' ')[0]}</text>
        <text x="370" y="190" textAnchor="end" fill="#64748b" fontSize="6" fontFamily="monospace">{lat.toFixed(4)}, {lng.toFixed(4)}</text>
      </svg>
    </div>
  );
}

// ─── Edit Panel ───────────────────────────────────────────────────────────────
function EditPanel({ terminal, onSave, onCancel }: { terminal: Terminal; onSave: (t: Terminal) => void; onCancel: () => void }) {
  const [form, setForm] = useState<Terminal>({ ...terminal });
  const update = (key: keyof Terminal, val: string | number) => setForm(prev => ({ ...prev, [key]: val }));

  return (
    <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
      <CardHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-4">
        <CardTitle className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">Edit Terminal Configuration</CardTitle>
        <CardDescription className="text-[11px]">Update GPS coordinates, desk hotlines, and station operations.</CardDescription>
      </CardHeader>
      <CardContent className="p-5">
        <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Terminal Hub Name</label>
              <Input value={form.name} onChange={e => update('name', e.target.value)} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Province</label>
              <Input value={form.province} onChange={e => update('province', e.target.value)} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Station Desk Manager</label>
              <Input value={form.manager} onChange={e => update('manager', e.target.value)} placeholder="e.g. Sovann Keo" />
            </div>
            <div className="col-span-2 space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Full Address</label>
              <Input value={form.address} onChange={e => update('address', e.target.value)} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Latitude (GPS Coords)</label>
              <Input type="number" step="any" value={form.latitude} onChange={e => update('latitude', parseFloat(e.target.value) || 0)} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Longitude (GPS Coords)</label>
              <Input type="number" step="any" value={form.longitude} onChange={e => update('longitude', parseFloat(e.target.value) || 0)} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Contact Phone</label>
              <Input value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="+855 23 000 000" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Operating Hours</label>
              <Input value={form.openHours} onChange={e => update('openHours', e.target.value)} placeholder="05:00 AM – 09:00 PM" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-bold">Van Parking Slots</label>
              <Input type="number" value={form.capacity} onChange={e => update('capacity', parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
            <Button type="button" variant="outline" size="sm" onClick={onCancel}><X className="h-3.5 w-3.5 mr-1" />Cancel</Button>
            <Button type="submit" size="sm" variant="default" className="font-bold"><Save className="h-3.5 w-3.5 mr-1" />Save Changes</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ─── Main Detail Page ─────────────────────────────────────────────────────────
export default function TerminalDetailPage() {
  const params = useParams();
  const router = useRouter();
  const addToast = useUIStore(s => s.addToast);

  const id = typeof params.id === 'string' ? params.id : '';

  const [terminal, setTerminal] = useState<Terminal | null>(null);
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [unassignedCashiers, setUnassignedCashiers] = useState<Cashier[]>([]);
  const [allTerminals, setAllTerminals] = useState<Terminal[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'schedules' | 'drivers' | 'cashiers'>('overview');

  // Dialog assign cashier states
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isReassignOpen, setIsReassignOpen] = useState(false);
  const [selectedReassignCashier, setSelectedReassignCashier] = useState<Cashier | null>(null);
  const [reassignTargetTerminalId, setReassignTargetTerminalId] = useState('');

  // Cashier form states (for adding new cashier directly here)
  const [cashierFormMode, setCashierFormMode] = useState<'existing' | 'new'>('existing');
  const [newCashierName, setNewCashierName] = useState('');
  const [newCashierEmail, setNewCashierEmail] = useState('');
  const [newCashierPhone, setNewCashierPhone] = useState('');
  const [chosenExistingCashierId, setChosenExistingCashierId] = useState('');

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/terminals/${id}`);
      setTerminal(res.data.terminal);
      setCashiers(res.data.cashiers);
      setDrivers(res.data.drivers);
      setSchedules(res.data.schedules);

      // Fetch all users to find unassigned cashiers
      const usersRes = await api.get('/api/users');
      const allCashiers = usersRes.data.filter((u: any) => u.role === 'CASHIER');
      
      // Unassigned cashiers are those not assigned here
      setUnassignedCashiers(allCashiers.filter((c: any) => c.terminalId !== id));

      // Fetch all terminals for the reallocate dropdown
      const termsRes = await api.get('/api/terminals');
      setAllTerminals(termsRes.data);
    } catch (e) {
      console.error(e);
      addToast({ title: 'Error', message: 'Failed to load terminal details', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const assignedCashiers = cashiers;
  const unassignedOrOtherCashiers = unassignedCashiers;
  const terminals = allTerminals;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center">
        <MapPin className="h-12 w-12 text-slate-300 dark:text-slate-700 animate-bounce" />
        <p className="text-sm text-slate-500">Loading terminal metrics...</p>
      </div>
    );
  }

  if (!terminal) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center">
        <MapPin className="h-12 w-12 text-slate-350 dark:text-slate-700" />
        <h2 className="text-xl font-black text-slate-700 dark:text-slate-300">Terminal Not Found</h2>
        <p className="text-sm text-slate-500">No terminal with ID <code className="font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">{id}</code> exists.</p>
        <Link href="/admin/terminals" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Terminals
        </Link>
      </div>
    );
  }

  const isActive = terminal.status === 'Active';

  const handleSave = async (updated: Terminal) => {
    try {
      await api.put(`/api/terminals/${updated.id}`, {
        name: updated.name,
        address: updated.address,
        latitude: updated.latitude,
        longitude: updated.longitude,
        phone: updated.phone,
        province: updated.province,
        manager: updated.manager,
        openHours: updated.openHours,
        capacity: updated.capacity,
      });
      setIsEditing(false);
      addToast({ title: 'Terminal Updated', message: `${updated.name} parameters have been saved.`, type: 'success' });
      fetchDetails();
    } catch (e) {
      console.error(e);
      addToast({ title: 'Error', message: 'Failed to update terminal', type: 'error' });
    }
  };

  const handleToggleStatus = async () => {
    const next = terminal.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.put(`/api/terminals/${terminal.id}`, { status: next });
      addToast({ title: next === 'Active' ? 'Terminal Activated' : 'Terminal Deactivated', message: `${terminal.name} is now ${next}.`, type: 'success' });
      fetchDetails();
    } catch (e) {
      console.error(e);
      addToast({ title: 'Error', message: 'Failed to change status', type: 'error' });
    }
  };

  const handleAssignCashierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (cashierFormMode === 'new') {
        if (!newCashierName || !newCashierEmail || !newCashierPhone) {
          addToast({ title: 'Validation Failed', message: 'Please enter cashier credentials.', type: 'warning' });
          return;
        }
        await api.post('/api/users', {
          name: newCashierName,
          email: newCashierEmail,
          phone: newCashierPhone,
          role: 'CASHIER',
          terminalId: terminal.id,
        });
        addToast({ title: 'Cashier Registered', message: `${newCashierName} has been assigned to this terminal.`, type: 'success' });
      } else {
        if (!chosenExistingCashierId) {
          addToast({ title: 'Select Cashier', message: 'Please choose an operator to assign.', type: 'warning' });
          return;
        }
        await api.put(`/api/users/${chosenExistingCashierId}`, {
          terminalId: terminal.id,
        });
        const matched = unassignedCashiers.find(c => c.id === chosenExistingCashierId);
        addToast({ title: 'Cashier Assigned', message: `${matched?.name || 'Operator'} has been assigned to this terminal.`, type: 'success' });
      }
      fetchDetails();
      setIsAssignOpen(false);
      setNewCashierName('');
      setNewCashierEmail('');
      setNewCashierPhone('');
      setChosenExistingCashierId('');
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Assigning Cashier', message: err.response?.data?.message || 'Something went wrong', type: 'error' });
    }
  };

  const handleReassignCashierClick = (c: Cashier) => {
    setSelectedReassignCashier(c);
    setReassignTargetTerminalId(terminals.find(t => t.id !== terminal.id)?.id || '');
    setIsReassignOpen(true);
  };

  const handleReassignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReassignCashier || !reassignTargetTerminalId) return;

    try {
      await api.put(`/api/users/${selectedReassignCashier.id}`, {
        terminalId: reassignTargetTerminalId,
      });
      const targetTermName = terminals.find(t => t.id === reassignTargetTerminalId)?.name || 'another terminal';
      addToast({ title: 'Staff Reassigned', message: `${selectedReassignCashier.name} reallocated to ${targetTermName}.`, type: 'success' });
      setIsReassignOpen(false);
      fetchDetails();
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Reassigning Staff', message: err.response?.data?.message || 'Something went wrong', type: 'error' });
    }
  };

  const handleToggleCashierStatus = async (c: Cashier) => {
    const next = c.status === 'Active';
    try {
      await api.put(`/api/users/${c.id}`, { blocked: next });
      addToast({ title: !next ? 'Staff Activated' : 'Staff Disabled', message: `${c.name} account access toggled.`, type: 'success' });
      fetchDetails();
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error Toggling Access', message: err.response?.data?.message || 'Something went wrong', type: 'error' });
    }
  };

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'schedules' as const, label: `Schedules (${schedules.length})`, icon: <Clock className="h-4 w-4" /> },
    { id: 'drivers' as const, label: `Drivers (${drivers.length})`, icon: <Car className="h-4 w-4" /> },
    { id: 'cashiers' as const, label: `Cashiers (${assignedCashiers.length})`, icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-405">
        <Link href="/admin/terminals" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors font-medium">Terminals</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-bold text-slate-700 dark:text-slate-200">{terminal.name}</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className={cn("h-3 w-3 rounded-full", isActive ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" : "bg-rose-400")} />
            <span className={cn("text-xs font-black uppercase tracking-widest", isActive ? "text-emerald-500" : "text-rose-400")}>{terminal.status}</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono text-xs font-bold text-slate-400">{terminal.id}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{terminal.name}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {terminal.address}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={handleToggleStatus}
            className={cn("inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold border transition-all h-9",
              isActive ? "border-rose-500/30 bg-rose-500/5 text-rose-505 hover:bg-rose-500/10" : "border-emerald-500/30 bg-emerald-500/5 text-emerald-500 hover:bg-emerald-500/10"
            )}>
            {isActive ? <><XCircle className="h-3.5 w-3.5" /> Deactivate</> : <><CheckCircle className="h-3.5 w-3.5" /> Activate</>}
          </button>
          <button
            onClick={() => setIsEditing(e => !e)}
            className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 gap-1.5 rounded-lg px-4 h-9 text-xs">
            <Edit className="h-3.5 w-3.5" /> {isEditing ? 'Cancel Edit' : 'Edit Configuration'}
          </button>
        </div>
      </div>

      {/* Edit panel (shown when editing) */}
      {isEditing && <EditPanel terminal={terminal} onSave={handleSave} onCancel={() => setIsEditing(false)} />}

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Routes" value={terminal.activeRoutes.toString()} trend={isActive ? 'Running' : 'Suspended'} icon={RouteIcon} gradient="blue" sub="Inter-city corridors" />
        <StatCard label="Daily Passengers" value={terminal.dailyPassengers > 0 ? terminal.dailyPassengers.toString() : '—'} trend={isActive ? '+8.3%' : 'No data'} icon={Users} gradient="green" sub="Avg. per operating day" />
        <StatCard label="Van Parking Slots" value={`${terminal.capacity ?? '—'} Vehicles`} trend="Staging bays" icon={Car} gradient="purple" sub="Max simultaneous vans" />
        <StatCard label="Cashier Operators" value={assignedCashiers.length.toString()} trend="Hub clerks" icon={Users} gradient="orange" sub="Assigned to desk" />
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200/60 dark:border-slate-800/80">
        <div className="flex bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl gap-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn('rounded-lg px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all',
                activeTab === tab.id ? 'bg-white dark:bg-[#070e1c] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300')}>
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid gap-5 xl:grid-cols-12 animate-fade-in">
          <div className="xl:col-span-7 space-y-5">
            {/* Location Map */}
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-500" /> GPS Coordinates on Map
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <PinMap lat={terminal.latitude} lng={terminal.longitude} name={terminal.name} />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Latitude</p>
                    <p className="text-sm font-black font-mono text-slate-800 dark:text-white mt-0.5">{terminal.latitude.toFixed(6)}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Longitude</p>
                    <p className="text-sm font-black font-mono text-slate-800 dark:text-white mt-0.5">{terminal.longitude.toFixed(6)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Connected Routes */}
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <RouteIcon className="h-4 w-4 text-emerald-500" /> Linked Route Corridors
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                {terminal.connectedRoutes.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No routes linked to this terminal.</p>
                ) : terminal.connectedRoutes.map((r, i) => (
                  <div key={i} className={cn("flex items-center gap-3 rounded-xl border p-3",
                    r.includes('suspended') ? "border-rose-500/15 bg-rose-50/20 dark:bg-rose-950/10" : "border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/20")}>
                    <div className={cn("h-2 w-2 rounded-full shrink-0", r.includes('suspended') ? "bg-rose-455" : "bg-emerald-500")} />
                    <p className="text-xs font-bold text-slate-850 dark:text-slate-200">{r}</p>
                    {r.includes('suspended') && <span className="ml-auto text-[9px] font-black text-rose-500 uppercase tracking-wider">Suspended</span>}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-5 space-y-5">
            {/* Terminal Info Card */}
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <div className="h-1 bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-400 rounded-t-xl" />
              <CardHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Navigation className="h-4 w-4 text-emerald-500" /> Terminal Info Registry
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {[
                  { label: 'Terminal ID', value: terminal.id, mono: true },
                  { label: 'Province', value: terminal.province },
                  { label: 'Station Desk Manager', value: terminal.manager || '—' },
                  { label: 'Hotline Contact', value: terminal.phone || '—' },
                  { label: 'Operational Hours', value: terminal.openHours || '—' },
                  { label: 'Parking slots', value: terminal.capacity ? `${terminal.capacity} vans` : '—' },
                ].map(item => (
                  <div key={item.label} className="flex items-start justify-between gap-3 py-2 border-b border-slate-100/60 dark:border-slate-800/40 last:border-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">{item.label}</span>
                    <span className={cn("text-xs font-bold text-slate-850 dark:text-slate-200 text-right", item.mono && "font-mono")}>{item.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Status / Operational health */}
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-emerald-500" /> Operational Health
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {isActive ? (
                  <>
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3">
                      <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Hub Fully Operational</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">All routes active, dispatch running normally.</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4">
                    <AlertTriangle className="h-5 w-5 text-amber-550 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-600 dark:text-amber-400">Terminal Suspended</p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">This terminal is currently inactive. All associated routes are suspended. Activate to restore operations.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB: SCHEDULES */}
      {activeTab === 'schedules' && (
        <div className="space-y-4 animate-fade-in">
          {schedules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <Clock className="h-10 w-10 text-slate-350 dark:text-slate-700" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No Schedules Found</p>
              <p className="text-xs text-slate-400">This terminal has no active schedules.</p>
            </div>
          ) : (
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Today's Hub departures</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                      {['Schedule ID', 'Route', 'Departure', 'Driver', 'Vehicle', 'Seats', 'Status'].map(h => (
                        <th key={h} className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map(s => (
                      <tr key={s.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/20 dark:hover:bg-slate-900/20 transition-colors">
                        <td className="px-5 py-3 text-xs font-mono font-bold text-slate-500">{s.id}</td>
                        <td className="px-5 py-3 text-xs font-bold text-slate-850 dark:text-slate-200">{s.route}</td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">{s.time}</td>
                        <td className="px-5 py-3 text-xs text-slate-700 dark:text-slate-300 font-semibold">{s.driver}</td>
                        <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{s.vehicle}</td>
                        <td className="px-5 py-3 text-xs font-bold">{s.seats}</td>
                        <td className="px-5 py-3">
                          <span className={cn("inline-flex items-center rounded-full border px-2 px-0.5 text-[9px] font-black uppercase", SCHED_COLORS[s.status])}>{s.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB: DRIVERS */}
      {activeTab === 'drivers' && (
        <div className="space-y-4 animate-fade-in">
          {drivers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <Car className="h-10 w-10 text-slate-350 dark:text-slate-700" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No Operators Assigned</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {drivers.map(d => (
                <Card key={d.name} className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center text-sm font-black text-emerald-600 dark:text-emerald-400 shrink-0">{d.name.charAt(0)}</div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{d.name}</p>
                          <p className="text-[10px] text-slate-400">{d.phone}</p>
                        </div>
                      </div>
                      <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider", DRIVER_STATUS_COLORS[d.status])}>
                        {d.status}
                      </span>
                    </div>
                    <div className="space-y-2 border-t border-slate-100 dark:border-slate-800/60 pt-3">
                      <div className="flex items-center justify-between text-[11px]"><span className="text-slate-405 font-semibold">Vehicle</span><span className="font-bold text-slate-705 dark:text-slate-300">{d.vehicle}</span></div>
                      <div className="flex items-center justify-between text-[11px]"><span className="text-slate-405 font-semibold">Plate</span><span className="font-mono font-bold text-slate-705 dark:text-slate-300">{d.plate}</span></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CASHIERS (Staff Assignment) */}
      {activeTab === 'cashiers' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Assigned Cashier Clerks</h2>
            <Button
              onClick={() => setIsAssignOpen(true)}
              variant="default" className="font-bold rounded-xl px-3 py-1.5 text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> Assign Cashier
            </Button>
          </div>

          {assignedCashiers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3 bg-white/40 dark:bg-slate-900/10 border border-slate-200/50 dark:border-slate-800/80 rounded-2xl">
              <Users className="h-10 w-10 text-slate-350 dark:text-slate-700" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No Cashiers Assigned</p>
              <p className="text-xs text-slate-400">There are currently no cashiers assigned to this terminal.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {assignedCashiers.map(c => (
                <Card key={c.id} className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/20 flex items-center justify-center text-sm font-black text-blue-600 dark:text-blue-400 shrink-0">{c.name.charAt(0)}</div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                          <p className="text-[10px] font-mono text-slate-400">{c.id}</p>
                        </div>
                      </div>
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border",
                        c.status === 'Active'
                          ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-500"
                          : "bg-rose-500/10 border-rose-500/25 text-rose-550"
                      )}>
                        {c.status}
                      </span>
                    </div>

                    <div className="space-y-2 border-t border-slate-100 dark:border-slate-800/60 pt-3 text-xs">
                      <div className="flex justify-between"><span className="text-slate-400">Email</span><span className="font-mono text-slate-800 dark:text-slate-200">{c.email}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400">Phone</span><span className="font-mono text-slate-800 dark:text-slate-200">{c.phone}</span></div>
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-slate-100 dark:border-slate-800/60 pt-3">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleReassignCashierClick(c)}
                        className="flex-1 text-[10px] font-bold h-7"
                      >
                        Reallocate
                      </Button>
                      <Button
                        variant={c.status === 'Active' ? 'destructive' : 'outline'}
                        size="xs"
                        onClick={() => handleToggleCashierStatus(c)}
                        className="flex-1 text-[10px] font-bold h-7"
                      >
                        {c.status === 'Active' ? 'Disable Access' : 'Enable Access'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Assign Cashier Dialog ── */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="max-w-md border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">Assign Cashier Operator</DialogTitle>
          </DialogHeader>
          <div className="mt-3 flex gap-3 border-b dark:border-slate-800 pb-2 text-xs font-semibold">
            <button
              onClick={() => setCashierFormMode('existing')}
              className={cn("pb-1.5 border-b-2 transition-all", cashierFormMode === 'existing' ? "border-emerald-500 text-slate-900 dark:text-white font-bold" : "border-transparent text-slate-400")}
            >
              Select Floating Operator
            </button>
            <button
              onClick={() => setCashierFormMode('new')}
              className={cn("pb-1.5 border-b-2 transition-all", cashierFormMode === 'new' ? "border-emerald-500 text-slate-900 dark:text-white font-bold" : "border-transparent text-slate-400")}
            >
              Register New Operator
            </button>
          </div>

          <form onSubmit={handleAssignCashierSubmit} className="mt-4 space-y-4">
            {cashierFormMode === 'existing' ? (
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Choose Operator</label>
                {unassignedOrOtherCashiers.length === 0 ? (
                  <p className="text-xs text-amber-500 italic py-2">No other cashiers registered in the system. Use "Register New" instead.</p>
                ) : (
                  <select
                    value={chosenExistingCashierId}
                    onChange={e => setChosenExistingCashierId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="">Select cashier...</option>
                    {unassignedOrOtherCashiers.map(c => {
                      const currentTermName = terminals.find(t => t.id === c.terminalId)?.name || 'Floating';
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({currentTermName})
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
                  <Input placeholder="e.g. Sophorn Sok" value={newCashierName} onChange={e => setNewCashierName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
                  <Input type="email" placeholder="e.g. cashier@rtn.com" value={newCashierEmail} onChange={e => setNewCashierEmail(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Hotline</label>
                  <Input placeholder="e.g. +855 12 888 777" value={newCashierPhone} onChange={e => setNewCashierPhone(e.target.value)} required />
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAssignOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" variant="default" className="font-bold">
                {cashierFormMode === 'new' ? 'Create & Assign' : 'Assign Operator'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Reassign Cashier Dialog ── */}
      <Dialog open={isReassignOpen} onOpenChange={setIsReassignOpen}>
        <DialogContent className="max-w-md border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-[#090f1d] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">Reallocate Staff Desk</DialogTitle>
          </DialogHeader>
          {selectedReassignCashier && (
            <form onSubmit={handleReassignSubmit} className="mt-4 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Move operator <strong className="text-slate-800 dark:text-white">{selectedReassignCashier.name}</strong> from <strong className="text-slate-800 dark:white">{terminal.name}</strong> to:
              </p>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Terminal Staging Station</label>
                <select
                  value={reassignTargetTerminalId}
                  onChange={e => setReassignTargetTerminalId(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  {terminals.filter(t => t.id !== terminal.id).map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsReassignOpen(false)}>Cancel</Button>
                <Button type="submit" size="sm" variant="default" className="font-bold">Confirm Reassignment</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
