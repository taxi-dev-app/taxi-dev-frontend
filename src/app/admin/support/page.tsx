'use client';

import { useState } from 'react';
import {
  LifeBuoy,
  Search,
  ChevronDown,
  Clock,
  AlertTriangle,
  CheckCircle2,
  User,
  Car,
  ShieldAlert,
  DollarSign,
  MapPin,
  MessageSquare,
  Send,
  FileText,
  Lock,
  Phone,
  Archive,
  HelpCircle,
  Briefcase,
  Users,
  RefreshCw,
  PlusCircle,
  X,
  TrendingUp,
} from 'lucide-react';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';


// ─── Types ────────────────────────────────────────────────────────────────────

type TicketCategory = 'Lost & Found' | 'Fare Dispute' | 'Safety Alert' | 'App Issue' | 'General';
type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low';
type TicketStatus = 'Open' | 'In Progress' | 'Resolved';

interface Message {
  id: string;
  sender: 'Admin' | 'Passenger' | 'Driver' | 'System';
  senderName: string;
  message: string;
  timestamp: string;
  isPrivate?: boolean;
}

interface SupportTicket {
  id: string;
  title: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  passenger: { name: string; email: string; phone: string };
  driver: { name: string; vehicle: string; rating: number };
  rideId: string;
  note: string;
  createdAt: string;
  messages: Message[];
  lostItemName?: string;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_TICKETS: SupportTicket[] = [
  {
    id: 'CASE-7201',
    title: 'iPhone 15 Pro Max Left in Seat 📱',
    category: 'Lost & Found',
    priority: 'High',
    status: 'Open',
    passenger: { name: 'Selena K.', email: 'selena.k@example.com', phone: '+855 12 778 990' },
    driver: { name: 'Nina Grace', vehicle: 'Toyota Camry (Gold) · RTN-7798', rating: 4.9 },
    rideId: 'R-1001',
    note: 'Passenger claims the device slipped under the front passenger seat during the premium airport transfer ride.',
    createdAt: '12 min ago',
    lostItemName: 'iPhone 15 Pro Max Titanium',
    messages: [
      { id: 'm1', sender: 'System', senderName: 'RTN Dispatch', message: 'Case created. Assigned automatically to VIP Tier-1 support.', timestamp: '12 min ago' },
      { id: 'm2', sender: 'Passenger', senderName: 'Selena K.', message: 'Hi, I definitely left my phone in the back seat. Can you check with Nina? It was a dark titanium color.', timestamp: '10 min ago' },
    ],
  },
  {
    id: 'CASE-7195',
    title: 'Fare Dispute — Toll Charges 💸',
    category: 'Fare Dispute',
    priority: 'Medium',
    status: 'In Progress',
    passenger: { name: 'Mason R.', email: 'mason.r@example.com', phone: '+855 98 443 112' },
    driver: { name: 'Elijah Ray', vehicle: 'VIP Lexus RX350 · RTN-0909', rating: 4.3 },
    rideId: 'R-0999',
    note: 'Driver charged an extra $5.00 for the toll road bridge bypass without passenger consent.',
    createdAt: '1 hr ago',
    messages: [
      { id: 'm1', sender: 'Passenger', senderName: 'Mason R.', message: 'The toll bridge is only $2.00, why did Elijah charge $5.00 extra? Please issue a partial refund.', timestamp: '1 hr ago' },
      { id: 'm2', sender: 'Admin', senderName: 'Main Admin', message: 'Reviewing toll gate transit logs for ride R-0999.', timestamp: '20 min ago', isPrivate: true },
    ],
  },
  {
    id: 'CASE-7205',
    title: 'Speeding & Reckless Driving Report 🚨',
    category: 'Safety Alert',
    priority: 'Critical',
    status: 'Open',
    passenger: { name: 'Dara Chan', email: 'dara.c@example.com', phone: '+855 11 889 001' },
    driver: { name: 'Kosal Vuthy', vehicle: 'TukTuk Executive · RTN-8812', rating: 3.8 },
    rideId: 'R-1044',
    note: 'Passenger reported driver was traveling at double the speed limit and ignored multiple traffic lights in central Phnom Penh.',
    createdAt: '5 min ago',
    messages: [
      { id: 'm1', sender: 'System', senderName: 'Safety Engine', message: 'Critical Alert! Telemetry verified speeds exceeding 90km/h in urban zone.', timestamp: '5 min ago' },
      { id: 'm2', sender: 'Passenger', senderName: 'Dara Chan', message: 'I was extremely terrified. The driver almost hit a pedestrian at the intersection. Please stop him!', timestamp: '4 min ago' },
    ],
  },
  {
    id: 'CASE-7150',
    title: 'Payment gateway checkout failed',
    category: 'App Issue',
    priority: 'Low',
    status: 'Resolved',
    passenger: { name: 'Sokha Meng', email: 'sokha@example.com', phone: '+855 77 122 344' },
    driver: { name: 'Unassigned', vehicle: 'N/A', rating: 0 },
    rideId: 'None',
    note: 'ABA Pay checkout returned error code 503 during dynamic KHQR matching generation.',
    createdAt: 'Yesterday',
    messages: [
      { id: 'm1', sender: 'Passenger', senderName: 'Sokha Meng', message: 'App says ABA pay unavailable, had to pay cash.', timestamp: 'Yesterday' },
      { id: 'm2', sender: 'Admin', senderName: 'Main Admin', message: 'Resolved gateway batch connection timeouts with banking partner.', timestamp: 'Yesterday' },
    ],
  },
];

const CATEGORY_META: Record<TicketCategory, { icon: typeof HelpCircle; cls: string; bg: string }> = {
  'Lost & Found': { icon: Briefcase, cls: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20', bg: 'bg-indigo-500/10' },
  'Fare Dispute': { icon: DollarSign, cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', bg: 'bg-emerald-500/10' },
  'Safety Alert': { icon: ShieldAlert, cls: 'text-rose-400 bg-rose-500/10 border-rose-500/20', bg: 'bg-rose-500/10' },
  'App Issue':    { icon: FileText, cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20', bg: 'bg-amber-500/10' },
  'General':      { icon: HelpCircle, cls: 'text-slate-400 bg-slate-500/10 border-slate-500/20', bg: 'bg-slate-500/10' },
};

const PRIORITY_META: Record<TicketPriority, { cls: string; pulse?: boolean }> = {
  Critical: { cls: 'bg-rose-500/15 text-rose-500 border-rose-500/30', pulse: true },
  High:     { cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
  Medium:   { cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  Low:      { cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
};

const STATUS_META: Record<TicketStatus, { cls: string; text: string }> = {
  Open:        { cls: 'bg-rose-500/10 text-rose-400 border-rose-500/20', text: 'Open Case' },
  'In Progress': { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20', text: 'Active Audit' },
  Resolved:    { cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', text: 'Closed' },
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SupportPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [tickets, setTickets] = useState<SupportTicket[]>(MOCK_TICKETS);
  const [selectedId, setSelectedId] = useState<string>(MOCK_TICKETS[0].id);
  const [inputText, setInputText] = useState('');
  const [isPrivateNote, setIsPrivateNote] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | TicketCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');

  // Interactive Action Toast
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const selectedTicket = tickets.find((t) => t.id === selectedId) || tickets[0];

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      sender: isPrivateNote ? 'Admin' : 'Admin',
      senderName: 'Main Admin (You)',
      message: inputText,
      timestamp: 'Just now',
      isPrivate: isPrivateNote || undefined,
    };

    setTickets((prev) =>
      prev.map((ticket) => {
        if (ticket.id === selectedTicket.id) {
          return {
            ...ticket,
            status: ticket.status === 'Open' ? 'In Progress' : ticket.status,
            messages: [...ticket.messages, newMessage],
          };
        }
        return ticket;
      })
    );

    setInputText('');
    showFeedback(isPrivateNote ? 'Private internal note logged.' : 'Support reply successfully broadcasted to rider.');
  };

  const updateTicketStatus = (status: TicketStatus) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === selectedTicket.id ? { ...t, status } : t))
    );
    showFeedback(`Ticket state transitioned to: ${status}`);
  };

  const refundFare = () => {
    if (selectedTicket.rideId === 'None') {
      showFeedback('No valid ride session linked for fare refund.', 'error');
      return;
    }
    showFeedback(`Refund of $18.60 initiated for Ride ${selectedTicket.rideId}!`);
    updateTicketStatus('Resolved');
  };

  const filteredTickets = tickets.filter((t) => {
    const q = search.toLowerCase();
    const matchSearch =
      t.title.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.passenger.name.toLowerCase().includes(q) ||
      t.driver.name.toLowerCase().includes(q);
    const matchCat = catFilter === 'All' || t.category === catFilter;
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Toast popup alerts */}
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
          eyebrow="Helpdesk Escalation"
          title="Disputes & VIP Support"
          description="Resolve passenger fare disputes, track lost items, inspect safety incidents, and chat directly with driver/rider parties."
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => showFeedback('Re-indexed support queue')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-950/75 dark:text-slate-300 dark:hover:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Queue
          </button>
        </div>
      </div>

      {/* Stats Counters Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Incidents"
          value={tickets.filter((t) => t.status === 'Open').length}
          icon={AlertTriangle}
          gradient="red"
        />
        <StatCard
          label="Active Audits"
          value={tickets.filter((t) => t.status === 'In Progress').length}
          icon={Clock}
          gradient="purple"
        />
        <StatCard
          label="Response Speed"
          value="14m"
          icon={TrendingUp}
          gradient="green"
        />
        <StatCard
          label="Total Cases Settle"
          value="92.4%"
          icon={CheckCircle2}
          gradient="orange"
        />
      </div>

      {/* Main Workspace splitscreen */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Side: Ticket selector queue */}
        <Card className="premium-glow-card lg:col-span-5 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl overflow-hidden" padding="none">
          <div className="p-4 border-b border-slate-100/60 dark:border-slate-800/40 space-y-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ticket cases…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
              />
            </div>

            {/* Quick Filter Selectors */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Lost & Found', 'Fare Dispute', 'Safety Alert', 'App Issue'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCatFilter(cat)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition-all',
                    catFilter === cat
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200/80 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:bg-slate-800/80'
                  )}
                >
                  {cat === 'All' ? 'All categories' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket queue list */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/30 max-h-[460px] overflow-y-auto scrollbar-thin">
            {filteredTickets.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 space-y-2">
                <Archive className="h-8 w-8 mx-auto opacity-45" />
                <p className="text-xs font-bold uppercase tracking-wider">Helpdesk is clear</p>
                <p className="text-[10px] text-slate-300 dark:text-slate-600">No support tickets match filters.</p>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = t.id === selectedTicket.id;
                const catMeta = CATEGORY_META[t.category];
                const prioMeta = PRIORITY_META[t.priority];
                const statusMeta = STATUS_META[t.status];
                const CatIcon = catMeta.icon;

                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={cn(
                      'w-full p-4 text-left flex items-start gap-3 transition-colors border-l-[3px]',
                      isSelected
                        ? 'bg-slate-50/80 dark:bg-slate-900/35 border-emerald-500'
                        : 'border-transparent hover:bg-slate-50/40 dark:hover:bg-slate-900/10'
                    )}
                  >
                    {/* Visual indicators */}
                    <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5', catMeta.bg)}>
                      <CatIcon className={cn('h-4 w-4', catMeta.cls.split(' ')[0])} />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[10px] font-bold font-mono text-emerald-500 dark:text-emerald-400">{t.id}</span>
                        <span className="text-[9px] font-bold tracking-wider uppercase text-slate-400">{t.createdAt}</span>
                      </div>
                      <p className={cn('text-xs font-bold leading-snug truncate', isSelected ? 'text-slate-950 dark:text-white' : 'text-slate-800 dark:text-slate-200')}>
                        {t.title}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className={cn('inline-flex items-center rounded-full px-2 py-0.2 text-[8px] font-bold uppercase tracking-wider border', prioMeta.cls)}>
                          {t.priority}
                        </span>
                        <span className={cn('inline-flex items-center rounded-full px-2 py-0.2 text-[8px] font-bold uppercase tracking-wider border', statusMeta.cls)}>
                          {statusMeta.text}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* Right Side: High-Fidelity interactive ticket workspace */}
        <Card className="premium-glow-card lg:col-span-7 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl overflow-hidden flex flex-col min-h-[580px]" padding="none">
          {/* Header detail */}
          <div className="p-4 sm:p-5 border-b border-slate-100/60 dark:border-slate-800/40 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono text-emerald-500">{selectedTicket.id}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{selectedTicket.category}</span>
              </div>
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white truncate">{selectedTicket.title}</h2>
            </div>

            {/* Resolution quick buttons */}
            <div className="flex items-center gap-2">
              {selectedTicket.status !== 'Resolved' ? (
                <>
                  {selectedTicket.category === 'Fare Dispute' && (
                    <button
                      onClick={refundFare}
                      className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
                    >
                      <DollarSign className="h-3 w-3" /> Refund & Resolve
                    </button>
                  )}
                  <button
                    onClick={() => updateTicketStatus('Resolved')}
                    className="h-8 px-3 border border-slate-200/80 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold transition"
                  >
                    Settle & Close Case
                  </button>
                </>
              ) : (
                <div className="h-8 px-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-lg text-[10px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Settled Case
                </div>
              )}
            </div>
          </div>

          {/* Escalation Participant Card Info block */}
          <div className="grid gap-3 sm:grid-cols-2 p-4 bg-slate-50/50 dark:bg-slate-900/20 border-b border-slate-100/60 dark:border-slate-800/40 text-xs">
            {/* Passenger details */}
            <div className="p-3 rounded-xl border border-slate-200/50 bg-white/70 dark:border-slate-800/60 dark:bg-slate-950/40 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                <User className="h-3 w-3" /> Passenger Party
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white leading-none">{selectedTicket.passenger.name}</p>
                <p className="text-[10px] text-slate-400 mt-1 leading-none">{selectedTicket.passenger.email} · {selectedTicket.passenger.phone}</p>
              </div>
            </div>

            {/* Driver details */}
            <div className="p-3 rounded-xl border border-slate-200/50 bg-white/70 dark:border-slate-800/60 dark:bg-slate-950/40 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                <Car className="h-3 w-3" /> Driver Party
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white leading-none">{selectedTicket.driver.name}</p>
                <p className="text-[10px] text-slate-400 mt-1 leading-none">{selectedTicket.driver.vehicle} · ★ {selectedTicket.driver.rating}</p>
              </div>
            </div>
          </div>

          {/* Ticket description card */}
          <div className="px-5 py-3.5 border-b border-slate-100/40 dark:border-slate-800/30 bg-slate-50/20 text-xs leading-relaxed text-slate-600 dark:text-slate-400 font-medium">
            <span className="font-bold text-slate-800 dark:text-slate-300 block mb-1 uppercase tracking-wider text-[9px]">Initial Complaint Context:</span>
            {selectedTicket.note}
          </div>

          {/* ── Module 20: Lost Item Management Hub ──────────────────────────── */}
          {selectedTicket.category === 'Lost & Found' && selectedTicket.lostItemName && (
            <div className="mx-5 my-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/5 via-indigo-500/[0.03] to-transparent dark:from-indigo-900/25 dark:via-indigo-900/10 overflow-hidden shadow-sm">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-indigo-500/15">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-indigo-500/15 flex items-center justify-center">
                    <Briefcase className="h-3.5 w-3.5 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-400/80">Module 20 · Lost Item Management</p>
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-none mt-0.5">Active Recovery Protocol</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-wider text-indigo-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Tracing
                </span>
              </div>

              {/* Item Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 divide-x divide-indigo-500/10">
                {[
                  { label: 'Lost Item', value: selectedTicket.lostItemName, icon: Briefcase, color: 'text-indigo-400' },
                  { label: 'Passenger', value: selectedTicket.passenger.name, icon: User, color: 'text-sky-400' },
                  { label: 'Trip ID', value: selectedTicket.rideId, icon: MapPin, color: 'text-emerald-400' },
                  { label: 'Assigned Driver', value: selectedTicket.driver.name, icon: Car, color: 'text-amber-400' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="px-4 py-3 space-y-1">
                    <div className={cn('flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider', color)}>
                      <Icon className="h-2.5 w-2.5" /> {label}
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{value}</p>
                  </div>
                ))}
              </div>

              {/* Driver Vehicle detail row */}
              <div className="px-4 py-2.5 border-t border-indigo-500/10 bg-indigo-500/[0.03] flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <Car className="h-3 w-3 text-indigo-300" />
                <span>Vehicle: <strong className="text-slate-700 dark:text-slate-300 font-semibold">{selectedTicket.driver.vehicle}</strong></span>
                <span className="ml-auto text-[9px] font-bold text-indigo-400 uppercase tracking-wider">Driver Rating: ★ {selectedTicket.driver.rating}</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 px-4 py-3 border-t border-indigo-500/15 bg-slate-50/40 dark:bg-slate-900/20">
                <button
                  onClick={() =>
                    addToast({
                      title: 'Calling Driver',
                      message: `Initiating call to ${selectedTicket.driver.name} regarding lost item: ${selectedTicket.lostItemName}.`,
                      type: 'info',
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-[10px] font-bold text-indigo-400 hover:bg-indigo-500/20 transition-all active:scale-[0.97]"
                >
                  <Phone className="h-3 w-3" />
                  Call Driver
                </button>

                {selectedTicket.status !== 'Resolved' ? (
                  <button
                    onClick={() => {
                      setTickets((prev) =>
                        prev.map((t) =>
                          t.id === selectedTicket.id ? { ...t, status: 'Resolved' } : t
                        )
                      );
                      addToast({
                        title: 'Item Marked as Returned ✓',
                        message: `${selectedTicket.lostItemName} has been successfully returned to ${selectedTicket.passenger.name}. Case ${selectedTicket.id} is now closed.`,
                        type: 'success',
                      });
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-[#76e026] hover:bg-[#68ca1e] px-3 py-2 text-[10px] font-bold text-slate-950 shadow-[0_4px_12px_rgba(118,224,38,0.3)] transition-all active:scale-[0.97]"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Mark as Returned
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-[10px] font-bold text-emerald-500">
                    <CheckCircle2 className="h-3 w-3" />
                    Item Returned · Case Closed
                  </div>
                )}

                <span className="ml-auto text-[9px] text-slate-400 dark:text-slate-500 font-semibold">
                  Case: <strong className="font-mono text-slate-600 dark:text-slate-300">{selectedTicket.id}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Chat feed / ticket conversation log */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[300px] scrollbar-thin bg-slate-50/10 dark:bg-slate-950/10">
            {selectedTicket.messages.map((msg) => {
              const isSys = msg.sender === 'System';
              const isSelf = msg.senderName.includes('You');
              const isPriv = msg.isPrivate;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    'flex flex-col max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed',
                    isSys
                      ? 'mx-auto bg-slate-100 text-slate-500 border border-slate-200/50 dark:bg-slate-900/60 dark:text-slate-400 dark:border-slate-800/40 max-w-[95%] text-center'
                      : isSelf
                      ? 'ml-auto bg-emerald-500 text-white rounded-tr-none'
                      : isPriv
                      ? 'mx-auto bg-amber-500/10 text-amber-500 border border-amber-500/20 max-w-[95%]'
                      : 'bg-slate-100 border border-slate-200/50 text-slate-800 dark:bg-slate-900/40 dark:border-slate-800/40 dark:text-slate-200 rounded-tl-none'
                  )}
                >
                  <div className="flex items-center justify-between gap-4 mb-1 text-[9px] font-bold uppercase tracking-wider opacity-75">
                    <span>{msg.senderName}</span>
                    <span className="text-[8px] font-medium">{msg.timestamp}</span>
                  </div>
                  <p className="font-medium whitespace-pre-line">{msg.message}</p>
                  
                  {isPriv && (
                    <span className="mt-1 pt-1 border-t border-amber-500/15 text-[8px] font-extrabold uppercase tracking-wide block">
                      🔒 Private Escalate Note
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Interactive quick reply / chat toolbar footer */}
          <div className="p-4 border-t border-slate-100/60 dark:border-slate-800/40 bg-white dark:bg-[#050b18]">
            <form onSubmit={handleSendMessage} className="space-y-3">
              <div className="flex gap-2">
                <textarea
                  rows={2}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Draft resolution reply to passenger party..."
                  className="flex-1 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                />
                
                <button
                  type="submit"
                  className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>

              {/* Private toggler */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold select-none">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPrivateNote((v) => !v)}
                    className={cn(
                      'relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out',
                      isPrivateNote ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
                    )}
                  >
                    <span
                      className={cn(
                        'pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition duration-200 ease-in-out',
                        isPrivateNote ? 'translate-x-4' : 'translate-x-0'
                      )}
                    />
                  </button>
                  <span className={cn('text-[10px]', isPrivateNote ? 'text-amber-500' : 'text-slate-400')}>
                    Log as internal private escalation note
                  </span>
                </div>

                {selectedTicket.rideId !== 'None' && (
                  <span className="text-[10px] text-emerald-400">
                    Linked Trip: <strong className="font-mono">{selectedTicket.rideId}</strong>
                  </span>
                )}
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
