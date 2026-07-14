'use client';

import { useState, useEffect } from 'react';
import { 
  ShieldAlert, UserPlus, Key, UserCheck, UserX, Search, 
  Settings2, Plus, Edit2, Shield, Info, Check, Trash2, X, ClipboardList, Clock
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getClientOrganizations, ClientOrganization,
  logDeveloperAction, getClientAdminLogs, saveClientAdminLogs,
  logClientAdminAction, ClientAdminActivityLog,
  getGlobalCustomRoles, saveGlobalCustomRoles, CustomRole
} from '../../admin/terminals/mock-db';
import { api } from '@/lib/axios';


interface AdminUser {
  id: string;
  name: string;
  email: string;
  tenantId: string;
  role: string;
  status: 'Active' | 'Suspended';
}

const INITIAL_ADMINS: AdminUser[] = [
  { id: 'ADM-001', name: 'Sovann Keo', email: 'sovann.keo@rtn-taxi.com', tenantId: 'tenant-rtn', role: 'superadmin', status: 'Active' },
  { id: 'ADM-002', name: 'Sophorn Sok', email: 'sophorn.sok@rtn-taxi.com', tenantId: 'tenant-rtn', role: 'dispatcher', status: 'Active' },
  { id: 'ADM-003', name: 'Vicheka Veng', email: 'vicheka.veng@sr-fastline.com', tenantId: 'tenant-sr', role: 'dispatcher', status: 'Active' },
  { id: 'ADM-004', name: 'Mony Phon', email: 'mony.phon@btb-shuttle.com', tenantId: 'tenant-btb', role: 'manager', status: 'Suspended' }
];

