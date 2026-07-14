'use client';

import { useState, useEffect } from 'react';
import { 
  ClipboardList, Search, Printer, ArrowLeft, CheckCircle2, Clock, 
  MapPin, Users, User, ArrowUpRight, Activity, Calendar, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';

interface SchedulePassenger {
  seatNumber: number;
  passengerName: string;
  phone: string;
  paymentStatus: string;
  boardingStatus: 'Waiting' | 'Boarded' | 'No Show';
  ticketPrice: number;
}

interface StagingSchedule {
  id: string;
  route: string;
  time: string;
  date: string;
  vehicleClass: string;
  driver: string;
  seatsBooked: number;
  seatsTotal: number;
  status: 'Boarding' | 'Scheduled' | 'In Transit' | 'Completed';
  passengers: SchedulePassenger[];
}

const DEFAULT_SCHEDULES: StagingSchedule[] = [
  { 
    id: 'S-901', 
    route: 'Phnom Penh &rarr; Siem Reap', 
    time: '08:00 AM', 
    date: '2026-06-30', 
    vehicleClass: 'VIP Van (Alphard) [PP-1234-A]', 
    driver: 'Chan Dara', 
    seatsBooked: 4, 
    seatsTotal: 6, 
    status: 'Boarding',
    passengers: [
      { seatNumber: 1, passengerName: 'Bun Seng', phone: '+855 88 123 4567', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 20.00 },
      { seatNumber: 2, passengerName: 'Sok Mean', phone: '+855 12 888 999', paymentStatus: 'Paid', boardingStatus: 'Waiting', ticketPrice: 15.00 },
      { seatNumber: 3, passengerName: 'Keo Piseth', phone: '+855 99 777 666', paymentStatus: 'Unpaid', boardingStatus: 'Waiting', ticketPrice: 15.00 },
      { seatNumber: 5, passengerName: 'Lim Heng', phone: '+855 15 555 444', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 15.00 },
    ]
  },
  { 
    id: 'S-902', 
    route: 'Phnom Penh &rarr; Siem Reap', 
    time: '01:00 PM', 
    date: '2026-06-30', 
    vehicleClass: 'Standard Van (Hiace) [PP-5678-B]', 
    driver: 'Sophea Keo', 
    seatsBooked: 2, 
    seatsTotal: 6, 
    status: 'Scheduled',
    passengers: [
      { seatNumber: 1, passengerName: 'Meng Sreng', phone: '+855 88 999 111', paymentStatus: 'Paid', boardingStatus: 'Waiting', ticketPrice: 12.00 },
      { seatNumber: 4, passengerName: 'Phorn Nita', phone: '+855 16 222 333', paymentStatus: 'Paid', boardingStatus: 'Waiting', ticketPrice: 12.00 },
    ]
  },
  { 
    id: 'S-903', 
    route: 'Phnom Penh &rarr; Battambang', 
    time: '09:00 AM', 
    date: '2026-06-30', 
    vehicleClass: 'Standard Van (Hiace) [PP-6789-G]', 
    driver: 'Virak Heng', 
    seatsBooked: 5, 
    seatsTotal: 6, 
    status: 'In Transit',
    passengers: [
      { seatNumber: 1, passengerName: 'Kosal Chea', phone: '+855 12 777 888', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 12.00 },
      { seatNumber: 2, passengerName: 'Somnang Kor', phone: '+855 77 444 555', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 12.00 },
      { seatNumber: 3, passengerName: 'Ros Chanthy', phone: '+855 88 990 112', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 12.00 },
      { seatNumber: 5, passengerName: 'Jane Smith', phone: '+855 12 888 777', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 12.00 },
      { seatNumber: 6, passengerName: 'Doe John', phone: '+855 99 222 333', paymentStatus: 'Paid', boardingStatus: 'Boarded', ticketPrice: 12.00 },
    ]
  }
];

export default function CashierManifestPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  const [schedules, setSchedules] = useState<StagingSchedule[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState<StagingSchedule | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('rtn_cashier_staging_schedules');
    if (stored) {
      setSchedules(JSON.parse(stored));
    } else {
      setSchedules(DEFAULT_SCHEDULES);
      localStorage.setItem('rtn_cashier_staging_schedules', JSON.stringify(DEFAULT_SCHEDULES));
    }
  }, []);

  const handleSelectSchedule = (s: StagingSchedule) => {
    setSelectedSchedule(s);
  };

  const handleToggleBoarding = (seatNumber: number, status: 'Waiting' | 'Boarded' | 'No Show') => {
    if (!selectedSchedule) return;

    const nextSchedules = schedules.map(item => {
      if (item.id === selectedSchedule.id) {
        const nextPassengers = item.passengers.map(p => 
          p.seatNumber === seatNumber ? { ...p, boardingStatus: status } : p
        );
        const nextItem = { ...item, passengers: nextPassengers };
        setSelectedSchedule(nextItem);
        return nextItem;
      }
      return item;
    });

    setSchedules(nextSchedules);
    localStorage.setItem('rtn_cashier_staging_schedules', JSON.stringify(nextSchedules));
    addToast({ title: 'Passenger Boarded', message: `Seat ${seatNumber} status set to ${status.toLowerCase()}.`, type: 'success' });
  };

  const handlePrintManifest = () => {
    if (!selectedSchedule) return;
    addToast({ title: 'Manifest Printed', message: `Dispatched staging manifest sheet for ${selectedSchedule.id}.`, type: 'success' });
  };

  const filtered = schedules.filter(s => 
    s.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.route.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.driver.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const STATUS_BG: Record<string, string> = {
    'Boarding': 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    'Scheduled': 'bg-violet-500/10 text-violet-400 border-violet-500/25',
    'In Transit': 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    'Completed': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Terminal Roster</p>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Departure Manifests</h1>
        <p className="text-[13px] text-slate-655 dark:text-slate-400 mt-1.5">View departing staging vehicles, verify passenger reservations, check-in passengers, and print manifests.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        
        {/* Left Side: Schedules Roster */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-555">Today's Departures</h2>
              <div className="relative w-full max-w-xs">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search route, driver, ID..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-3 text-xs text-slate-750 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800 dark:text-slate-200" />
              </div>
            </div>

            <div className="space-y-3">
              {filtered.map(s => {
                const isSelected = selectedSchedule?.id === s.id;
                return (
                  <div key={s.id} onClick={() => handleSelectSchedule(s)}
                    className={cn(
                      'p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex justify-between items-center',
                      isSelected 
                        ? 'bg-slate-50/80 dark:bg-white/[0.04] border-slate-350 dark:border-slate-700/50 ring-1 ring-slate-300 dark:ring-white/10 shadow' 
                        : 'bg-white dark:bg-slate-900/25 border-slate-200 dark:border-slate-800/60 hover:border-slate-300 dark:hover:border-white/10 hover:shadow-md'
                    )}>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-slate-500">{s.id}</span>
                        <span className={cn("text-[9px] font-black uppercase tracking-wider border px-1.5 py-0.2 rounded-full",
                          STATUS_BG[s.status]
                        )}>{s.status}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-slate-450" />
                        <span className="font-bold text-slate-850 dark:text-white" dangerouslySetInnerHTML={{ __html: s.route }} />
                      </div>
                      <p className="text-[10px] text-slate-400">Driver: {s.driver} &bull; {s.vehicleClass}</p>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white">{s.time}</p>
                      <p className="text-[10px] text-slate-500 font-bold flex items-center gap-1 justify-end mt-1">
                        <Users className="h-3.5 w-3.5" /> {s.seatsBooked}/{s.seatsTotal} Seats
                      </p>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-500">No staging departures match search fields today.</div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Side: Selected Manifest Detail */}
        <div className="lg:col-span-5">
          {selectedSchedule ? (
            <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">Passenger Manifest</h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">{selectedSchedule.id} &bull; {selectedSchedule.time}</p>
                </div>
                <Button onClick={handlePrintManifest} variant="outline" className="h-8 px-2 text-[10px] gap-1 border-white/10 hover:bg-white/5">
                  <Printer className="h-3.5 w-3.5" /> Print Sheet
                </Button>
              </div>

              {/* Manifest Roster List */}
              <div className="space-y-2">
                {selectedSchedule.passengers.map(p => (
                  <div key={p.seatNumber} className="flex justify-between items-center bg-[#000000]/10 p-3 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3">
                      <span className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black text-xs flex items-center justify-center font-mono">
                        #{p.seatNumber}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-white">{p.passengerName}</p>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">{p.phone} &bull; {p.paymentStatus}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {p.boardingStatus === 'Waiting' ? (
                        <div className="flex gap-1">
                          <button onClick={() => handleToggleBoarding(p.seatNumber, 'Boarded')} 
                            className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 text-[9px] font-bold uppercase transition-all duration-200">
                            Board
                          </button>
                          <button onClick={() => handleToggleBoarding(p.seatNumber, 'No Show')} 
                            className="px-2 py-1 rounded bg-rose-500/10 text-rose-450 border border-rose-500/20 hover:bg-rose-500/20 text-[9px] font-bold uppercase transition-all duration-200">
                            No Show
                          </button>
                        </div>
                      ) : (
                        <span onClick={() => handleToggleBoarding(p.seatNumber, 'Waiting')}
                          className={cn("inline-flex px-2 py-0.5 rounded text-[8px] font-black uppercase cursor-pointer transition-all hover:opacity-80 border",
                            p.boardingStatus === 'Boarded' 
                              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                              : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          )}>
                          {p.boardingStatus}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <div className="flex items-center justify-center h-48 rounded-2xl text-slate-700 text-[13px] border border-slate-850"
              style={{ background: 'rgba(255,255,255,0.02)' }}>
              Select a departing schedule to view manifest.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
