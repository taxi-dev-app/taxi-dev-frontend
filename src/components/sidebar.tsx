'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  LogOut,
  Grid,
  MapPin,
  Users,
  Shield,
  Wallet,
  Bell,
  FileText,
  Settings2,
  SlidersHorizontal,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  Car,
  Megaphone,
  LifeBuoy,
  Lock,
  CreditCard,
  BarChart3,
  AlertTriangle,
  Truck,
  Image as ImageIcon,
  ReceiptText,
  Phone,
  Ticket,
  DollarSign,
  Star,
  ScrollText,
  BookOpen,
  ArrowRightLeft,
  ShieldAlert,
  Activity,
  Percent,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { useTranslation } from '@/lib/i18n';
import { Button } from './ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from './ui/tooltip';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import { cn } from '@/lib/utils';

import { useUIStore } from '@/store/ui';

export const useSidebar = () => {
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  const mobileOpen = useUIStore((state) => state.sidebarMobileOpen);
  const setMobileOpen = useUIStore((state) => state.setSidebarMobileOpen);

  return { collapsed, setCollapsed, mobileOpen, setMobileOpen };
};

// ─── Nav Item Types ─────────────────────────────────────────────────
interface NavLeaf {
  type: 'leaf';
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

interface NavGroup {
  type: 'group';
  label: string;
  icon: LucideIcon;
  children: NavLeaf[];
}

type NavEntry = NavLeaf | NavGroup;

// ─── RBAC Types & Authorization Checker ─────────────────────────────
export interface PermissionRule {
  id: string;
  name: string;
  enabled: boolean;
}

export interface PermissionGroup {
  category: string;
  rules: PermissionRule[];
}

export interface AdminUserRole {
  name: string;
  avatar: string;
  email: string;
  lastLogin: string;
}

export interface AdminRole {
  name: string;
  description: string;
  userCount: number;
  isActive: boolean;
  users: AdminUserRole[];
  permissionGroups: PermissionGroup[];
}

export const isEntryAllowed = (entry: NavEntry, userRole: string, allRoles: AdminRole[]): boolean => {
  const roleLower = userRole.toLowerCase();
  if (roleLower === 'superadmin' || roleLower === 'super admin') return true;

  const roleConfig = allRoles.find(r => r.name.toLowerCase() === roleLower);
  if (!roleConfig) return true; // Default to allow if role not found in dynamic storage

  const enabledIds = new Set(
    roleConfig.permissionGroups
      .flatMap(g => g.rules)
      .filter(r => r.enabled)
      .map(r => r.id)
  );

  const isPathAllowed = (path: string) => {
    // 1. Rides & Dispatch category rules
    if (path.includes('/dispatch') || path.includes('/3cx')) {
      return enabledIds.has('disp_edit');
    }
    if (path.includes('/live-map')) {
      return enabledIds.has('disp_view');
    }
    if (path.includes('/emergency-control')) {
      return enabledIds.has('disp_edit') || enabledIds.has('sec_ban');
    }
    // 2. Finance & Payouts category rules
    if (path.includes('/refunds')) {
      return enabledIds.has('fin_refund');
    }
    if (path.includes('/wallets') || path.includes('/payments') || path.includes('/reports')) {
      return enabledIds.has('fin_payout');
    }
    if (path.includes('/promotions') || path.includes('/banners') || path.includes('/notifications')) {
      return enabledIds.has('fin_promo');
    }
    // 3. Security & KYC category rules
    if (path.includes('/kyc') || path.includes('/drivers') || path.includes('/vehicles')) {
      return enabledIds.has('sec_kyc');
    }
    if (path.includes('/fare-pricings') || path.includes('/private-ride-pricing') || path.includes('/shared-ride-pricing') || path.includes('/commissions')) {
      return enabledIds.has('disp_surge');
    }
    if (path.includes('/settings')) {
      return enabledIds.has('sec_roles');
    }
    return true; // Other paths (dashboard, dispute logs, lost items, ratings) are open by default
  };

  if (entry.type === 'leaf') {
    return isPathAllowed(entry.href);
  } else if (entry.type === 'group') {
    return entry.children.some((c: NavLeaf) => isPathAllowed(c.href));
  }
  return true;
};

// ─── Navigation Configuration ───────────────────────────────────────
const getNavEntries = (t: any): NavEntry[] => [
  {
    type: 'leaf',
    href: '/admin/dashboard',
    label: t.sidebar.dashboard,
    icon: Grid,
  },
  {
    type: 'leaf',
    href: '/admin/users',
    label: 'Users',
    icon: Users,
  },
  {
    type: 'leaf',
    href: '/admin/live-map',
    label: t.sidebar.liveTracking,
    icon: MapPin,
  },
  {
    type: 'leaf',
    href: '/admin/terminals',
    label: t.sidebar.terminals || 'Terminals',
    icon: MapPin,
  },
  {
    type: 'group',
    label: t.sidebar.bookings,
    icon: BookOpen,
    children: [
      { type: 'leaf', href: '/admin/bookings', label: t.sidebar.allBookings || 'All Bookings', icon: BookOpen },
      { type: 'leaf', href: '/admin/rides', label: t.sidebar.rides || 'Ride Monitoring', icon: Activity },
      { type: 'leaf', href: '/admin/private-rides', label: t.sidebar.privateRides, icon: Car },
      { type: 'leaf', href: '/admin/shared-rides', label: t.sidebar.sharedRides, icon: Users },
      { type: 'leaf', href: '/admin/emergency-control', label: t.sidebar.emergencyControl || 'Emergency Control', icon: ShieldAlert },
    ],
  },
  {
    type: 'group',
    label: t.sidebar.callCenter,
    icon: Phone,
    children: [
      { type: 'leaf', href: '/admin/dispatch', label: t.sidebar.manualDispatch, icon: SlidersHorizontal },
      { type: 'leaf', href: '/admin/3cx', label: t.sidebar.integration3cx, icon: Phone },
    ],
  },

  {
    type: 'group',
    label: t.sidebar.pricingConfig || 'Fare & Pricings',
    icon: Settings2,
    children: [
      { type: 'leaf', href: '/admin/fare-pricings', label: 'Fare & Pricings', icon: DollarSign },
      { type: 'leaf', href: '/admin/private-ride-pricing', label: t.sidebar.privateRidePricing, icon: CreditCard },
      { type: 'leaf', href: '/admin/shared-ride-pricing', label: t.sidebar.sharedRidePricing, icon: ReceiptText },
    ],
  },

  {
    type: 'group',
    label: t.sidebar.drivers,
    icon: Car,
    children: [
      { type: 'leaf', href: '/admin/drivers', label: t.sidebar.driverManagement, icon: Car },
      { type: 'leaf', href: '/admin/vehicles', label: t.sidebar.vehicles || 'Vehicle Management', icon: Truck },
      { type: 'leaf', href: '/admin/vehicle-catalog', label: 'Vehicle Catalog', icon: BookOpen },
      { type: 'leaf', href: '/admin/wallets', label: t.sidebar.driverWallets, icon: Wallet },
      { type: 'leaf', href: '/admin/kyc', label: t.sidebar.kyc, icon: Shield },
    ],
  },
  {
    type: 'group',
    label: t.sidebar.financial,
    icon: DollarSign,
    children: [
      { type: 'leaf', href: '/admin/payments', label: t.sidebar.transactions, icon: ArrowRightLeft },
      { type: 'leaf', href: '/admin/commissions', label: 'Commissions', icon: Percent },

      { type: 'leaf', href: '/admin/refunds', label: t.sidebar.refunds || 'Refund Logs', icon: ReceiptText },
    ],
  },
  {
    type: 'group',
    label: t.sidebar.disputes,
    icon: AlertTriangle,
    children: [
      { type: 'leaf', href: '/admin/disputes', label: t.sidebar.allDisputes, icon: AlertTriangle },
      { type: 'leaf', href: '/admin/lost-items', label: 'Lost & Found', icon: AlertTriangle },
    ],
  },

  {
    type: 'group',
    label: t.sidebar.performance,
    icon: Star,
    children: [
      { type: 'leaf', href: '/admin/ratings', label: t.sidebar.ratingsReviews, icon: Star },
    ],
  },
  {
    type: 'group',
    label: t.sidebar.marketing,
    icon: Megaphone,
    children: [
      { type: 'leaf', href: '/admin/notifications', label: t.sidebar.notifications || 'Notifications', icon: Bell },
      { type: 'leaf', href: '/admin/promotions', label: t.sidebar.promotions, icon: Ticket },
      { type: 'leaf', href: '/admin/banners', label: t.sidebar.banners, icon: ImageIcon },
    ],
  },
  {
    type: 'leaf',
    href: '/admin/settings',
    label: t.sidebar.systemSettings,
    icon: Settings2,
  },
];


// ─── Single Nav Leaf Link ────────────────────────────────────────────
function SidebarLeafItem({
  item,
  collapsed,
  indent = false,
  onNavigate,
}: {
  item: NavLeaf;
  collapsed: boolean;
  indent?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = pathname === item.href || pathname.startsWith(item.href + '?') || pathname.startsWith(item.href + '/');
  const Icon = item.icon;

  const linkContent = (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300',
        collapsed && !isActive && 'justify-center px-2 hover:translate-x-0',
        collapsed && isActive && 'collapsed-active-item justify-start pl-[19px] pr-0 text-emerald-605 dark:text-emerald-450',
        indent && !collapsed && 'pl-10', // Slightly more indent for premium hierarchy
        !collapsed && 'hover:translate-x-1', // Subtle interaction
        !collapsed && isActive
          ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shadow-[0_2px_8px_rgba(16,185,129,0.04)] dark:bg-emerald-500/5 dark:text-emerald-400 dark:border-emerald-500/10 dark:shadow-[inset_0_0_0_1px_rgba(16,185,129,0.05)]'
          : !isActive
          ? 'text-slate-605 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/40 dark:hover:text-slate-200'
          : '',
      )}
    >
      {/* Active indicator bar */}
      {isActive && !collapsed && (
        <span className="absolute left-0 top-0 bottom-0 w-[4px] rounded-l-xl bg-[#76e026] shadow-[0_0_8px_rgba(118,224,38,0.5)] transition-all duration-300" />
      )}

      <Icon
        className={cn(
          'h-[18px] w-[18px] flex-shrink-0 transition-all duration-300',
          isActive
            ? 'text-[#10b981] dark:text-emerald-400 drop-shadow-sm'
            : 'text-slate-405 group-hover:text-slate-655 dark:text-slate-500 dark:group-hover:text-slate-300',
        )}
        strokeWidth={isActive ? 2.5 : 2}
      />

      {!collapsed && (
        <>
          <span className="truncate">{item.label}</span>
          {item.badge && (
            <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500/15 px-1.5 text-[10px] font-bold text-red-600 dark:bg-red-500/20 dark:text-red-400 border border-red-500/20">
              {item.badge}
            </span>
          )}
        </>
      )}

      {collapsed && item.badge && (
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#03060f]" />
      )}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={16} className="flex items-center gap-2 border-white/10 bg-slate-900/90 backdrop-blur-md px-3 py-1.5">
          {item.label}
          {item.badge && (
            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {item.badge}
            </span>
          )}
        </TooltipContent>
      </Tooltip>
    );
  }

  return linkContent;
}

