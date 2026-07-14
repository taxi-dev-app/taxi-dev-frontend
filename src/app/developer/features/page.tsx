'use client';

import { useState, useEffect } from 'react';
import { 
  Settings, Save, Sparkles, Info, CheckCircle2, XCircle, Plus, Eye, ShieldAlert, Cpu
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getClientOrganizations, saveClientOrganizations, ClientOrganization,
  logDeveloperAction
} from '../../admin/terminals/mock-db';

// ─── Interfaces ──────────────────────────────────────────────────────────────
export interface FeatureFlag {
  key: string;
  label: string;
  desc: string;
  color: string;
  classification: 'Service' | 'Module' | 'Beta';
}

// ─── Initial Seeds ───────────────────────────────────────────────────────────
const INITIAL_FEATURES: FeatureFlag[] = [
  { key: 'terminalSharedRide', label: 'Terminal Shared Ride', desc: 'Enables cashiers and admins to run multi-passenger schedule departures and waypoint corridors.', color: '#10b981', classification: 'Service' },
  { key: 'airportTransfer', label: 'Airport Transfer Service', desc: 'Enables dedicated airport shuttle matching, localized fixed rates, and terminal staging rules.', color: '#3b82f6', classification: 'Service' },
  { key: 'monthlyRental', label: 'Monthly Rental Service', desc: 'Enables corporate accounts to book vehicles on a monthly recurring lease plan with invoicing.', color: '#f59e0b', classification: 'Service' },
  { key: 'moduleBilling', label: 'Billing & Invoicing', desc: 'Core finance billing module for automated tenant tax invoicing and payout settlement logs.', color: '#06b6d4', classification: 'Module' },
  { key: 'moduleVoip', label: '3CX VoIP Call Center', desc: 'Call center telephony integration supporting manual dispatch call header lookup and caller history cards.', color: '#ec4899', classification: 'Module' },
  { key: 'betaAccess', label: 'Beta Access Channel', desc: 'Exposes experimental maps, queue simulations, and testing modules before stable deployments.', color: '#8b5cf6', classification: 'Beta' },
];

const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 placeholder-slate-700 outline-none transition-all focus:border-emerald-500';
const INPUT_STYLE = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' };
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5';

