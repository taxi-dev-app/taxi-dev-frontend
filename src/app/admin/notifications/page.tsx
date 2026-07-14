'use client';

import { useState, useEffect } from 'react';
import {
  Bell,
  Send,
  Users,
  Smartphone,
  Clock,
  Sparkles,
  Trash2,
  Copy,
  Search,
  ChevronDown,
  Calendar,
  Play,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Layers,
  Cpu,
  Check,
  Inbox,
  Eye,
  RefreshCw,
  Sliders,
  X,
  ChevronRight,
  Info,
  ArrowUpRight,
  User,
  Car,
} from 'lucide-react';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

// ─── Types ────────────────────────────────────────────────────────────────────

type AudienceType = 'All Users' | 'Drivers' | 'Passengers' | 'VIP Level';
type NotificationType = 'Push' | 'In-App Modal' | 'SMS';
type NotificationPriority = 'High' | 'Normal' | 'Low';
type CampaignStatus = 'Sent' | 'Scheduled' | 'Draft' | 'Sending';

interface NotificationCampaign {
  id: string;
  title: string;
  message: string;
  audience: AudienceType;
  channel: NotificationType;
  priority: NotificationPriority;
  status: CampaignStatus;
  sentCount: number;
  openCount: number;
  sentAt: string;
  scheduledAt?: string;
  deeplink?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_CAMPAIGNS: NotificationCampaign[] = [
  {
    id: 'CAM-001',
    title: 'Rain Storm Surge Alert 🌧️',
    message: 'High demand alert in Phnom Penh! Drivers online now are earning up to 2.5× surge multipliers. Tap to view active zones.',
    audience: 'Drivers',
    channel: 'Push',
    priority: 'High',
    status: 'Sent',
    sentCount: 1420,
    openCount: 984,
    sentAt: 'Today, 14:30',
    deeplink: 'rtn://app/surge-zones',
  },
  {
    id: 'CAM-002',
    title: 'Unlock 25% Off Your Next 5 Rides! 🎁',
    message: 'Promo code VIP25 is now active! Get 25% off (up to $3) on your next 5 luxury rides this weekend. Safe travels!',
    audience: 'Passengers',
    channel: 'In-App Modal',
    priority: 'Normal',
    status: 'Sent',
    sentCount: 8400,
    openCount: 4210,
    sentAt: 'Yesterday, 10:15',
    deeplink: 'rtn://app/promos',
  },
  {
    id: 'CAM-003',
    title: 'Scheduled System Maintenance 🛠️',
    message: 'RTN Taxi App will undergo scheduled system upgrades on Sunday, June 1, from 02:00 to 04:00 AM ICT. Ride services may be briefly unavailable.',
    audience: 'All Users',
    channel: 'Push',
    priority: 'Low',
    status: 'Scheduled',
    sentCount: 0,
    openCount: 0,
    sentAt: 'Scheduled for Jun 1, 02:00',
    scheduledAt: '2026-06-01T02:00:00',
    deeplink: 'rtn://app/announcement',
  },
  {
    id: 'CAM-004',
    title: 'Complete Your KYC Verification Warning ⚠️',
    message: 'Action Required: Please re-upload your clear Driver License scan within 24 hours to prevent account suspension.',
    audience: 'Drivers',
    channel: 'SMS',
    priority: 'High',
    status: 'Sent',
    sentCount: 85,
    openCount: 78,
    sentAt: '2026-05-27 09:00',
    deeplink: 'rtn://app/kyc',
  },
  {
    id: 'CAM-005',
    title: 'New Luxury Fleet is Live! ✨',
    message: 'Discover our ultra-premium VIP sedan series now available in Phnom Penh. Experience gold-standard chauffeured trips.',
    audience: 'Passengers',
    channel: 'Push',
    priority: 'Normal',
    status: 'Draft',
    sentCount: 0,
    openCount: 0,
    sentAt: 'Draft',
    deeplink: 'rtn://app/fleet',
  },
];

const PRESETS = [
  {
    icon: '🌧️',
    label: 'Demand Surge Alert',
    title: 'Heavy Rain Surge is Active! 🌧️',
    message: 'Demand is spiking across Phnom Penh! Head to downtown zones now to unlock massive 2.0× surge multipliers.',
    audience: 'Drivers' as AudienceType,
    channel: 'Push' as NotificationType,
    priority: 'High' as NotificationPriority,
    deeplink: 'rtn://app/map-surge',
  },
  {
    icon: '🎁',
    label: 'Weekend Discount Promo',
    title: 'Weekend Special: 30% Off Luxury Rides! 🚗',
    message: 'Enjoy 30% off your next premium ride! Safe, executive-level travel at an exclusive weekend rate.',
    audience: 'Passengers' as AudienceType,
    channel: 'Push' as NotificationType,
    priority: 'Normal' as NotificationPriority,
    deeplink: 'rtn://app/promos',
  },
  {
    icon: '🛠️',
    label: 'System Maintenance',
    title: 'Scheduled System Maintenance 🛠️',
    message: 'We will be conducting crucial server updates tonight from 2:00 AM to 4:00 AM. Thank you for your patience.',
    audience: 'All Users' as AudienceType,
    channel: 'Push' as NotificationType,
    priority: 'Low' as NotificationPriority,
    deeplink: 'rtn://app/info',
  },
  {
    icon: '⚠️',
    label: 'KYC Expiry Reminder',
    title: 'KYC Document Expiring Soon! ⚠️',
    message: 'Your background check or insurance document is expiring in 3 days. Please upload updated credentials to keep driving.',
    audience: 'Drivers' as AudienceType,
    channel: 'SMS' as NotificationType,
    priority: 'High' as NotificationPriority,
    deeplink: 'rtn://app/kyc-upload',
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function NotificationKpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  cardBg,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: any;
  color: string;
  cardBg: string;
}) {
  return (
    <Card className={cn('premium-glow-card overflow-hidden border-slate-200/50 dark:border-slate-900/40 backdrop-blur-xl shadow-sm transition-all duration-300', cardBg)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          </div>
          <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl shadow-sm', color)}>
            <Icon className="h-4.5 w-4.5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500 font-medium">{subtitle}</p>
      </CardContent>
    </Card>
  );
}

export default function NotificationsPage() {
  const { openModal, closeModal } = useUIStore();
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>(MOCK_CAMPAIGNS);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AudienceType>('All Users');
  const [channel, setChannel] = useState<NotificationType>('Push');
  const [priority, setPriority] = useState<NotificationPriority>('Normal');
  const [deeplink, setDeeplink] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [isScheduled, setIsScheduled] = useState(false);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [audienceFilter, setAudienceFilter] = useState<'All' | AudienceType>('All');

  // Interactive Toast Feedback
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const applyPreset = (preset: typeof PRESETS[number]) => {
    setTitle(preset.title);
    setMessage(preset.message);
    setAudience(preset.audience);
    setChannel(preset.channel);
    setPriority(preset.priority);
    setDeeplink(preset.deeplink);
    showFeedback(`Template applied: ${preset.label}`);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) {
      showFeedback('Please fill out Title and Message', 'error');
      return;
    }

    const newCampaign: NotificationCampaign = {
      id: `CAM-${Math.floor(100 + Math.random() * 900)}`,
      title,
      message,
      audience,
      channel,
      priority,
      status: isScheduled ? 'Scheduled' : 'Sent',
      sentCount: isScheduled ? 0 : audience === 'Drivers' ? 1420 : audience === 'Passengers' ? 8400 : 9820,
      openCount: 0,
      sentAt: isScheduled
        ? `Scheduled for ${new Date(scheduleTime).toLocaleString()}`
        : 'Just now',
      scheduledAt: isScheduled ? scheduleTime : undefined,
      deeplink: deeplink || undefined,
    };

    setCampaigns((prev) => [newCampaign, ...prev]);
    showFeedback(isScheduled ? 'Push notification campaign scheduled!' : 'Push notification successfully broadcasted!');

    // Reset Composer Form
    setTitle('');
    setMessage('');
    setDeeplink('');
    setScheduleTime('');
    setIsScheduled(false);
  };

  const deleteCampaign = (id: string) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    showFeedback('Campaign record removed.');
  };