// ─── Group Nav Item (collapsible parent) ────────────────────────────
function SidebarGroupItem({
  group,
  collapsed,
  onNavigate,
  allRoles,
  userRole,
}: {
  group: NavGroup;
  collapsed: boolean;
  onNavigate?: () => void;
  allRoles: AdminRole[];
  userRole: string;
}) {
  const pathname = usePathname();
  const allowedChildren = group.children.filter((child) => isEntryAllowed(child, userRole, allRoles));
  const hasActive = allowedChildren.some(
    (c) => pathname === c.href || pathname.startsWith(c.href + '/'),
  );
  const [open, setOpen] = useState(hasActive);
  const Icon = group.icon;

  if (allowedChildren.length === 0) return null;

  // Collapsed mode: show icon with tooltip listing children
  if (collapsed) {
    return (
      <div className="space-y-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className={cn(
                'group flex w-full items-center transition-all duration-300 rounded-xl py-2.5',
                hasActive
                  ? 'collapsed-active-item justify-start pl-[19px] pr-0 text-emerald-600 dark:text-emerald-450'
                  : 'justify-center px-2 text-slate-400 hover:bg-slate-200/50 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800/40 dark:hover:text-slate-300',
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] flex-shrink-0 transition-colors duration-300',
                  hasActive
                    ? 'text-[#10b981] dark:text-emerald-400 drop-shadow-sm'
                    : 'text-slate-400 group-hover:text-slate-655 dark:text-slate-500 dark:group-hover:text-slate-300',
                )}
                strokeWidth={hasActive ? 2.5 : 2}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={16} className="flex flex-col gap-1.5 p-3 border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-2xl rounded-xl">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 px-1">
              {group.label}
            </p>
            {allowedChildren.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                onClick={onNavigate}
                className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                {child.label}
              </Link>
            ))}
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {/* Group header button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300',
          hasActive
            ? 'text-slate-805 dark:text-slate-200'
            : 'text-slate-707 hover:bg-slate-200/55 dark:text-slate-300 dark:hover:bg-slate-800/40',
        )}
        aria-expanded={open}
      >
        <Icon
          className={cn(
            'h-[18px] w-[18px] flex-shrink-0 transition-colors duration-300',
            hasActive
              ? 'text-slate-500 group-hover:text-slate-707 dark:text-slate-400 dark:group-hover:text-slate-200'
              : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300',
          )}
          strokeWidth={hasActive ? 2.5 : 2}
        />
        <span className="flex-1 truncate text-left">{group.label}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-300',
            open && 'rotate-180 text-slate-655 dark:text-slate-300',
          )}
        />
      </button>

      {/* Children */}
      <div
        className={cn(
          'grid transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="min-h-0 space-y-1 overflow-hidden relative">
          {/* Vertical connecting line for hierarchy */}
          <div className="absolute left-[37px] top-[-8px] bottom-[20px] w-[1px] bg-slate-200 dark:bg-slate-800" />
          
          {allowedChildren.map((child) => (
            <SidebarLeafItem
              key={child.href + child.label}
              item={child}
              collapsed={false}
              indent
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Fallback default roles if not in localStorage ─────────────────
export const DEFAULT_FALLBACK_ROLES: AdminRole[] = [
  {
    name: 'Super Admin',
    description: 'Full system authorization with override keys to billing, servers, and roles.',
    userCount: 3,
    isActive: true,
    users: [],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', enabled: true },
          { id: 'disp_surge', name: 'Override Surge Caps', enabled: true },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', enabled: true },
          { id: 'fin_payout', name: 'Approve Driver Payouts', enabled: true },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', enabled: true },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', enabled: true },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', enabled: true },
          { id: 'sec_roles', name: 'Modify System Roles', enabled: true },
        ],
      },
    ],
  },
  {
    name: 'Support Specialist',
    description: 'Handle customer disputes, lost-and-found items, and general assistance.',
    userCount: 5,
    isActive: true,
    users: [],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', enabled: false },
          { id: 'disp_surge', name: 'Override Surge Caps', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', enabled: true },
          { id: 'fin_payout', name: 'Approve Driver Payouts', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', enabled: false },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', enabled: false },
          { id: 'sec_roles', name: 'Modify System Roles', enabled: false },
        ],
      },
    ],
  },
  {
    name: 'Safety Dispatcher',
    description: 'Monitor high-speed telemetry alerts, active route maps, and urgent safety cases.',
    userCount: 4,
    isActive: true,
    users: [],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', enabled: true },
          { id: 'disp_surge', name: 'Override Surge Caps', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', enabled: false },
          { id: 'fin_payout', name: 'Approve Driver Payouts', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', enabled: false },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', enabled: true },
          { id: 'sec_roles', name: 'Modify System Roles', enabled: false },
        ],
      },
    ],
  },
  {
    name: 'Marketing Associate',
    description: 'Deploy push notification banners, create discount coupons, and monitor reach metrics.',
    userCount: 2,
    isActive: true,
    users: [],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', enabled: false },
          { id: 'disp_edit', name: 'Manual Override Dispatch', enabled: false },
          { id: 'disp_surge', name: 'Override Surge Caps', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', enabled: false },
          { id: 'fin_payout', name: 'Approve Driver Payouts', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', enabled: true },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', enabled: false },
          { id: 'sec_roles', name: 'Modify System Roles', enabled: false },
        ],
      },
    ],
  },
];

