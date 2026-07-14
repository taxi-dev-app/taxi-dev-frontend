'use client';

import { useState, useEffect } from 'react';
import { 
  Sliders, Plus, MapPin, Navigation, ToggleLeft, ToggleRight, 
  Settings2, Calendar, DollarSign, Clock, Users, 
  Save, Trash2, Info, Sparkles, X, Check
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getGlobalServices, saveGlobalServices, GlobalService,
  getClientOrganizations, ClientOrganization,
  logDeveloperAction
} from '../../admin/terminals/mock-db';

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export default function DeveloperServicesPage() {
  const addToast = useUIStore((state) => state.addToast);
  
  // State
  const [services, setServices] = useState<GlobalService[]>([]);
  const [tenants, setTenants] = useState<ClientOrganization[]>([]);
  const [selectedService, setSelectedService] = useState<GlobalService | null>(null);
  
  // Modal controllers
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);

  // Form states
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvMode, setNewSrvMode] = useState<GlobalService['operationalMode']>('Door-to-Door');
  
  // Settings Form states
  const [settingsForm, setSettingsForm] = useState({
    description: '',
    baseFare: 0,
    perKmRate: 0,
    perMinuteRate: 0,
    passengerLimit: 4,
    allowCash: true,
    allowWallet: true,
    allowCard: true
  });

  // Availability Form states
  const [availabilityForm, setAvailabilityForm] = useState({
    availabilityMode: '24/7' as '24/7' | 'Custom',
    availabilityHoursStart: '08:00',
    availabilityHoursEnd: '22:00',
    availabilityDays: [] as string[]
  });

  useEffect(() => {
    setServices(getGlobalServices());
    setTenants(getClientOrganizations());
  }, []);

  // Create Service
  const handleCreateService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim()) return;

    const newService: GlobalService = {
      id: `srv-${Math.floor(10 + Math.random() * 90)}`,
      name: newSrvName.trim(),
      status: 'Inactive',
      operationalMode: newSrvMode,
      assignedClients: [],
      description: 'Custom global service category.',
      baseFare: 2.00,
      perKmRate: 0.30,
      perMinuteRate: 0.05,
      passengerLimit: 4,
      allowCash: true,
      allowWallet: true,
      allowCard: true,
      availabilityMode: '24/7',
      availabilityDays: [...DAYS_OF_WEEK]
    };

    const updated = [...services, newService];
    setServices(updated);
    saveGlobalServices(updated);
    
    logDeveloperAction(
      'SuperAdmin Dev', 
      'Create Platform Service', 
      `Created service division "${newSrvName}" in ${newSrvMode} mode.`, 
      'System'
    );
    
    setShowAddModal(false);
    setNewSrvName('');
    addToast({ 
      title: 'Service Created', 
      message: `"${newSrvName}" created. Assign clients and configure settings to activate.`, 
      type: 'success' 
    });
  };

  // Toggle Activation
  const handleToggleStatus = (service: GlobalService) => {
    const nextStatus: 'Active' | 'Inactive' = service.status === 'Active' ? 'Inactive' : 'Active';
    const updated = services.map(s => s.id === service.id ? { ...s, status: nextStatus } : s);
    setServices(updated);
    saveGlobalServices(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      nextStatus === 'Active' ? 'Activate Service' : 'Deactivate Service',
      `Toggled status of service "${service.name}" to ${nextStatus}.`,
      'System'
    );

    addToast({
      title: nextStatus === 'Active' ? 'Service Activated' : 'Service Deactivated',
      message: `"${service.name}" status updated to ${nextStatus}.`,
      type: nextStatus === 'Active' ? 'success' : 'warning'
    });
  };

  // Client Assignment
  const handleToggleClient = (service: GlobalService, clientId: string) => {
    const isAssigned = service.assignedClients.includes(clientId);
    const updatedClients = isAssigned
      ? service.assignedClients.filter(id => id !== clientId)
      : [...service.assignedClients, clientId];

    const updated = services.map(s => s.id === service.id ? { ...s, assignedClients: updatedClients } : s);
    setServices(updated);
    saveGlobalServices(updated);

    const clientName = tenants.find(t => t.id === clientId)?.name || clientId;
    addToast({
      title: isAssigned ? 'Assignment Revoked' : 'Service Assigned',
      message: `${isAssigned ? 'Removed' : 'Assigned'} "${service.name}" to client "${clientName}".`,
      type: 'success'
    });
  };

  // Open Settings Modal
  const openSettings = (service: GlobalService) => {
    setSelectedService(service);
    setSettingsForm({
      description: service.description || '',
      baseFare: service.baseFare ?? 0,
      perKmRate: service.perKmRate ?? 0,
      perMinuteRate: service.perMinuteRate ?? 0,
      passengerLimit: service.passengerLimit ?? 4,
      allowCash: service.allowCash ?? true,
      allowWallet: service.allowWallet ?? true,
      allowCard: service.allowCard ?? true
    });
    setShowSettingsModal(true);
  };

  // Save Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;

    const updated = services.map(s => {
      if (s.id === selectedService.id) {
        return {
          ...s,
          ...settingsForm
        };
      }
      return s;
    });

    setServices(updated);
    saveGlobalServices(updated);
    setShowSettingsModal(false);
    
    addToast({
      title: 'Settings Saved',
      message: `Fare and operational settings updated for "${selectedService.name}".`,
      type: 'success'
    });
  };

  // Open Availability Modal
  const openAvailability = (service: GlobalService) => {
    setSelectedService(service);
    setAvailabilityForm({
      availabilityMode: service.availabilityMode || '24/7',
      availabilityHoursStart: service.availabilityHoursStart || '08:00',
      availabilityHoursEnd: service.availabilityHoursEnd || '22:00',
      availabilityDays: service.availabilityDays || [...DAYS_OF_WEEK]
    });
    setShowAvailabilityModal(true);
  };

  // Toggle Day selection
  const toggleAvailabilityDay = (day: string) => {
    const current = availabilityForm.availabilityDays;
    const next = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day];
    setAvailabilityForm({ ...availabilityForm, availabilityDays: next });
  };

  // Save Availability
  const handleSaveAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;

    const updated = services.map(s => {
      if (s.id === selectedService.id) {
        return {
          ...s,
          ...availabilityForm
        };
      }
      return s;
    });

    setServices(updated);
    saveGlobalServices(updated);
    setShowAvailabilityModal(false);

    addToast({
      title: 'Availability Configured',
      message: `Operational schedule and hours updated for "${selectedService.name}".`,
      type: 'success'
    });
  };

  // Delete Service
  const handleDeleteService = (serviceId: string) => {
    if (confirm('Are you sure you want to delete this service type globally? This cannot be undone.')) {
      const updated = services.filter(s => s.id !== serviceId);
      setServices(updated);
      saveGlobalServices(updated);
      addToast({
        title: 'Service Removed',
        message: 'Global service type deleted from registry.',
        type: 'warning'
      });
    }
  };

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold text-indigo-400 uppercase tracking-[0.2em] mb-2">Platform Config</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25">
              <Sliders className="h-5 w-5" />
            </div>
            Service Divisions
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Define global service categories, configure pricing rules, timetables, and allocate them to client tenants.
          </p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 active:scale-95 transition-all duration-200"
        >
          <Plus className="h-4 w-4" /> Create Service Type
        </button>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Registered Service Types', value: services.length, desc: 'Defined booking categories', color: '#60a5fa' },
          { label: 'Active Services', value: services.filter(s => s.status === 'Active').length, desc: 'Available for matching clients', color: '#34d399' },
          { label: 'Assigned Allocations', value: services.reduce((acc, s) => acc + s.assignedClients.length, 0), desc: 'Total client service bindings', color: '#a78bfa' },
        ].map((stat, i) => (
          <div key={i} className="relative overflow-hidden rounded-2xl border border-white/5 bg-slate-900/40 p-5 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{stat.label}</p>
                <p className="text-3xl font-black text-white mt-1">{stat.value}</p>
              </div>
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stat.color }} />
            </div>
            <p className="text-xs text-slate-500 mt-2 font-medium">{stat.desc}</p>
          </div>
        ))}
      </div>

      {/* Information Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-500/20 bg-blue-500/5 px-4 py-3.5">
        <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-blue-300">Client Tenancy Allocation Rule</p>
          <p className="text-xs text-blue-400/80 leading-relaxed">
            Services must be configured and assigned to client operators before they are visible in passenger ride pickers. Changing service settings here propagates updates globally.
          </p>
        </div>
      </div>

      {/* Services Grid list */}
      <div className="grid gap-6 md:grid-cols-2">
        {services.map(service => {
          const isServiceActive = service.status === 'Active';
          return (
            <div 
              key={service.id} 
              className={cn(
                "group relative flex flex-col rounded-3xl border transition-all duration-300 bg-slate-900/30 overflow-hidden shadow-sm hover:shadow-md",
                isServiceActive 
                  ? "border-white/10" 
                  : "border-white/5 opacity-80 hover:opacity-100"
              )}
            >
              {/* Header block */}
              <div className="flex justify-between items-start p-5 border-b border-white/5 bg-slate-900/20">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold text-[15px] text-white truncate">{service.name}</span>
                    <span className={cn(
                      "text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                      isServiceActive 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : "bg-slate-800 text-slate-500 border-white/5"
                    )}>
                      {service.status}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">{service.id}</p>
                </div>
                
                {/* Activate / Deactivate Toggle switch */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => handleToggleStatus(service)}
                    className="focus:outline-none transition-transform hover:scale-105 active:scale-95"
                    title={isServiceActive ? 'Deactivate service division' : 'Activate service division'}
                  >
                    {isServiceActive
                      ? <ToggleRight className="h-8 w-8 text-emerald-500" />
                      : <ToggleLeft className="h-8 w-8 text-slate-700" />}
                  </button>
                </div>
              </div>

              {/* Description and Info */}
              <div className="p-5 flex-1 space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  {service.description || 'No description provided.'}
                </p>

                {/* Grid details (Fare & Availability settings) */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl border border-white/5 bg-slate-800/10 p-3">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <DollarSign className="h-3 w-3 text-indigo-500" /> Rates & Limits
                    </p>
                    <div className="mt-2 space-y-1 text-xs font-semibold text-slate-300">
                      <div className="flex justify-between">
                        <span>Base Fare:</span>
                        <span className="text-white">${service.baseFare?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Per KM:</span>
                        <span className="text-white">${service.perKmRate?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Capacity:</span>
                        <span className="text-indigo-400">{service.passengerLimit} Pax</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/5 bg-slate-800/10 p-3">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="h-3 w-3 text-purple-500" /> Availability
                    </p>
                    <div className="mt-2 space-y-1 text-xs font-semibold text-slate-300">
                      <div className="flex justify-between">
                        <span>Mode:</span>
                        <span className="text-white">{service.availabilityMode || '24/7'}</span>
                      </div>
                      {service.availabilityMode === 'Custom' && (
                        <div className="flex justify-between text-[11px] text-purple-400">
                          <span>Hours:</span>
                          <span>{service.availabilityHoursStart} - {service.availabilityHoursEnd}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[11px] truncate">
                        <span>Days:</span>
                        <span className="text-white truncate max-w-[80px]">
                          {service.availabilityDays?.length === 7 ? 'All Week' : `${service.availabilityDays?.length} Days`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Client Allocation Section */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" /> Client Subscriptions & Assignments
                  </p>
                  <div className="rounded-xl border border-white/5 p-3 space-y-2.5 bg-slate-950/20">
                    {tenants.map(client => {
                      const isAssigned = service.assignedClients.includes(client.id);
                      return (
                        <div 
                          key={client.id} 
                          className="flex items-center justify-between text-xs cursor-pointer select-none font-semibold text-slate-400 hover:text-white"
                          onClick={() => handleToggleClient(service, client.id)}
                        >
                          <span className="flex items-center gap-1.5">
                            <span className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              isAssigned ? "bg-emerald-500" : "bg-slate-700"
                            )} />
                            {client.name}
                          </span>
                          <span className={cn(
                            "text-[10px] px-2 py-0.5 rounded-md border",
                            isAssigned
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-slate-800 text-slate-50 border-transparent"
                          )}>
                            {isAssigned ? 'Assigned' : 'Disabled'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Methods */}
                <div className="flex gap-2 text-[10px] font-bold">
                  {['Cash', 'Wallet', 'Card'].map(pay => {
                    const enabled = pay === 'Cash' ? service.allowCash : pay === 'Wallet' ? service.allowWallet : service.allowCard;
                    return (
                      <span 
                        key={pay}
                        className={cn(
                          "px-2 py-0.5 rounded-md border",
                          enabled
                            ? "bg-blue-500/10 text-blue-400 border-blue-500/25"
                            : "bg-slate-800/50 text-slate-600 border-transparent"
                        )}
                      >
                        {pay}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="flex items-center justify-between border-t border-white/5 p-4 bg-slate-900/10 gap-2">
                <button
                  onClick={() => openSettings(service)}
                  className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 border border-white/10 hover:bg-slate-800/50 text-slate-300 rounded-lg transition-all"
                >
                  <Settings2 className="h-3.5 w-3.5 text-indigo-500" /> Settings
                </button>
                <button
                  onClick={() => openAvailability(service)}
                  className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 border border-white/10 hover:bg-slate-800/50 text-slate-300 rounded-lg transition-all"
                >
                  <Calendar className="h-3.5 w-3.5 text-purple-500" /> Availability
                </button>
                <button
                  onClick={() => handleDeleteService(service.id)}
                  className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 border border-transparent hover:border-rose-500/30 hover:bg-rose-500/10 text-rose-500 rounded-lg transition-all ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE SERVICE MODAL */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
          <DialogHeader className="border-b border-white/5 pb-3">
            <DialogTitle className="text-[14px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-indigo-500" /> Create Platform Service Type
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateService} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Service Title</label>
              <input 
                type="text" 
                placeholder="e.g. VIP Airport Shuttle" 
                value={newSrvName} 
                onChange={e => setNewSrvName(e.target.value)}
                className="w-full h-10 rounded-xl px-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40" 
                required 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Operational Dispatch Mode</label>
              <select 
                value={newSrvMode} 
                onChange={e => setNewSrvMode(e.target.value as any)} 
                className="w-full h-10 rounded-xl px-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="Door-to-Door">Door-to-Door (Coordinate-based dispatch)</option>
                <option value="Terminal-to-Terminal">Terminal-to-Terminal (Fixed-schedule hubs)</option>
              </select>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border border-white/10 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-900 hover:text-slate-300"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20"
              >
                Confirm Service Type
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* SERVICE SETTINGS MODAL */}
      <Dialog open={showSettingsModal} onOpenChange={setShowSettingsModal}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
          <DialogHeader className="border-b border-white/5 pb-3">
            <DialogTitle className="text-[14px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Settings2 className="h-4.5 w-4.5 text-indigo-500" /> Settings: {selectedService?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSettings} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Service Description</label>
              <textarea 
                rows={2}
                value={settingsForm.description}
                onChange={e => setSettingsForm({ ...settingsForm, description: e.target.value })}
                className="w-full rounded-xl p-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {/* Rates */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Base Fare ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={settingsForm.baseFare}
                  onChange={e => setSettingsForm({ ...settingsForm, baseFare: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 rounded-xl px-2.5 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Per KM ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={settingsForm.perKmRate}
                  onChange={e => setSettingsForm({ ...settingsForm, perKmRate: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 rounded-xl px-2.5 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-500 tracking-wider">Per Min ($)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={settingsForm.perMinuteRate}
                  onChange={e => setSettingsForm({ ...settingsForm, perMinuteRate: parseFloat(e.target.value) || 0 })}
                  className="w-full h-10 rounded-xl px-2.5 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>
            </div>

            {/* Pax capacity limit */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Passenger Limit</label>
              <input 
                type="number" 
                value={settingsForm.passengerLimit}
                onChange={e => setSettingsForm({ ...settingsForm, passengerLimit: parseInt(e.target.value) || 4 })}
                className="w-full h-10 rounded-xl px-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {/* Payment methods */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block">Allowed Payment Options</label>
              <div className="flex gap-4">
                {[
                  { key: 'allowCash', label: 'Cash' },
                  { key: 'allowWallet', label: 'Wallet Balance' },
                  { key: 'allowCard', label: 'Credit/Debit Card' }
                ].map(opt => (
                  <label key={opt.key} className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
                    <input 
                      type="checkbox"
                      checked={(settingsForm as any)[opt.key]}
                      onChange={e => setSettingsForm({ ...settingsForm, [opt.key]: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 bg-slate-900"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 border border-white/10 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-900 hover:text-slate-300"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20"
              >
                Save Changes
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* AVAILABILITY MODAL */}
      <Dialog open={showAvailabilityModal} onOpenChange={setShowAvailabilityModal}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl">
          <DialogHeader className="border-b border-white/5 pb-3">
            <DialogTitle className="text-[14px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-purple-500" /> Operational Hours: {selectedService?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAvailability} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Availability Mode</label>
              <div className="flex gap-4">
                {[
                  { value: '24/7', label: '24 Hours / 7 Days' },
                  { value: 'Custom', label: 'Custom Operations Hours' }
                ].map(mode => (
                  <label key={mode.value} className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
                    <input 
                      type="radio" 
                      name="availMode"
                      value={mode.value}
                      checked={availabilityForm.availabilityMode === mode.value}
                      onChange={() => setAvailabilityForm({ ...availabilityForm, availabilityMode: mode.value as any })}
                      className="text-purple-600 focus:ring-purple-500 border-slate-300 bg-slate-900"
                    />
                    {mode.label}
                  </label>
                ))}
              </div>
            </div>

            {/* Custom times */}
            {availabilityForm.availabilityMode === 'Custom' && (
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Start Time</label>
                  <input 
                    type="time" 
                    value={availabilityForm.availabilityHoursStart}
                    onChange={e => setAvailabilityForm({ ...availabilityForm, availabilityHoursStart: e.target.value })}
                    className="w-full h-10 rounded-xl px-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-purple-500/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">End Time</label>
                  <input 
                    type="time" 
                    value={availabilityForm.availabilityHoursEnd}
                    onChange={e => setAvailabilityForm({ ...availabilityForm, availabilityHoursEnd: e.target.value })}
                    className="w-full h-10 rounded-xl px-3 text-xs bg-slate-900 border border-white/5 text-white outline-none focus:ring-2 focus:ring-purple-500/40"
                  />
                </div>
              </div>
            )}

            {/* Active days */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Operational Weekdays</label>
              <div className="grid grid-cols-2 gap-2">
                {DAYS_OF_WEEK.map(day => {
                  const isChecked = availabilityForm.availabilityDays.includes(day);
                  return (
                    <button 
                      key={day}
                      type="button"
                      onClick={() => toggleAvailabilityDay(day)}
                      className={cn(
                        "flex items-center justify-between text-xs px-3.5 py-2 border rounded-xl font-bold transition-all text-left",
                        isChecked 
                          ? "bg-purple-500/10 text-purple-400 border-purple-500/35"
                          : "bg-slate-900 border-white/5 text-slate-500 hover:text-slate-300"
                      )}
                    >
                      {day}
                      {isChecked ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 opacity-30" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setShowAvailabilityModal(false)}
                className="px-4 py-2 border border-white/10 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-900 hover:text-slate-300"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20"
              >
                Apply Schedule
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