  // Calculations
  const stats = {
    totalSent: campaigns.reduce((acc, curr) => acc + curr.sentCount, 0),
    totalOpened: campaigns.reduce((acc, curr) => acc + curr.openCount, 0),
    activeCampaigns: campaigns.filter((c) => c.status === 'Sent' || c.status === 'Sending').length,
    scheduledCampaigns: campaigns.filter((c) => c.status === 'Scheduled').length,
  };

  const openRatePct = stats.totalSent > 0 ? Math.round((stats.totalOpened / stats.totalSent) * 100) : 0;

  const filteredCampaigns = campaigns.filter((c) => {
    const matchSearch =
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.message.toLowerCase().includes(search.toLowerCase()) ||
      c.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || c.status === statusFilter;
    const matchAudience = audienceFilter === 'All' || c.audience === audienceFilter;
    return matchSearch && matchStatus && matchAudience;
  });

  return (
    <div className="space-y-6">
      {/* Toast Banner */}
      {feedback && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-300 transform scale-100 translate-y-0',
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          )}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          <span className="text-sm font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Communications"
          title="Notification Center"
          description="Send global broadcasts, target custom driver classes, manage marketing notifications, and inspect engagement analytics."
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => showFeedback('Pushed real-time channel sync successfully')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-950/75 dark:text-slate-300 dark:hover:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Gateway
          </button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Deliveries"
          value={stats.totalSent.toLocaleString()}
          sub="Sent in last 30 days"
          icon={Send}
          gradient="blue"
        />
        <StatCard
          label="Average Open Rate"
          value={`${openRatePct}%`}
          sub="46.8% industry benchmark"
          icon={Sparkles}
          gradient="purple"
        />
        <StatCard
          label="Campaigns Executed"
          value={stats.activeCampaigns.toString()}
          sub={`${stats.scheduledCampaigns} campaigns pending`}
          icon={Layers}
          gradient="green"
        />
        <StatCard
          label="Active Channels"
          value="3 / 3"
          sub="Push · In-App Modal · SMS"
          icon={Smartphone}
          gradient="orange"
        />
      </div>