export default function DeveloperFeaturesPage() {
  const addToast = useUIStore((state: any) => state.addToast);
  
  // Client and feature states
  const [clients, setClients] = useState<ClientOrganization[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [features, setFeatures] = useState<FeatureFlag[]>([]);
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  
  // Filter tab
  const [activeTab, setActiveTab] = useState<'All' | 'Service' | 'Module' | 'Beta'>('All');

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newClass, setNewClass] = useState<'Service' | 'Module' | 'Beta'>('Service');
  const [newColor, setNewColor] = useState('#10b981');

  // ─── Hydration ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const list = getClientOrganizations();
    setClients(list);
    
    const storedFeatures = localStorage.getItem('rtn_dev_feature_list');
    const featureList = storedFeatures ? JSON.parse(storedFeatures) : INITIAL_FEATURES;
    setFeatures(featureList);

    if (list.length > 0) {
      setSelectedClientId(list[0].id);
      // Map initial flags (cast featureFlags to generic Record)
      const initialFlags: Record<string, boolean> = { ...(list[0].featureFlags as any) };
      setFlags(initialFlags);
    }
  }, []);

  const handleClientChange = (id: string) => {
    setSelectedClientId(id);
    const client = clients.find(c => c.id === id);
    if (client) {
      const clientFlags: Record<string, boolean> = { ...(client.featureFlags as any) };
      setFlags(clientFlags);
    }
  };

  const handleToggle = (key: string) => {
    setFlags(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find(c => c.id === selectedClientId);
    if (!client) return;

    // Merge modified flags back into the tenant organizational struct
    const updated = clients.map(c => c.id === selectedClientId ? { 
      ...c, 
      featureFlags: { ...c.featureFlags, ...flags } as any 
    } : c);

    setClients(updated);
    saveClientOrganizations(updated);
    logDeveloperAction('SuperAdmin Dev', 'Toggle Feature Flags', `Modified feature toggles for ${client.name}.`, 'Features');
    addToast({ title: 'Feature Flags Saved', message: `Configurations updated for ${client.name}.`, type: 'success' });
  };

  // ─── Create Custom Feature / Module ──────────────────────────────────────────
  const handleRegisterFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey || !newLabel || !newDesc) return;

    // check if key already exists
    const cleanKey = newKey.replace(/\s+/g, '');
    if (features.some(f => f.key === cleanKey)) {
      addToast({ title: 'Validation Error', message: `Key "${cleanKey}" already registered.`, type: 'error' });
      return;
    }

    const newItem: FeatureFlag = {
      key: cleanKey,
      label: newLabel,
      desc: newDesc,
      color: newColor,
      classification: newClass
    };

    const updated = [...features, newItem];
    setFeatures(updated);
    localStorage.setItem('rtn_dev_feature_list', JSON.stringify(updated));
    logDeveloperAction('SuperAdmin Dev', 'Register Feature Flag', `Created new ${newClass} flag: "${newLabel}" (${cleanKey}).`, 'Features');
    
    // Clear inputs and close dialog
    setNewKey('');
    setNewLabel('');
    setNewDesc('');
    setNewClass('Service');
    setNewColor('#10b981');
    setDialogOpen(false);

    addToast({ title: 'Feature Registered', message: `New flag "${newLabel}" is now active and assignable.`, type: 'success' });
  };

  const selectedClient = clients.find(c => c.id === selectedClientId);
  const filteredFeatures = features.filter(f => activeTab === 'All' || f.classification === activeTab);
  
  // Calculate flags active for selected tenant
  const tenantActiveCount = selectedClient
    ? features.filter(f => (selectedClient.featureFlags as any)[f.key] || flags[f.key]).length
    : 0;

  const DIALOG_STYLE = { background: '#070d1a', border: '1px solid rgba(255,255,255,0.1)' };
  const DIALOG_HEADER_STYLE = { borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: '12px', marginBottom: '16px' };

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Platform Config</p>
          <h1 className="text-2xl font-black text-white tracking-tight">Feature Activation Management</h1>
          <p className="text-[13px] text-slate-600 mt-1.5">Select a client tenant, manage assigned operational modules, restrict or enable platform services, and toggle beta features.</p>
        </div>
        <button onClick={() => setDialogOpen(true)}
          className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all"
          style={{ color: '#34d399', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}>
          <Plus className="h-3.5 w-3.5" /> Register Custom Flag / Module
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        
        {/* Left Tenant List */}
        <div className="lg:col-span-2 space-y-4">
          <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider px-1">Select Tenant</p>
          <div className="space-y-2">
            {clients.map(c => {
              const isSelected = c.id === selectedClientId;
              // Calc active flags for this client in list
              const activeCount = features.filter(f => (c.featureFlags as any)[f.key]).length;
              return (
                <button key={c.id} onClick={() => handleClientChange(c.id)}
                  className={cn(
                    'w-full text-left flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200',
                    isSelected
                      ? 'text-emerald-400'
                      : 'text-slate-500 hover:text-slate-300'
                  )}
                  style={{
                    background: isSelected ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isSelected ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.07)'}`,
                  }}>
                  <div>
                    <p className={cn('text-[13px] font-bold', isSelected ? 'text-white' : 'text-slate-300')}>{c.name}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: isSelected ? 'rgba(16,185,129,0.8)' : '#4b5563' }}>
                      {activeCount} of {features.length} features active
                    </p>
                  </div>
                  <span className={cn('text-[9px] font-black rounded-full px-2 py-0.5 uppercase tracking-wider',
                    c.status === 'Active' ? 'text-emerald-400' : 'text-rose-400')}
                    style={{ background: c.status === 'Active' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)', border: c.status === 'Active' ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(239,68,68,0.25)' }}>
                    {c.status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Feature Panel */}
        <div className="lg:col-span-3 space-y-4">
          {selectedClient ? (
            <form onSubmit={handleSave} className="space-y-4">
              
              {/* Client Overview Card */}
              <div className="flex items-center justify-between px-5 py-4 rounded-2xl"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <p className="text-[13px] font-bold text-white">{selectedClient.name}</p>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {tenantActiveCount} of {features.length} flags enabled for this subdomain.
                  </p>
                </div>
                
                {/* Categorization indicators */}
                <div className="flex items-center gap-1.5">
                  {features.map(f => {
                    const isFeatureOn = flags[f.key] || false;
                    return (
                      <div key={f.key} className="h-2 w-2 rounded-full" 
                        style={{ background: isFeatureOn ? f.color : 'rgba(255,255,255,0.1)' }} 
                        title={`${f.label} (${f.classification})`} />
                    );
                  })}
                </div>
              </div>

              {/* Classification filter menu */}
              <div className="flex rounded-xl overflow-hidden gap-0.5 p-1 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-white/[0.02] self-start w-fit">
                {(['All', 'Service', 'Module', 'Beta'] as const).map(tab => (
                  <button key={tab} type="button" onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                      activeTab === tab
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-200'
                    }`}>
                    {tab === 'All' ? 'All Flags' : tab + 's'}
                  </button>
                ))}
              </div>

              {/* Feature Toggle rows */}
              <div className="space-y-3">
                {filteredFeatures.map(feature => {
                  const isOn = flags[feature.key] || false;
                  return (
                    <div key={feature.key} className="flex items-center justify-between px-5 py-4 rounded-2xl transition-all duration-200"
                      style={{
                        background: isOn ? `${feature.color}08` : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${isOn ? `${feature.color}25` : 'rgba(255,255,255,0.07)'}`,
                      }}>
                      <div className="flex items-start gap-4">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl mt-0.5"
                          style={{ background: isOn ? `${feature.color}15` : 'rgba(255,255,255,0.04)', border: `1px solid ${isOn ? `${feature.color}30` : 'rgba(255,255,255,0.08)'}` }}>
                          {isOn
                            ? <CheckCircle2 className="h-4 w-4" style={{ color: feature.color }} />
                            : <XCircle className="h-4 w-4 text-slate-700" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className={cn('text-[13px] font-bold transition-colors', isOn ? 'text-white' : 'text-slate-500')}>{feature.label}</p>
                            <span className="text-[8px] font-black rounded-full px-2 py-0.5 border border-white/5 uppercase tracking-wider"
                              style={{ color: feature.color, background: `${feature.color}10` }}>
                              {feature.classification}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 max-w-[400px] leading-relaxed">{feature.desc}</p>
                        </div>
                      </div>

                      {/* Toggle switch button */}
                      <button type="button" onClick={() => handleToggle(feature.key)}
                        className="relative ml-4 h-6 w-11 shrink-0 rounded-full transition-all duration-300 focus:outline-none"
                        style={{ background: isOn ? feature.color : 'rgba(255,255,255,0.1)' }}>
                        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-all duration-300"
                          style={{ left: isOn ? 'calc(100% - 22px)' : '2px' }} />
                      </button>
                    </div>
                  );
                })}
                {filteredFeatures.length === 0 && (
                  <div className="py-10 text-center text-xs text-slate-500">No flags match this classification filter.</div>
                )}
              </div>

              {/* Helper Warning box */}
              <div className="flex items-start gap-3 rounded-xl px-4 py-3.5 text-[11px] text-blue-400"
                style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)' }}>
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
                <p>Features flagged as <strong>Beta</strong> run inside isolated sandboxes. Disabling modules immediately revokes corresponding administrative controllers for that operator client.</p>
              </div>

              <button type="submit"
                className="w-full h-12 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 20px rgba(16,185,129,0.25)' }}>
                <Save className="h-4 w-4" />
                Commit Feature Activations
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-center h-40 rounded-2xl text-slate-700 text-[13px]"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
              Select a tenant to manage feature toggles.
            </div>
          )}
        </div>
      </div>

      {/* Register Custom Flag dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={DIALOG_STYLE}>
          <DialogHeader style={DIALOG_HEADER_STYLE}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Settings className="h-4 w-4 text-emerald-400 animate-spin" style={{ animationDuration: '4s' }} /> 
              Register Platform Flag / Module
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleRegisterFeature} className="space-y-4">
            <div>
              <label className={LABEL_CLS}>Identifier Key (camelCase)</label>
              <input type="text" placeholder="e.g. monthlyRental" value={newKey} onChange={e => setNewKey(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
            </div>

            <div>
              <label className={LABEL_CLS}>Display Label</label>
              <input type="text" placeholder="e.g. Monthly Rental Service" value={newLabel} onChange={e => setNewLabel(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
            </div>

            <div>
              <label className={LABEL_CLS}>Description</label>
              <textarea placeholder="Provide detailed guidelines for what this flag controls..." value={newDesc} onChange={e => setNewDesc(e.target.value)}
                className="w-full h-20 rounded-xl px-3 py-2 text-[12px] text-slate-200 placeholder-slate-700 outline-none transition-all focus:border-emerald-500 bg-white/[0.04] border border-white/10" required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL_CLS}>Classification</label>
                <select value={newClass} onChange={e => setNewClass(e.target.value as any)}
                  className="w-full h-10 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                  <option value="Service">Service Extension</option>
                  <option value="Module">Core Module</option>
                  <option value="Beta">Beta Gate</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLS}>Branding Color</label>
                <select value={newColor} onChange={e => setNewColor(e.target.value)}
                  className="w-full h-10 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                  <option value="#10b981">Green (Eco/Stable)</option>
                  <option value="#3b82f6">Blue (Service/Transit)</option>
                  <option value="#f59e0b">Amber (Financial/Billing)</option>
                  <option value="#ec4899">Pink (Core Modules)</option>
                  <option value="#8b5cf6">Purple (Beta/Testing)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setDialogOpen(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-300 transition-all"
                style={{ border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-emerald-500 hover:bg-emerald-600">
                Confirm Registration
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
