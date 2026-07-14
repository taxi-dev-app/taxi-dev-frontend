'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/axios';
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  Copy,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Percent,
  Megaphone,
  Sparkles,
  CalendarDays,
  ChevronDown,
  Search,
  X,
  Image as ImageIcon,
  MousePointerClick,
  TrendingUp,
  Target,
  DollarSign
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/ui/stat-card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

// ─── Types & Interfaces ──────────────────────────────────────────────────────

type PromoStatus = 'Active' | 'Scheduled' | 'Expired' | 'Paused';
type PromoAudience = 'All Users' | 'Drivers' | 'Passengers' | 'New Users';
type PromoType = 'Percentage' | 'Fixed' | 'Free Ride';

interface Promo {
  id: string;
  code: string;
  description: string;
  type: PromoType;
  discount: string;
  audience: PromoAudience;
  status: PromoStatus;
  uses: number;
  limit: number;
  expiry: string;
}

interface Banner {
  id: string;
  title: string;
  placement: 'Splash Screen' | 'Home Carousel' | 'Bottom Sheet' | 'Driver Portal';
  views: number;
  clicks: number;
  ctr: number;
  targetArea: string;
  status: 'Active' | 'Paused';
  imageUrl: string;
}

interface Campaign {
  id: string;
  name: string;
  target: string;
  budget: number;
  spent: number;
  clicks: number;
  conversions: number;
  conversionGoal: number;
  status: 'Active' | 'Paused' | 'Completed';
  startDate: string;
  endDate: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const INITIAL_PROMOS: Promo[] = [
  { id: 'P001', code: 'LAUNCH20', description: 'Launch weekend special', type: 'Percentage', discount: '20%', audience: 'All Users', status: 'Active', uses: 841, limit: 1000, expiry: '2026-06-01' },
  { id: 'P002', code: 'NEWRIDE5', description: 'First ride for new users', type: 'Fixed', discount: '$5.00', audience: 'New Users', status: 'Active', uses: 512, limit: 2000, expiry: '2026-07-31' },
  { id: 'P003', code: 'DRIVER10', description: 'Driver loyalty bonus', type: 'Percentage', discount: '10%', audience: 'Drivers', status: 'Active', uses: 230, limit: 500, expiry: '2026-06-15' },
  { id: 'P004', code: 'FREEFRI', description: 'Free Friday rides', type: 'Free Ride', discount: '100%', audience: 'Passengers', status: 'Scheduled', uses: 0, limit: 300, expiry: '2026-05-31' },
  { id: 'P005', code: 'RAIN50', description: 'Rainy season discount', type: 'Percentage', discount: '15%', audience: 'All Users', status: 'Paused', uses: 1204, limit: 1500, expiry: '2026-06-30' },
  { id: 'P006', code: 'MAY2026', description: 'May month special', type: 'Fixed', discount: '$3.00', audience: 'Passengers', status: 'Expired', uses: 980, limit: 1000, expiry: '2026-05-28' },
  { id: 'P007', code: 'WELCOME', description: 'Welcome bonus', type: 'Percentage', discount: '25%', audience: 'New Users', status: 'Active', uses: 74, limit: 500, expiry: '2026-08-01' },
];

const INITIAL_BANNERS: Banner[] = [
  { id: 'BAN-101', title: 'PP Launch Splash Promo', placement: 'Splash Screen', views: 26000, clicks: 1170, ctr: 4.5, targetArea: 'Phnom Penh Cabs', status: 'Active', imageUrl: '/placeholder_splash' },
  { id: 'BAN-102', title: 'Angkor Wat Tour Vans', placement: 'Home Carousel', views: 55000, clicks: 3410, ctr: 6.2, targetArea: 'Siem Reap Shared Rides', status: 'Active', imageUrl: '/placeholder_angkor' },
  { id: 'BAN-103', title: 'Rainy Season Safety Sheets', placement: 'Bottom Sheet', views: 29000, clicks: 899, ctr: 3.1, targetArea: 'All App Cabs', status: 'Paused', imageUrl: '/placeholder_rain' },
  { id: 'BAN-104', title: 'Driver Referral Loyalty', placement: 'Driver Portal', views: 31000, clicks: 1798, ctr: 5.8, targetArea: 'RTN Drivers Hub', status: 'Active', imageUrl: '/placeholder_referral' },
];

const INITIAL_CAMPAIGNS: Campaign[] = [
  { id: 'CAM-201', name: 'Siem Reap Shared Van Booster', target: 'Siem Reap Travelers', budget: 2000, spent: 1450, clicks: 4500, conversions: 384, conversionGoal: 500, status: 'Active', startDate: '2026-05-10', endDate: '2026-06-15' },
  { id: 'CAM-202', name: 'New User Welcome Payout', target: 'Unregistered Registrants', budget: 5000, spent: 2890, clicks: 8900, conversions: 1204, conversionGoal: 2000, status: 'Active', startDate: '2026-04-01', endDate: '2026-07-31' },
  { id: 'CAM-203', name: 'Rainy Season Discount Surge', target: 'Phnom Penh Commuters', budget: 1500, spent: 1500, clicks: 2100, conversions: 290, conversionGoal: 300, status: 'Completed', startDate: '2026-05-01', endDate: '2026-05-30' },
];

const REDEMPTION_DATA = [
  { name: 'Mon', redemptions: 310 },
  { name: 'Tue', redemptions: 480 },
  { name: 'Wed', redemptions: 390 },
  { name: 'Thu', redemptions: 620 },
  { name: 'Fri', redemptions: 540 },
  { name: 'Sat', redemptions: 710 },
  { name: 'Sun', redemptions: 680 },
];

const STATUS_FILTERS = ['All', 'Active', 'Scheduled', 'Paused', 'Expired'] as const;
const AUDIENCE_FILTERS = ['All', 'All Users', 'Drivers', 'Passengers', 'New Users'] as const;

const STATUS_META: Record<PromoStatus, { icon: typeof CheckCircle2; label: string; cls: string }> = {
  Active: { icon: CheckCircle2, label: 'Active', cls: 'bg-emerald-500/12 text-emerald-400' },
  Scheduled: { icon: Clock, label: 'Scheduled', cls: 'bg-sky-500/12 text-sky-400' },
  Paused: { icon: Clock, label: 'Paused', cls: 'bg-amber-500/12 text-amber-400' },
  Expired: { icon: XCircle, label: 'Expired', cls: 'bg-slate-500/12 text-slate-400' },
};

const TYPE_META: Record<PromoType, string> = {
  Percentage: 'bg-violet-500/10 text-violet-400',
  Fixed: 'bg-sky-500/10 text-sky-400',
  'Free Ride': 'bg-emerald-500/10 text-emerald-500',
};

export default function PromotionsPage() {
  const addToast = useUIStore((state) => state.addToast);
  
  // Tab control
  const [activeTab, setActiveTab] = useState<'promos' | 'banners' | 'campaigns'>('promos');

  // Promos states
  const [promos, setPromos] = useState<Promo[]>(INITIAL_PROMOS);

  useEffect(() => {
    async function loadPromos() {
      try {
        const res = await api.get('/api/promotions');
        const list = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.data) ? res.data.data : []);
        if (list.length > 0) {
          setPromos(list);
        }
      } catch {
        // Keeps INITIAL_PROMOS fallback
      }
    }
    loadPromos();
  }, []);

  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_FILTERS[number]>('All');
  const [audienceFilter, setAudienceFilter] = useState<typeof AUDIENCE_FILTERS[number]>('All');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  // New Promo form state
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<PromoType>('Percentage');
  const [newValue, setNewValue] = useState('');
  const [newAudience, setNewAudience] = useState<PromoAudience>('All Users');
  const [newLimit, setNewLimit] = useState('');
  const [newExpiry, setNewExpiry] = useState('');

  // Banners states
  const [banners, setBanners] = useState<Banner[]>(INITIAL_BANNERS);

  // Campaigns states
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);

  const filteredPromos = promos.filter((p) => {
    const matchStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchAudience = audienceFilter === 'All' || p.audience === audienceFilter;
    const q = search.toLowerCase();
    const matchSearch = q === '' || p.code.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    return matchStatus && matchAudience && matchSearch;
  });

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    addToast({ title: 'Code Copied', message: `Copied ${code} to clipboard`, type: 'success' });
    setTimeout(() => setCopied(null), 1500);
  }

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newDesc.trim() || !newValue.trim() || !newLimit.trim() || !newExpiry.trim()) {
      addToast({ title: 'Validation Error', message: 'All promo code fields are required.', type: 'error' });
      return;
    }

    const newPromo: Promo = {
      id: `P00${promos.length + 1}`,
      code: newCode.toUpperCase().replace(/\s+/g, ''),
      description: newDesc,
      type: newType,
      discount: newValue,
      audience: newAudience,
      status: 'Active',
      uses: 0,
      limit: parseInt(newLimit) || 1000,
      expiry: newExpiry
    };

    setPromos(prev => [newPromo, ...prev]);
    setShowCreate(false);
    
    // Reset fields
    setNewCode('');
    setNewDesc('');
    setNewValue('');
    setNewLimit('');
    setNewExpiry('');

    addToast({ title: 'Promo Created', message: `Promo code ${newPromo.code} is now live.`, type: 'success' });
  };

  const toggleBannerStatus = (id: string) => {
    setBanners(prev => prev.map(b => {
      if (b.id === id) {
        const nextStatus = b.status === 'Active' ? 'Paused' : 'Active';
        addToast({ title: 'Banner Updated', message: `${b.title} set to ${nextStatus}`, type: 'success' });
        return { ...b, status: nextStatus };
      }
      return b;
    }));
  };

  const toggleCampaignStatus = (id: string) => {
    setCampaigns(prev => prev.map(c => {
      if (c.id === id) {
        const nextStatus = c.status === 'Active' ? 'Paused' : 'Active';
        addToast({ title: 'Campaign Updated', message: `${c.name} is now ${nextStatus}`, type: 'success' });
        return { ...c, status: nextStatus };
      }
      return c;
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Marketing & Promotions Hub"
          title="Promo & Campaign Management"
          description="Create promo codes, track redemptions, upload visual banners, and manage targeted campaigns."
        />
        {activeTab === 'promos' && (
          <Button
            onClick={() => setShowCreate((v) => !v)}
            variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            New Promo Code
          </Button>
        )}
        {activeTab === 'banners' && (
          <Button
            onClick={() => addToast({ title: 'Simulated Action', message: 'Upload Banner dialog is under construction.' })}
            variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Upload Banner
          </Button>
        )}
        {activeTab === 'campaigns' && (
          <Button
            onClick={() => addToast({ title: 'Simulated Action', message: 'New Campaign form is under construction.' })}
            variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Launch Campaign
          </Button>
        )}
      </div>

      {/* Dynamic Stepper tabs switcher */}
      <Tabs defaultValue="promos" className="w-full">
        <TabsList className="grid w-full max-w-[400px] grid-cols-3 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl">
          <TabsTrigger value="promos" onClick={() => setActiveTab('promos')} className="text-xs font-bold py-1.5 rounded-lg flex items-center gap-1"><Tag className="h-3.5 w-3.5" /> Promo Codes</TabsTrigger>
          <TabsTrigger value="banners" onClick={() => setActiveTab('banners')} className="text-xs font-bold py-1.5 rounded-lg flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> Banners</TabsTrigger>
          <TabsTrigger value="campaigns" onClick={() => setActiveTab('campaigns')} className="text-xs font-bold py-1.5 rounded-lg flex items-center gap-1"><Target className="h-3.5 w-3.5" /> Campaigns</TabsTrigger>
        </TabsList>

        {/* 1. PROMO CODES TAB CONTENT */}
        <TabsContent value="promos" className="space-y-6 mt-4">
          
          {/* Create Panel Form */}
          {showCreate && (
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/80 dark:bg-[#050b18]/90 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/60 dark:border-slate-800/40 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                      <Sparkles className="h-4 w-4 text-emerald-500" />
                    </div>
                    <CardTitle className="text-base font-semibold text-slate-805 dark:text-slate-100">New Promotion Code</CardTitle>
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => setShowCreate(false)} className="text-slate-400">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                <form onSubmit={handleCreatePromo} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Promo Code</label>
                      <Input value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="e.g. MONSOON30" className="h-9 rounded-lg" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Discount Type</label>
                      <select 
                        value={newType} 
                        onChange={(e) => setNewType(e.target.value as any)}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none dark:border-slate-850 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="Percentage">Percentage</option>
                        <option value="Fixed">Fixed Amount ($)</option>
                        <option value="Free Ride">Free Ride (100%)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Discount Value</label>
                      <Input value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="e.g. 20% or 3.50" className="h-9 rounded-lg" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Target Audience</label>
                      <select 
                        value={newAudience} 
                        onChange={(e) => setNewAudience(e.target.value as any)}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none dark:border-slate-850 dark:bg-slate-950 dark:text-white"
                      >
                        <option value="All Users">All Users</option>
                        <option value="Passengers">Passengers Only</option>
                        <option value="Drivers">Drivers Only</option>
                        <option value="New Users">New Users Only</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Usage Limit</label>
                      <Input value={newLimit} onChange={(e) => setNewLimit(e.target.value)} type="number" placeholder="e.g. 1000" className="h-9 rounded-lg" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Expiry Date</label>
                      <Input value={newExpiry} onChange={(e) => setNewExpiry(e.target.value)} type="date" className="h-9 rounded-lg" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Description</label>
                      <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Short description of this promo code" className="h-9 rounded-lg" />
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-850 pt-4">
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
                    <Button type="submit" variant="default" className="font-bold rounded-xl px-4 py-2 text-xs flex items-center gap-1.5">
                      <Plus className="h-3.5 w-3.5" /> Save Promo
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Active Promos" value={promos.filter(p => p.status === 'Active').length.toString()} trend="+3 live codes" icon={Megaphone} gradient="blue" sub="running right now" />
            <StatCard label="Total Redemptions" value={promos.reduce((s, p) => s + p.uses, 0).toLocaleString()} trend="redemption count" icon={Tag} gradient="purple" sub="across all coupons" />
            <StatCard label="Avg. Coupon Value" value="18.5%" trend="mean value" icon={Percent} gradient="green" sub="per promo card" />
            <StatCard label="Reach Potential" value="14,200" trend="+22.3% conversion" icon={Users} gradient="orange" sub="target recipients" />
          </div>

          {/* Charts Row */}
          <div className="grid gap-4 lg:grid-cols-7">
            {/* Chart */}
            <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
              <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Daily Redemptions — This Week</CardTitle>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">2,841 total</span>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={REDEMPTION_DATA} margin={{ top: 6, right: 4, left: -18, bottom: 0 }} barGap={4}>
                      <defs>
                        <linearGradient id="redeemGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0.4} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} fontWeight={600} tickLine={false} axisLine={false} />
                      <RechartsTooltip
                        contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }}
                        formatter={(v: number) => [v.toLocaleString(), 'Redemptions']}
                      />
                      <Bar dataKey="redemptions" radius={[6, 6, 0, 0]} maxBarSize={40}>
                        {REDEMPTION_DATA.map((_, i) => (
                          <Cell key={i} fill={`url(#redeemGrad)`} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Performance */}
            <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
              <div className="border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Top Performing Codes</h2>
              </div>
              <div className="space-y-0.5 p-3">
                {promos
                  .filter((p) => p.status !== 'Expired')
                  .sort((a, b) => b.uses - a.uses)
                  .slice(0, 4)
                  .map((p, i) => {
                    const pct = Math.min(Math.round((p.uses / p.limit) * 100), 100);
                    const barColor = pct >= 90 ? '#fb7185' : pct >= 60 ? '#fbbf24' : '#76e026';
                    return (
                      <div key={p.id} className="group flex items-center gap-3 rounded-xl p-2.5 transition-all hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                        <span className="w-4 shrink-0 text-center text-[10px] font-bold text-slate-400">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{p.code}</span>
                            <span className={cn('rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider', TYPE_META[p.type])}>{p.type}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/60 overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{p.uses.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400">{pct}% used</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </Card>
          </div>

          {/* Promos cards list grid */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Coupon Register</h2>
              
              <div className="flex flex-wrap items-center gap-2">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search code..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200"
                  />
                </div>
                {/* Status selector */}
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200"
                  >
                    {STATUS_FILTERS.map(f => <option key={f} value={f}>{f} Status</option>)}
                  </select>
                </div>
                {/* Audience selector */}
                <div className="relative">
                  <select
                    value={audienceFilter}
                    onChange={(e) => setAudienceFilter(e.target.value as any)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200"
                  >
                    {AUDIENCE_FILTERS.map(f => <option key={f} value={f}>{f} Audience</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="p-5">
              {filteredPromos.length === 0 ? (
                <div className="text-center py-12 text-xs font-semibold text-slate-400">No promo codes found matching criteria.</div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPromos.map((p) => {
                    const meta = STATUS_META[p.status];
                    const StatusIcon = meta.icon;
                    const pct = Math.round((p.uses / p.limit) * 100);
                    return (
                      <div key={p.id} className="border border-slate-200 dark:border-slate-850 rounded-2xl bg-white dark:bg-slate-950/20 p-4 space-y-3 shadow-sm relative group hover:border-emerald-500 dark:hover:border-emerald-500/40 transition-colors">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-sm font-black text-slate-800 dark:text-slate-100">{p.code}</span>
                              <Button variant="ghost" size="icon-xs" onClick={() => copyCode(p.code)} className="h-6 w-6 text-slate-400 hover:text-slate-700">
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                            <p className="text-xs text-slate-400 font-semibold">{p.description}</p>
                          </div>
                          <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider', meta.cls)}>
                            <StatusIcon className="h-2.5 w-2.5" /> {meta.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn('rounded px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider', TYPE_META[p.type])}>{p.type}</span>
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 text-[9px] font-bold text-slate-600 dark:text-slate-350">{p.audience}</span>
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.2 text-[9px] font-bold text-brand-600">{p.discount} OFF</span>
                        </div>

                        {/* Progress */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] font-bold text-slate-400">
                            <span>{p.uses} / {p.limit} Uses</span>
                            <span>{pct}% Used</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 dark:border-slate-900 text-[10px] text-slate-400 font-bold">
                          <span>Expires: {p.expiry}</span>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon-xs"><Pencil className="h-3 w-3 text-slate-400" /></Button>
                            <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Delete clicked', message: 'Simulated promo deletion.' })}><Trash2 className="h-3 w-3 text-rose-500" /></Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* 2. BANNERS TAB CONTENT */}
        <TabsContent value="banners" className="space-y-6 mt-4">
          
          {/* Banners KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Banner Slots" value={banners.length.toString()} trend="placement nodes" icon={ImageIcon} gradient="blue" sub="across mobile platforms" />
            <StatCard label="Total Impressions" value="141,000" trend="views registered" icon={Users} gradient="green" sub="all visual slots" />
            <StatCard label="Total Banner Clicks" value="7,277" trend="+15% click growth" icon={MousePointerClick} gradient="purple" sub="user interest trigger" />
            <StatCard label="Avg. Click-Through Rate" value="5.1%" trend="conversion index" icon={TrendingUp} gradient="orange" sub="optimal target > 4.0%" />
          </div>

          {/* Banners List Grid */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <CardHeader className="border-b border-slate-100/60 dark:border-slate-850/50 pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Mobile Layout Banners</CardTitle>
              <CardDescription className="text-xs">Manage client-facing dashboard ads, custom slider images, and promotion campaign targets.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100/40 dark:border-slate-800/30">
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Banner ID</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Title Details</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Placement Slot</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Views</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Clicks</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">CTR (%)</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Target Area</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                      <th className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {banners.map((banner) => (
                      <tr key={banner.id} className="border-b border-slate-100/30 hover:bg-slate-50/50 dark:border-slate-800/10 dark:hover:bg-slate-900/10 transition-colors">
                        <td className="px-5 py-3.5 text-xs font-mono font-bold text-slate-450">{banner.id}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-12 rounded border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 flex items-center justify-center text-slate-400 shrink-0">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{banner.title}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <span className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-850 px-2 py-0.5">{banner.placement}</span>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-mono font-semibold text-slate-700 dark:text-slate-350">{banner.views.toLocaleString()}</td>
                        <td className="px-5 py-3.5 text-xs font-mono font-semibold text-slate-700 dark:text-slate-350">{banner.clicks.toLocaleString()}</td>
                        <td className="px-5 py-3.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{banner.ctr}%</span>
                          <div className="w-16 bg-slate-100 dark:bg-slate-800 h-1 rounded-full overflow-hidden mt-1">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(banner.ctr / 8) * 100}%` }} />
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400 font-semibold">{banner.targetArea}</td>
                        <td className="px-5 py-3.5 text-xs">
                          <button 
                            onClick={() => toggleBannerStatus(banner.id)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border transition-all",
                              banner.status === 'Active' 
                                ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-500" 
                                : "bg-amber-500/10 border-amber-500/35 text-amber-500"
                            )}
                          >
                            {banner.status}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Edit clicked', message: 'Simulated Banner Edit.' })}><Pencil className="h-3.5 w-3.5 text-slate-400" /></Button>
                            <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Delete clicked', message: 'Simulated Banner Delete.' })}><Trash2 className="h-3.5 w-3.5 text-rose-500" /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. CAMPAIGNS TAB CONTENT */}
        <TabsContent value="campaigns" className="space-y-6 mt-4">
          
          {/* Campaigns KPIs */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Marketing Budget" value="$8,500.00" trend="total funding" icon={DollarSign} gradient="blue" sub="across all active campaigns" />
            <StatCard label="Total Spent" value="$5,840.00" trend="68.7% burn rate" icon={DollarSign} gradient="orange" sub="used funds till date" />
            <StatCard label="Total Conversions" value="1,878" trend="goals reached" icon={CheckCircle2} gradient="green" sub="completed platform signups" />
            <StatCard label="Active Campaigns" value={campaigns.filter(c => c.status === 'Active').length.toString()} trend="live runs" icon={Megaphone} gradient="purple" sub="monitoring telemetry" />
          </div>

          {/* Campaigns Lists Grid */}
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
            <CardHeader className="border-b border-slate-100/60 dark:border-slate-850/50 pb-4">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Targeted Marketing Campaigns</CardTitle>
              <CardDescription className="text-xs">Monitor conversions, goal achievements, budgets and ROI of active promotions.</CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((c) => {
                  const percentConv = Math.round((c.conversions / c.conversionGoal) * 100);
                  const isCompleted = c.status === 'Completed';
                  const isPaused = c.status === 'Paused';
                  return (
                    <div key={c.id} className="border border-slate-200 dark:border-slate-850 rounded-2xl bg-white dark:bg-slate-950/20 p-4 space-y-4 shadow-sm relative group hover:border-emerald-500 dark:hover:border-emerald-500/40 transition-colors flex flex-col justify-between">
                      <div>
                        {/* Title line */}
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-mono text-[10px] font-bold text-slate-400">{c.id}</span>
                            <h4 className="text-sm font-black text-slate-850 dark:text-slate-100 mt-0.5">{c.name}</h4>
                          </div>
                          <span className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border",
                            isCompleted && "bg-slate-100 text-slate-400 border-slate-200",
                            isPaused && "bg-amber-500/10 text-amber-500 border-amber-500/25",
                            c.status === 'Active' && "bg-emerald-500/10 text-emerald-500 border-emerald-500/25"
                          )}>
                            {c.status}
                          </span>
                        </div>

                        {/* Metrics Grid */}
                        <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold">
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2 border border-slate-100 dark:border-slate-850/40">
                            <span className="text-[10px] font-bold text-slate-400 block">BUDGET LIMIT</span>
                            <span className="text-slate-800 dark:text-slate-200">${c.budget.toLocaleString()}</span>
                          </div>
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2 border border-slate-100 dark:border-slate-850/40">
                            <span className="text-[10px] font-bold text-slate-400 block">SPENT TO DATE</span>
                            <span className="text-slate-800 dark:text-slate-200">${c.spent.toLocaleString()}</span>
                          </div>
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2 border border-slate-100 dark:border-slate-850/40">
                            <span className="text-[10px] font-bold text-slate-400 block">CLICKS COUNT</span>
                            <span className="text-slate-800 dark:text-slate-200">{c.clicks.toLocaleString()}</span>
                          </div>
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2 border border-slate-100 dark:border-slate-850/40">
                            <span className="text-[10px] font-bold text-slate-400 block">CONVERSIONS</span>
                            <span className="text-emerald-500">{c.conversions} / {c.conversionGoal}</span>
                          </div>
                        </div>

                        {/* Progress */}
                        <div className="space-y-1 mt-4">
                          <div className="flex justify-between text-[9px] font-bold text-slate-400">
                            <span>Goal Conversion Target</span>
                            <span>{percentConv}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percentConv}%` }} />
                          </div>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-900 text-[10px] text-slate-400 font-bold mt-4">
                        <span>Dates: {c.startDate} to {c.endDate}</span>
                        <div className="flex gap-1.5">
                          {!isCompleted && (
                            <Button 
                              onClick={() => toggleCampaignStatus(c.id)}
                              variant="outline" 
                              size="xs" 
                              className="text-[9px] font-bold h-6 px-2 text-slate-600 dark:text-slate-350 border-slate-200 dark:border-slate-800"
                            >
                              {c.status === 'Active' ? 'Pause' : 'Resume'}
                            </Button>
                          )}
                          <Button variant="ghost" size="icon-xs" onClick={() => addToast({ title: 'Edit clicked', message: 'Simulated Campaign edit.' })}><Pencil className="h-3 w-3 text-slate-400" /></Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
