'use client';

import { useState } from 'react';
import { Star, ThumbsUp, ThumbsDown, Search, ChevronDown, TrendingUp, Car, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { cn } from '@/lib/utils';

interface Review {
  id: string;
  reviewer: string;
  reviewerType: 'Passenger' | 'Driver';
  target: string;
  targetType: 'Driver' | 'Passenger';
  rating: number;
  comment: string;
  rideId: string;
  date: string;
  flagged: boolean;
}

const REVIEWS: Review[] = [
  { id: 'RV-001', reviewer: 'Heng Chanthy', reviewerType: 'Passenger', target: 'Chantha Ros', targetType: 'Driver', rating: 5, comment: 'Great driver, very professional and on time.', rideId: 'R-1023', date: '2026-05-30', flagged: false },
  { id: 'RV-002', reviewer: 'Ly Sovann', reviewerType: 'Passenger', target: 'Nina Grace', targetType: 'Driver', rating: 4, comment: 'Good service but slightly late.', rideId: 'R-1031', date: '2026-05-30', flagged: false },
  { id: 'RV-003', reviewer: 'Somnang Kor', reviewerType: 'Driver', target: 'Kim Chenda', targetType: 'Passenger', rating: 3, comment: 'Passenger made last-minute route changes.', rideId: 'R-1038', date: '2026-05-30', flagged: false },
  { id: 'RV-004', reviewer: 'Kim Chenda', reviewerType: 'Passenger', target: 'Vireak Chea', targetType: 'Driver', rating: 1, comment: 'Car was late to pickup. Unacceptable.', rideId: 'R-1042', date: '2026-05-29', flagged: true },
  { id: 'RV-005', reviewer: 'Mao Dara', reviewerType: 'Passenger', target: 'John Doe', targetType: 'Driver', rating: 5, comment: 'Excellent! Clean car and smooth ride.', rideId: 'R-1055', date: '2026-05-29', flagged: false },
  { id: 'RV-006', reviewer: 'Chan Sophea', reviewerType: 'Passenger', target: 'Sarah Wilson', targetType: 'Driver', rating: 4, comment: 'Helpful and safe driving.', rideId: 'R-1061', date: '2026-05-28', flagged: false },
];

const RATING_DIST = [
  { star: '5 ★', count: 2 },
  { star: '4 ★', count: 2 },
  { star: '3 ★', count: 1 },
  { star: '2 ★', count: 0 },
  { star: '1 ★', count: 1 },
];

const STAR_COLORS = ['#10b981', '#34d399', '#fbbf24', '#f87171', '#ef4444'];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star key={s} className={cn('h-3 w-3', s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200 dark:text-slate-700')} />
      ))}
    </div>
  );
}

export default function RatingsPage() {
  const [reviews, setReviews] = useState<Review[]>(REVIEWS);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('All');

  const filtered = reviews.filter(r => {
    const matchRating = ratingFilter === 'All' || r.rating === parseInt(ratingFilter);
    const matchSearch = search === '' || r.reviewer.toLowerCase().includes(search.toLowerCase()) || r.target.toLowerCase().includes(search.toLowerCase()) || r.id.toLowerCase().includes(search.toLowerCase());
    return matchRating && matchSearch;
  });

  const avgRating = (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1);
  const flaggedCount = reviews.filter(r => r.flagged).length;

  const handleFlag = (id: string) => setReviews(prev => prev.map(r => r.id === id ? { ...r, flagged: !r.flagged } : r));
  const handleDelete = (id: string) => setReviews(prev => prev.filter(r => r.id !== id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Performance</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Ratings & Reviews</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Monitor driver and passenger ratings, review feedback, and manage flagged content.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Average Rating" value={`${avgRating} ★`} trend="+0.2 this month" icon={Star} gradient="orange" sub="platform average" />
        <StatCard label="Total Reviews" value={reviews.length.toString()} trend="+12 this week" icon={ThumbsUp} gradient="blue" sub="all reviews" />
        <StatCard label="5-Star Reviews" value={reviews.filter(r => r.rating === 5).length.toString()} trend="+3 today" icon={TrendingUp} gradient="green" sub="excellent" />
        <StatCard label="Flagged Reviews" value={flaggedCount.toString()} trend="needs review" icon={ThumbsDown} gradient="red" sub="reported content" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Rating Distribution</CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={RATING_DIST} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="star" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <RechartsTooltip contentStyle={{ backgroundColor: 'rgba(3,7,18,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#f8fafc', fontSize: '12px' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {RATING_DIST.map((_, i) => <Cell key={i} fill={STAR_COLORS[i]} fillOpacity={0.8} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-glow-card lg:col-span-3 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Top Rated Drivers</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-3">
            {[
              { name: 'Chantha Ros', rating: 4.9, trips: 220 },
              { name: 'Nina Grace', rating: 4.8, trips: 194 },
              { name: 'Sarah Wilson', rating: 4.7, trips: 140 },
              { name: 'John Doe', rating: 4.5, trips: 182 },
            ].map((d, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-4 shrink-0 text-center text-[10px] font-bold text-slate-400">{i + 1}</span>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400/20 to-orange-400/10 text-xs font-bold text-amber-600">
                  {d.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{d.name}</p>
                  <StarRating rating={Math.round(d.rating)} />
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-amber-500">{d.rating} ★</p>
                  <p className="text-[10px] text-slate-400">{d.trips} trips</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Review List */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">All Reviews</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search reviewer or target..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
            </div>
            <div className="relative">
              <select value={ratingFilter} onChange={e => setRatingFilter(e.target.value)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                {['All', '5', '4', '3', '2', '1'].map(f => <option key={f} value={f}>{f === 'All' ? 'All Ratings' : `${f} Star`}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100/30 dark:divide-slate-800/20">
          {filtered.map(r => (
            <div key={r.id} className={cn('group px-5 py-4 transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-900/40', r.flagged && 'bg-rose-50/30 dark:bg-rose-900/10')}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400/20 to-orange-400/10 text-xs font-bold text-amber-600">
                    {r.reviewer.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.reviewer}</span>
                      <span className="text-[10px] text-slate-400">{r.reviewerType === 'Passenger' ? <Users className="inline h-3 w-3" /> : <Car className="inline h-3 w-3" />} {r.reviewerType}</span>
                      <span className="text-[10px] text-slate-400">→</span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{r.target}</span>
                      <span className="text-[10px] text-slate-400">({r.targetType})</span>
                      {r.flagged && <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[9px] font-bold text-rose-500">FLAGGED</span>}
                    </div>
                    <StarRating rating={r.rating} />
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.comment}</p>
                    <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-400">
                      <span>Ride: <span className="font-mono font-bold">{r.rideId}</span></span>
                      <span>{r.date}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleFlag(r.id)}
                    className={cn('flex h-7 w-7 items-center justify-center rounded-lg transition-colors', r.flagged ? 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800')}>
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-rose-50 hover:text-rose-500">
                    ✕
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100/40 px-5 py-3 dark:border-slate-800/30">
          <p className="text-[11px] text-slate-400">Showing <span className="font-semibold text-slate-600 dark:text-slate-300">{filtered.length}</span> of <span className="font-semibold text-slate-600 dark:text-slate-300">{reviews.length}</span> reviews</p>
        </div>
      </Card>
    </div>
  );
}