// Helper hook to dynamically load roles
function useActiveAdminRoles() {
  const [allRoles, setAllRoles] = useState<AdminRole[]>(DEFAULT_FALLBACK_ROLES);

  useEffect(() => {
    const loadRoles = () => {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('rtn_admin_roles');
        if (stored) {
          try {
            setAllRoles(JSON.parse(stored));
          } catch (e) {
            console.error('Failed to parse admin roles', e);
          }
        }
      }
    };
    loadRoles();
    window.addEventListener('rtn-admin-roles-changed', loadRoles);
    return () => {
      window.removeEventListener('rtn-admin-roles-changed', loadRoles);
    };
  }, []);

  return allRoles;
}

function SidebarEntry({
  entry,
  collapsed,
  onNavigate,
  allRoles,
  userRole,
}: {
  entry: NavEntry;
  collapsed: boolean;
  onNavigate?: () => void;
  allRoles: AdminRole[];
  userRole: string;
}) {
  if (entry.type === 'leaf') {
    return <SidebarLeafItem item={entry} collapsed={collapsed} onNavigate={onNavigate} />;
  }
  return <SidebarGroupItem group={entry} collapsed={collapsed} onNavigate={onNavigate} allRoles={allRoles} userRole={userRole} />;
}

// ─── Desktop Sidebar ────────────────────────────────────────────────
function DesktopSidebar() {
  const { collapsed } = useSidebar();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const { t } = useTranslation();
  const navEntries = getNavEntries(t);
  const allRoles = useActiveAdminRoles();

  const userInitials =
    user?.name
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase() || 'AD';

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden flex-col transition-all duration-300 ease-in-out lg:flex',
        collapsed
          ? 'w-[80px] bg-slate-50 border-r border-slate-200/60 dark:bg-[#070b13] dark:border-slate-800/60'
          : 'w-[280px] border-r border-slate-200/60 bg-slate-50/95 backdrop-blur-2xl shadow-[4px_0_24px_rgba(0,0,0,0.01)] dark:border-slate-800/60 dark:bg-[#070b13]/95 dark:shadow-[4px_0_32px_rgba(0,0,0,0.25)]',
      )}
    >
      {/* Brand Header */}
      <div className="relative flex flex-shrink-0 flex-col items-center pt-4 pb-2 transition-all duration-300">
        <Link
          href="/admin/dashboard"
          className="flex flex-col items-center justify-center transition-transform hover:scale-[1.02] active:scale-95"
        >
          <Image
            src="/assets/logo.png"
            alt="RTN Taxi VIP"
            width={120}
            height={120}
            className={cn(
              'object-contain drop-shadow-xl dark:brightness-95 transition-all duration-300',
              collapsed ? 'h-10 w-10' : 'h-[90px] w-auto'
            )}
            priority
          />
          {!collapsed && (
            <div className="mt-2 flex flex-col items-center gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className="bg-gradient-to-r from-[#76e026] to-[#10b981] bg-clip-text text-[15px] font-black italic tracking-widest text-transparent uppercase drop-shadow-sm">
                  RTN TAXI VIP
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#76e026] shadow-[0_0_8px_rgba(118,224,38,0.6)]" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-slate-400">
                Admin Portal
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav
        className={cn(
          'flex-1 space-y-1 overflow-y-auto py-4 scrollbar-none',
          collapsed ? 'px-3 overflow-x-visible' : 'px-4 overflow-x-hidden',
        )}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {navEntries
          .filter((entry) => isEntryAllowed(entry, user?.role || 'superadmin', allRoles))
          .map((entry, i) => (
            <SidebarEntry
              key={i}
              entry={entry}
              collapsed={collapsed}
              allRoles={allRoles}
              userRole={user?.role || 'superadmin'}
            />
          ))}
      </nav>

      {/* Floating User Profile Card */}
      <div className="flex-shrink-0 p-4 pt-0">
        <div className={cn(
          'relative overflow-hidden rounded-2xl bg-white dark:bg-[#0c1220] border border-slate-200 dark:border-slate-800/80 shadow-sm transition-all duration-300 group',
          collapsed ? 'p-2 flex flex-col items-center gap-3' : 'p-3 flex flex-col gap-3'
        )}>
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none" />

          {collapsed ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-br from-[#76e026] to-[#10b981] text-sm font-bold text-white shadow-md transition-transform hover:scale-105 relative z-10">
                    {userInitials}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={16} className="border-white/10 bg-slate-900/95 backdrop-blur-md">
                  <div className="flex flex-col">
                    <p className="font-bold text-white">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-slate-400">{user?.email || 'admin@example.com'}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10 dark:hover:text-red-400 relative z-10"
                onClick={logout}
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 w-full relative z-10">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#76e026] to-[#10b981] text-sm font-bold text-white shadow-md">
                  {userInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {user?.name || 'Admin'}
                    </p>
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    {user?.email || 'admin@example.com'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  className="h-8 w-8 flex-shrink-0 rounded-lg p-0 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10 dark:hover:text-red-400 transition-colors"
                  onClick={logout}
                  aria-label="Logout"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </Button>
              </div>

              {/* Role Switcher */}
              <div className="relative z-10 w-full px-1">
                <div className="flex flex-col gap-1 rounded-xl bg-slate-50/50 dark:bg-slate-950/40 p-2 border border-slate-200/50 dark:border-slate-800/60 shadow-inner">
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Switch Test Role
                  </span>
                  <select
                    value={user?.role || 'superadmin'}
                    onChange={(e) => {
                      if (user) {
                        setUser({ ...user, role: e.target.value });
                        window.dispatchEvent(new Event('rtn-admin-roles-changed'));
                      }
                    }}
                    className="w-full text-xs font-bold bg-transparent text-slate-800 dark:text-slate-200 border-none outline-none focus:ring-0 cursor-pointer"
                  >
                    <option value="superadmin" className="dark:bg-slate-950">Super Admin</option>
                    {allRoles.map((r) => (
                      <option key={r.name} value={r.name} className="dark:bg-slate-950">{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

// ─── Mobile Sidebar (Sheet) ─────────────────────────────────────────
function MobileSidebar() {
  const { mobileOpen, setMobileOpen } = useSidebar();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  const { t } = useTranslation();
  const navEntries = getNavEntries(t);
  const allRoles = useActiveAdminRoles();

  const userInitials =
    user?.name
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase() || 'AD';

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <SheetContent side="left" className="w-[300px] p-0 border-r-0 bg-white/95 dark:bg-[#03060f]/95 backdrop-blur-2xl" showCloseButton={true}>
        <SheetHeader className="border-b border-slate-100 dark:border-slate-800/60">
          <div className="flex flex-col items-center justify-center py-6">
            <SheetTitle className="sr-only">RTN Taxi VIP Admin</SheetTitle>
            <Image
              src="/assets/logo.png"
              alt="RTN Taxi VIP"
              width={100}
              height={100}
              className="h-[80px] w-auto object-contain drop-shadow-xl dark:brightness-95"
              priority
            />
            <div className="mt-2 flex flex-col items-center gap-0.5">
              <div className="flex items-center gap-1.5">
                <span className="bg-gradient-to-r from-[#76e026] to-[#10b981] bg-clip-text text-[15px] font-black italic tracking-widest text-transparent uppercase drop-shadow-sm">
                  RTN TAXI VIP
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#76e026] shadow-[0_0_8px_rgba(118,224,38,0.6)]" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-slate-400">
                Admin Portal
              </span>
            </div>
          </div>
        </SheetHeader>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6 scrollbar-none">
          {navEntries
            .filter((entry) => isEntryAllowed(entry, user?.role || 'superadmin', allRoles))
            .map((entry, i) => (
              <SidebarEntry
                key={i}
                entry={entry}
                collapsed={false}
                allRoles={allRoles}
                userRole={user?.role || 'superadmin'}
                onNavigate={() => setMobileOpen(false)}
              />
            ))}
        </nav>

        {/* Mobile Floating Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800/60 space-y-3">
          <div className="relative overflow-hidden rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/50 p-3 flex flex-col gap-3 shadow-sm">
             <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-500/5 pointer-events-none" />
             <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-md relative z-10">
                  {userInitials}
                </div>
                <div className="min-w-0 flex-1 relative z-10">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {user?.name || 'Admin'}
                    </p>
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {user?.email || 'admin@example.com'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  className="h-9 w-9 flex-shrink-0 rounded-xl p-0 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10 dark:hover:text-red-400 relative z-10"
                  onClick={logout}
                  aria-label="Logout"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </Button>
             </div>
             
             {/* Role Switcher */}
             <div className="relative z-10 mt-1">
                <div className="flex flex-col gap-1 rounded-xl bg-white/50 dark:bg-slate-950/40 p-2 border border-slate-200/50 dark:border-slate-800/60 shadow-inner">
                  <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Switch Test Role
                  </span>
                  <select
                    value={user?.role || 'superadmin'}
                    onChange={(e) => {
                      if (user) {
                        setUser({ ...user, role: e.target.value });
                        window.dispatchEvent(new Event('rtn-admin-roles-changed'));
                      }
                    }}
                    className="w-full text-xs font-bold bg-transparent text-slate-800 dark:text-slate-200 border-none outline-none focus:ring-0 cursor-pointer"
                  >
                    <option value="superadmin" className="dark:bg-slate-950">Super Admin</option>
                    {allRoles.map((r) => (
                      <option key={r.name} value={r.name} className="dark:bg-slate-950">{r.name}</option>
                    ))}
                  </select>
                </div>
             </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Mobile Menu Trigger ────────────────────────────────────────────
export function MobileMenuTrigger() {
  const { setMobileOpen } = useSidebar();

  return (
    <Button
      variant="ghost"
      className="h-10 w-10 rounded-xl p-0 lg:hidden hover:bg-slate-100 dark:hover:bg-white/5"
      onClick={() => setMobileOpen(true)}
      aria-label="Open menu"
    >
      <Menu className="h-[22px] w-[22px] text-slate-700 dark:text-slate-300" />
    </Button>
  );
}

// ─── Desktop Menu Trigger ───────────────────────────────────────────
export function DesktopMenuTrigger() {
  const { collapsed, setCollapsed } = useSidebar();

  return (
    <Button
      variant="ghost"
      className="hidden h-9 w-9 rounded-xl p-0 text-slate-400 hover:bg-slate-100 hover:text-slate-900 lg:flex dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
      onClick={() => setCollapsed(!collapsed)}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {collapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
    </Button>
  );
}

// ─── Main Sidebar Export ────────────────────────────────────────────
export function Sidebar() {
  return (
    <>
      <DesktopSidebar />
      <MobileSidebar />
    </>
  );
}
