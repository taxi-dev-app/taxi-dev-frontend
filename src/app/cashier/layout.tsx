'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Shield, Grid, Users, ScrollText, LogOut, Landmark, Ticket, 
  MapPin, ClipboardList, ChevronsLeft, ChevronsRight, Search, 
  X, Bell, ChevronRight, Activity, Cpu, Laptop, LogIn, Package, History, BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { ThemeToggle } from '@/components/theme-toggle';
import { useTheme } from '@/components/theme-provider';
import { LocaleProvider } from '@/components/locale-provider';

interface NavItem {
  href: string;
  label: string;
  icon: any;
}

const CASHIER_NAV: NavItem[] = [
  { href: '/cashier/dashboard', label: 'Shift Desk', icon: Grid },
  { href: '/cashier/walk-in', label: 'Counter Ticket Sales', icon: Ticket },
  { href: '/cashier/bookings', label: 'Counter Bookings', icon: ScrollText },
  { href: '/cashier/cargo', label: 'Cargo & Parcels', icon: Package },
  { href: '/cashier/manifest', label: 'Departure Manifests', icon: ClipboardList },
  { href: '/cashier/history', label: 'Counter Archive', icon: History },
  { href: '/cashier/reports', label: 'Reports & Analytics', icon: BarChart3 }
];

function CashierShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const addToast = useUIStore((state: any) => state.addToast);
  const { theme } = useTheme();
  
  const user = useAuthStore((state) => state.user);
  const isSessionValid = useAuthStore((state) => state.isSessionValid);
  const logout = useAuthStore((state) => state.logout);

  const [mounted, setMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    setMounted(true);
    const tick = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    };
    tick();
    const clockTimer = setInterval(tick, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (!isSessionValid() || user?.role !== 'cashier') {
      addToast({ title: 'Lockout Triggered', message: 'Session expired or role unauthorized.', type: 'warning' });
      logout();
      router.push('/login');
    }
  }, [mounted, isSessionValid, user, logout, router]);

  if (!mounted || !isSessionValid() || user?.role !== 'cashier') {
    return null;
  }

  const handleLogout = () => {
    logout();
    addToast({ title: 'Logged Out', message: 'Cashier session terminated securely.', type: 'info' });
    router.push('/login');
  };

  const currentNav = CASHIER_NAV.find(n => n.href === pathname);
  const initials = user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'CO';

  return (
    <div className={cn(
      "h-screen flex relative overflow-hidden transition-colors duration-300 cashier-console",
      theme === 'dark' ? "bg-[#050914] text-slate-400" : "bg-[#f8fafc] text-slate-650"
    )} style={{ fontFamily: "'Inter', sans-serif" }}>
      
      {/* Ambients */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className={cn("absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-[130px]", theme === 'dark' ? "bg-emerald-500/5" : "bg-emerald-500/[0.02]")} />
        <div className={cn("absolute bottom-1/3 -right-40 w-[500px] h-[500px] rounded-full blur-[110px]", theme === 'dark' ? "bg-sky-500/5" : "bg-sky-500/[0.02]")} />
      </div>

      {/* Floating Sidebar */}
      {/* Floating Sidebar */}
      <aside className={cn(
        "shrink-0 relative z-20 flex flex-col my-4 ml-4 rounded-[24px] border transition-all duration-355 ease-out overflow-hidden shadow-xl",
        isCollapsed 
          ? (theme === 'dark' ? "w-[78px] bg-[#070b13] border-slate-800" : "w-[78px] bg-slate-50 border-slate-200") 
          : "w-[280px]",
        theme === 'dark' 
          ? "border-slate-800 bg-[#070b13]/95 backdrop-blur-2xl" 
          : "border-slate-200/80 bg-slate-50/95 backdrop-blur-2xl"
      )}>
        {/* Brand */}
        <div className={cn("px-5 py-5 border-b flex items-center justify-between", theme === 'dark' ? "border-slate-800" : "border-slate-200")}>
          <div className="flex items-center gap-3.5 overflow-hidden">
            <div className="relative flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#76e026] to-[#10b981] p-px shadow-lg shadow-emerald-500/20">
              <div className={cn("h-full w-full rounded-xl flex items-center justify-center", theme === 'dark' ? "bg-[#070b13]" : "bg-slate-50")}>
                <Ticket className="h-4.5 w-4.5 text-emerald-500" />
              </div>
            </div>
            {!isCollapsed && (
              <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                <p className={cn("text-[12px] font-black uppercase tracking-[0.16em]", theme === 'dark' ? "text-white" : "text-slate-850")}>RTN Cashier</p>
                <p className={cn("text-[8px] font-black uppercase tracking-[0.2em] mt-0.5", theme === 'dark' ? "text-[#76e026]" : "text-emerald-600")}>Terminal Desk</p>
              </div>
            )}
          </div>
          {!isCollapsed ? (
            <button onClick={() => setIsCollapsed(true)} className={cn("p-1.5 rounded-lg border text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all bg-transparent", theme === 'dark' ? "border-slate-800" : "border-slate-200")}>
              <ChevronsLeft className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button onClick={() => setIsCollapsed(false)} className={cn("absolute -right-3 top-6 h-6 w-6 rounded-full border text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all shadow", theme === 'dark' ? "bg-[#070b13] border-slate-800" : "bg-slate-50 border-slate-200")}>
              <ChevronsRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2">
          {CASHIER_NAV.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}
                className={cn(
                  'group relative flex items-center rounded-xl transition-all duration-200 border border-transparent',
                  isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5 text-[12px] font-bold',
                  isActive
                    ? (theme === 'dark' ? 'text-white bg-emerald-500/10 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]' : 'text-emerald-800 bg-emerald-50 border-emerald-250 shadow-[0_4px_12px_rgba(16,185,129,0.08)]')
                    : (theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-white/[0.02]' : 'text-slate-550 hover:text-slate-900 hover:bg-slate-200/50')
                )}
                title={isCollapsed ? item.label : undefined}>
                <Icon className={cn('shrink-0', isCollapsed ? 'h-5 w-5' : 'h-4 w-4', isActive ? 'text-emerald-500 drop-shadow-sm' : 'text-slate-400 group-hover:text-emerald-500')} />
                {!isCollapsed && <span className="flex-1 truncate tracking-wide">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Profile Card & Logout */}
        <div className={cn("p-4 border-t space-y-3 shrink-0", theme === 'dark' ? "border-slate-800" : "border-slate-200")}>
          <div className={cn("flex items-center gap-3 rounded-xl p-2 border shadow-sm", theme === 'dark' ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200")}>
            <div className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg text-[10px] font-black text-white bg-gradient-to-br from-[#76e026] to-[#10b981]">
              {initials}
              <span className={cn("absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-pulse ring-2", theme === 'dark' ? "ring-slate-900" : "ring-white")} />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0 animate-in fade-in duration-300">
                <p className={cn("text-[11px] font-extrabold truncate", theme === 'dark' ? "text-slate-200" : "text-slate-800")}>{user?.name}</p>
                <p className={cn("text-[8px] font-bold uppercase tracking-wider mt-0.5", theme === 'dark' ? "text-slate-500" : "text-slate-450")}>Terminal C-01</p>
              </div>
            )}
          </div>

          <button onClick={handleLogout}
            className={cn("w-full flex items-center justify-center gap-2 rounded-xl py-2 text-[11px] font-extrabold transition-all border duration-200 active:scale-98 shadow-sm",
              theme === 'dark' ? "text-rose-400 hover:bg-rose-500/10 border-rose-500/15" : "text-rose-600 hover:bg-rose-50 border-rose-200"
            )}>
            <LogOut className="h-3.5 w-3.5" />
            {!isCollapsed && <span>Close Register</span>}
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 relative z-10 overflow-hidden">
        {/* Header Bar */}
        <header className={cn(
          "h-16 shrink-0 flex items-center justify-between px-8 border rounded-[20px] mt-4 mx-4 z-10 shadow-sm",
          theme === 'dark' ? 'bg-[#0b0f19]/40 border-white/[0.06] backdrop-blur-md shadow-black/25' : 'bg-white/70 border-slate-200/80 backdrop-blur-md shadow-slate-100'
        )}>
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <span className="text-slate-400">Cashier Workspace</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-900 dark:text-white font-extrabold">{currentNav?.label || 'Terminal Station'}</span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-5">
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{currentTime}</div>
            <ThemeToggle />
            <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Staging Register: Open
            </div>
          </div>
        </header>

        {/* Viewport content */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="min-h-full px-4 py-6 flex flex-col w-full">
            {children}
          </div>
        </div>
      </main>

    </div>
  );
}

export default function CashierLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <CashierShell>{children}</CashierShell>
    </LocaleProvider>
  );
}
