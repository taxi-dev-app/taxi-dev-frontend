'use client';

import { Bell, ChevronRight, Search, LogOut, User, Settings, Command } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeToggle } from './theme-toggle';
import { MobileMenuTrigger, DesktopMenuTrigger } from './sidebar';
import { useAuthStore } from '@/store/auth';
import { useLocaleStore, type Language } from '@/store/locale';
import { useTranslation } from '@/lib/i18n';
import { GB, KH, CN } from 'country-flag-icons/react/3x2';
import { cn } from '@/lib/utils';

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/-/g, ' ');
}

const languageOptions: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'kh', label: 'ភាសាខ្មែរ' },
  { value: 'cn', label: '中文' },
];

export function HeaderBar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const setLanguage = useLocaleStore((state) => state.setLanguage);
  const { t, language } = useTranslation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const getLanguageFlag = (code: string) => {
    switch (code) {
      case 'kh': return <KH className="h-3.5 w-5 rounded-[2px] object-cover shadow-sm pointer-events-none flex-shrink-0" />;
      case 'cn': return <CN className="h-3.5 w-5 rounded-[2px] object-cover shadow-sm pointer-events-none flex-shrink-0" />;
      case 'en': default: return <GB className="h-3.5 w-5 rounded-[2px] object-cover shadow-sm pointer-events-none flex-shrink-0" />;
    }
  };

  const segments = pathname.split('/').filter(Boolean);
  const currentPage = segments[segments.length - 1] || 'dashboard';
  const pageInfo =
    t.pages[currentPage as keyof typeof t.pages] ?? {
      title: capitalize(currentPage),
      desc: t.common.defaultPageDesc,
    };

  const userInitials =
    user?.name
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase() || 'AD';

  // Keyboard shortcut for search (Ctrl/Cmd + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="w-full">
      {/* ── Top Bar: Controls ────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        {/* Left: Sidebar triggers + Page Title */}
        <div className="flex items-center gap-3">
          <MobileMenuTrigger />
          <div className="hidden lg:block lg:-ml-4">
            <DesktopMenuTrigger />
          </div>

          <div className="hidden h-5 w-px bg-brand-900/10 dark:bg-brand-500/15 sm:block" />

          <div className="hidden sm:block">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
              {pageInfo.title}
            </h1>
          </div>
        </div>

        {/* Right: Search + Actions */}
        <div className="flex items-center gap-1.5">
          {/* Search trigger */}
          <Button
            variant="ghost"
            onClick={() => {
              setSearchOpen(!searchOpen);
              if (!searchOpen) {
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }
            }}
            className={cn(
              'h-9 gap-2 rounded-xl border border-transparent px-3 text-xs font-medium text-brand-900/55 transition-all duration-200 dark:text-brand-100/45',
              'hover:border-brand-500/25 hover:bg-brand-100/70 hover:text-brand-950 dark:hover:border-brand-500/20 dark:hover:bg-brand-500/10 dark:hover:text-brand-50',
              searchOpen && 'border-brand-500/25 bg-brand-100/70 dark:border-brand-500/20 dark:bg-brand-500/10',
            )}
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.header.searchButton}</span>
            <kbd className="pointer-events-none hidden h-5 select-none items-center gap-0.5 rounded-md border border-brand-900/10 bg-white px-1.5 font-mono text-[10px] font-medium text-brand-900/40 sm:inline-flex dark:border-brand-500/15 dark:bg-brand-500/10 dark:text-brand-100/35">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </Button>

          {/* Divider */}
          <div className="mx-1 hidden h-5 w-px bg-brand-900/10 dark:bg-brand-500/15 sm:block" />

          {/* Language Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-9 gap-1.5 rounded-xl border border-transparent px-2 text-sm font-medium text-brand-900/55 transition-all duration-200 hover:bg-brand-100 hover:text-brand-950 outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:text-brand-100/45 dark:hover:bg-brand-500/10 dark:hover:text-brand-50"
                aria-label="Change language"
              >
                {getLanguageFlag(language)}
                <span className="text-xs uppercase hidden sm:inline-block font-bold">{language}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-xl shadow-slate-950/5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95">
              <DropdownMenuRadioGroup
                value={language}
                onValueChange={(value) => setLanguage(value as Language)}
              >
                {languageOptions.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {getLanguageFlag(option.value)}
                    <span>{option.label}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications */}
          <Button
            variant="ghost"
            className="relative h-9 w-9 rounded-xl p-0 text-brand-900/55 hover:bg-brand-100 hover:text-brand-950 dark:text-brand-100/45 dark:hover:bg-brand-500/10 dark:hover:text-brand-50"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-xs font-bold transition-all duration-200 hover:border-brand-500/25 hover:bg-brand-100/70 outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:hover:border-brand-500/20 dark:hover:bg-brand-500/10"
                aria-label="User menu"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-[10px] font-bold text-brand-950 shadow-sm">
                  {userInitials}
                </div>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-56 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-xl shadow-slate-950/5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95"
            >
              <DropdownMenuLabel className="mb-1 border-b border-slate-100 px-3 py-2.5 font-normal dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user?.email || 'admin@example.com'}
                </p>
              </DropdownMenuLabel>

              <DropdownMenuItem 
                className="gap-2 text-slate-600 dark:text-slate-300 cursor-pointer"
                onClick={() => router.push('/admin/settings?tab=profile')}
              >
                <User className="h-4 w-4" />
                {t.header.profile}
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="gap-2 text-slate-600 dark:text-slate-300 cursor-pointer"
                onClick={() => router.push('/admin/settings')}
              >
                <Settings className="h-4 w-4" />
                {t.header.settings}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/50 dark:focus:text-red-300 cursor-pointer"
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.header.logout}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Expandable Search Bar ────────────────────────────── */}
      <div
        className={cn(
          'overflow-hidden transition-all duration-300 ease-in-out',
          searchOpen ? 'mt-3 max-h-14 opacity-100' : 'max-h-0 opacity-0 mt-0',
        )}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.header.search}
            className="w-full rounded-xl border border-brand-900/10 bg-white/80 py-2.5 pl-10 pr-10 text-sm text-brand-950 placeholder:text-brand-900/40 transition-all duration-200 hover:bg-white/95 focus:border-[#76e026]/60 focus:outline-none focus:ring-2 focus:ring-[#76e026]/10 dark:border-brand-500/15 dark:bg-[#03060f]/70 dark:text-brand-50 dark:placeholder:text-brand-100/35 dark:hover:bg-[#03060f]/90 dark:focus:border-[#76e026]/60"
            aria-label="Search dashboard"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