export default function DeveloperAdminsPage() {
  const addToast = useUIStore((state: any) => state.addToast);

  // States
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [tenants, setTenants] = useState<ClientOrganization[]>([]);
  const [adminActivityLogs, setAdminActivityLogs] = useState<ClientAdminActivityLog[]>([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'logs'>('users');

  // Client Activity Logs filters
  const [logsSearchQuery, setLogsSearchQuery] = useState('');
  const [logsSeverityFilter, setLogsSeverityFilter] = useState<'ALL' | 'INFO' | 'WARNING' | 'SECURITY'>('ALL');

  // New Admin Form
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminTenant, setAdminTenant] = useState('');
  const [adminRole, setAdminRole] = useState<string>('dispatcher');

  // Edit Admin Form
  const [showEditAdmin, setShowEditAdmin] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null);
  const [editAdminName, setEditAdminName] = useState('');
  const [editAdminEmail, setEditAdminEmail] = useState('');
  const [editAdminTenant, setEditAdminTenant] = useState('');
  const [editAdminRole, setEditAdminRole] = useState<string>('dispatcher');

  // New Role Form
  const [showAddRole, setShowAddRole] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [permDispatch, setPermDispatch] = useState(false);
  const [permAudit, setPermAudit] = useState(false);
  const [permPayout, setPermPayout] = useState(false);
  const [permPricing, setPermPricing] = useState(false);
  const [permEmergency, setPermEmergency] = useState(false);

  // Edit Role Form
  const [showEditRole, setShowEditRole] = useState(false);
  const [selectedRole, setSelectedRole] = useState<CustomRole | null>(null);
  const [editRoleName, setEditRoleName] = useState('');
  const [editRoleDesc, setEditRoleDesc] = useState('');
  const [editPermDispatch, setEditPermDispatch] = useState(false);
  const [editPermAudit, setEditPermAudit] = useState(false);
  const [editPermPayout, setEditPermPayout] = useState(false);
  const [editPermPricing, setEditPermPricing] = useState(false);
  const [editPermEmergency, setEditPermEmergency] = useState(false);

  // Password Reset Modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [targetAdmin, setTargetAdmin] = useState<AdminUser | null>(null);
  const [generatedPass, setGeneratedPass] = useState('');

  const fetchAdminsAndRoles = async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api.get('/api/users', { params: { role: 'ADMIN', limit: 100 } }).catch(() => null),
        api.get('/api/users/roles').catch(() => null)
      ]);

      if (usersRes?.data) {
        // Axios packs paginated arrays or raw arrays
        const list = Array.isArray(usersRes.data) ? usersRes.data : (Array.isArray(usersRes.data?.data) ? usersRes.data.data : []);
        const mapped: AdminUser[] = list.map((u: any) => ({
          id: u.id,
          name: u.name || 'Admin User',
          email: u.email || `${u.phone || u.id}@rtntaxi.com`,
          tenantId: 'tenant-rtn', // Default fallback
          role: u.adminLevel || 'operator',
          status: u.blocked ? 'Suspended' : 'Active'
        }));
        setAdmins(mapped);
      } else {
        const storedAdmins = localStorage.getItem('rtn_dev_admins');
        setAdmins(storedAdmins ? JSON.parse(storedAdmins) : INITIAL_ADMINS);
      }

      if (rolesRes?.data) {
        const list = Array.isArray(rolesRes.data) ? rolesRes.data : [];
        const mapped: CustomRole[] = list.map((r: any) => ({
          id: r.id,
          name: r.name,
          description: r.description || '',
          permissions: {
            canDispatch: r.permissions?.includes('dispatch') || false,
            canAuditCashier: r.permissions?.includes('audit') || false,
            canApprovePayouts: r.permissions?.includes('payout') || false,
            canConfigurePricing: r.permissions?.includes('pricing') || false,
            canEmergencyControl: r.permissions?.includes('emergency') || false
          }
        }));
        setRoles(mapped);
      } else {
        setRoles(getGlobalCustomRoles());
      }
    } catch (err) {
      console.warn('[Admins API] Connection issue:', err);
    }
  };

  useEffect(() => {
    fetchAdminsAndRoles();
    setTenants(getClientOrganizations());
    setAdminActivityLogs(getClientAdminLogs());
  }, []);

  const saveAdminsToStorage = (updated: AdminUser[]) => {
    setAdmins(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('rtn_dev_admins', JSON.stringify(updated));
    }
  };

  const saveRolesToStorage = (updated: CustomRole[]) => {
    setRoles(updated);
    saveGlobalCustomRoles(updated);
  };

  // Add Admin Account
  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminName || !adminEmail || !adminTenant) {
      addToast({ title: 'Validation Error', message: 'Provide name, email, and assign a tenant.', type: 'warning' });
      return;
    }

    try {
      // Simulate unique phone for DB insertion
      const randomPhone = `010${Math.floor(100000 + Math.random() * 900000)}`;
      await api.post('/api/users/admin', {
        name: adminName,
        email: adminEmail,
        phone: randomPhone
      });

      addToast({ title: 'Admin Account Created', message: `Account initialized for ${adminName}.`, type: 'success' });
      fetchAdminsAndRoles();

      logDeveloperAction(
        'SuperAdmin Dev',
        'Create Client Administrator',
        `Registered admin account for ${adminName} (${adminEmail}) assigned to ${adminTenant}.`,
        'Clients'
      );
    } catch (err: any) {
      // Fallback
      const newAdmin: AdminUser = {
        id: `ADM-${Math.floor(100 + Math.random() * 900)}`,
        name: adminName,
        email: adminEmail,
        tenantId: adminTenant,
        role: adminRole,
        status: 'Active'
      };
      const updated = [...admins, newAdmin];
      saveAdminsToStorage(updated);
      addToast({ title: 'Sandbox Mode Active', message: `Local session registered: ${adminName}.`, type: 'info' });
    }

    setShowAddAdmin(false);
    setAdminName('');
    setAdminEmail('');
  };

  // Reset password simulation
  const triggerPasswordReset = (admin: AdminUser) => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
    let tempPass = '';
    for (let i = 0; i < 10; i++) {
      tempPass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setTargetAdmin(admin);
    setGeneratedPass(tempPass);
    setShowResetModal(true);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Reset Admin Password',
      `Issued temporary password reset credential for admin ${admin.name} (${admin.email}).`,
      'System'
    );
  };

  // Toggle Admin suspension
  const toggleAdminAccess = async (admin: AdminUser) => {
    const nextStatus = admin.status === 'Active' ? 'Suspended' : 'Active';
    try {
      if (nextStatus === 'Suspended') {
        await api.post(`/api/users/${admin.id}/block`);
      } else {
        await api.post(`/api/users/${admin.id}/unblock`);
      }
      addToast({
        title: nextStatus === 'Suspended' ? 'Admin Suspended' : 'Admin Restored',
        message: `Successfully updated credentials state for ${admin.name}.`,
        type: nextStatus === 'Suspended' ? 'warning' : 'success'
      });
      fetchAdminsAndRoles();
    } catch (err: any) {
      const updated = admins.map(a => {
        if (a.id === admin.id) {
          return { ...a, status: nextStatus as any };
        }
        return a;
      });
      saveAdminsToStorage(updated);
      addToast({
        title: nextStatus === 'Suspended' ? 'Admin Suspended (Sandbox)' : 'Admin Restored (Sandbox)',
        message: `Local session state updated for ${admin.name}.`,
        type: nextStatus === 'Suspended' ? 'warning' : 'success'
      });
    }

    logDeveloperAction(
      'SuperAdmin Dev',
      nextStatus === 'Suspended' ? 'Suspend Admin Access' : 'Restore Admin Access',
      `Modified credential permission status to ${nextStatus} for ${admin.name} (${admin.email}).`,
      'Clients'
    );
  };

  // Create Custom Role
  const handleAddRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName) {
      addToast({ title: 'Validation Error', message: 'Name the custom role.', type: 'warning' });
      return;
    }

    const permissions: string[] = [];
    if (permDispatch) permissions.push('dispatch');
    if (permAudit) permissions.push('audit');
    if (permPayout) permissions.push('payout');
    if (permPricing) permissions.push('pricing');
    if (permEmergency) permissions.push('emergency');

    try {
      await api.post('/api/users/roles', {
        name: roleName,
        permissions
      });
      addToast({ title: 'Custom Role Setup', message: `Role ${roleName} is now active globally.`, type: 'success' });
      fetchAdminsAndRoles();
    } catch (err) {
      const newRole: CustomRole = {
        id: `rol-${Math.floor(10 + Math.random() * 90)}`,
        name: roleName,
        description: roleDesc,
        permissions: {
          canDispatch: permDispatch,
          canAuditCashier: permAudit,
          canApprovePayouts: permPayout,
          canConfigurePricing: permPricing,
          canEmergencyControl: permEmergency
        }
      };
      const updated = [...roles, newRole];
      saveRolesToStorage(updated);
      addToast({ title: 'Sandbox Mode Active', message: `Local custom role saved: ${roleName}.`, type: 'info' });
    }

    logDeveloperAction(
      'SuperAdmin Dev',
      'Create Custom Role (RBAC)',
      `Configured custom role ${roleName} with tailored scopes.`,
      'Features'
    );

    setShowAddRole(false);
    setRoleName('');
    setRoleDesc('');
    setPermDispatch(false);
    setPermAudit(false);
    setPermPayout(false);
    setPermPricing(false);
    setPermEmergency(false);
  };

  const deleteRole = (id: string) => {
    const role = roles.find(r => r.id === id);
    if (!role) return;

    if (confirm(`Are you sure you want to delete custom role: ${role.name}?`)) {
      const updated = roles.filter(r => r.id !== id);
      saveRolesToStorage(updated);
      addToast({ title: 'Role Removed', message: 'RBAC role removed successfully.', type: 'success' });
    }
  };

  const handleOpenEditAdmin = (admin: AdminUser) => {
    setSelectedAdmin(admin);
    setEditAdminName(admin.name);
    setEditAdminEmail(admin.email);
    setEditAdminTenant(admin.tenantId);
    setEditAdminRole(admin.role);
    setShowEditAdmin(true);
  };

  const handleEditAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmin) return;
    if (!editAdminName || !editAdminEmail || !editAdminTenant) {
      addToast({ title: 'Validation Error', message: 'Provide name, email, and assign a tenant.', type: 'warning' });
      return;
    }

    const updated = admins.map(a => {
      if (a.id === selectedAdmin.id) {
        return {
          ...a,
          name: editAdminName,
          email: editAdminEmail,
          tenantId: editAdminTenant,
          role: editAdminRole
        };
      }
      return a;
    });
    saveAdminsToStorage(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Modify Admin Account',
      `Updated account details for admin operator ${editAdminName} (${editAdminEmail}) on tenant ${editAdminTenant}.`,
      'Clients'
    );

    setShowEditAdmin(false);
    setSelectedAdmin(null);
    addToast({ title: 'Admin Account Updated', message: `Profile updated for ${editAdminName}.`, type: 'success' });
  };

  const handleOpenEditRole = (role: CustomRole) => {
    setSelectedRole(role);
    setEditRoleName(role.name);
    setEditRoleDesc(role.description);
    setEditPermDispatch(role.permissions.canDispatch);
    setEditPermAudit(role.permissions.canAuditCashier);
    setEditPermPayout(role.permissions.canApprovePayouts);
    setEditPermPricing(role.permissions.canConfigurePricing);
    setEditPermEmergency(role.permissions.canEmergencyControl);
    setShowEditRole(true);
  };

  const handleEditRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    if (!editRoleName) {
      addToast({ title: 'Validation Error', message: 'Name the custom role.', type: 'warning' });
      return;
    }

    const updated = roles.map(r => {
      if (r.id === selectedRole.id) {
        return {
          ...r,
          name: editRoleName,
          description: editRoleDesc,
          permissions: {
            canDispatch: editPermDispatch,
            canAuditCashier: editPermAudit,
            canApprovePayouts: editPermPayout,
            canConfigurePricing: editPermPricing,
            canEmergencyControl: editPermEmergency
          }
        };
      }
      return r;
    });
    saveRolesToStorage(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Modify Custom Role (RBAC)',
      `Updated scopes for custom role ${editRoleName}.`,
      'Features'
    );

    setShowEditRole(false);
    setSelectedRole(null);
    addToast({ title: 'Custom Role Updated', message: `Role ${editRoleName} settings saved.`, type: 'success' });
  };

  const filteredAdmins = admins.filter(a => {
    const q = searchQuery.toLowerCase();
    return a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
  });

  const filteredLogs = adminActivityLogs.filter(log => {
    const matchesSeverity = logsSeverityFilter === 'ALL' || log.severity.toUpperCase() === logsSeverityFilter;
    const query = logsSearchQuery.toLowerCase();
    const matchesSearch = log.adminName.toLowerCase().includes(query) ||
                          log.tenantName.toLowerCase().includes(query) ||
                          log.action.toLowerCase().includes(query) ||
                          log.details.toLowerCase().includes(query);
    return matchesSeverity && matchesSearch;
  });

  return (
    <div className="space-y-6 font-mono">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Client Control Room</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 mt-1">Admin Accounts & Access Scopes</h2>
          <p className="text-sm text-slate-400">Configure client administrative logins, reset security passwords, and scope custom roles (RBAC) globally.</p>
        </div>
        {activeTab === 'users' ? (
          <Button 
            onClick={() => {
              setShowAddAdmin(true);
              setAdminTenant(tenants[0]?.id || '');
            }}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0 rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <UserPlus className="h-4 w-4" /> Create Client Admin Account
          </Button>
        ) : (
          <Button 
            onClick={() => setShowAddRole(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0 rounded-xl px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> Build Custom RBAC Role
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#152542] pb-3">
        <div className="flex bg-[#070f1e] p-1 rounded-xl border border-[#1b2f4f] gap-1">
          <button
            onClick={() => { setActiveTab('users'); setSearchQuery(''); }}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-all",
              activeTab === 'users' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
            )}
          >
            <Shield className="h-4 w-4 inline mr-1" /> Client Operators ({admins.length})
          </button>
          <button
            onClick={() => { setActiveTab('roles'); setSearchQuery(''); }}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-all",
              activeTab === 'roles' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
            )}
          >
            <Settings2 className="h-4 w-4 inline mr-1" /> RBAC Access Roles ({roles.length})
          </button>
          <button
            onClick={() => { setActiveTab('logs'); setSearchQuery(''); }}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-bold transition-all",
              activeTab === 'logs' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
            )}
          >
            <ClipboardList className="h-4 w-4 inline mr-1" /> Activity Audits ({adminActivityLogs.length})
          </button>
        </div>
      </div>

      {/* Renders Users */}
      {activeTab === 'users' && (
        <Card className="bg-[#050c18] border-[#152542] text-[#86a1c1] rounded-xl overflow-hidden">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#152542]/55 pb-4">
            <div>
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-200">Registered Client Administrators</CardTitle>
              <CardDescription className="text-[11px] text-[#526a8f]">Manage user logins, status scopes, and credentials recovery parameters.</CardDescription>
            </div>
            {/* Search */}
            <div className="relative w-full max-w-[280px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#354968]" />
              <input 
                type="text" 
                placeholder="Search admin, email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-[#1b2f4f] bg-[#070e1c] py-2 pl-10 pr-4 text-xs font-semibold text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#152542]/30 text-[9px] font-bold uppercase tracking-widest text-[#526a8f]">
                    <th className="px-5 py-3">User ID</th>
                    <th className="px-5 py-3">Administrator Name</th>
                    <th className="px-5 py-3">Credentials Email</th>
                    <th className="px-5 py-3">Client Organization</th>
                    <th className="px-5 py-3">System Scope</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdmins.map((admin) => {
                    const tenant = tenants.find(t => t.id === admin.tenantId);
                    return (
                      <tr key={admin.id} className="border-b border-[#152542]/10 hover:bg-[#070f1e]/40 transition-colors">
                        <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{admin.id}</td>
                        <td className="px-5 py-4 text-xs font-black text-slate-200">{admin.name}</td>
                        <td className="px-5 py-4 text-xs text-slate-400 font-bold">{admin.email}</td>
                        <td className="px-5 py-4 text-xs font-extrabold text-emerald-450">{tenant?.name || admin.tenantId}</td>
                        <td className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-350">{admin.role}</td>
                        <td className="px-5 py-4 text-xs">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase",
                            admin.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          )}>
                            {admin.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button 
                              onClick={() => handleOpenEditAdmin(admin)}
                              variant="ghost" 
                              size="xs"
                              className="text-slate-350 hover:bg-[#152542]/40 text-[10px] font-bold h-7"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button 
                              onClick={() => triggerPasswordReset(admin)}
                              variant="outline" 
                              size="xs"
                              className="text-amber-500 border-amber-500/25 hover:bg-amber-500/10 text-[10px] font-bold h-7"
                            >
                              <Key className="h-3 w-3 mr-0.5" /> Reset Pass
                            </Button>
                            <Button
                              onClick={() => toggleAdminAccess(admin)}
                              variant="outline"
                              size="xs"
                              className={cn(
                                "text-[10px] font-bold h-7",
                                admin.status === 'Active' ? "text-rose-400 border-rose-500/20 hover:bg-rose-500/10" : "text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/10"
                              )}
                            >
                              {admin.status === 'Active' ? <UserX className="h-3 w-3 mr-0.5" /> : <UserCheck className="h-3 w-3 mr-0.5" />}
                              {admin.status === 'Active' ? 'Suspend' : 'Restore'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Renders Custom Roles */}
      {activeTab === 'roles' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <Card key={role.id} className="bg-[#050c18] border-[#152542] text-[#86a1c1] rounded-xl flex flex-col justify-between overflow-hidden">
              <CardHeader className="border-b border-[#152542]/55 pb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-slate-200">{role.name}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-xs" onClick={() => handleOpenEditRole(role)} className="text-slate-350 hover:bg-[#152542]/40 h-7 w-7 rounded-lg">
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-xs" onClick={() => deleteRole(role.id)} className="text-rose-500 hover:bg-rose-500/10 h-7 w-7 rounded-lg">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <CardDescription className="text-[10px] text-[#526a8f] mt-1 line-clamp-2">{role.description}</CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#526a8f]">Privileges Scope</p>
                <div className="space-y-1.5 text-[10px] text-slate-350">
                  <div className="flex justify-between items-center">
                    <span>Manage Dispatch & FIFO Queues</span>
                    {role.permissions.canDispatch ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-slate-600" />}
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Audit Shift Reports</span>
                    {role.permissions.canAuditCashier ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-slate-600" />}
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Approve Withdrawal Payouts</span>
                    {role.permissions.canApprovePayouts ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-slate-600" />}
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Configure Fares & Commission</span>
                    {role.permissions.canConfigurePricing ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-slate-600" />}
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Log Faults & Cancel Trips</span>
                    {role.permissions.canEmergencyControl ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-slate-600" />}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ─── DIALOG: CREATE ADMIN ACCOUNT ────────────────────────────────────── */}
      <Dialog open={showAddAdmin} onOpenChange={setShowAddAdmin}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-400" /> Register Client Administrator
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddAdminSubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Admin Account Name</label>
              <input 
                type="text" 
                placeholder="e.g. Sothea Lim"
                value={adminName}
                onChange={e => setAdminName(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Credentials Email Address</label>
              <input 
                type="email" 
                placeholder="e.g. sothea.lim@rtn.com"
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Assign Client Organization</label>
              <select
                value={adminTenant}
                onChange={e => setAdminTenant(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Select Access Scope Role</label>
              <select
                value={adminRole}
                onChange={e => setAdminRole(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
              >
                <option value="superadmin">Tenant Owner (Full Administrative clearance)</option>
                <option value="dispatcher">Operational Dispatcher (Dispatch desk controls)</option>
                <option value="accountant">Billing Accountant (Commissions, payouts, shift reconciliations)</option>
                <option value="manager">Branch Manager (Terminal edits, driver approvals)</option>
                {roles.map(r => (
                  <option key={r.id} value={r.name}>{r.name} (Custom RBAC)</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddAdmin(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                Create Account
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: BUILD CUSTOM ROLE ───────────────────────────────────────── */}
      <Dialog open={showAddRole} onOpenChange={setShowAddRole}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Plus className="h-5 w-5 text-emerald-400" /> Build Custom Access Role
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddRoleSubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Role Title Name</label>
              <input 
                type="text" 
                placeholder="e.g. Operations Assistant"
                value={roleName}
                onChange={e => setRoleName(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Role Duty Description</label>
              <input 
                type="text" 
                placeholder="e.g. Assist dispatch operations with minor schedule oversight."
                value={roleDesc}
                onChange={e => setRoleDesc(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Module Privileges Scoping</label>
              <div className="rounded-xl border border-[#1b2f4f] bg-[#070e1d] p-4 space-y-3 text-xs text-slate-300">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={permDispatch} onChange={e => setPermDispatch(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                  <span>Access Dispatch Desk (Driver FIFO Queue)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={permAudit} onChange={e => setPermAudit(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                  <span>Access Cashier Shift Reports & Auditing</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={permPayout} onChange={e => setPermPayout(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                  <span>Approve Withdrawal Payouts & Receipts</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={permPricing} onChange={e => setPermPricing(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                  <span>Configure Fares, Routes, & Commission settings</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={permEmergency} onChange={e => setPermEmergency(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                  <span>Emergency Trip Cancellations & Relocations</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddRole(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                Confirm Custom Role
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: PASSWORD RESET DETAILS ──────────────────────────────────── */}
      <Dialog open={showResetModal} onOpenChange={setShowResetModal}>
        <DialogContent className="max-w-sm border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono text-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 mx-auto">
            <Key className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">Temporary Password Issued</h3>
            <p className="text-[10px] text-[#526a8f] mt-1">Copy and provide this safety pin to client admin: <strong className="text-slate-350">{targetAdmin?.name}</strong>.</p>
          </div>

          <div className="rounded-xl border border-[#1b2f4f] bg-[#070f1e] py-3 text-sm font-black tracking-widest text-[#76e026]">
            {generatedPass}
          </div>

          <div className="rounded bg-slate-500/5 p-2.5 text-[9px] text-[#526a8f] italic">
            "The operator is required to configure a new credentials hash upon their initial console login session."
          </div>

          <Button onClick={() => setShowResetModal(false)} className="w-full h-10 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0 text-xs">
            Acknowledge Reset Key
          </Button>
        </DialogContent>
      </Dialog>

      {/* Renders Activity Audits */}
      {activeTab === 'logs' && (
        <Card className="bg-[#050c18] border-[#152542] text-[#86a1c1] rounded-xl overflow-hidden animate-fadeIn">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#152542]/55 pb-4">
            <div>
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-200">Client Admin Activity Trails</CardTitle>
              <CardDescription className="text-[11px] text-[#526a8f]">Audit logs of shift approvals, dispatcher queue assigns, and KYC changes done by client operators.</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-450" />
                <input 
                  type="text" 
                  placeholder="Search activity..."
                  value={logsSearchQuery}
                  onChange={(e) => setLogsSearchQuery(e.target.value)}
                  className="w-44 rounded-lg border border-[#1b2f4f] bg-[#070e1c] py-1.5 pl-9 pr-3 text-[11px] font-semibold text-slate-200 outline-none focus:border-emerald-500 font-semibold"
                />
              </div>
              <div className="flex rounded-lg bg-[#070f1e] p-0.5 border border-[#1b2f4f]">
                {(['ALL', 'INFO', 'WARNING', 'SECURITY'] as const).map(tab => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLogsSeverityFilter(tab)}
                    className={cn(
                      "px-2.5 py-1 text-[10px] font-bold rounded-md transition-all",
                      logsSeverityFilter === tab 
                        ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10 shadow-sm"
                        : "text-slate-500 hover:text-slate-350"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#152542]/30 text-[9px] font-bold uppercase tracking-widest text-[#526a8f]">
                    <th className="px-5 py-3">Log ID</th>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Operator</th>
                    <th className="px-5 py-3">Tenant Client</th>
                    <th className="px-5 py-3">Action Type</th>
                    <th className="px-5 py-3">Details</th>
                    <th className="px-5 py-3 text-right">Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-xs font-semibold text-slate-500">No admin activities matched criteria.</td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="border-b border-[#152542]/10 hover:bg-[#070f1e]/40 transition-colors">
                        <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{log.id}</td>
                        <td className="px-5 py-4 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#354968]" />
                            <span>{new Date(log.timestamp).toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs font-bold text-slate-200">{log.adminName}</td>
                        <td className="px-5 py-4 text-xs font-bold text-emerald-450">{log.tenantName}</td>
                        <td className="px-5 py-4 text-xs font-black text-slate-300">{log.action}</td>
                        <td className="px-5 py-4 text-xs text-slate-400 max-w-[280px] truncate" title={log.details}>
                          {log.details}
                        </td>
                        <td className="px-5 py-4 text-xs text-right">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                            log.severity === 'Info' && 'bg-blue-500/10 text-blue-400 border-blue-500/20',
                            log.severity === 'Warning' && 'bg-amber-500/10 text-amber-400 border-amber-500/20',
                            log.severity === 'Security' && 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                          )}>
                            {log.severity}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ─── DIALOG: EDIT ADMIN ACCOUNT ────────────────────────────────────── */}
      <Dialog open={showEditAdmin} onOpenChange={setShowEditAdmin}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-emerald-400" /> Edit Client Administrator
            </DialogTitle>
          </DialogHeader>

          {selectedAdmin && (
            <form onSubmit={handleEditAdminSubmit} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Admin Account Name</label>
                <input 
                  type="text" 
                  value={editAdminName}
                  onChange={e => setEditAdminName(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Credentials Email Address</label>
                <input 
                  type="email" 
                  value={editAdminEmail}
                  onChange={e => setEditAdminEmail(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Assign Client Organization</label>
                <select
                  value={editAdminTenant}
                  onChange={e => setEditAdminTenant(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Select Access Scope Role</label>
                <select
                  value={editAdminRole}
                  onChange={e => setEditAdminRole(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                >
                  <option value="superadmin">Tenant Owner (Full Administrative clearance)</option>
                  <option value="dispatcher">Operational Dispatcher (Dispatch desk controls)</option>
                  <option value="accountant">Billing Accountant (Commissions, payouts, shift reconciliations)</option>
                  <option value="manager">Branch Manager (Terminal edits, driver approvals)</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.name}>{r.name} (Custom RBAC)</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowEditAdmin(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                  Save Changes
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: EDIT CUSTOM ROLE ───────────────────────────────────────── */}
      <Dialog open={showEditRole} onOpenChange={setShowEditRole}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Edit2 className="h-5 w-5 text-emerald-400" /> Edit Custom Access Role
            </DialogTitle>
          </DialogHeader>

          {selectedRole && (
            <form onSubmit={handleEditRoleSubmit} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Role Title Name</label>
                <input 
                  type="text" 
                  value={editRoleName}
                  onChange={e => setEditRoleName(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Role Duty Description</label>
                <input 
                  type="text" 
                  value={editRoleDesc}
                  onChange={e => setEditRoleDesc(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Module Privileges Scoping</label>
                <div className="rounded-xl border border-[#1b2f4f] bg-[#070e1d] p-4 space-y-3 text-xs text-slate-350">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={editPermDispatch} onChange={e => setEditPermDispatch(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                    <span>Access Dispatch Desk (Driver FIFO Queue)</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={editPermAudit} onChange={e => setEditPermAudit(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                    <span>Access Cashier Shift Reports & Auditing</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={editPermPayout} onChange={e => setEditPermPayout(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                    <span>Approve Withdrawal Payouts & Receipts</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={editPermPricing} onChange={e => setEditPermPricing(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                    <span>Configure Fares, Routes, & Commission settings</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" checked={editPermEmergency} onChange={e => setEditPermEmergency(e.target.checked)} className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20" />
                    <span>Emergency Trip Cancellations & Relocations</span>
                  </label>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowEditRole(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                  Confirm Custom Role
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