      {/* Preset Quick Templates Gallery */}
      <div className="space-y-2">
        <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="h-3 w-3 text-emerald-500" /> Quick Template Presets
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {PRESETS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => applyPreset(preset)}
              className="flex items-center gap-3 rounded-xl border border-slate-200/50 bg-white/70 p-3 text-left transition-all hover:scale-[1.02] hover:border-emerald-500/30 dark:border-slate-900/40 dark:bg-[#050b18]/80 group"
            >
              <span className="text-2xl">{preset.icon}</span>
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug group-hover:text-emerald-500 transition-colors">{preset.label}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-1">{preset.title}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Compose & Device Preview Panel Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Composer */}
        <Card className="premium-glow-card lg:col-span-7 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl transition-all duration-300">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Create Announcement
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSend} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Target Audience */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Choose Target Audience</label>
                  <div className="relative">
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value as AudienceType)}
                      className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-medium text-slate-700 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                    >
                      <option value="All Users">📢 All Users (Registered)</option>
                      <option value="Drivers">🚗 Drivers Only</option>
                      <option value="Passengers">🙋 Passengers Only</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                {/* Delivery Channel */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Delivery Channel</label>
                  <div className="relative">
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as NotificationType)}
                      className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-medium text-slate-700 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                    >
                      <option value="Push">🔔 System Push Notification</option>
                      <option value="In-App Modal">📱 In-App Lightbox Modal</option>
                      <option value="SMS">💬 SMS Gateway Carrier</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Title & Priority */}
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Campaign Header Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VIP Surge Multiplier 2.0x is live!"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-900 placeholder-slate-400/80 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 focus:ring-1 focus:ring-[#76e026]/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Priority</label>
                  <div className="relative">
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as NotificationPriority)}
                      className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-medium text-slate-700 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                    >
                      <option value="High">🔴 High</option>
                      <option value="Normal">🟡 Normal</option>
                      <option value="Low">🟢 Low</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Message Content */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Message Content</label>
                  <span className={cn('text-[10px] font-semibold', message.length > 140 ? 'text-amber-500' : 'text-slate-400')}>
                    {message.length} / 250 chars
                  </span>
                </div>
                <textarea
                  required
                  rows={3}
                  maxLength={250}
                  placeholder="Draft your clear, concise announcement. Use emoji elements to increase premium engagement rates..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-900 placeholder-slate-400/80 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 focus:ring-1 focus:ring-[#76e026]/20 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100"
                />
              </div>

              {/* Action Link / Deep Link */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Deep Link Action (Optional URI)</label>
                <input
                  type="text"
                  placeholder="rtn://app/custom-destination"
                  value={deeplink}
                  onChange={(e) => setDeeplink(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-mono text-slate-700 placeholder-slate-400/80 outline-none focus:border-slate-400 dark:focus:border-slate-600/60 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                />
              </div>

              {/* Scheduling Trigger Toggle */}
              <div className="rounded-xl border border-slate-200/50 dark:border-slate-800/60 p-3 space-y-3 bg-slate-50/50 dark:bg-slate-900/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-emerald-500" />
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Schedule Broadcast Delivery</p>
                      <p className="text-[10px] text-slate-400">Queue campaign for high-efficiency auto-dispatch</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsScheduled((v) => !v)}
                    className={cn(
                      'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
                      isScheduled ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                    )}
                  >
                    <span
                      className={cn(
                        'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                        isScheduled ? 'translate-x-5' : 'translate-x-0'
                      )}
                    />
                  </button>
                </div>

                {isScheduled && (
                  <div className="animate-fade-in pt-1">
                    <input
                      type="datetime-local"
                      required={isScheduled}
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                    />
                  </div>
                )}
              </div>

              {/* Form Submission Button */}
              <button
                type="submit"
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
              >
                <Send className="h-4 w-4" />
                {isScheduled ? 'Queue & Schedule Push Campaign' : 'Send Push Notification'}
              </button>
            </form>
          </CardContent>
        </Card>

        {/* Live Premium iOS/Android Device Lock Screen Mockup Preview */}
        <Card className="premium-glow-card lg:col-span-5 border-slate-200/50 dark:border-slate-900/40 bg-gradient-to-b from-slate-900/90 to-slate-950/95 backdrop-blur-xl overflow-hidden min-h-[460px] flex flex-col justify-between">
          <CardHeader className="border-b border-slate-800 pb-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Lockscreen Preview</span>
              <div className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[8px] font-bold text-slate-400 uppercase">Live Rendering</span>
              </div>
            </div>
          </CardHeader>
          
          <div className="flex-1 p-6 flex items-center justify-center relative">
            {/* Background screen wallpaper simulation */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.06),transparent_70%)] pointer-events-none" />

            {/* Smart Phone Shell Card Container */}
            <div className="w-full max-w-[270px] aspect-[9/18] rounded-[36px] border-4 border-slate-700 bg-slate-950 p-2.5 relative shadow-2xl flex flex-col justify-between overflow-hidden">
              {/* Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 h-4 w-28 bg-slate-700 rounded-b-xl z-20 flex items-center justify-center">
                <div className="h-1.5 w-1.5 rounded-full bg-slate-900" />
              </div>

              {/* Lockscreen Time Status */}
              <div className="text-center text-white pt-6 space-y-0.5 select-none z-10">
                <p className="text-3xl font-light tracking-tight">09:41</p>
                <p className="text-[8px] font-medium tracking-wider text-slate-300 uppercase">Friday, May 29</p>
              </div>

              {/* Rich Live Custom Notification Box mockup */}
              <div className="flex-1 flex items-center justify-center py-6 z-10">
                <div className="w-full rounded-2xl bg-white/10 dark:bg-black/40 border border-white/10 p-3 backdrop-blur-xl shadow-xl transition-all duration-300 transform scale-100 hover:scale-[1.03]">
                  <div className="flex items-start gap-2">
                    {/* Brand App Icon mockup */}
                    <div className="h-7 w-7 rounded-lg bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-md">
                      <span className="text-[10px] font-extrabold tracking-tighter">RTN</span>
                    </div>

                    {/* Notification content */}
                    <div className="flex-1 min-w-0 space-y-0.5 text-left">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-white tracking-wide truncate">
                          {title || 'System Alert 🚀'}
                        </span>
                        <span className="text-[7px] text-slate-400 font-medium">now</span>
                      </div>
                      <p className="text-[9px] text-slate-300 leading-relaxed break-words font-medium">
                        {message || 'Type message in composer on the left to see live mockup preview rendering in real time.'}
                      </p>
                    </div>
                  </div>

                  {deeplink && (
                    <div className="mt-2 pt-1.5 border-t border-white/5 flex items-center justify-between text-[7px] text-emerald-400 font-semibold uppercase tracking-wider">
                      <span>Interactive Link Included</span>
                      <ChevronRight className="h-2 w-2" />
                    </div>
                  )}
                </div>
              </div>

              {/* Lockscreen bottom bar */}
              <div className="pb-1 text-center select-none z-10">
                <div className="mx-auto h-1 w-20 rounded-full bg-white/40" />
              </div>
            </div>
          </div>

          <div className="bg-slate-950 p-4 border-t border-slate-900 space-y-2 text-[10px] text-slate-400">
            <div className="flex justify-between">
              <span>Channel Medium:</span>
              <span className="font-bold text-slate-300">{channel} Delivery</span>
            </div>
            <div className="flex justify-between">
              <span>Audience Target:</span>
              <span className="font-bold text-emerald-500">{audience}</span>
            </div>
            <div className="flex justify-between">
              <span>Priority Flag:</span>
              <span className="font-bold text-rose-400">{priority}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* History table card */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        {/* Toolbar header */}
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 py-4 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Monitor Delivery Status
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5">Audit engagement metrics and broadcast delivery history.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search campaigns…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-400 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
              />
            </div>

            {/* Audience filter select */}
            <div className="relative">
              <select
                value={audienceFilter}
                onChange={(e) => setAudienceFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
              >
                <option value="All">All Audiences</option>
                <option value="All Users">All Users</option>
                <option value="Drivers">Drivers Only</option>
                <option value="Passengers">Passengers Only</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>

            {/* Status pills filters */}
            <div className="flex items-center gap-1">
              {(['All', 'Sent', 'Scheduled', 'Draft'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-all',
                    statusFilter === status
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800/50 dark:text-slate-400'
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* List of campaigns */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800/40">
          {filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <Inbox className="h-10 w-10 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-semibold text-slate-400 dark:text-slate-500">No campaigns match your filter criteria.</p>
              <p className="text-xs text-slate-300 dark:text-slate-600">Draft a notification above to launch a new broadcast run.</p>
            </div>
          ) : (
            filteredCampaigns.map((camp) => {
              const openRate = camp.sentCount > 0 ? Math.round((camp.openCount / camp.sentCount) * 100) : 0;
              return (
                <div key={camp.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold font-mono text-emerald-500">{camp.id}</span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug truncate">{camp.title}</span>
                      
                      {/* Priority pill */}
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider',
                          camp.priority === 'High'
                            ? 'bg-rose-500/10 text-rose-500'
                            : camp.priority === 'Normal'
                            ? 'bg-amber-500/10 text-amber-500'
                            : 'bg-emerald-500/10 text-emerald-500'
                        )}
                      >
                        {camp.priority}
                      </span>

                      {/* Status indicator */}
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider',
                          camp.status === 'Sent'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : camp.status === 'Scheduled'
                            ? 'bg-sky-500/10 text-sky-400'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        )}
                      >
                        {camp.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium break-words max-w-3xl">
                      {camp.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {camp.audience}</span>
                      <span className="flex items-center gap-1"><Smartphone className="h-3 w-3" /> {camp.channel}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {camp.sentAt}</span>
                      {camp.deeplink && <span className="text-emerald-400 font-mono">Deeplink: {camp.deeplink}</span>}
                    </div>
                  </div>

                  {/* Campaign stats / engagement details */}
                  <div className="flex items-center gap-6 shrink-0 text-right">
                    {camp.status === 'Sent' && (
                      <div className="grid grid-cols-2 gap-4 text-center sm:text-right">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Delivered</p>
                          <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{camp.sentCount.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Open Rate</p>
                          <p className={cn('text-sm font-extrabold', openRate > 60 ? 'text-emerald-500' : 'text-emerald-500')}>
                            {openRate}%
                          </p>
                        </div>
                      </div>
                    )}

                    {camp.status === 'Scheduled' && (
                      <div className="text-center sm:text-right">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-sky-400">Queue Active</p>
                        <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">Awaiting Dispatch</p>
                      </div>
                    )}

                    {camp.status === 'Draft' && (
                      <div className="text-center sm:text-right">
                        <button
                          onClick={() => {
                            setTitle(camp.title);
                            setMessage(camp.message);
                            setAudience(camp.audience);
                            setChannel(camp.channel);
                            setPriority(camp.priority);
                            setDeeplink(camp.deeplink || '');
                            showFeedback('Draft loaded into Composer.');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900"
                        >
                          Edit Draft
                        </button>
                      </div>
                    )}

                    {/* Delete action button */}
                    <button
                      onClick={() => openModal('delete-confirm', {
                        title: 'Delete notification campaign?',
                        message: 'This removes the campaign record from notification history.',
                        itemLabel: `${camp.id} - ${camp.title}`,
                        confirmLabel: 'Delete Campaign',
                        closeModal,
                        onConfirm: () => deleteCampaign(camp.id),
                      })}
                      className="rounded-lg p-2 text-slate-400 transition-all hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/20"
                      title="Delete Campaign Record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30 text-[11px] text-slate-400 font-medium">
          <span>
            Showing <strong className="text-slate-600 dark:text-slate-300">{filteredCampaigns.length}</strong> of{' '}
            <strong className="text-slate-600 dark:text-slate-300">{campaigns.length}</strong> campaigns log records
          </span>
          <span>
            {campaigns.filter((c) => c.status === 'Sent').length} broadcasted · {campaigns.filter((c) => c.status === 'Scheduled').length} scheduled
          </span>
        </div>
      </Card>
    </div>
  );
}
