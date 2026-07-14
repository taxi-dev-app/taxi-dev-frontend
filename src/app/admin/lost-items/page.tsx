'use client';

import { useState } from 'react';
import { PackageSearch, CheckCircle2, Clock, Search, ChevronDown, Eye, HelpCircle, XCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { Button } from '@/components/ui/button';

type LostItemStatus = 'Reported' | 'Locating' | 'Found' | 'Returned' | 'Lost';

interface LostItem {
  id: string;
  item: string;
  passenger: string;
  driver: string;
  rideId: string;
  description: string;
  status: LostItemStatus;
  date: string;
  resolvedDate?: string;
}

const LOST_ITEMS: LostItem[] = [
  { id: 'LI-202505-001', item: 'iPhone 14 Pro', passenger: 'Sophea Sok', driver: 'Makara Chhun', rideId: 'R-1089', description: 'Left on the back seat. Case is black leather.', status: 'Reported', date: '2026-05-29' },
  { id: 'LI-202505-002', item: 'Brown Wallet', passenger: 'David Smith', driver: 'Vireak Chea', rideId: 'R-1092', description: 'Contains ID and credit cards.', status: 'Locating', date: '2026-05-29' },
  { id: 'LI-202505-003', item: 'House Keys', passenger: 'Chanthy Noun', driver: 'Sokha R.', rideId: 'R-1055', description: 'Keychain has a small wooden elephant.', status: 'Found', date: '2026-05-28' },
  { id: 'LI-202505-004', item: 'Umbrella', passenger: 'Lisa Wong', driver: 'Pheakdey P.', rideId: 'R-1044', description: 'Blue umbrella left in the trunk.', status: 'Returned', date: '2026-05-27', resolvedDate: '2026-05-28' },
  { id: 'LI-202505-005', item: 'Laptop Bag', passenger: 'Oudom K.', driver: 'Chantha Ros', rideId: 'R-1011', description: 'Black Dell laptop bag.', status: 'Lost', date: '2026-05-20', resolvedDate: '2026-05-27' },
];

const STATUS_META: Record<LostItemStatus, { cls: string; icon: any; label: string }> = {
  'Reported': { cls: 'bg-rose-500/10 text-rose-500 border-rose-500/20', icon: HelpCircle, label: 'Reported' },
  'Locating': { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Search, label: 'Locating' },
  'Found':    { cls: 'bg-sky-500/10 text-sky-400 border-sky-500/20', icon: PackageSearch, label: 'Found' },
  'Returned': { cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20', icon: CheckCircle2, label: 'Returned' },
  'Lost':     { cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20', icon: XCircle, label: 'Lost' },
};

export default function LostItemsPage() {
  const [items, setItems] = useState<LostItem[]>(LOST_ITEMS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | LostItemStatus>('All');
  
  const { openModal, addToast } = useUIStore();

  const filtered = items.filter(d => {
    const matchStatus = statusFilter === 'All' || d.status === statusFilter;
    const matchSearch = search === '' || d.item.toLowerCase().includes(search.toLowerCase()) || d.id.toLowerCase().includes(search.toLowerCase()) || d.passenger.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const updateStatus = (id: string, newStatus: LostItemStatus) => {
    setItems(prev => prev.map(d => d.id === id ? { 
      ...d, 
      status: newStatus, 
      resolvedDate: newStatus === 'Returned' || newStatus === 'Lost' ? new Date().toISOString().split('T')[0] : d.resolvedDate 
    } : d));
    
    const currentState = useUIStore.getState();
    if (currentState.activeModal === 'lost-item-detail' && currentState.modalData?.selectedItem?.id === id) {
      useUIStore.setState({
        modalData: {
          ...currentState.modalData,
          selectedItem: {
            ...currentState.modalData.selectedItem,
            status: newStatus
          }
        }
      });
    }

    addToast({ title: 'Status Updated', message: `Item marked as ${newStatus}`, type: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Lost & Found</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Lost Items</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage reported lost items, coordinate with drivers, and track returns.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Reports" value={items.length.toString()} trend="+2 this week" icon={PackageSearch} gradient="orange" sub="all time" />
        <StatCard label="Active Cases" value={items.filter(d => ['Reported', 'Locating', 'Found'].includes(d.status)).length.toString()} trend="needs attention" icon={HelpCircle} gradient="red" sub="unresolved" />
        <StatCard label="Locating" value={items.filter(d => d.status === 'Locating').length.toString()} trend="contacting driver" icon={Search} gradient="purple" sub="in progress" />
        <StatCard label="Returned" value={items.filter(d => d.status === 'Returned').length.toString()} trend="100% success rate today" icon={CheckCircle2} gradient="green" sub="successfully resolved" />
      </div>

      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Item Cases</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search item or ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
            </div>
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                {(['All', 'Reported', 'Locating', 'Found', 'Returned', 'Lost'] as const).map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="space-y-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">No cases found matching your criteria.</div>
          ) : filtered.map((d, i) => {
            const StatusMeta = STATUS_META[d.status];
            const StatusIcon = StatusMeta.icon;
            return (
              <div key={d.id} className={cn('group border-b border-slate-100/30 px-5 py-4 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40 cursor-pointer', i === filtered.length - 1 && 'border-b-0')}
                   onClick={() => openModal('lost-item-detail', { 
                     selectedItem: d, 
                     updateStatus, 
                     showFeedback: (msg: string) => addToast({ title: 'System Action', message: msg, type: 'info' }), 
                     STATUS_META, 
                     maxWidth: 'sm:max-w-3xl' 
                   })}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', StatusMeta.cls)}>
                      <StatusIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">{d.id}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{d.item}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                        <span>Ride: <span className="font-mono font-bold text-slate-500">{d.rideId}</span></span>
                        <span>Passenger: <span className="font-semibold text-slate-600 dark:text-slate-300">{d.passenger}</span></span>
                        <span>Driver: <span className="font-semibold text-slate-600 dark:text-slate-300">{d.driver}</span></span>
                        <span>Reported: {d.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold', StatusMeta.cls)}>
                      <StatusIcon className="h-2.5 w-2.5" />{StatusMeta.label}
                    </span>
                    <Button
                      variant="default"
                      className="rounded-xl px-4 gap-1.5 text-xs h-10 font-bold"
                    >
                      <Eye className="h-3.5 w-3.5" /> Open Case
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
