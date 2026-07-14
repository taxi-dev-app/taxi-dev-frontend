'use client';

import { useState, useEffect } from 'react';
import { 
  Percent, Plus, Edit2, Landmark, Save, Layers, Car, Sliders, Play, Trash2, HelpCircle, ArrowUpRight
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { 
  getPricingTemplates, savePricingTemplates, PricingTemplate,
  getClientOrganizations, saveClientOrganizations, ClientOrganization,
  logDeveloperAction
} from '../../admin/terminals/mock-db';
import { api } from '@/lib/axios';


// ─── Interfaces ──────────────────────────────────────────────────────────────
export interface CommissionTemplate {
  id: string;
  name: string;
  platformRate: number;
  fixedFee: number;
  driverShare: number;
  partnerShare: number;
}

export interface VehiclePricingTemplate {
  id: string;
  name: string;
  tuktukMultiplier: number;
  sedanMultiplier: number;
  suvMultiplier: number;
  premiumMultiplier: number;
}

export interface ServicePricingTemplate {
  id: string;
  name: string;
  privateSurcharge: number;
  sharedDiscount: number;
  airportSurcharge: number;
  deliverySurcharge: number;
}

export interface PricingAssignment {
  tenantId: string;
  pricingId: string;
  commissionId: string;
  vehicleId: string;
  serviceId: string;
}

// ─── Initial Seeds ───────────────────────────────────────────────────────────
const INITIAL_COMMISSIONS: CommissionTemplate[] = [
  { id: 'comm-1', name: 'Standard Platform Take', platformRate: 12, fixedFee: 0.30, driverShare: 85, partnerShare: 3 },
  { id: 'comm-2', name: 'High Volume Partner Discount', platformRate: 8, fixedFee: 0.50, driverShare: 90, partnerShare: 2 },
  { id: 'comm-3', name: 'Premium SuperAdmin Dispatch Split', platformRate: 18, fixedFee: 0.20, driverShare: 75, partnerShare: 7 }
];

const INITIAL_VEHICLES: VehiclePricingTemplate[] = [
  { id: 'veh-1', name: 'Eco City Vehicle Multipliers', tuktukMultiplier: 0.6, sedanMultiplier: 1.0, suvMultiplier: 1.4, premiumMultiplier: 2.0 },
  { id: 'veh-2', name: 'Flat Rate Heavy Vehicle Multipliers', tuktukMultiplier: 0.8, sedanMultiplier: 1.1, suvMultiplier: 1.5, premiumMultiplier: 2.5 }
];

const INITIAL_SERVICES: ServicePricingTemplate[] = [
  { id: 'srv-1', name: 'Standard Regional Operations', privateSurcharge: 0.00, sharedDiscount: 40, airportSurcharge: 5.00, deliverySurcharge: 1.50 },
  { id: 'srv-2', name: 'Premium Airport & Commute Surcharges', privateSurcharge: 1.00, sharedDiscount: 30, airportSurcharge: 7.50, deliverySurcharge: 2.00 }
];

const INITIAL_ASSIGNMENTS: PricingAssignment[] = [
  { tenantId: 'tenant-rtn', pricingId: 'prc-2', commissionId: 'comm-3', vehicleId: 'veh-2', serviceId: 'srv-2' },
  { tenantId: 'tenant-sr', pricingId: 'prc-1', commissionId: 'comm-1', vehicleId: 'veh-1', serviceId: 'srv-1' },
  { tenantId: 'tenant-btb', pricingId: 'prc-3', commissionId: 'comm-2', vehicleId: 'veh-1', serviceId: 'srv-1' }
];

// ─── Style Constants ──────────────────────────────────────────────────────────
const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 placeholder-slate-700 outline-none transition-all focus:border-emerald-500';
const INPUT_STYLE = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' };
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5';

export default function DeveloperPricingPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'assignments' | 'base' | 'commission' | 'vehicle' | 'service'>('assignments');

  // Core templates and tenant states
  const [templates, setTemplates] = useState<PricingTemplate[]>([]);
  const [commissions, setCommissions] = useState<CommissionTemplate[]>([]);
  const [vehicles, setVehicles] = useState<VehiclePricingTemplate[]>([]);
  const [services, setServices] = useState<ServicePricingTemplate[]>([]);
  const [assignments, setAssignments] = useState<PricingAssignment[]>([]);
  const [tenants, setTenants] = useState<ClientOrganization[]>([]);

  // dialog states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [activeDialogTab, setActiveDialogTab] = useState<'base' | 'commission' | 'vehicle' | 'service'>('base');
  const [editId, setEditId] = useState<string | null>(null);

  // form inputs
  const [formName, setFormName] = useState('');
  
  // base template inputs
  const [baseFare, setBaseFare] = useState('5.00');
  const [perKmRate, setPerKmRate] = useState('0.35');
  const [perMinuteRate, setPerMinuteRate] = useState('0.05');
  const [platformCommissionRate, setPlatformCommissionRate] = useState('15');

  // commission template inputs
  const [platformRate, setPlatformRate] = useState('12');
  const [fixedFee, setFixedFee] = useState('0.30');
  const [driverShare, setDriverShare] = useState('85');
  const [partnerShare, setPartnerShare] = useState('3');

  // vehicle template inputs
  const [tuktukMult, setTuktukMult] = useState('0.6');
  const [sedanMult, setSedanMult] = useState('1.0');
  const [suvMult, setSuvMult] = useState('1.4');
  const [premiumMult, setPremiumMult] = useState('2.0');

  // service template inputs
  const [privateSur, setPrivateSur] = useState('0.00');
  const [sharedDisc, setSharedDisc] = useState('40');
  const [airportSur, setAirportSur] = useState('5.00');
  const [deliverySur, setDeliverySur] = useState('1.50');

  const fetchPricingConfigs = async () => {
    try {
      const res = await api.get('/api/fleet/pricing-configs');
      if (res?.data && Array.isArray(res.data)) {
        const mapped: PricingTemplate[] = res.data.map((p: any) => ({
          id: p.id,
          name: p.id === 'prc_prius_short' ? 'Toyota Prius Standard Short' : (p.id === 'prc_tuk_short' ? 'TukTuk Standard Short' : p.id),
          baseFare: p.baseFareUSD || 0,
          perKmRate: p.pricePerKmUSD || 0,
          perMinuteRate: p.pricePerMinuteUSD || 0,
          platformCommissionRate: 15
        }));
        setTemplates(mapped);
      } else {
        setTemplates(getPricingTemplates());
      }
    } catch (err) {
      console.warn('[Pricing API] Failed to fetch live pricing configs, using sandbox mode:', err);
      setTemplates(getPricingTemplates());
    }
  };

  useEffect(() => {
    fetchPricingConfigs();
    setTenants(getClientOrganizations());

    const storedComms = localStorage.getItem('rtn_dev_commissions');
    setCommissions(storedComms ? JSON.parse(storedComms) : INITIAL_COMMISSIONS);

    const storedVehs = localStorage.getItem('rtn_dev_vehicle_pricings');
    setVehicles(storedVehs ? JSON.parse(storedVehs) : INITIAL_VEHICLES);

    const storedServs = localStorage.getItem('rtn_dev_service_pricings');
    setServices(storedServs ? JSON.parse(storedServs) : INITIAL_SERVICES);

    const storedAssigns = localStorage.getItem('rtn_dev_pricing_assignments');
    setAssignments(storedAssigns ? JSON.parse(storedAssigns) : INITIAL_ASSIGNMENTS);
  }, []);

  // Helpers to persist values to localStorage
  const saveCommissions = (items: CommissionTemplate[]) => {
    setCommissions(items);
    localStorage.setItem('rtn_dev_commissions', JSON.stringify(items));
  };

  const saveVehicles = (items: VehiclePricingTemplate[]) => {
    setVehicles(items);
    localStorage.setItem('rtn_dev_vehicle_pricings', JSON.stringify(items));
  };

  const saveServices = (items: ServicePricingTemplate[]) => {
    setServices(items);
    localStorage.setItem('rtn_dev_service_pricings', JSON.stringify(items));
  };

  const saveAssignments = (items: PricingAssignment[]) => {
    setAssignments(items);
    localStorage.setItem('rtn_dev_pricing_assignments', JSON.stringify(items));
  };

  // ─── CRUD Handlers ──────────────────────────────────────────────────────────
  const openCreateDialog = (tab: typeof activeDialogTab) => {
    setDialogMode('create');
    setActiveDialogTab(tab);
    setEditId(null);
    setFormName('');
    // Reset defaults
    setBaseFare('5.00'); setPerKmRate('0.35'); setPerMinuteRate('0.05'); setPlatformCommissionRate('15');
    setPlatformRate('12'); setFixedFee('0.30'); setDriverShare('85'); setPartnerShare('3');
    setTuktukMult('0.6'); setSedanMult('1.0'); setSuvMult('1.4'); setPremiumMult('2.0');
    setPrivateSur('0.00'); setSharedDisc('40'); setAirportSur('5.00'); setDeliverySur('1.50');
    setDialogOpen(true);
  };

  const openEditDialog = (type: typeof activeDialogTab, item: any) => {
    setDialogMode('edit');
    setActiveDialogTab(type);
    setEditId(item.id);
    setFormName(item.name);

    if (type === 'base') {
      setBaseFare(item.baseFare.toFixed(2));
      setPerKmRate(item.perKmRate.toFixed(2));
      setPerMinuteRate(item.perMinuteRate.toFixed(2));
      setPlatformCommissionRate(item.platformCommissionRate.toString());
    } else if (type === 'commission') {
      setPlatformRate(item.platformRate.toString());
      setFixedFee(item.fixedFee.toFixed(2));
      setDriverShare(item.driverShare.toString());
      setPartnerShare(item.partnerShare.toString());
    } else if (type === 'vehicle') {
      setTuktukMult(item.tuktukMultiplier.toString());
      setSedanMult(item.sedanMultiplier.toString());
      setSuvMult(item.suvMultiplier.toString());
      setPremiumMult(item.premiumMultiplier.toString());
    } else if (type === 'service') {
      setPrivateSur(item.privateSurcharge.toFixed(2));
      setSharedDisc(item.sharedDiscount.toString());
      setAirportSur(item.airportSurcharge.toFixed(2));
      setDeliverySur(item.deliverySurcharge.toFixed(2));
    }
    setDialogOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName) return;

    if (activeDialogTab === 'base') {
      if (dialogMode === 'create') {
        const item: PricingTemplate = {
          id: `prc-${Math.floor(100 + Math.random() * 900)}`,
          name: formName,
          baseFare: parseFloat(baseFare) || 0,
          perKmRate: parseFloat(perKmRate) || 0,
          perMinuteRate: parseFloat(perMinuteRate) || 0,
          platformCommissionRate: parseFloat(platformCommissionRate) || 0
        };
        const updated = [...templates, item];
        setTemplates(updated);
        savePricingTemplates(updated);
        logDeveloperAction('SuperAdmin Dev', 'Create Pricing Template', `Created base tariff template "${formName}".`, 'System');
        addToast({ title: 'Success', message: 'Pricing template saved.', type: 'success' });
      } else {
        const parsedBase = parseFloat(baseFare) || 0;
        const parsedKm = parseFloat(perKmRate) || 0;
        const parsedMin = parseFloat(perMinuteRate) || 0;

        try {
          await api.put(`/api/fleet/pricing-configs/${editId}`, {
            baseFareUSD: parsedBase,
            pricePerKmUSD: parsedKm,
            pricePerMinuteUSD: parsedMin
          });
          addToast({ title: 'Success', message: 'Pricing template updated on backend database.', type: 'success' });
          fetchPricingConfigs();
        } catch (err) {
          const updated = templates.map(t => t.id === editId ? {
            ...t, name: formName, baseFare: parsedBase, perKmRate: parsedKm, perMinuteRate: parsedMin, platformCommissionRate: parseFloat(platformCommissionRate) || 0
          } : t);
          setTemplates(updated);
          savePricingTemplates(updated);
          addToast({ title: 'Sandbox Mode Active', message: 'Pricing template saved locally.', type: 'info' });
        }
        logDeveloperAction('SuperAdmin Dev', 'Update Pricing Template', `Updated base tariff template "${formName}".`, 'System');
      }
    }

    else if (activeDialogTab === 'commission') {
      if (dialogMode === 'create') {
        const item: CommissionTemplate = {
          id: `comm-${Math.floor(100 + Math.random() * 900)}`,
          name: formName,
          platformRate: parseFloat(platformRate) || 0,
          fixedFee: parseFloat(fixedFee) || 0,
          driverShare: parseFloat(driverShare) || 0,
          partnerShare: parseFloat(partnerShare) || 0
        };
        const updated = [...commissions, item];
        saveCommissions(updated);
        logDeveloperAction('SuperAdmin Dev', 'Create Commission Template', `Created commission template "${formName}".`, 'System');
      } else {
        const updated = commissions.map(c => c.id === editId ? {
          ...c, name: formName, platformRate: parseFloat(platformRate) || 0, fixedFee: parseFloat(fixedFee) || 0, driverShare: parseFloat(driverShare) || 0, partnerShare: parseFloat(partnerShare) || 0
        } : c);
        saveCommissions(updated);
        logDeveloperAction('SuperAdmin Dev', 'Update Commission Template', `Updated commission template "${formName}".`, 'System');
      }
      addToast({ title: 'Success', message: 'Commission template saved.', type: 'success' });
    }

    else if (activeDialogTab === 'vehicle') {
      if (dialogMode === 'create') {
        const item: VehiclePricingTemplate = {
          id: `veh-${Math.floor(100 + Math.random() * 900)}`,
          name: formName,
          tuktukMultiplier: parseFloat(tuktukMult) || 0,
          sedanMultiplier: parseFloat(sedanMult) || 0,
          suvMultiplier: parseFloat(suvMult) || 0,
          premiumMultiplier: parseFloat(premiumMult) || 0
        };
        const updated = [...vehicles, item];
        saveVehicles(updated);
        logDeveloperAction('SuperAdmin Dev', 'Create Vehicle Pricing Template', `Created vehicle pricing template "${formName}".`, 'System');
      } else {
        const updated = vehicles.map(v => v.id === editId ? {
          ...v, name: formName, tuktukMultiplier: parseFloat(tuktukMult) || 0, sedanMultiplier: parseFloat(sedanMult) || 0, suvMultiplier: parseFloat(suvMult) || 0, premiumMultiplier: parseFloat(premiumMult) || 0
        } : v);
        saveVehicles(updated);
        logDeveloperAction('SuperAdmin Dev', 'Update Vehicle Pricing Template', `Updated vehicle pricing template "${formName}".`, 'System');
      }
      addToast({ title: 'Success', message: 'Vehicle pricing template saved.', type: 'success' });
    }

    else if (activeDialogTab === 'service') {
      if (dialogMode === 'create') {
        const item: ServicePricingTemplate = {
          id: `srv-${Math.floor(100 + Math.random() * 900)}`,
          name: formName,
          privateSurcharge: parseFloat(privateSur) || 0,
          sharedDiscount: parseFloat(sharedDisc) || 0,
          airportSurcharge: parseFloat(airportSur) || 0,
          deliverySurcharge: parseFloat(deliverySur) || 0
        };
        const updated = [...services, item];
        saveServices(updated);
        logDeveloperAction('SuperAdmin Dev', 'Create Service Pricing Template', `Created service pricing template "${formName}".`, 'System');
      } else {
        const updated = services.map(s => s.id === editId ? {
          ...s, name: formName, privateSurcharge: parseFloat(privateSur) || 0, sharedDiscount: parseFloat(sharedDisc) || 0, airportSurcharge: parseFloat(airportSur) || 0, deliverySurcharge: parseFloat(deliverySur) || 0
        } : s);
        saveServices(updated);
        logDeveloperAction('SuperAdmin Dev', 'Update Service Pricing Template', `Updated service pricing template "${formName}".`, 'System');
      }
      addToast({ title: 'Success', message: 'Service pricing template saved.', type: 'success' });
    }

    setDialogOpen(false);
  };

  const handleDeleteTemplate = (type: typeof activeDialogTab, id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This will unassign it from any clients.`)) return;

    if (type === 'base') {
      const updated = templates.filter(t => t.id !== id);
      setTemplates(updated);
      savePricingTemplates(updated);
      const updatedAssigns = assignments.map(a => a.pricingId === id ? { ...a, pricingId: '' } : a);
      saveAssignments(updatedAssigns);
    } else if (type === 'commission') {
      const updated = commissions.filter(c => c.id !== id);
      saveCommissions(updated);
      const updatedAssigns = assignments.map(a => a.commissionId === id ? { ...a, commissionId: '' } : a);
      saveAssignments(updatedAssigns);
    } else if (type === 'vehicle') {
      const updated = vehicles.filter(v => v.id !== id);
      saveVehicles(updated);
      const updatedAssigns = assignments.map(a => a.vehicleId === id ? { ...a, vehicleId: '' } : a);
      saveAssignments(updatedAssigns);
    } else if (type === 'service') {
      const updated = services.filter(s => s.id !== id);
      saveServices(updated);
      const updatedAssigns = assignments.map(a => a.serviceId === id ? { ...a, serviceId: '' } : a);
      saveAssignments(updatedAssigns);
    }
    logDeveloperAction('SuperAdmin Dev', `Delete ${type} Template`, `Deleted template "${name}".`, 'System');
    addToast({ title: 'Deleted', message: 'Template removed successfully.', type: 'info' });
  };

  // ─── Assignments Handlers ───────────────────────────────────────────
  const updateClientAssignment = (tenantId: string, field: 'pricingId' | 'commissionId' | 'vehicleId' | 'serviceId', value: string) => {
    const existing = assignments.find(a => a.tenantId === tenantId);
    let updated: PricingAssignment[];
    if (existing) {
      updated = assignments.map(a => a.tenantId === tenantId ? { ...a, [field]: value } : a);
    } else {
      const newItem: PricingAssignment = {
        tenantId,
        pricingId: field === 'pricingId' ? value : '',
        commissionId: field === 'commissionId' ? value : '',
        vehicleId: field === 'vehicleId' ? value : '',
        serviceId: field === 'serviceId' ? value : '',
      };
      updated = [...assignments, newItem];
    }
    saveAssignments(updated);
    addToast({ title: 'Assigned', message: 'Client pricing configuration updated.', type: 'success' });
  };

  // ─── Modal Styles ──────────────────────────────────────────────────────────
  const DIALOG_STYLE = { background: '#070d1a', border: '1px solid rgba(255,255,255,0.1)' };
  const DIALOG_HEADER_STYLE = { borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: '12px', marginBottom: '16px' };

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.2em] mb-1.5">Global Setup</p>
          <h1 className="text-2xl font-black text-white tracking-tight">Global Tariff & Pricing Models</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Configure global base pricing models, split commission templates, set vehicle category multipliers, customize service surcharges, and assign them directly to operator subdomains.
          </p>
        </div>
        <button onClick={() => openCreateDialog(activeTab === 'assignments' ? 'base' : activeTab as any)}
          className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all"
          style={{ color: '#34d399', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}>
          <Plus className="h-3.5 w-3.5" /> New {activeTab === 'assignments' ? 'Pricing' : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Template
        </button>
      </div>

      {/* Tabs Menu */}
      <div className="flex rounded-xl overflow-hidden gap-0.5 p-1 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-white/[0.02] self-start">
        {[
          { key: 'assignments', label: 'Client Assignments', icon: Landmark },
          { key: 'base', label: 'Pricing Matrices', icon: Sliders },
          { key: 'commission', label: 'Commission Splits', icon: Percent },
          { key: 'vehicle', label: 'Vehicle Multipliers', icon: Car },
          { key: 'service', label: 'Service Surcharges', icon: Layers },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === tab.key
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}>
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Workspace Area */}
      <div className="grid gap-6">
        {activeTab === 'assignments' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#03060f]/60 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-white/[0.01]">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">Client Tenant Assignment Matrix</h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenants.map(t => {
                const map = assignments.find(a => a.tenantId === t.id) || { pricingId: '', commissionId: '', vehicleId: '', serviceId: '' };
                return (
                  <div key={t.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-slate-50/40 dark:hover:bg-white/[0.01] transition-colors">
                    <div className="space-y-1">
                      <p className="text-sm font-black text-white">{t.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">{t.subdomain}</p>
                      <span className="inline-flex text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{t.subscriptionPlan} Plan</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 flex-1 max-w-4xl">
                      {/* Pricing Select */}
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Base Tariff Matrix</label>
                        <select value={map.pricingId} onChange={e => updateClientAssignment(t.id, 'pricingId', e.target.value)}
                          className="w-full h-9 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                          <option value="">(None assigned)</option>
                          {templates.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (${p.baseFare.toFixed(2)})</option>
                          ))}
                        </select>
                      </div>

                      {/* Commission Select */}
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Commission Split</label>
                        <select value={map.commissionId} onChange={e => updateClientAssignment(t.id, 'commissionId', e.target.value)}
                          className="w-full h-9 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                          <option value="">(None assigned)</option>
                          {commissions.map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.platformRate}%)</option>
                          ))}
                        </select>
                      </div>

                      {/* Vehicle pricing Select */}
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Vehicle Modifiers</label>
                        <select value={map.vehicleId} onChange={e => updateClientAssignment(t.id, 'vehicleId', e.target.value)}
                          className="w-full h-9 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                          <option value="">(None assigned)</option>
                          {vehicles.map(v => (
                            <option key={v.id} value={v.id}>{v.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Service pricing Select */}
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Service Surcharges</label>
                        <select value={map.serviceId} onChange={e => updateClientAssignment(t.id, 'serviceId', e.target.value)}
                          className="w-full h-9 rounded-xl px-3 text-[11px] text-slate-300 outline-none bg-slate-900 border border-slate-800">
                          <option value="">(None assigned)</option>
                          {services.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tariff Matrices */}
        {activeTab === 'base' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map(tpl => (
              <div key={tpl.id} className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-white/[0.01] p-5 space-y-4 hover:shadow-lg transition-all flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{tpl.name}</h3>
                    <p className="text-[10px] font-mono text-slate-600 mt-0.5">{tpl.id}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditDialog('base', tpl)}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all">
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button onClick={() => handleDeleteTemplate('base', tpl.id, tpl.name)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Base Fare</span>
                    <p className="text-sm font-black text-white mt-0.5">${tpl.baseFare.toFixed(2)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Per Kilometer</span>
                    <p className="text-sm font-black text-white mt-0.5">${tpl.perKmRate.toFixed(2)}/km</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Per Minute</span>
                    <p className="text-sm font-black text-white mt-0.5">${tpl.perMinuteRate.toFixed(2)}/min</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Commission</span>
                    <p className="text-sm font-black text-emerald-400 mt-0.5">{tpl.platformCommissionRate}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Commission Splits */}
        {activeTab === 'commission' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {commissions.map(c => (
              <div key={c.id} className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-white/[0.01] p-5 space-y-4 hover:shadow-lg transition-all flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{c.name}</h3>
                    <p className="text-[10px] font-mono text-slate-600 mt-0.5">{c.id}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditDialog('commission', c)}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all">
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button onClick={() => handleDeleteTemplate('commission', c.id, c.name)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Platform Rate</span>
                    <p className="text-sm font-black text-white mt-0.5">{c.platformRate}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Fixed Booking Fee</span>
                    <p className="text-sm font-black text-white mt-0.5">${c.fixedFee.toFixed(2)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Driver Share</span>
                    <p className="text-sm font-black text-emerald-400 mt-0.5">{c.driverShare}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Regional Partner</span>
                    <p className="text-sm font-black text-white mt-0.5">{c.partnerShare}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Vehicle Multipliers */}
        {activeTab === 'vehicle' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {vehicles.map(v => (
              <div key={v.id} className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-white/[0.01] p-5 space-y-4 hover:shadow-lg transition-all flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{v.name}</h3>
                    <p className="text-[10px] font-mono text-slate-600 mt-0.5">{v.id}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditDialog('vehicle', v)}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all">
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button onClick={() => handleDeleteTemplate('vehicle', v.id, v.name)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">TukTuk Multiplier</span>
                    <p className="text-sm font-black text-white mt-0.5">x{v.tuktukMultiplier}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Sedan Multiplier</span>
                    <p className="text-sm font-black text-white mt-0.5">x{v.sedanMultiplier}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">SUV Multiplier</span>
                    <p className="text-sm font-black text-white mt-0.5">x{v.suvMultiplier}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Premium Alphard</span>
                    <p className="text-sm font-black text-emerald-400 mt-0.5">x{v.premiumMultiplier}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Service Surcharges */}
        {activeTab === 'service' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {services.map(s => (
              <div key={s.id} className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-white/[0.01] p-5 space-y-4 hover:shadow-lg transition-all flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{s.name}</h3>
                    <p className="text-[10px] font-mono text-slate-600 mt-0.5">{s.id}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditDialog('service', s)}
                      className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all">
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button onClick={() => handleDeleteTemplate('service', s.id, s.name)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition-all">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Private Ride</span>
                    <p className="text-sm font-black text-white mt-0.5">+${s.privateSurcharge.toFixed(2)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Shared Route discount</span>
                    <p className="text-sm font-black text-white mt-0.5">-{s.sharedDiscount}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Airport Surcharge</span>
                    <p className="text-sm font-black text-white mt-0.5">+${s.airportSurcharge.toFixed(2)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02]">
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Express Delivery</span>
                    <p className="text-sm font-black text-emerald-400 mt-0.5">+${s.deliverySurcharge.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Purpose Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl p-6" style={DIALOG_STYLE}>
          <DialogHeader style={DIALOG_HEADER_STYLE}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Sliders className="h-4 w-4 text-emerald-400" /> 
              {dialogMode === 'create' ? 'Create New' : 'Edit'} {activeDialogTab.charAt(0).toUpperCase() + activeDialogTab.slice(1)} Template
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className={LABEL_CLS}>Template Name</label>
              <input type="text" placeholder={`e.g. VIP ${activeDialogTab.toUpperCase()} Matrix`} value={formName} onChange={e => setFormName(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
            </div>

            {/* Base Tariff parameters */}
            {activeDialogTab === 'base' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={LABEL_CLS}>Base Fare ($)</label>
                    <input type="text" value={baseFare} onChange={e => setBaseFare(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Per Km ($)</label>
                    <input type="text" value={perKmRate} onChange={e => setPerKmRate(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Per Min ($)</label>
                    <input type="text" value={perMinuteRate} onChange={e => setPerMinuteRate(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLS}>Legacy Commission Rate (%)</label>
                  <input type="number" min={0} max={50} value={platformCommissionRate} onChange={e => setPlatformCommissionRate(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                </div>
              </div>
            )}

            {/* Commission Split parameters */}
            {activeDialogTab === 'commission' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLS}>Platform share (%)</label>
                    <input type="number" min={0} max={100} value={platformRate} onChange={e => setPlatformRate(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Fixed Booking Fee ($)</label>
                    <input type="text" value={fixedFee} onChange={e => setFixedFee(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Driver share (%)</label>
                    <input type="number" min={0} max={100} value={driverShare} onChange={e => setDriverShare(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Regional Partner share (%)</label>
                    <input type="number" min={0} max={100} value={partnerShare} onChange={e => setPartnerShare(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            )}

            {/* Vehicle Pricing parameters */}
            {activeDialogTab === 'vehicle' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLS}>TukTuk Multiplier (x)</label>
                    <input type="text" value={tuktukMult} onChange={e => setTuktukMult(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Sedan Multiplier (x)</label>
                    <input type="text" value={sedanMult} onChange={e => setSedanMult(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>SUV Multiplier (x)</label>
                    <input type="text" value={suvMult} onChange={e => setSuvMult(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Premium Alphard Multiplier (x)</label>
                    <input type="text" value={premiumMult} onChange={e => setPremiumMult(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            )}

            {/* Service Pricing parameters */}
            {activeDialogTab === 'service' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={LABEL_CLS}>Private Ride Surcharge ($)</label>
                    <input type="text" value={privateSur} onChange={e => setPrivateSur(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Shared Route Discount (%)</label>
                    <input type="number" min={0} max={90} value={sharedDisc} onChange={e => setSharedDisc(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Airport Surcharge ($)</label>
                    <input type="text" value={airportSur} onChange={e => setAirportSur(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Express Delivery Surcharge ($)</label>
                    <input type="text" value={deliverySur} onChange={e => setDeliverySur(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setDialogOpen(false)} className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-300 transition-all"
                style={{ border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white transition-all bg-emerald-500 hover:bg-emerald-600">
                {dialogMode === 'create' ? 'Create' : 'Save Changes'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
