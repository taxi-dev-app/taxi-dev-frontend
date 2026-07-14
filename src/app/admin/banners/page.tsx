'use client';

import { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  Search,
  Upload,
  ExternalLink,
  CheckCircle2,
  Smartphone,
  ChevronRight,
  TrendingUp,
  Eye,
  BarChart3,
  Zap,
  Globe,
  Clock,
  X,
  MousePointerClick,
  Layers,
  ArrowUpRight,
  Play,
  PauseCircle,
  Signal,
  Wifi,
  Battery,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/stat-card';
import { useUIStore } from '@/store/ui';

// ─── Types ────────────────────────────────────────────────────────────────────

type BannerStatus = 'Published' | 'Scheduled' | 'Draft' | 'Expired';

interface BannerCampaign {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string;
  status: BannerStatus;
  impressions: number;
  clicks: number;
  ctr: string;
  startDate: string;
  endDate: string;
  audience: string;
  color: string; // accent color for the card
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const INITIAL_BANNERS: BannerCampaign[] = [
  {
    id: 'BAN-001',
    title: 'Water Festival Promotion 🌊',
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop&q=80',
    linkUrl: 'rtn://app/promos/water2026',
    status: 'Published',
    impressions: 48500,
    clicks: 6240,
    ctr: '12.8%',
    startDate: '2026-05-15',
    endDate: '2026-06-15',
    audience: 'All Passengers',
    color: '#3b82f6',
  },
  {
    id: 'BAN-002',
    title: 'Executive VIP Luxury Fleet ✨',
    imageUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=80',
    linkUrl: 'rtn://app/fleet/vip',
    status: 'Published',
    impressions: 32900,
    clicks: 4110,
    ctr: '12.5%',
    startDate: '2026-05-20',
    endDate: '2026-06-20',
    audience: 'Premium Users',
    color: '#a855f7',
  },
  {
    id: 'BAN-003',
    title: 'Rainy Season Safe Travel Guard 🌧️',
    imageUrl: 'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?w=800&auto=format&fit=crop&q=80',
    linkUrl: 'rtn://app/safety',
    status: 'Scheduled',
    impressions: 0,
    clicks: 0,
    ctr: '0%',
    startDate: '2026-06-10',
    endDate: '2026-07-10',
    audience: 'All Passengers',
    color: '#06b6d4',
  },
  {
    id: 'BAN-004',
    title: 'ABA Pay Cashback Campaign 💳',
    imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80',
    linkUrl: 'rtn://app/payment/aba',
    status: 'Draft',
    impressions: 0,
    clicks: 0,
    ctr: '0%',
    startDate: '2026-06-15',
    endDate: '2026-07-15',
    audience: 'New Users',
    color: '#f59e0b',
  },
];

// ─── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<BannerStatus, { label: string; dot: string; badge: string; icon: typeof Play }> = {
  Published: { label: 'Published', dot: 'bg-emerald-500 animate-pulse', badge: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500', icon: Play },
  Scheduled: { label: 'Scheduled', dot: 'bg-sky-400', badge: 'bg-sky-500/10 border-sky-500/25 text-sky-400', icon: Clock },
  Draft:     { label: 'Draft',     dot: 'bg-slate-400', badge: 'bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400', icon: PauseCircle },
  Expired:   { label: 'Expired',   dot: 'bg-rose-400', badge: 'bg-rose-500/10 border-rose-500/25 text-rose-400', icon: X },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

function StatusBadge({ status }: { status: BannerStatus }) {
  const c = STATUS_CONFIG[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider', c.badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', c.dot)} />
      {c.label}
    </span>
  );
}

// ─── CTR Mini Bar ─────────────────────────────────────────────────────────────

function CtrBar({ ctr, color }: { ctr: string; color: string }) {
  const pct = parseFloat(ctr);
  const [width, setWidth] = useState(0);
  useEffect(() => { const t = setTimeout(() => setWidth(pct), 100); return () => clearTimeout(t); }, [pct]);
  return (
    <div className="w-full h-1 rounded-full bg-slate-200/60 dark:bg-slate-800 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-1000"
        style={{ width: `${Math.min(width * 5, 100)}%`, backgroundColor: color }}
      />
    </div>
  );
}

// ─── Phone Mockup ─────────────────────────────────────────────────────────────

function PhoneMockup({ banner }: { banner: BannerCampaign | null }) {
  return (
    <div className="flex flex-col items-center w-full">
      {/* Glow behind phone */}
      <div className="relative" style={{ filter: banner ? `drop-shadow(0 24px 40px ${banner.color}44)` : undefined }}>
        {/* Phone shell */}
        <div className="relative w-[200px] rounded-[40px] border-[6px] border-slate-800 bg-slate-950 shadow-[0_32px_80px_rgba(0,0,0,0.6)] overflow-hidden" style={{ height: '400px' }}>
          {/* Dynamic Island */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 h-5 w-24 bg-black rounded-full z-30 flex items-center justify-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-slate-700" />
            <div className="h-3 w-3 rounded-full bg-slate-800 border border-slate-700" />
          </div>

          {/* Status bar */}
          <div className="flex justify-between items-center px-4 pt-3 pb-1 text-white select-none z-20 relative">
            <span className="text-[8px] font-bold">09:41</span>
            <div className="flex items-center gap-1">
              <Signal className="h-2.5 w-2.5" />
              <Wifi className="h-2.5 w-2.5" />
              <Battery className="h-2.5 w-2.5" />
            </div>
          </div>

          {/* App header */}
          <div className="px-4 pb-2 text-white">
            <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider">Good Morning</p>
            <p className="text-sm font-black leading-tight">Chann Dara 👋</p>
          </div>

          {/* Service quick picks */}
          <div className="grid grid-cols-3 gap-1 px-3 mb-2.5">
            {[{ e: '🚗', l: 'Car' }, { e: '🛺', l: 'TukTuk' }, { e: '🛵', l: 'Moto' }].map(({ e, l }) => (
              <div key={l} className="rounded-xl bg-white/5 border border-white/8 p-2 text-center">
                <span className="text-[14px] block leading-none">{e}</span>
                <span className="text-[6px] font-bold text-slate-300 block mt-0.5">{l}</span>
              </div>
            ))}
          </div>

          {/* BANNER SLOT */}
          <div className="px-3">
            {banner ? (
              <div className="relative w-full rounded-xl overflow-hidden" style={{ aspectRatio: '16/8' }}>
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-2">
                  <p className="text-[7px] font-black text-white line-clamp-1 leading-tight">{banner.title}</p>
                  <div className="flex items-center gap-0.5 mt-0.5">
                    <span className="text-[5px] font-bold text-emerald-400 uppercase tracking-wider">Tap for offer</span>
                    <ChevronRight className="h-2 w-2 text-emerald-400" />
                  </div>
                </div>
                {/* Live badge */}
                {banner.status === 'Published' && (
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 bg-black/60 backdrop-blur-sm rounded-full px-1.5 py-0.5">
                    <span className="h-1 w-1 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-[5px] font-bold text-white uppercase">Live</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full rounded-xl bg-slate-800/60 border border-white/5 flex items-center justify-center" style={{ aspectRatio: '16/8' }}>
                <ImageIcon className="h-6 w-6 text-slate-600" />
              </div>
            )}
          </div>

          {/* Promo row */}
          <div className="px-3 mt-2.5">
            <p className="text-[6px] font-bold uppercase text-slate-500 mb-1.5 tracking-wider">Promotions</p>
            <div className="rounded-xl bg-white/5 border border-white/8 p-2 flex items-center gap-2">
              <div className="h-5 w-5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-[10px] shrink-0">🎁</div>
              <div className="min-w-0 flex-1">
                <p className="text-[6.5px] font-black text-white truncate">{banner?.title ?? 'Promotional offers loading…'}</p>
                <p className="text-[5px] text-slate-500 mt-0.5">Code: RTN2026</p>
              </div>
              <ChevronRight className="h-2 w-2 text-slate-600 shrink-0" />
            </div>
          </div>

          {/* Bottom nav bar */}
          <div className="absolute bottom-0 inset-x-0 flex justify-around items-center px-3 py-2 border-t border-white/5 bg-slate-950/80 backdrop-blur-sm">
            {['🏠', '🔍', '📋', '👤'].map((e, i) => (
              <div key={i} className={cn('text-[13px] p-1.5 rounded-full', i === 0 && 'bg-white/10')}>
                {e}
              </div>
            ))}
          </div>

          {/* Home indicator */}
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 h-0.5 w-14 bg-white/25 rounded-full" />
        </div>

        {/* Side buttons */}
        <div className="absolute -right-2 top-16 h-8 w-1 bg-slate-700 rounded-r-full" />
        <div className="absolute -left-2 top-14 h-5 w-1 bg-slate-700 rounded-l-full" />
        <div className="absolute -left-2 top-22 h-5 w-1 bg-slate-700 rounded-l-full" />
        <div className="absolute -left-2 top-30 h-5 w-1 bg-slate-700 rounded-l-full" />
      </div>

      {/* Banner name under phone */}
      {banner && (
        <div className="mt-5 text-center space-y-1 max-w-[200px]">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Previewing</p>
          <p className="text-sm font-black text-white leading-tight line-clamp-2">{banner.title}</p>
          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold', STATUS_CONFIG[banner.status].badge)}>
            <span className={cn('h-1 w-1 rounded-full', STATUS_CONFIG[banner.status].dot)} />
            {STATUS_CONFIG[banner.status].label}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BannerManagementPage() {
  const { addToast, openModal, closeModal } = useUIStore();

  const [banners, setBanners] = useState<BannerCampaign[]>(INITIAL_BANNERS);
  const [previewBanner, setPreviewBanner] = useState<BannerCampaign | null>(INITIAL_BANNERS[0]);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BannerStatus>('All');

  // Create form
  const [title, setTitle]       = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl]   = useState('');
  const [startDate, setStartDate] = useState('2026-06-01');
  const [endDate, setEndDate]     = useState('2026-06-30');
  const [formStatus, setFormStatus] = useState<'Published' | 'Scheduled' | 'Draft'>('Published');
  const [audience, setAudience]     = useState('All Passengers');

  const ACCENT_COLORS = ['#3b82f6', '#a855f7', '#06b6d4', '#f59e0b', '#10b981', '#f43f5e'];
  const [accentColor, setAccentColor] = useState(ACCENT_COLORS[0]);

  const stats = {
    totalImpressions: banners.reduce((s, b) => s + b.impressions, 0),
    totalClicks:      banners.reduce((s, b) => s + b.clicks, 0),
    activeCampaigns:  banners.filter((b) => b.status === 'Published').length,
    avgCtr:           (banners.filter((b) => b.impressions > 0).reduce((s, b) => s + parseFloat(b.ctr), 0) / Math.max(1, banners.filter((b) => b.impressions > 0).length)).toFixed(1) + '%',
  };

  const filtered = banners.filter((b) => {
    const q = search.toLowerCase();
    const matchSearch = b.title.toLowerCase().includes(q) || b.id.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || b.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !imageUrl) {
      addToast({ title: 'Validation Error', message: 'Title and Image URL are required.', type: 'warning' });
      return;
    }
    const nb: BannerCampaign = {
      id: `BAN-${Math.floor(100 + Math.random() * 900)}`,
      title, imageUrl,
      linkUrl: linkUrl || 'rtn://app/home',
      status: formStatus,
      impressions: 0, clicks: 0, ctr: '0%',
      startDate, endDate, audience,
      color: accentColor,
    };
    setBanners((p) => [nb, ...p]);
    setPreviewBanner(nb);
    setShowCreate(false);
    setTitle(''); setImageUrl(''); setLinkUrl('');
    addToast({ title: '🚀 Banner Created', message: `"${title}" set to ${formStatus}.`, type: 'success' });
  };

  const handleDelete = (id: string) => {
    const banner = banners.find((b) => b.id === id);
    openModal('delete-confirm', {
      title: 'Delete banner campaign?',
      message: 'This removes the banner campaign from the admin list and passenger app campaign queue.',
      itemLabel: banner ? `${banner.id} - ${banner.title}` : id,
      confirmLabel: 'Delete Banner',
      closeModal,
      onConfirm: () => {
        setBanners((p) => p.filter((b) => b.id !== id));
        if (previewBanner?.id === id) setPreviewBanner(null);
        addToast({ title: 'Banner Removed', message: 'The campaign has been deleted.', type: 'info' });
      },
    });
  };

  const handlePublish = (id: string) => {
    setBanners((p) => p.map((b) => b.id === id ? { ...b, status: 'Published' as const } : b));
    if (previewBanner?.id === id) setPreviewBanner((p) => p ? { ...p, status: 'Published' } : null);
    addToast({ title: '🚀 Published!', message: 'Banner is now live in the passenger app.', type: 'success' });
  };

  return (
    <div className="space-y-7 pb-16">

      {/* ── Page Header ── */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#76e026]" />
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400 font-bold">Marketing & Campaigns</p>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Banner Management</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-xl">
            Design, schedule, and publish in-app advertising banners. Preview exactly how they appear on the passenger home feed.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 shrink-0 gap-2 rounded-xl px-5 py-2.5 text-sm font-black text-[#0a1a00] shadow-lg shadow-[#76e026]/25 hover:bg-[#63c01e] hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {/* ── KPI Hero Row ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {([
          {
            label: 'Total Impressions',
            value: fmt(stats.totalImpressions),
            full: stats.totalImpressions.toLocaleString(),
            icon: Eye,
            trend: '+18.2%',
            gradient: 'blue',
          },
          {
            label: 'Total Clicks',
            value: fmt(stats.totalClicks),
            full: stats.totalClicks.toLocaleString(),
            icon: MousePointerClick,
            trend: '+24.6%',
            gradient: 'purple',
          },
          {
            label: 'Active Campaigns',
            value: stats.activeCampaigns,
            full: `${stats.activeCampaigns} live`,
            icon: Zap,
            trend: 'Live Now',
            gradient: 'green',
          },
          {
            label: 'Avg. Click-Through',
            value: stats.avgCtr,
            full: 'Click-through rate',
            icon: BarChart3,
            trend: '+3.1%',
            gradient: 'orange',
          },
        ] as const).map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={s.value}
            sub={s.full}
            trend={s.trend}
            icon={s.icon}
            gradient={s.gradient}
          />
        ))}
      </div>

      {/* ── Create Campaign Drawer ── */}
      {showCreate && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/50 bg-white shadow-2xl dark:border-slate-800/60 dark:bg-[#080f1e]">
          {/* Header band */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#76e026]/15 to-transparent border-b border-emerald-500/20 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/25">
                <Upload className="h-4 w-4 text-emerald-500" />
              </div>
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">Upload New Advertising Banner</p>
                <p className="text-[10px] text-slate-400">Recommended aspect ratio: 16:9 (1200×675px)</p>
              </div>
            </div>
            <button
              onClick={() => setShowCreate(false)}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleCreate} className="p-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Campaign Title</label>
                <input
                  placeholder="e.g. Water Festival Special Offer"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-500"
                />
              </div>

              {/* Image URL */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Banner Image URL</label>
                <div className="relative">
                  <input
                    placeholder="https://images.unsplash.com/…"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-500"
                  />
                  <ImageIcon className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {/* Deep Link */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Deep Link URL</label>
                <div className="relative">
                  <input
                    placeholder="rtn://app/promos/waterfestival"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white dark:placeholder-slate-500"
                  />
                  <Globe className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              {/* Start / End */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white"
                />
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Publish State</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full h-10 appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white"
                >
                  <option value="Published">🟢 Published — Live immediately</option>
                  <option value="Scheduled">🔵 Scheduled — Future trigger</option>
                  <option value="Draft">⚪ Draft — In review</option>
                </select>
              </div>

              {/* Audience */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Target Audience</label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full h-10 appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-white"
                >
                  <option>All Passengers</option>
                  <option>New Users</option>
                  <option>Premium Users</option>
                  <option>Phnom Penh Only</option>
                  <option>Siem Reap Only</option>
                </select>
              </div>

              {/* Accent color */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Card Accent Color</label>
                <div className="flex items-center gap-2 pt-1">
                  {ACCENT_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setAccentColor(c)}
                      className={cn(
                        'h-6 w-6 rounded-full border-2 transition-all',
                        accentColor === c ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Image preview strip */}
            {imageUrl && (
              <div className="flex items-center gap-4 rounded-xl border border-slate-200/60 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="h-16 w-28 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                  <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Image Preview</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-xs">{imageUrl}</p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <Sparkles className="h-3 w-3 text-emerald-500" />
                    <span className="text-[10px] text-slate-400">Best at 1200×675px (16:9) for crisp rendering.</span>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 justify-end border-t border-slate-100 dark:border-slate-800/40 pt-4">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 gap-2 rounded-xl px-6 py-2.5 text-sm font-black text-[#0a1a00] shadow-md shadow-[#76e026]/25 hover:bg-[#63c01e]"
              >
                <Zap className="h-4 w-4" />
                Create Campaign
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Main Content: Campaign Cards + Device Preview ── */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">

        {/* ── LEFT: Campaign Cards ── */}
        <div className="xl:col-span-7 space-y-4">

          {/* Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search campaigns…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 rounded-xl border border-slate-200/80 bg-white/80 pl-10 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none transition focus:border-slate-400 dark:focus:border-slate-600/50 focus:ring-2 focus:ring-[#76e026]/15 dark:border-slate-800 dark:bg-[#050b18]/80 dark:text-slate-200 dark:placeholder-slate-500 backdrop-blur-xl"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['All', 'Published', 'Scheduled', 'Draft'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all',
                    statusFilter === f
                      ? 'bg-emerald-500 text-[#0a1a00] shadow-sm shadow-[#76e026]/25'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Campaign count */}
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {filtered.length} Campaign{filtered.length !== 1 ? 's' : ''} {statusFilter !== 'All' ? `· ${statusFilter}` : ''}
          </p>

          {/* Cards */}
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                <ImageIcon className="h-10 w-10 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-semibold text-slate-400">No campaigns match your filters.</p>
              </div>
            ) : filtered.map((b) => {
              const isSelected = previewBanner?.id === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setPreviewBanner(b)}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl border transition-all duration-200 cursor-pointer',
                    isSelected
                      ? 'border-emerald-500/40 shadow-lg shadow-[#76e026]/10 bg-white dark:bg-[#080f1e]'
                      : 'border-slate-200/60 hover:border-slate-300 bg-white/70 dark:border-slate-800/60 dark:bg-[#050b18]/70 dark:hover:border-slate-700 hover:shadow-md'
                  )}
                >
                  {/* Selected accent bar */}
                  {isSelected && (
                    <div className="absolute left-0 inset-y-0 w-1 rounded-r" style={{ backgroundColor: b.color }} />
                  )}

                  <div className="flex gap-4 p-4 pl-5">
                    {/* Thumbnail */}
                    <div className="relative h-20 w-32 shrink-0 rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-800 shadow-sm">
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      {/* Status overlay */}
                      {b.status === 'Published' && (
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-0.5 bg-black/50 backdrop-blur-sm rounded-full px-1.5 py-0.5">
                          <span className="h-1 w-1 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-[5px] font-bold text-white uppercase">Live</span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-black text-slate-900 dark:text-white line-clamp-1">{b.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-[9px] text-slate-400">{b.id}</span>
                            <span className="text-[9px] text-slate-300 dark:text-slate-700">·</span>
                            <span className="text-[9px] text-slate-400 flex items-center gap-0.5">
                              <Globe className="h-2.5 w-2.5" /> {b.audience}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={b.status} />
                      </div>

                      {/* Stats row */}
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Impressions', value: fmt(b.impressions), icon: Eye },
                          { label: 'Clicks', value: fmt(b.clicks), icon: MousePointerClick },
                          { label: 'CTR', value: b.ctr, icon: BarChart3, highlight: b.impressions > 0 },
                        ].map(({ label, value, icon: Ic, highlight }) => (
                          <div key={label}>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-0.5">
                              <Ic className="h-2.5 w-2.5" /> {label}
                            </p>
                            <p className={cn('text-sm font-black font-mono', highlight ? 'text-emerald-500' : 'text-slate-800 dark:text-slate-100')}>
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* CTR bar */}
                      <CtrBar ctr={b.ctr} color={b.color} />

                      {/* Timeline + actions */}
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-[10px] text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {b.startDate} → {b.endDate}
                        </span>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {b.status !== 'Published' && (
                            <button
                              onClick={() => handlePublish(b.id)}
                              className="flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:hover:bg-emerald-950/40 transition-all"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Publish
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(b.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/20 transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setPreviewBanner(b)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-500 transition-all"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer count */}
          <p className="text-[10px] text-slate-400 text-center pt-1">
            Showing {filtered.length} of {banners.length} banner campaigns
          </p>
        </div>

        {/* ── RIGHT: Device Preview ── */}
        <div className="xl:col-span-5 xl:sticky xl:top-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200/50 dark:border-slate-900/40 bg-gradient-to-b from-slate-900 via-slate-950 to-[#030712]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                <Smartphone className="h-3.5 w-3.5 text-emerald-500" />
                Passenger App Preview
              </span>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-black text-emerald-500 uppercase tracking-wider">
                Live Mockup
              </span>
            </div>

            {/* Phone + telemetry */}
            <div className="p-6 space-y-6 flex flex-col items-center">
              <PhoneMockup banner={previewBanner} />

              {/* Deep-link telemetry */}
              {previewBanner && (
                <div className="w-full space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Campaign Analytics</p>
                      <p className="text-sm font-black text-white mt-0.5 line-clamp-1">{previewBanner.title}</p>
                    </div>
                    <span
                      className="text-[8px] font-mono font-bold px-2 py-1 rounded-lg border"
                      style={{ color: previewBanner.color, borderColor: `${previewBanner.color}40`, backgroundColor: `${previewBanner.color}15` }}
                    >
                      {previewBanner.id}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Impressions', value: previewBanner.impressions.toLocaleString(), sub: 'views' },
                      { label: 'Clicks', value: previewBanner.clicks.toLocaleString(), sub: 'taps' },
                      { label: 'CTR', value: previewBanner.ctr, sub: 'click-through', highlight: true },
                    ].map(({ label, value, sub, highlight }) => (
                      <div key={label} className="rounded-xl border border-slate-800 bg-slate-950/50 p-2.5 text-center">
                        <p className="text-[8px] text-slate-500 uppercase tracking-wider">{label}</p>
                        <p className={cn('text-base font-black font-mono mt-1', highlight ? 'text-emerald-400' : 'text-white')}>{value}</p>
                        <p className="text-[7px] text-slate-600 mt-0.5">{sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-3 space-y-2 text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                        <ExternalLink className="h-3 w-3" /> Deep Link
                      </span>
                      <span className="font-mono text-emerald-500 truncate max-w-[180px]">{previewBanner.linkUrl}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                        <Globe className="h-3 w-3" /> Audience
                      </span>
                      <span className="text-slate-300 font-semibold">{previewBanner.audience}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                        <Calendar className="h-3 w-3" /> Active Period
                      </span>
                      <span className="text-slate-300 font-semibold">{previewBanner.startDate} → {previewBanner.endDate}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                        <Layers className="h-3 w-3" /> Status
                      </span>
                      <StatusBadge status={previewBanner.status} />
                    </div>
                  </div>

                  {/* Action */}
                  {previewBanner.status !== 'Published' && (
                    <button
                      onClick={() => handlePublish(previewBanner.id)}
                      className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 w-full flex gap-2 rounded-xl py-2.5 text-sm font-black text-[#0a1a00] hover:bg-[#63c01e]"
                    >
                      <ArrowUpRight className="h-4 w-4" /> Publish to App Now
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
