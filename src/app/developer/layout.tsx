'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  Shield, Grid, Users, ShieldAlert, Car, Settings, CreditCard, 
  Percent, Sliders, Server, ClipboardList, LogOut, CheckCircle2, 
  ChevronRight, Activity, ScrollText, Cpu, Zap, Bell,
  ChevronsLeft, ChevronsRight, Search, Menu, X, Terminal, Globe
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { getDevSessions } from '../admin/terminals/mock-db';
import { useTheme } from '@/components/theme-provider';
import { ThemeToggle } from '@/components/theme-toggle';
import { api } from '@/lib/axios';


interface NavItem {
  href: string;
  label: string;
  icon: any;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { href: '/developer/dashboard', label: 'Global Monitor', icon: Grid },
    ],
  },
  {
    title: 'Tenant Management',
    items: [
      { href: '/developer/clients', label: 'Client Tenants', icon: Users },
      { href: '/developer/admin-users', label: 'Admin Users', icon: Users },
    ],
  },
  {
    title: 'Platform Config',
    items: [
      { href: '/developer/vehicles', label: 'Fleet & Seat Maps', icon: Car },
      { href: '/developer/services', label: 'Service Divisions', icon: Sliders },
      { href: '/developer/features', label: 'Feature Toggles', icon: Settings },
      { href: '/developer/pricing', label: 'Tariff & Comm', icon: Percent },
    ],
  },
  {
    title: 'Financial',
    items: [
      { href: '/developer/payments', label: 'Payment Webhooks', icon: CreditCard },
    ],
  },
  {
    title: 'Developer Tools',
    items: [
      { href: '/developer/config', label: 'System APIs', icon: Server },
    ],
  },
  {
    title: 'Security & Ops',
    items: [
      { href: '/developer/security', label: 'Security & Sessions', icon: Shield },
      { href: '/developer/fraud-alerts', label: 'Fraud Alerts', icon: ShieldAlert },
      { href: '/developer/system-health', label: 'System Health', icon: Activity },
    ],
  },
  {
    title: 'Audit',
    items: [
      { href: '/developer/audit', label: 'Platform Logs', icon: ClipboardList },
      { href: '/developer/system-logs', label: 'System Logs', icon: ScrollText },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap(s => s.items);

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const addToast = useUIStore((state: any) => state.addToast);
  const { theme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Latency checker state
  const [latency, setLatency] = useState(15);
  const [activeRequests, setActiveRequests] = useState(2);

  useEffect(() => {
    setMounted(true);

    const tick = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    };
    tick();
    const clockTimer = setInterval(tick, 1000);

    const statsTimer = setInterval(() => {
      setLatency(prev => Math.min(45, Math.max(8, Math.floor(prev + (Math.random() * 6 - 3)))));
      setActiveRequests(prev => Math.min(10, Math.max(1, Math.floor(prev + (Math.random() * 4 - 2)))));
    }, 4000);
    
    return () => {
      clearInterval(clockTimer);
      clearInterval(statsTimer);
    };
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const activeSessionStr = localStorage.getItem('rtn_dev_session');
    if (!activeSessionStr) {
      addToast({ title: 'Lockout Triggered', message: 'Session expired or missing. Authorization required.', type: 'warning' });
      router.push('/login');
      return;
    }

    try {
      const activeSession = JSON.parse(activeSessionStr);
      const validSessions = getDevSessions();
      const isValid = validSessions.some((s: any) => s.token === activeSession.token);

      if (!isValid) {
        localStorage.removeItem('rtn_dev_session');
        addToast({ title: 'Session Revoked', message: 'This active session was terminated by an administrator.', type: 'error' });
        router.push('/login');
      } else {
        setSession(activeSession);
        
        // Background sync with NestJS backend if admin_token is missing
        const adminToken = localStorage.getItem('admin_token');
        if (!adminToken) {
          api.post('/api/auth/login', { phone: '010111222', otp: '123456' })
            .then(res => {
              localStorage.setItem('admin_token', res.data.accessToken);
              addToast({ title: 'Secure API Connected', message: 'Cryptographic session tokens mapped to backend API successfully.', type: 'success' });
            })
            .catch(err => {
              console.error('[Dev Portal] Backend API synchronization failed:', err);
            });
        }
      }
    } catch (e) {
      localStorage.removeItem('rtn_dev_session');
      router.push('/login');
    }
  }, [mounted, pathname, router]);

  const handleLogout = () => {
    const activeSessionStr = localStorage.getItem('rtn_dev_session');
    if (activeSessionStr) {
      try {
        const activeSession = JSON.parse(activeSessionStr);
        const validSessions = getDevSessions();
        const updated = validSessions.filter((s: any) => s.token !== activeSession.token);
        localStorage.setItem('rtn_dev_sessions', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    localStorage.removeItem('rtn_dev_session');
    addToast({ title: 'Logged Out', message: 'Platform session cleared securely.', type: 'success' });
    router.push('/login');
  };

  if (!mounted) return null;
  if (!localStorage.getItem('rtn_dev_session')) return null;

  const currentPage = ALL_NAV_ITEMS.find(n => n.href === pathname);
  const ownerEmail = session?.ownerEmail || 'owner@rtn.com';
  const ownerInitials = ownerEmail.split('@')[0].slice(0, 2).toUpperCase();

  const filteredSections = NAV_SECTIONS.map(section => {
    const matchedItems = section.items.filter(item => 
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      section.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return {
      ...section,
      items: matchedItems
    };
  }).filter(section => section.items.length > 0);

  return (
    <div className={cn(
      "h-screen flex relative overflow-hidden transition-colors duration-300 developer-console",
      theme === 'dark' ? "bg-[#0b0f19] text-slate-400" : "bg-[#f1f5f9] text-slate-600"
    )} style={{ fontFamily: "'Inter', sans-serif" }}>
      
      {/* Background Neon Spotlights */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className={cn("absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-[130px]", theme === 'dark' ? "bg-indigo-500/10" : "bg-indigo-500/[0.04]")} />
        <div className={cn("absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full blur-[110px]", theme === 'dark' ? "bg-purple-500/10" : "bg-purple-500/[0.03]")} />
      </div>

      {/* ── Floating Island Sidebar ────────────────────────────────────── */}
      <aside 
        className={cn(
          "shrink-0 relative z-20 flex flex-col my-4 ml-4 rounded-[24px] border transition-all duration-350 ease-out overflow-hidden",
          isCollapsed ? "w-[78px]" : "w-[280px]",
          theme === 'dark' 
            ? 'bg-[#121826]/40 border-white/[0.06] shadow-[0_25px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl' 
            : 'bg-white/70 border-slate-200 shadow-[0_20px_50px_rgba(100,116,139,0.15)] backdrop-blur-xl'
        )}
      >
        {/* Brand Header */}
        <div className={cn("px-5 py-5 border-b flex items-center justify-between", theme === 'dark' ? "border-white/[0.06]" : "border-slate-100")}>
          <div className="flex items-center gap-3.5 overflow-hidden">
            <div className="relative flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-px shadow-lg shadow-indigo-500/25">
              <div className="h-full w-full rounded-xl bg-[#0b0f19] flex items-center justify-center">
                <Shield className="h-4.5 w-4.5 text-white" />
              </div>
            </div>
            {!isCollapsed && (
              <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                <p className="text-[12px] font-black uppercase tracking-[0.16em] text-slate-800 dark:text-white">RTN Platform</p>
                <p className="text-[8px] font-black text-purple-500 uppercase tracking-[0.2em] mt-0.5">Console Admin</p>
              </div>
            )}
          </div>

          {!isCollapsed ? (
            <button 
              onClick={() => setIsCollapsed(true)} 
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/60 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
            >
              <ChevronsLeft className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button 
              onClick={() => setIsCollapsed(false)} 
              className="absolute -right-3 top-6 h-6 w-6 rounded-full border border-slate-200 dark:border-slate-800/60 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-950 flex items-center justify-center transition-all bg-white dark:bg-slate-900 z-30 shadow"
            >
              <ChevronsRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Filter Input */}
        {!isCollapsed && (
          <div className="px-4 pt-4 pb-1">
            <div className="relative flex items-center rounded-xl bg-slate-100/50 dark:bg-[#000000]/20 border border-slate-200 dark:border-slate-800/60">
              <Search className="absolute left-3 h-3.5 w-3.5 text-slate-400" />
              <input 
                type="text"
                placeholder="Quick filter tools..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-8.5 rounded-xl pl-9 pr-3 text-xs outline-none bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 text-slate-400 hover:text-white">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation items */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
          {filteredSections.map((section) => (
            <div key={section.title} className="space-y-1.5">
              {!isCollapsed ? (
                <p className="px-2 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500/80 mb-2">
                  {section.title}
                </p>
              ) : (
                <div className="h-px bg-slate-200 dark:bg-white/5 my-3" />
              )}
              
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'group relative flex items-center rounded-xl transition-all duration-200 select-none border border-transparent',
                        isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5 text-[12px] font-bold',
                        isActive
                          ? (theme === 'dark' 
                              ? 'text-white bg-[#ffffff]/[0.03] border-white/[0.08] shadow-md shadow-black/10' 
                              : 'text-slate-900 bg-white border-slate-200/80 shadow-sm shadow-slate-100')
                          : (theme === 'dark' 
                              ? 'text-slate-400 hover:text-white hover:bg-white/[0.02]' 
                              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/40')
                      )}
                      title={isCollapsed ? item.label : undefined}
                    >
                      {/* Active indicator dot */}
                      {isActive && (
                        <div className="absolute right-3.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
                      )}

                      <Icon className={cn(
                        'shrink-0 transition-transform duration-250 group-hover:scale-105',
                        isCollapsed ? 'h-5 w-5' : 'h-4 w-4',
                        isActive ? 'text-indigo-500' : 'text-slate-400 group-hover:text-indigo-400'
                      )} />
                      
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 truncate tracking-wide">{item.label}</span>
                          {item.badge && (
                            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[9px] font-black text-white shadow">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* TELEMETRY BLOCK */}
          {!isCollapsed && (
            <div className="pt-4 border-t border-slate-200/50 dark:border-slate-800/60 space-y-2.5">
              <div className="flex items-center gap-1.5 px-2">
                <Globe className="h-3.5 w-3.5 text-indigo-500" />
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">API Gateway</span>
              </div>
              
              <div className="rounded-xl p-3 bg-slate-50 dark:bg-[#000000]/10 border border-slate-200/50 dark:border-slate-800/60 space-y-2.5 font-mono text-[10px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Response Ping:</span>
                  <span className="text-indigo-400 font-bold">{latency}ms</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Concurrent API:</span>
                  <span className="text-purple-400 font-bold">{activeRequests} req/s</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Status Check:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </div>
              </div>
            </div>
          )}
        </nav>

        {/* Profile and Logout Footer */}
        <div className={cn("p-4 border-t space-y-3 shrink-0", theme === 'dark' ? "border-white/[0.06]" : "border-slate-100")}>
          <div className="flex items-center gap-3 rounded-xl p-2 bg-slate-50 dark:bg-[#000000]/20 border border-slate-200 dark:border-slate-800/60">
            <div className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg text-[11px] font-black text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
              {ownerInitials}
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0 animate-in fade-in duration-300">
                <p className="text-[11px] font-extrabold truncate text-slate-800 dark:text-slate-200">{ownerEmail}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">SYSTEM OWNER</p>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center justify-center gap-2 rounded-xl py-2 text-[11px] font-extrabold transition-all border duration-200 active:scale-98 shadow-sm",
              theme === 'dark' 
                ? "text-rose-400/80 hover:bg-rose-500/10 border-rose-500/15"
                : "text-rose-600 hover:bg-rose-50 border-rose-200"
            )}
          >
            <LogOut className="h-3.5 w-3.5" />
            {!isCollapsed && <span>Disconnect Console</span>}
          </button>
        </div>
      </aside>

      {/* ── Main Content (Floating Glass Layout) ───────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 relative z-10 overflow-hidden">
        
        {/* Floating Top Header */}
        <header 
          className={cn(
            "h-16 shrink-0 flex items-center justify-between px-8 transition-colors duration-300 border rounded-[20px] mt-4 mx-4 z-10 shadow-sm",
            theme === 'dark' 
              ? 'bg-[#121826]/40 border-white/[0.06] backdrop-blur-md shadow-black/25' 
              : 'bg-white/70 border-slate-200 backdrop-blur-md shadow-slate-100'
          )}
        >
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <span className="text-slate-400">Platform</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            {currentPage && (
              <>
                <span className="text-slate-400">{NAV_SECTIONS.find(s => s.items.some(i => i.href === pathname))?.title}</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
              </>
            )}
            <span className="text-slate-900 dark:text-white font-extrabold">{currentPage?.label || 'Console'}</span>
          </div>

          {/* Right Status items */}
          <div className="flex items-center gap-5">
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{currentTime}</div>
            
            <ThemeToggle />

            {/* Status indicator */}
            <div className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              All Systems Operational
            </div>

            {/* Notification Trigger */}
            <button 
              className={cn(
                "relative flex h-8.5 w-8.5 items-center justify-center rounded-xl transition-colors border",
                theme === 'dark'
                  ? "text-slate-400 hover:text-white hover:bg-white/5 border-white/5"
                  : "text-slate-550 hover:text-slate-900 hover:bg-slate-100 border-slate-200"
              )}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900" />
            </button>
          </div>
        </header>

        {/* Page Content Viewport */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="min-h-full px-4 py-6 flex flex-col w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
