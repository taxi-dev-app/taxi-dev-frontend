'use client';

import { useState } from 'react';
import {
  Lock,
  Shield,
  Key,
  Users,
  Check,
  Search,
  Plus,
  Trash2,
  Save,
  ShieldAlert,
  Eye,
  Settings,
  ShieldCheck,
  CheckCircle2,
  UserPlus,
  ChevronRight,
  Info,
  Clock,
  Settings2,
  Activity,
  RefreshCw,
  PlusCircle,
  X,
} from 'lucide-react';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard, STAT_GRADIENT_CYCLE } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PermissionRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

interface PermissionGroup {
  category: string;
  rules: PermissionRule[];
}

interface AdminUser {
  name: string;
  email: string;
  avatar: string;
  lastLogin: string;
}

interface AdminRole {
  name: string;
  description: string;
  userCount: number;
  isActive: boolean;
  users: AdminUser[];
  permissionGroups: PermissionGroup[];
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_ROLES: AdminRole[] = [
  {
    name: 'Super Admin',
    description: 'Full system authorization with override keys to billing, servers, and roles.',
    userCount: 3,
    isActive: true,
    users: [
      { name: 'Main Admin', email: 'admin@rtn-taxi.com', avatar: 'MA', lastLogin: '10 min ago' },
      { name: 'Dara Seng', email: 'dara@rtn-taxi.com', avatar: 'DS', lastLogin: '2 hours ago' },
      { name: 'Sophea Keo', email: 'sophea.k@rtn-taxi.com', avatar: 'SK', lastLogin: 'Yesterday' },
    ],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', description: 'Monitor live driver tracks on Leaflet maps', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', description: 'Assign rides manually to specific TukTuks/sedans', enabled: true },
          { id: 'disp_surge', name: 'Override Surge Caps', description: 'Enable, disable, or increase zone surge pricing', enabled: true },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', description: 'Perform bank chargebacks and credits to customer wallets', enabled: true },
          { id: 'fin_payout', name: 'Approve Driver Payouts', description: 'Process ABA bank payments and cashouts to drivers', enabled: true },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', description: 'Create and deploy coupon codes and discounts', enabled: true },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', description: 'Validate driver licenses and vehicle insurances', enabled: true },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', description: 'Ban accounts flagged by fraud and safety rules', enabled: true },
          { id: 'sec_roles', name: 'Modify System Roles', description: 'Edit access privileges and permissions for other admins', enabled: true },
        ],
      },
    ],
  },
  {
    name: 'Support Specialist',
    description: 'Handle customer disputes, lost-and-found items, and general assistance.',
    userCount: 5,
    isActive: true,
    users: [
      { name: 'Nita Long', email: 'nita.l@rtn-taxi.com', avatar: 'NL', lastLogin: '5 min ago' },
      { name: 'Chanthou Meas', email: 'chanthou@rtn-taxi.com', avatar: 'CM', lastLogin: '30 min ago' },
      { name: 'Piseth Vuthy', email: 'piseth.v@rtn-taxi.com', avatar: 'PV', lastLogin: '3 hours ago' },
    ],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', description: 'Monitor live driver tracks on Leaflet maps', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', description: 'Assign rides manually to specific TukTuks/sedans', enabled: false },
          { id: 'disp_surge', name: 'Override Surge Caps', description: 'Enable, disable, or increase zone surge pricing', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', description: 'Perform bank chargebacks and credits to customer wallets', enabled: true },
          { id: 'fin_payout', name: 'Approve Driver Payouts', description: 'Process ABA bank payments and cashouts to drivers', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', description: 'Create and deploy coupon codes and discounts', enabled: false },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', description: 'Validate driver licenses and vehicle insurances', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', description: 'Ban accounts flagged by fraud and safety rules', enabled: false },
          { id: 'sec_roles', name: 'Modify System Roles', description: 'Edit access privileges and permissions for other admins', enabled: false },
        ],
      },
    ],
  },
  {
    name: 'Safety Dispatcher',
    description: 'Monitor high-speed telemetry alerts, active route maps, and urgent safety cases.',
    userCount: 4,
    isActive: true,
    users: [
      { name: 'Kosal Chea', email: 'kosal.c@rtn-taxi.com', avatar: 'KC', lastLogin: '1 hour ago' },
      { name: 'Visal Chan', email: 'visal@rtn-taxi.com', avatar: 'VC', lastLogin: 'Yesterday' },
    ],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', description: 'Monitor live driver tracks on Leaflet maps', enabled: true },
          { id: 'disp_edit', name: 'Manual Override Dispatch', description: 'Assign rides manually to specific TukTuks/sedans', enabled: true },
          { id: 'disp_surge', name: 'Override Surge Caps', description: 'Enable, disable, or increase zone surge pricing', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', description: 'Perform bank chargebacks and credits to customer wallets', enabled: false },
          { id: 'fin_payout', name: 'Approve Driver Payouts', description: 'Process ABA bank payments and cashouts to drivers', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', description: 'Create and deploy coupon codes and discounts', enabled: false },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', description: 'Validate driver licenses and vehicle insurances', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', description: 'Ban accounts flagged by fraud and safety rules', enabled: true },
          { id: 'sec_roles', name: 'Modify System Roles', description: 'Edit access privileges and permissions for other admins', enabled: false },
        ],
      },
    ],
  },
  {
    name: 'Marketing Associate',
    description: 'Deploy push notification banners, create discount coupons, and monitor reach metrics.',
    userCount: 2,
    isActive: true,
    users: [
      { name: 'Socheata Ouk', email: 'socheata.o@rtn-taxi.com', avatar: 'SO', lastLogin: '2 days ago' },
    ],
    permissionGroups: [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', description: 'Monitor live driver tracks on Leaflet maps', enabled: false },
          { id: 'disp_edit', name: 'Manual Override Dispatch', description: 'Assign rides manually to specific TukTuks/sedans', enabled: false },
          { id: 'disp_surge', name: 'Override Surge Caps', description: 'Enable, disable, or increase zone surge pricing', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', description: 'Perform bank chargebacks and credits to customer wallets', enabled: false },
          { id: 'fin_payout', name: 'Approve Driver Payouts', description: 'Process ABA bank payments and cashouts to drivers', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', description: 'Create and deploy coupon codes and discounts', enabled: true },
        ],
      },
      {
        category: 'Security & KYC',
        rules: [
          { id: 'sec_kyc', name: 'Approve KYC Documents', description: 'Validate driver licenses and vehicle insurances', enabled: false },
          { id: 'sec_ban', name: 'Suspend Driver Accounts', description: 'Ban accounts flagged by fraud and safety rules', enabled: false },
          { id: 'sec_roles', name: 'Modify System Roles', description: 'Edit access privileges and permissions for other admins', enabled: false },
        ],
      },
    ],
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RolesPage() {
  const [roles, setRoles] = useState<AdminRole[]>(MOCK_ROLES);
  const [selectedRoleName, setSelectedRoleName] = useState<string>(MOCK_ROLES[0].name);

  // Search filter
  const [search, setSearch] = useState('');

  // Sliding add role panel
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  // Feedback Notification Banner
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  const selectedRole = roles.find((r) => r.name === selectedRoleName) || roles[0];

  const handleTogglePermission = (catIndex: number, ruleIndex: number) => {
    setRoles((prev) =>
      prev.map((role) => {
        if (role.name === selectedRole.name) {
          const updatedGroups = [...role.permissionGroups];
          const rule = updatedGroups[catIndex].rules[ruleIndex];
          updatedGroups[catIndex].rules[ruleIndex] = { ...rule, enabled: !rule.enabled };
          return { ...role, permissionGroups: updatedGroups };
        }
        return role;
      })
    );
    showFeedback('Granular authorization policy updated.');
  };

  const handleAddNewRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    // Use default permission groups schema
    const defaultPermissionGroups = [
      {
        category: 'Rides & Dispatch',
        rules: [
          { id: 'disp_view', name: 'View Dispatch Board', description: 'Monitor live driver tracks on Leaflet maps', enabled: false },
          { id: 'disp_edit', name: 'Manual Override Dispatch', description: 'Assign rides manually to specific TukTuks/sedans', enabled: false },
          { id: 'disp_surge', name: 'Override Surge Caps', description: 'Enable, disable, or increase zone surge pricing', enabled: false },
        ],
      },
      {
        category: 'Finance & Payouts',
        rules: [
          { id: 'fin_refund', name: 'Issue Fare Refunds', description: 'Perform bank chargebacks and credits to customer wallets', enabled: false },
          { id: 'fin_payout', name: 'Approve Driver Payouts', description: 'Process ABA bank payments and cashouts to drivers', enabled: false },
          { id: 'fin_promo', name: 'Manage Promo Campaigns', description: 'Create and deploy coupon codes and discounts', enabled: false },
        ],
      },
    ];

    const newRole: AdminRole = {
      name: newRoleName,
      description: newRoleDesc || 'Custom authorization role.',
      userCount: 0,
      isActive: true,
      users: [],
      permissionGroups: defaultPermissionGroups,
    };

    setRoles((prev) => [...prev, newRole]);
    setSelectedRoleName(newRoleName);
    setNewRoleName('');
    setNewRoleDesc('');
    setIsAddPanelOpen(false);
    showFeedback(`Custom access role "${newRoleName}" initialized!`);
  };

  const handleDeleteRole = (name: string) => {
    if (name === 'Super Admin') {
      showFeedback('Cannot delete default system root Super Admin role!', 'error');
      return;
    }
    setRoles((prev) => prev.filter((r) => r.name !== name));
    setSelectedRoleName('Super Admin');
    showFeedback(`Role "${name}" deleted.`);
  };

  const filteredRoles = roles.filter((role) =>
    role.name.toLowerCase().includes(search.toLowerCase()) ||
    role.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all duration-300 transform scale-100 translate-y-0',
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          )}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          <span className="text-sm font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="Security & Policy"
          title="Access Controls & Roles"
          description="Enforce strict Role-Based Access Control (RBAC). Configure granular authorization policies for system logs, pricing adjustments, dispatch, and payouts."
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => showFeedback('Re-audited active tokens in database')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-950/75 dark:text-slate-300 dark:hover:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Audit Sessions
          </button>
        </div>
      </div>

      {/* Security summary stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Total Admins Assigned", value: roles.reduce((acc, curr) => acc + curr.userCount, 0).toString(), subtitle: "4 roles active", icon: Users },
          { title: "Rule Matrices", value: "24 Policies", subtitle: "Granular authorization", icon: Key },
          { title: "Active Roles", value: roles.length.toString(), subtitle: "All active status", icon: Shield },
          { title: "Security Enforcement", value: "Strict Mode", subtitle: "Enforced 2FA locks", icon: Lock },
        ].map((stat, i) => (
          <StatCard
            key={stat.title}
            label={stat.title}
            value={stat.value}
            sub={stat.subtitle}
            icon={stat.icon}
            gradient={STAT_GRADIENT_CYCLE[i % STAT_GRADIENT_CYCLE.length]}
          />
        ))}
      </div>

      {/* Main Workspace splitscreen */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Panel: Role Selector List */}
        <Card className="premium-glow-card lg:col-span-4 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl overflow-hidden" padding="none">
          <div className="p-4 border-b border-slate-100/60 dark:border-slate-800/40 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Security Roles</h3>
              <button
                onClick={() => setIsAddPanelOpen(true)}
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
                title="Create custom role"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search security roles…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
              />
            </div>
          </div>

          {/* List of roles */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/30">
            {filteredRoles.map((role) => {
              const isSelected = role.name === selectedRole.name;
              return (
                <button
                  key={role.name}
                  onClick={() => setSelectedRoleName(role.name)}
                  className={cn(
                    'w-full p-4 text-left flex items-start justify-between gap-3 border-l-[3px] transition-colors',
                    isSelected
                      ? 'bg-slate-50/80 dark:bg-slate-900/35 border-emerald-500'
                      : 'border-transparent hover:bg-slate-50/40 dark:hover:bg-slate-900/10'
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className={cn('text-xs font-extrabold leading-none', isSelected ? 'text-slate-950 dark:text-white' : 'text-slate-800 dark:text-slate-200')}>
                      {role.name}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-snug line-clamp-1">
                      {role.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[8px] font-bold text-slate-500 dark:bg-slate-900 dark:text-slate-400 border border-slate-200/20">
                    {role.userCount} Users
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right Panel: Permissions Matrix Configurator */}
        <Card className="premium-glow-card lg:col-span-8 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl overflow-hidden min-h-[520px] flex flex-col justify-between" padding="none">
          {/* Section header info */}
          <div className="p-4 sm:p-5 border-b border-slate-100/60 dark:border-slate-800/40 flex flex-wrap items-center justify-between gap-4 bg-slate-50/40 dark:bg-slate-900/10">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Permissions Policy Matrix</span>
              </div>
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white leading-none">
                Privilege details for: <span className="text-emerald-500 font-mono">{selectedRole.name}</span>
              </h2>
            </div>

            {selectedRole.name !== 'Super Admin' && (
              <button
                onClick={() => handleDeleteRole(selectedRole.name)}
                className="h-8 px-3 border border-rose-200 hover:bg-rose-50 text-rose-500 dark:border-rose-950/40 dark:hover:bg-rose-950/20 rounded-lg text-[10px] font-bold flex items-center gap-1 transition"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Role
              </button>
            )}
          </div>

          {/* Granular permission checkboxes grouped by category */}
          <div className="flex-1 p-5 space-y-6 overflow-y-auto max-h-[380px] scrollbar-thin">
            {selectedRole.permissionGroups.map((group, catIndex) => (
              <div key={group.category} className="space-y-2.5">
                <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800/40 pb-1.5">
                  {group.category}
                </h4>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {group.rules.map((rule, ruleIndex) => {
                    const isSuper = selectedRole.name === 'Super Admin';
                    return (
                      <button
                        key={rule.id}
                        type="button"
                        disabled={isSuper}
                        onClick={() => handleTogglePermission(catIndex, ruleIndex)}
                        className={cn(
                          'flex items-start justify-between p-3.5 rounded-xl border text-left transition-all',
                          rule.enabled
                            ? 'bg-emerald-500/5 border-emerald-500/30 text-slate-800 dark:text-slate-200'
                            : 'bg-slate-50/50 border-slate-200/60 text-slate-400 dark:bg-slate-900/20 dark:border-slate-800/60',
                          isSuper && 'opacity-80 cursor-not-allowed border-emerald-500/25 bg-emerald-500/5'
                        )}
                      >
                        <div className="space-y-0.5 max-w-[85%]">
                          <p className="text-xs font-bold leading-tight">{rule.name}</p>
                          <p className="text-[9px] text-slate-400 dark:text-slate-500 leading-snug">{rule.description}</p>
                        </div>

                        {/* Status Check Switch Box */}
                        <div
                          className={cn(
                            'h-4.5 w-4.5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all duration-300',
                            rule.enabled
                              ? 'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-500'
                              : 'border-slate-300 dark:border-slate-800'
                          )}
                        >
                          {rule.enabled && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Assigned Users list block */}
            <div className="space-y-2.5 pt-2">
              <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800/40 pb-1.5">
                Assigned Admin Users ({selectedRole.users.length})
              </h4>
              
              {selectedRole.users.length === 0 ? (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 italic py-2">No admin users are assigned to this custom role yet.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedRole.users.map((usr) => (
                    <div key={usr.email} className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200/50 bg-slate-50/50 dark:border-slate-900/60 dark:bg-slate-950/20">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-[10px] font-bold text-white flex items-center justify-center shrink-0">
                        {usr.avatar}
                      </div>
                      <div className="min-w-0 flex-1 text-[10px]">
                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate leading-none">{usr.name}</p>
                        <p className="text-slate-400 truncate mt-1 leading-none">{usr.email}</p>
                      </div>
                      <span className="text-[8px] text-slate-400 shrink-0 font-semibold">{usr.lastLogin}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Settings saving status footer */}
          <div className="p-4 border-t border-slate-100/60 dark:border-slate-800/40 flex justify-between items-center text-[10px] text-slate-400 font-semibold bg-white dark:bg-[#050b18]">
            <span className="flex items-center gap-1">
              <Info className="h-3.5 w-3.5 text-slate-400" />
              {selectedRole.name === 'Super Admin'
                ? 'Super Admin permissions are protected and cannot be revoked.'
                : 'All changes to custom permission rules propagate live to target users.'}
            </span>

            {selectedRole.name !== 'Super Admin' && (
              <button
                onClick={() => showFeedback('RBAC configuration saved!')}
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
              >
                <Save className="h-3.5 w-3.5" /> Save Changes
              </button>
            )}
          </div>
        </Card>
      </div>

      {/* Interactive Modal Sheet Panel to create new Role */}
      {isAddPanelOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 dark:bg-slate-950 dark:border-slate-800 p-6 space-y-4 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setIsAddPanelOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <PlusCircle className="h-4.5 w-4.5 text-emerald-500" />
                Initialize Custom Security Role
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                Define the title, descriptions, and assign granular permissions in the RBAC matrix dashboard afterward.
              </p>
            </div>

            <form onSubmit={handleAddNewRole} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Security Role Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Compliance Auditor"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Policy Scope Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Responsible for auditing vehicle inspection reports and driver documents..."
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
              >
                Create Role & Configure Access
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
