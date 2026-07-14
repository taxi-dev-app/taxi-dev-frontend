'use client';

import { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, XCircle, Plus, Edit3, ShieldAlert, 
  Search, RefreshCw, Layers, Lock, Unlock, Mail, Shield,
  Activity, CreditCard, DollarSign, Calendar, Sliders, Laptop, Globe, Info, Save, ToggleLeft, ToggleRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getClientOrganizations, saveClientOrganizations, ClientOrganization,
  logDeveloperAction
} from '../../admin/terminals/mock-db';

export default function DeveloperClientsPage() {
  const addToast = useUIStore((state) => state.addToast);

  // States
  const [clients, setClients] = useState<ClientOrganization[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Suspended'>('All');

  // New Client Form States
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubdomain, setNewSubdomain] = useState('');
  const [newPlan, setNewPlan] = useState<ClientOrganization['subscriptionPlan']>('Professional');

  // Edit / Details States
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientOrganization | null>(null);
  const [editName, setEditName] = useState('');
  const [editSubdomain, setEditSubdomain] = useState('');
  const [editPlan, setEditPlan] = useState<ClientOrganization['subscriptionPlan']>('Professional');
  const [editSubStatus, setEditSubStatus] = useState<ClientOrganization['subscriptionStatus']>('Paid');

  // Multi-tab Workspace edit states
  const [activeEditTab, setActiveEditTab] = useState<'profile' | 'settings' | 'stats'>('profile');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editMaxVehiclesLimit, setEditMaxVehiclesLimit] = useState(20);
  const [editTerminalSharedRide, setEditTerminalSharedRide] = useState(false);
  const [editAirportTransfer, setEditAirportTransfer] = useState(false);
  const [editBetaAccess, setEditBetaAccess] = useState(false);

  useEffect(() => {
    setClients(getClientOrganizations());
  }, []);

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newSubdomain) {
      addToast({ title: 'Validation Error', message: 'Enter name and subdomain.', type: 'warning' });
      return;
    }

    const tenantId = `tenant-${newName.toLowerCase().replace(/\s+/g, '-')}`;
    const newClient: ClientOrganization = {
      id: tenantId,
      name: newName,
      subdomain: `${newSubdomain}.rtn-platform.com`,
      status: 'Active',
      subscriptionPlan: newPlan,
      subscriptionStatus: 'Paid',
      joinedDate: new Date().toISOString().split('T')[0],
      activeAdmins: 1,
      totalTrips: 0,
      activeVehicles: 0,
      featureFlags: {
        terminalSharedRide: true,
        airportTransfer: false,
        betaAccess: false
      },
      contactEmail: `${newSubdomain}@rtn-client.com`,
      maxVehiclesLimit: newPlan === 'Enterprise' ? 100 : newPlan === 'Professional' ? 30 : 10
    };

    const updated = [newClient, ...clients];
    setClients(updated);
    saveClientOrganizations(updated);
    
    // Log deployment action
    logDeveloperAction(
      'SuperAdmin Dev',
      'Register Client Tenant',
      `Created organization ${newName} (${newClient.subdomain}) on ${newPlan} plan.`,
      'Clients'
    );

    setShowAddModal(false);
    setNewName('');
    setNewSubdomain('');
    addToast({ title: 'Tenant Onboarded', message: `Organization ${newName} successfully setup.`, type: 'success' });
  };

  const handleOpenEdit = (client: ClientOrganization) => {
    setSelectedClient(client);
    setEditName(client.name);
    setEditSubdomain(client.subdomain.replace('.rtn-platform.com', ''));
    setEditPlan(client.subscriptionPlan);
    setEditSubStatus(client.subscriptionStatus);
    
    // settings
    setEditContactEmail(client.contactEmail || '');
    setEditMaxVehiclesLimit(client.maxVehiclesLimit || 20);
    setEditTerminalSharedRide(client.featureFlags.terminalSharedRide);
    setEditAirportTransfer(client.featureFlags.airportTransfer);
    setEditBetaAccess(client.featureFlags.betaAccess);

    setActiveEditTab('profile');
    setShowEditModal(true);
  };

  const handleUpdateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    const updated = clients.map(c => {
      if (c.id === selectedClient.id) {
        return {
          ...c,
          name: editName,
          subdomain: `${editSubdomain}.rtn-platform.com`,
          subscriptionPlan: editPlan,
          subscriptionStatus: editSubStatus,
          contactEmail: editContactEmail,
          maxVehiclesLimit: Number(editMaxVehiclesLimit) || 20,
          featureFlags: {
            terminalSharedRide: editTerminalSharedRide,
            airportTransfer: editAirportTransfer,
            betaAccess: editBetaAccess
          }
        };
      }
      return c;
    });

    setClients(updated);
    saveClientOrganizations(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Modify Tenant Details',
      `Updated parameters for client ${selectedClient.name} (${editPlan} Plan - Status: ${editSubStatus}).`,
      'Clients'
    );

    setShowEditModal(false);
    setSelectedClient(null);
    addToast({ title: 'Tenant Updated', message: 'Client organization details synced.', type: 'success' });
  };

  const toggleClientStatus = (client: ClientOrganization) => {
    const nextStatus = client.status === 'Active' ? 'Suspended' as const : 'Active' as const;
    const actionText = nextStatus === 'Suspended' ? 'Suspended access for all admins' : 'Restored system clearance';

    const updated = clients.map(c => {
      if (c.id === client.id) {
        return { ...c, status: nextStatus };
      }
      return c;
    });

    setClients(updated);
    saveClientOrganizations(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      nextStatus === 'Suspended' ? 'Suspend Tenant Account' : 'Reactivate Tenant Account',
      `${nextStatus === 'Suspended' ? 'Suspended' : 'Activated'} organization access for ${client.name}.`,
      'Clients'
    );

    addToast({
      title: nextStatus === 'Suspended' ? 'Tenant Suspended' : 'Tenant Activated',
      message: `Successfully ${nextStatus === 'Suspended' ? 'disabled' : 'enabled'} organization access for ${client.name}.`,
      type: nextStatus === 'Suspended' ? 'warning' : 'success'
    });
  };

  const filteredClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.subdomain.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCount = clients.length;
  const activeCount = clients.filter(c => c.status === 'Active').length;
  const suspendedCount = clients.filter(c => c.status === 'Suspended').length;

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest font-mono">Platform Tenants</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 mt-1">Client Organizations</h2>
          <p className="text-sm text-slate-400">Onboard client companies, configure isolated subdomains, manage billing limits, and toggle access clearance.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all"
          style={{ color: '#34d399', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}
        >
          <Plus className="h-3.5 w-3.5" /> Onboard Tenant Client
        </button>
      </div>

      {/* Roster counts */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total Organizations" value={totalCount.toString()} trend="Platform Tenants" icon={Layers} gradient="blue" sub="registered companies" variant="developer" />
        <StatCard label="Active Clients" value={activeCount.toString()} trend="Access Cleared" icon={CheckCircle2} gradient="green" sub="operational status" variant="developer" />
        <StatCard label="Suspended Clients" value={suspendedCount.toString()} trend="Access Revoked" icon={Lock} gradient="orange" sub="billing or lock suspensions" variant="developer" />
      </div>

      {/* Main Table List */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b px-6 py-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Tenants Registry</p>
            <p className="text-[11px] text-[#526a8f] mt-0.5">Isolated tenant container metrics, limits, and configurations.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-450" />
              <input 
                type="text" 
                placeholder="Search tenant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-44 rounded-lg border border-[#1b2f4f] bg-[#070e1c] py-1.5 pl-9 pr-3 text-[11px] font-semibold text-slate-200 outline-none focus:border-emerald-500"
              />
            </div>
            
            {/* Filter */}
            <div className="flex rounded-lg bg-[#070f1e] p-0.5 border border-[#1b2f4f]">
              {(['All', 'Active', 'Suspended'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={cn(
                    "px-2.5 py-1 text-[10px] font-bold rounded-md transition-all",
                    statusFilter === tab 
                      ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10 shadow-sm"
                      : "text-slate-500 hover:text-slate-350"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#152542]/30 text-[9px] font-bold uppercase tracking-widest text-[#526a8f]">
                  <th className="px-5 py-3">Organization ID</th>
                  <th className="px-5 py-3">Company Name</th>
                  <th className="px-5 py-3">Subdomain API</th>
                  <th className="px-5 py-3">Joined Date</th>
                  <th className="px-5 py-3">Admins</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Trips / Fleet</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Settings</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No client organizations matched criteria.</td>
                  </tr>
                ) : (
                  filteredClients.map((client) => (
                    <tr key={client.id} className="border-b border-[#152542]/10 hover:bg-[#070f1e]/40 transition-colors">
                      <td className="px-5 py-4 text-xs font-mono font-bold text-slate-450">{client.id}</td>
                      <td className="px-5 py-4 text-xs font-black text-slate-200">{client.name}</td>
                      <td className="px-5 py-4 text-xs text-slate-400 font-bold">{client.subdomain}</td>
                      <td className="px-5 py-4 text-xs text-slate-500">{client.joinedDate}</td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-350">{client.activeAdmins} admins</td>
                      <td className="px-5 py-4 text-xs font-semibold">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase border",
                          client.subscriptionPlan === 'Enterprise' && 'bg-violet-500/10 text-violet-400 border-violet-500/20',
                          client.subscriptionPlan === 'Professional' && 'bg-sky-500/10 text-sky-455 border-sky-500/20',
                          client.subscriptionPlan === 'Basic' && 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                        )}>
                          {client.subscriptionPlan}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-slate-300">
                        <div className="flex flex-col">
                          <span>Trips: {client.totalTrips}</span>
                          <span className="text-[10px] text-slate-450">Active Vans: {client.activeVehicles}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[9px] font-bold uppercase",
                          client.status === 'Active' 
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                            : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                        )}>
                          {client.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          <button 
                            onClick={() => handleOpenEdit(client)}
                            className="flex items-center justify-center h-8 w-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 border border-white/5 transition-all"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleClientStatus(client)}
                            className={cn(
                              "flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-bold transition-all",
                              client.status === 'Active' 
                                ? "text-rose-400 border border-rose-500/15 hover:bg-rose-500/10" 
                                : "text-emerald-450 border border-emerald-500/15 hover:bg-emerald-500/10"
                            )}
                          >
                            {client.status === 'Active' ? (
                              <><Lock className="h-3.5 w-3.5" /> Suspend</>
                            ) : (
                              <><Unlock className="h-3.5 w-3.5" /> Activate</>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      {/* ─── DIALOG: ADD CLIENT TENANT ───────────────────────────────────────── */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Plus className="h-5 w-5 text-emerald-400" /> Onboard Tenant Client
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateClient} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Company Name</label>
              <input 
                type="text" 
                placeholder="e.g. Phnom Penh Express"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Domain Subdomain Prefix</label>
              <div className="flex rounded-lg border border-[#1b2f4f] bg-[#070f1e] overflow-hidden">
                <input 
                  type="text" 
                  placeholder="e.g. ppexpress"
                  value={newSubdomain}
                  onChange={e => setNewSubdomain(e.target.value.replace(/\s+/g, '').toLowerCase())}
                  className="flex-1 h-10 bg-transparent px-3 text-xs text-slate-100 placeholder-[#354968] outline-none font-semibold"
                  required
                />
                <span className="px-3 bg-[#0d1b32]/80 border-l border-[#1b2f4f] text-[10px] flex items-center text-[#526a8f] font-extrabold uppercase">.rtn-platform.com</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Subscription Plan Package</label>
              <select
                value={newPlan}
                onChange={e => setNewPlan(e.target.value as any)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                <option value="Basic">Basic Tier (Core Dispatch, 2 Active Vans)</option>
                <option value="Professional">Professional Tier (Commissions, Shift Auditing, 8 Active Vans)</option>
                <option value="Enterprise">Enterprise Tier (3CX, Auto-Refund APIs, Unlimited Assets)</option>
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                Create Organization
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: EDIT CLIENT TENANT ──────────────────────────────────────── */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Edit3 className="h-5 w-5 text-emerald-400" /> Tenant Workspace Center
            </DialogTitle>
          </DialogHeader>

          {selectedClient && (
            <div className="mt-4 space-y-4 animate-fadeIn">
              {/* Tab Selector */}
              <div className="flex border-b border-[#152542] pb-2">
                <div className="flex bg-[#070f1e] p-1 rounded-xl border border-[#1b2f4f] gap-1 w-full">
                  <button
                    type="button"
                    onClick={() => setActiveEditTab('profile')}
                    className={cn(
                      "px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all flex-1 text-center",
                      activeEditTab === 'profile' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
                    )}
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEditTab('settings')}
                    className={cn(
                      "px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all flex-1 text-center",
                      activeEditTab === 'settings' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
                    )}
                  >
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEditTab('stats')}
                    className={cn(
                      "px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all flex-1 text-center",
                      activeEditTab === 'stats' ? "bg-[#0c1626] text-emerald-400 border border-emerald-500/10" : "text-slate-500"
                    )}
                  >
                    Statistics
                  </button>
                </div>
              </div>

              <form onSubmit={handleUpdateClient} className="space-y-4">
                {activeEditTab === 'profile' && (
                  <div className="space-y-3 animate-fadeIn">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Company Name</label>
                      <input 
                        type="text" 
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Domain Subdomain Prefix</label>
                      <div className="flex rounded-lg border border-[#1b2f4f] bg-[#070f1e] overflow-hidden">
                        <input 
                          type="text" 
                          value={editSubdomain}
                          onChange={e => setEditSubdomain(e.target.value.replace(/\s+/g, '').toLowerCase())}
                          className="flex-1 h-10 bg-transparent px-3 text-xs text-slate-100 outline-none font-semibold"
                          required
                        />
                        <span className="px-3 bg-[#0d1b32]/80 border-l border-[#1b2f4f] text-[10px] flex items-center text-[#526a8f] font-extrabold uppercase">.rtn-platform.com</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Subscription Tier</label>
                      <select
                        value={editPlan}
                        onChange={e => setEditPlan(e.target.value as any)}
                        className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                      >
                        <option value="Basic">Basic Tier</option>
                        <option value="Professional">Professional Tier</option>
                        <option value="Enterprise">Enterprise Tier</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Subscription Status</label>
                      <select
                        value={editSubStatus}
                        onChange={e => setEditSubStatus(e.target.value as any)}
                        className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                      >
                        <option value="Paid">Paid (Current)</option>
                        <option value="Past Due">Past Due (Warning)</option>
                        <option value="Expired">Expired (Disabled/Suspended)</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeEditTab === 'settings' && (
                  <div className="space-y-3 animate-fadeIn">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Admin Contact Email</label>
                      <input 
                        type="email" 
                        placeholder="e.g. operations@client.com"
                        value={editContactEmail}
                        onChange={e => setEditContactEmail(e.target.value)}
                        className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Max Fleet Vehicles Limit</label>
                      <input 
                        type="number" 
                        value={editMaxVehiclesLimit}
                        onChange={e => setEditMaxVehiclesLimit(Number(e.target.value) || 0)}
                        className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 font-semibold"
                      />
                    </div>

                    <div className="space-y-2 pt-2">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Module Feature Toggles</label>
                      <div className="rounded-xl border border-[#1b2f4f] bg-[#070e1d] p-4 space-y-3 text-xs text-slate-355">
                        <div className="flex justify-between items-center">
                          <span>Terminal Shared Rides</span>
                          <button
                            type="button"
                            onClick={() => setEditTerminalSharedRide(!editTerminalSharedRide)}
                            className="focus:outline-none"
                          >
                            {editTerminalSharedRide ? (
                              <ToggleRight className="h-7 w-7 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="h-7 w-7 text-slate-650" />
                            )}
                          </button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Airport Shuttle Transfers</span>
                          <button
                            type="button"
                            onClick={() => setEditAirportTransfer(!editAirportTransfer)}
                            className="focus:outline-none"
                          >
                            {editAirportTransfer ? (
                              <ToggleRight className="h-7 w-7 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="h-7 w-7 text-slate-650" />
                            )}
                          </button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Beta Feature Gate Clearance</span>
                          <button
                            type="button"
                            onClick={() => setEditBetaAccess(!editBetaAccess)}
                            className="focus:outline-none"
                          >
                            {editBetaAccess ? (
                              <ToggleRight className="h-7 w-7 text-emerald-400" />
                            ) : (
                              <ToggleLeft className="h-7 w-7 text-slate-650" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeEditTab === 'stats' && (
                  <div className="space-y-3 font-mono text-xs animate-fadeIn">
                    <div className="rounded-xl border border-[#1b2f4f] bg-[#070e1d] p-4 space-y-3 text-slate-300">
                      <div className="flex justify-between items-center border-b border-[#1b2f4f]/30 pb-2">
                        <span className="text-[#526a8f] font-bold">Total Trips Booked</span>
                        <span className="font-extrabold text-slate-100">{selectedClient.totalTrips} runs</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-[#1b2f4f]/30 pb-2">
                        <span className="text-[#526a8f] font-bold">Active Fleet Size</span>
                        <span className="font-extrabold text-slate-100">{selectedClient.activeVehicles} units / {editMaxVehiclesLimit} max</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-[#1b2f4f]/30 pb-2">
                        <span className="text-[#526a8f] font-bold">Roster Administrators</span>
                        <span className="font-extrabold text-slate-100">{selectedClient.activeAdmins} admins</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-[#1b2f4f]/30 pb-2">
                        <span className="text-[#526a8f] font-bold">Simulated Platform Commission</span>
                        <span className="font-extrabold text-[#76e026]">${(selectedClient.totalTrips * 2.50).toLocaleString(undefined, {minimumFractionDigits: 2})} USD</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-[#1b2f4f]/30 pb-2">
                        <span className="text-[#526a8f] font-bold">Tenant Node Uptime</span>
                        <span className="font-extrabold text-emerald-450">99.98% SLA</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[#526a8f] font-bold">Onboard Date</span>
                        <span className="font-extrabold text-slate-100">{selectedClient.joinedDate}</span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-indigo-500/5 border border-indigo-500/10 p-3 text-[10px] text-indigo-400 flex gap-2">
                      <Info className="h-4 w-4 shrink-0 mt-0.5" />
                      <p>Statistics represent aggregated operations metrics computed across isolated customer database shards.</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowEditModal(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                    Cancel
                  </Button>
                  {activeEditTab !== 'stats' && (
                    <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                      Save Configurations
                    </Button>
                  )}
                </div>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
