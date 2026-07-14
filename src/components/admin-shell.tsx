'use client';

import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Sidebar, MobileMenuTrigger, useSidebar, isEntryAllowed, DEFAULT_FALLBACK_ROLES } from './sidebar';
import { HeaderBar } from './header-bar';
import { GlobalModal } from './global-modal';
import { GlobalToaster } from './global-toaster';
import { useState, useEffect } from 'react';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

function ShellContent({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const [allRoles, setAllRoles] = useState<any[]>(DEFAULT_FALLBACK_ROLES);

  useEffect(() => {
    const loadRoles = () => {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('rtn_admin_roles');
        if (stored) {
          try {
            setAllRoles(JSON.parse(stored));
          } catch (e) {
            console.error('Failed to parse roles inside admin shell', e);
          }
        } else {
          setAllRoles(DEFAULT_FALLBACK_ROLES);
        }
      }
    };
    loadRoles();
    window.addEventListener('rtn-admin-roles-changed', loadRoles);
    return () => {
      window.removeEventListener('rtn-admin-roles-changed', loadRoles);
    };
  }, []);

  const isAllowed = isEntryAllowed(
    { type: 'leaf', href: pathname } as any,
    user?.role || 'superadmin',
    allRoles
  );

  return (
    <div className="min-h-screen bg-white transition-colors duration-200 dark:bg-[#020710]">
      <Sidebar />

      {/* Main content area — shifts based on sidebar width */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-300 ease-in-out',
          'lg:pl-[260px]',
          collapsed && 'lg:pl-[72px]',
        )}
      >
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 premium-glass-header px-4 py-3 sm:px-6 lg:px-8">
          {/* Mobile menu trigger */}
          <div className="mb-3 lg:hidden">
            <MobileMenuTrigger />
          </div>
          <HeaderBar />
        </header>

        <main className={cn("flex flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 flex-1", !isAllowed && "justify-center items-center")}>
          {isAllowed ? (
            children
          ) : (
            <div className="w-full max-w-lg p-8 rounded-3xl border border-rose-500/20 bg-rose-500/5 backdrop-blur-2xl shadow-2xl flex flex-col items-center text-center gap-6 animate-in fade-in zoom-in duration-300 my-auto">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500">
                <ShieldAlert className="h-9 w-9 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase tracking-wider">
                  Access Restricted
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                  Your active role <strong className="text-rose-500 font-mono">{user?.role}</strong> does not possess authorization to view the module at <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 font-mono text-xs">{pathname}</code>.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <Link href="/admin/dashboard" className="flex-grow">
                  <Button className="w-full bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 font-bold rounded-xl gap-2 h-11">
                    <ArrowLeft className="h-4 w-4" /> Return to Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ShellContent>{children}</ShellContent>
      <GlobalModal />
      <GlobalToaster />
    </>
  );
}
