'use client';

import { useState, useEffect } from 'react';
import {
  Car, Plus, Pencil, Trash2, Save, X, Check,
  Tag, Calendar, Settings2, ToggleLeft, ToggleRight, Search,
  AlertTriangle, Sparkles, Info, RefreshCw, Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { useUIStore } from '@/store/ui';
import { api } from '@/lib/axios';
import {
  getGlobalVehicleBrands, saveGlobalVehicleBrands, GlobalVehicleBrand,
  getGlobalVehicleModels, saveGlobalVehicleModels, GlobalVehicleModel,
  getGlobalAgePolicies, saveGlobalAgePolicies, GlobalAgePolicy,
  getGlobalServices, GlobalService,
} from '../terminals/mock-db';

// ─── Category Config ──────────────────────────────────────────────────────────
const CATEGORIES: GlobalVehicleModel['category'][] = ['VIP Van', 'Standard Van', 'SUV', 'Sedan', 'TukTuk'];

const CATEGORY_COLORS: Record<GlobalVehicleModel['category'], string> = {
  'VIP Van':      'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border-purple-200 dark:border-purple-500/30',
  'Standard Van': 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border-blue-200 dark:border-blue-500/30',
  'SUV':          'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30',
  'Sedan':        'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
  'TukTuk':       'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
};

// ─── ServiceToggle component ──────────────────────────────────────────────────
function ServiceToggle({
  service,
  enabled,
  onToggle,
}: {
  service: GlobalService;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        'flex items-center justify-between gap-3 w-full rounded-xl px-4 py-3 border transition-all duration-200 text-left group',
        enabled
          ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-800/60'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={cn(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg',
          enabled ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'
        )}>
          <Car className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className={cn('text-sm font-semibold truncate', enabled ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-300')}>
            {service.name}
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{service.operationalMode}</p>
        </div>
      </div>
      <div className={cn('flex-shrink-0 transition-colors duration-200', enabled ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600')}>
        {enabled ? <ToggleRight className="h-6 w-6" /> : <ToggleLeft className="h-6 w-6" />}
      </div>
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function VehicleCatalogPage() {
  const addToast = useUIStore((s) => s.addToast);

  const [brands, setBrands] = useState<GlobalVehicleBrand[]>([]);
  const [models, setModels] = useState<GlobalVehicleModel[]>([]);
  const [policies, setPolicies] = useState<GlobalAgePolicy[]>([]);
  const [services, setServices] = useState<GlobalService[]>([]);

  type Tab = 'brands' | 'models' | 'policies';
  const [tab, setTab] = useState<Tab>('models');
  const [searchBrand, setSearchBrand] = useState('');
  const [searchModel, setSearchModel] = useState('');

  // Brand form
  const [showBrandForm, setShowBrandForm] = useState(false);
  const [editBrand, setEditBrand] = useState<GlobalVehicleBrand | null>(null);
  const [brandName, setBrandName] = useState('');

  // Model form
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [showModelForm, setShowModelForm] = useState(false);
  const [editModel, setEditModel] = useState<GlobalVehicleModel | null>(null);
  const [modelForm, setModelForm] = useState<{
    name: string; brandId: string;
    category: GlobalVehicleModel['category'];
    seatsTotal: string; disabledServices: string[];
  }>({ name: '', brandId: '', category: 'SUV', seatsTotal: '4', disabledServices: [] });

  // Policy form
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [policyModelId, setPolicyModelId] = useState('');
  const [policyMinYear, setPolicyMinYear] = useState('2015');
  const [editPolicyModelId, setEditPolicyModelId] = useState<string | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const res = await api.get('/api/admin/fleet/vehicles').catch(() => null);
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        // extract unique brands and models from API vehicles if returned
      }
    } catch (e) {
      // fallback
    }
    setBrands(getGlobalVehicleBrands());
    setModels(getGlobalVehicleModels());
    setPolicies(getGlobalAgePolicies());
    setServices(getGlobalServices());
  };

  const selectedModel = models.find((m) => m.id === selectedModelId) ?? null;
  const getBrandName = (id: string) => brands.find((b) => b.id === id)?.name ?? 'Unknown';

  // ── Brand CRUD ──────────────────────────────────────────────────────────────
  const openAddBrand = () => { setEditBrand(null); setBrandName(''); setShowBrandForm(true); };
  const openEditBrand = (b: GlobalVehicleBrand) => { setEditBrand(b); setBrandName(b.name); setShowBrandForm(true); };

  const saveBrand = () => {
    if (!brandName.trim()) return;
    const updated = editBrand
      ? brands.map((b) => b.id === editBrand.id ? { ...b, name: brandName.trim() } : b)
      : [...brands, { id: `b-${Date.now()}`, name: brandName.trim() }];
    saveGlobalVehicleBrands(updated);
    setBrands(updated);
    setShowBrandForm(false);
    addToast({ title: editBrand ? 'Brand Updated' : 'Brand Added', message: `"${brandName.trim()}" saved.`, type: 'success' });
  };

  const deleteBrand = (b: GlobalVehicleBrand) => {
    if (models.some((m) => m.brandId === b.id)) {
      addToast({ title: 'Cannot Delete', message: `"${b.name}" has active models. Remove them first.`, type: 'error' });
      return;
    }
    const updated = brands.filter((x) => x.id !== b.id);
    saveGlobalVehicleBrands(updated);
    setBrands(updated);
    addToast({ title: 'Brand Removed', message: `"${b.name}" deleted.`, type: 'warning' });
  };

  // ── Model CRUD ──────────────────────────────────────────────────────────────
  const openAddModel = () => {
    setEditModel(null);
    setModelForm({ name: '', brandId: brands[0]?.id ?? '', category: 'SUV', seatsTotal: '4', disabledServices: [] });
    setShowModelForm(true);
  };

  const openEditModel = (m: GlobalVehicleModel) => {
    setEditModel(m);
    setModelForm({ name: m.name, brandId: m.brandId, category: m.category, seatsTotal: String(m.seatsTotal), disabledServices: m.disabledServices ?? [] });
    setShowModelForm(true);
  };

  const saveModel = () => {
    if (!modelForm.name.trim() || !modelForm.brandId) return;
    const data: GlobalVehicleModel = {
      id: editModel?.id ?? `m-${Date.now()}`,
      brandId: modelForm.brandId,
      name: modelForm.name.trim(),
      category: modelForm.category,
      seatsTotal: Math.max(1, parseInt(modelForm.seatsTotal) || 4),
      disabledServices: modelForm.disabledServices,
    };
    const updated = editModel ? models.map((m) => m.id === editModel.id ? data : m) : [...models, data];
    saveGlobalVehicleModels(updated);
    setModels(updated);
    setShowModelForm(false);
    setSelectedModelId(data.id);
    addToast({ title: editModel ? 'Model Updated' : 'Model Added', message: `${data.name} saved.`, type: 'success' });
  };

  const deleteModel = (m: GlobalVehicleModel) => {
    const updatedModels = models.filter((x) => x.id !== m.id);
    saveGlobalVehicleModels(updatedModels);
    setModels(updatedModels);
    const updatedPolicies = policies.filter((p) => p.modelId !== m.id);
    saveGlobalAgePolicies(updatedPolicies);
    setPolicies(updatedPolicies);
    if (selectedModelId === m.id) setSelectedModelId(null);
    addToast({ title: 'Model Removed', message: `${m.name} deleted.`, type: 'warning' });
  };

  const toggleServiceOnModel = (model: GlobalVehicleModel, srvId: string) => {
    const disabled = model.disabledServices ?? [];
    const newDisabled = disabled.includes(srvId) ? disabled.filter((id) => id !== srvId) : [...disabled, srvId];
    const updated = models.map((m) => m.id === model.id ? { ...m, disabledServices: newDisabled } : m);
    saveGlobalVehicleModels(updated);
    setModels(updated);
    const srv = services.find((s) => s.id === srvId);
    const isNowEnabled = !newDisabled.includes(srvId);
    addToast({ title: isNowEnabled ? 'Service Enabled' : 'Service Disabled', message: `${model.name}: ${srv?.name ?? srvId} ${isNowEnabled ? 'enabled' : 'disabled'}.`, type: isNowEnabled ? 'success' : 'warning' });
  };

  // ── Age Policies ───────────────────────────────────────────────────────────
  const savePolicy = () => {
    if (!policyModelId) return;
    const minYear = parseInt(policyMinYear);
    if (isNaN(minYear) || minYear < 1990 || minYear > new Date().getFullYear()) return;
    const exists = policies.find((p) => p.modelId === policyModelId);
    const updated = exists
      ? policies.map((p) => p.modelId === policyModelId ? { modelId: policyModelId, minimumYear: minYear } : p)
      : [...policies, { modelId: policyModelId, minimumYear: minYear }];
    saveGlobalAgePolicies(updated);
    setPolicies(updated);
    setShowPolicyForm(false);
    setEditPolicyModelId(null);
    addToast({ title: 'Policy Saved', message: `Min year ${minYear} set.`, type: 'success' });
  };

  const deletePolicy = (modelId: string) => {
    const updated = policies.filter((p) => p.modelId !== modelId);
    saveGlobalAgePolicies(updated);
    setPolicies(updated);
    addToast({ title: 'Policy Removed', message: 'Age requirement cleared.', type: 'warning' });
  };

  const openEditPolicy = (p: GlobalAgePolicy) => {
    setEditPolicyModelId(p.modelId);
    setPolicyModelId(p.modelId);
    setPolicyMinYear(String(p.minimumYear));
    setShowPolicyForm(true);
  };

  // ── Filter ─────────────────────────────────────────────────────────────────
  const filteredBrands = brands.filter((b) => b.name.toLowerCase().includes(searchBrand.toLowerCase()));
  const filteredModels = models.filter((m) => {
    const brand = brands.find((b) => b.id === m.brandId);
    return (
      m.name.toLowerCase().includes(searchModel.toLowerCase()) ||
      brand?.name.toLowerCase().includes(searchModel.toLowerCase()) ||
      m.category.toLowerCase().includes(searchModel.toLowerCase())
    );
  });

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'models', label: 'Vehicle Models', icon: <Car className="h-4 w-4" />, count: models.length },
    { id: 'brands', label: 'Brands', icon: <Tag className="h-4 w-4" />, count: brands.length },
    { id: 'policies', label: 'Age Policies', icon: <Calendar className="h-4 w-4" />, count: policies.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
              <Car className="h-5 w-5" />
            </div>
            Global Vehicle Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage brands, models, service assignments, and age requirements
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addToast({ title: 'Data Synced', message: 'Vehicle catalog refreshed.', type: 'info' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => addToast({ title: 'Export Started', message: 'Generating vehicle catalog CSV...', type: 'success' })}
            className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          {tab === 'brands' && (
            <button onClick={openAddBrand} className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]">
              <Plus className="h-4 w-4" /> Add Brand
            </button>
          )}
          {tab === 'models' && (
            <button onClick={openAddModel} className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]">
              <Plus className="h-4 w-4" /> Add Model
            </button>
          )}
          {tab === 'policies' && (
            <button
              onClick={() => { setEditPolicyModelId(null); setPolicyModelId(''); setPolicyMinYear('2015'); setShowPolicyForm(true); }}
              className="inline-flex items-center justify-center bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold transition-all rounded-xl px-3.5 gap-1.5 text-xs h-9 shadow-[0_4px_12px_rgba(118,224,38,0.3)]"
            >
              <Plus className="h-4 w-4" /> Add Policy
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Brands', value: brands.length, icon: Tag, gradient: 'purple' as const },
          { label: 'Vehicle Models', value: models.length, icon: Car, gradient: 'blue' as const },
          { label: 'Age Policies', value: policies.length, icon: Calendar, gradient: 'green' as const },
          { label: 'Global Services', value: services.length, icon: Settings2, gradient: 'orange' as const },
        ].map((s) => <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} gradient={s.gradient} />)}
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1 rounded-2xl bg-slate-100 dark:bg-slate-800/60 p-1.5 w-full overflow-x-auto scrollbar-none">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 whitespace-nowrap flex-1 justify-center',
              tab === t.id ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            )}
          >
            {t.icon}
            {t.label}
            <span className={cn('ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-black',
              tab === t.id ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
            )}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* ─── BRANDS TAB ────────────────────────────────────────────────────── */}
      {tab === 'brands' && (
        <div className="space-y-4">
          {showBrandForm && (
            <Card className="border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/5">
              <CardContent className="pt-5">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col gap-1 flex-1">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Brand Name</label>
                    <input
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveBrand()}
                      placeholder="e.g. Toyota, Tesla, Hyundai…"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-2 pt-5">
                    <button onClick={saveBrand} className="inline-flex items-center justify-center gap-2 bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 font-bold rounded-xl px-4 py-2 text-xs shadow-sm">
                      <Save className="h-4 w-4" /> {editBrand ? 'Update' : 'Save'}
                    </button>
                    <Button variant="outline" onClick={() => setShowBrandForm(false)} className="rounded-xl"><X className="h-4 w-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={searchBrand} onChange={(e) => setSearchBrand(e.target.value)} placeholder="Search brands…" className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900/50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredBrands.map((b) => {
              const modelCount = models.filter((m) => m.brandId === b.id).length;
              return (
                <div key={b.id} className="group relative flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900/50 p-4 hover:border-blue-300 dark:hover:border-blue-500/30 hover:shadow-md transition-all duration-200">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-lg font-black shadow-md shadow-blue-500/20">
                    {b.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{b.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{modelCount} {modelCount === 1 ? 'model' : 'models'}</p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon-xs" onClick={() => openEditBrand(b)} className="h-8 w-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg"><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon-xs" onClick={() => deleteBrand(b)} className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              );
            })}
            {filteredBrands.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-16 text-center text-slate-400">
                <Tag className="h-10 w-10 mb-3 opacity-30" />
                <p className="font-semibold">No brands found</p>
                <p className="text-sm mt-1">Add a brand to get started</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODELS TAB ────────────────────────────────────────────────────── */}
      {tab === 'models' && (
        <div className="flex gap-5 flex-col lg:flex-row">
          {/* Left: Model List */}
          <div className="lg:w-[420px] flex-shrink-0 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input value={searchModel} onChange={(e) => setSearchModel(e.target.value)} placeholder="Search models, brands, categories…" className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900/50 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30" />
            </div>

            {showModelForm && (
              <Card className="border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-500/5">
                <CardHeader className="pb-3 pt-4 px-4">
                  <CardTitle className="text-sm font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />{editModel ? `Edit: ${editModel.name}` : 'Add New Model'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Brand</label>
                      <select value={modelForm.brandId} onChange={(e) => setModelForm({ ...modelForm, brandId: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                        {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Model Name</label>
                      <input value={modelForm.name} onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })} placeholder="e.g. Model Y" className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Category</label>
                      <select value={modelForm.category} onChange={(e) => setModelForm({ ...modelForm, category: e.target.value as GlobalVehicleModel['category'] })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50">
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Seats</label>
                      <input type="number" value={modelForm.seatsTotal} min={1} max={50} onChange={(e) => setModelForm({ ...modelForm, seatsTotal: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 block">Service Availability</label>
                    <div className="space-y-2">
                      {services.map((srv) => (
                        <ServiceToggle key={srv.id} service={srv} enabled={!(modelForm.disabledServices ?? []).includes(srv.id)}
                          onToggle={() => {
                            const current = modelForm.disabledServices ?? [];
                            const next = current.includes(srv.id) ? current.filter((id) => id !== srv.id) : [...current, srv.id];
                            setModelForm({ ...modelForm, disabledServices: next });
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button onClick={saveModel} className="inline-flex items-center justify-center flex-1 gap-2 bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 rounded-xl font-bold px-4 py-2 text-xs shadow-sm">
                      <Save className="h-4 w-4" /> {editModel ? 'Update' : 'Add Model'}
                    </button>
                    <Button variant="outline" onClick={() => setShowModelForm(false)} className="rounded-xl"><X className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2 max-h-[600px] overflow-y-auto scrollbar-none pr-1">
              {filteredModels.map((m) => {
                const isSelected = selectedModelId === m.id;
                const policy = policies.find((p) => p.modelId === m.id);
                const enabledCount = services.filter((s) => !(m.disabledServices ?? []).includes(s.id)).length;
                return (
                  <button key={m.id} type="button" onClick={() => setSelectedModelId(isSelected ? null : m.id)}
                    className={cn('w-full text-left flex items-start gap-3 rounded-2xl border p-3.5 transition-all duration-200 group',
                      isSelected ? 'border-indigo-400 dark:border-indigo-500/60 bg-indigo-50 dark:bg-indigo-500/10 shadow-md' : 'border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-indigo-500/30 hover:shadow-sm'
                    )}>
                    <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white font-black text-sm shadow-md transition-all',
                      isSelected ? 'bg-gradient-to-br from-indigo-500 to-blue-600 shadow-indigo-500/30' : 'bg-gradient-to-br from-slate-400 to-slate-500 group-hover:from-indigo-400 group-hover:to-blue-500'
                    )}>
                      {m.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{getBrandName(m.brandId)} {m.name}</span>
                        <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', CATEGORY_COLORS[m.category])}>{m.category}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-slate-400">{m.seatsTotal} seats</span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className={cn('text-xs font-semibold',
                          enabledCount === services.length ? 'text-emerald-500' : enabledCount === 0 ? 'text-rose-500' : 'text-amber-500'
                        )}>{enabledCount}/{services.length} services</span>
                        {policy && <><span className="text-xs text-slate-400">·</span><span className="text-xs text-indigo-500 font-semibold">Min {policy.minimumYear}</span></>}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon-xs" onClick={() => openEditModel(m)} className="h-7 w-7 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg"><Pencil className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => deleteModel(m)} className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg"><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </button>
                );
              })}
              {filteredModels.length === 0 && (
                <div className="flex flex-col items-center py-16 text-center text-slate-400">
                  <Car className="h-10 w-10 mb-3 opacity-30" />
                  <p className="font-semibold">No models found</p>
                  <p className="text-sm mt-1">Add a model to get started</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Service Assignment Panel */}
          <div className="flex-1 min-w-0">
            {selectedModel ? (
              <Card className="border-slate-200 dark:border-slate-700/50 sticky top-20">
                <CardHeader className="border-b border-slate-100 dark:border-slate-700/50 pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xl font-black shadow-lg shadow-indigo-500/25">
                        {selectedModel.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{getBrandName(selectedModel.brandId)} {selectedModel.name}</h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border', CATEGORY_COLORS[selectedModel.category])}>{selectedModel.category}</span>
                          <span className="text-xs text-slate-400">{selectedModel.seatsTotal} seats</span>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-xs" onClick={() => setSelectedModelId(null)} className="h-8 w-8 text-slate-400 hover:text-slate-700 rounded-xl"><X className="h-4 w-4" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-5 space-y-5">
                  {/* Service Toggles */}
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                      <Settings2 className="h-3.5 w-3.5" /> Enable For Services
                    </h4>
                    <div className="space-y-2.5">
                      {services.map((srv) => (
                        <ServiceToggle key={srv.id} service={srv} enabled={!(selectedModel.disabledServices ?? []).includes(srv.id)} onToggle={() => toggleServiceOnModel(selectedModel, srv.id)} />
                      ))}
                      {services.length === 0 && (
                        <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700/50 p-4 text-slate-400">
                          <AlertTriangle className="h-4 w-4" /><p className="text-sm">No global services configured yet.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="rounded-xl border border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/40 p-4">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Assignment Summary</p>
                    <div className="flex flex-wrap gap-2">
                      {services.map((srv) => {
                        const enabled = !(selectedModel.disabledServices ?? []).includes(srv.id);
                        return (
                          <span key={srv.id} className={cn('flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border',
                            enabled ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700/50 line-through'
                          )}>
                            {enabled ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}{srv.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Age Policy quick-view */}
                  {(() => {
                    const policy = policies.find((p) => p.modelId === selectedModel.id);
                    return (
                      <div className="rounded-xl border border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/40 p-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Age Policy</p>
                          <Button variant="ghost" size="icon-xs" className="h-7 w-7 text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg"
                            onClick={() => { setEditPolicyModelId(policy?.modelId ?? null); setPolicyModelId(selectedModel.id); setPolicyMinYear(String(policy?.minimumYear ?? 2015)); setShowPolicyForm(true); setTab('policies'); }}>
                            <Pencil className="h-3 w-3" />
                          </Button>
                        </div>
                        {policy
                          ? <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Minimum year: <span className="text-indigo-600 dark:text-indigo-400 font-black">{policy.minimumYear}</span></p>
                          : <p className="text-sm text-slate-400 italic">No age requirement set</p>
                        }
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700/50 text-slate-400">
                <Car className="h-12 w-12 mb-3 opacity-20" />
                <p className="font-semibold text-lg">Select a vehicle model</p>
                <p className="text-sm mt-1">Click any model on the left to manage its service assignments</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── AGE POLICIES TAB ──────────────────────────────────────────────── */}
      {tab === 'policies' && (
        <div className="space-y-4">
          {showPolicyForm && (
            <Card className="border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/5">
              <CardContent className="pt-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 block">Vehicle Model</label>
                    <select value={policyModelId} onChange={(e) => setPolicyModelId(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50">
                      <option value="">Select model…</option>
                      {models.map((m) => <option key={m.id} value={m.id}>{getBrandName(m.brandId)} {m.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5 block">Minimum Year</label>
                    <input type="number" value={policyMinYear} min={1990} max={new Date().getFullYear()} onChange={(e) => setPolicyMinYear(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700/50 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={savePolicy} className="inline-flex items-center justify-center flex-1 gap-2 bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 rounded-xl font-bold px-4 py-2 text-xs shadow-sm"><Save className="h-4 w-4" /> Save</button>
                    <Button variant="outline" onClick={() => { setShowPolicyForm(false); setEditPolicyModelId(null); }} className="rounded-xl"><X className="h-4 w-4" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 px-4 py-3">
            <Info className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700 dark:text-blue-300">
              Age policies define the minimum manufacture year required for a vehicle model to qualify for fleet registration. This is enforced during driver vehicle onboarding.
            </p>
          </div>

          <Card className="border-slate-200 dark:border-slate-700/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30">
                    {['Vehicle Model', 'Category', 'Min. Year', 'Age Limit', 'Actions'].map((h, i) => (
                      <th key={h} className={cn('px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-500', i === 4 ? 'text-right' : 'text-left')}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {policies.map((p, i) => {
                    const m = models.find((x) => x.id === p.modelId);
                    const ageLimit = new Date().getFullYear() - p.minimumYear;
                    return (
                      <tr key={p.modelId} className={cn('border-b border-slate-50 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors', i % 2 !== 0 && 'bg-slate-50/30 dark:bg-slate-800/20')}>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xs font-black shadow-sm">{m?.name.charAt(0) ?? '?'}</div>
                            <span className="font-semibold text-sm text-slate-900 dark:text-white">{m ? `${getBrandName(m.brandId)} ${m.name}` : p.modelId}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {m && <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border', CATEGORY_COLORS[m.category])}>{m.category}</span>}
                        </td>
                        <td className="px-5 py-3.5"><span className="font-black text-indigo-600 dark:text-indigo-400 text-sm">{p.minimumYear}</span></td>
                        <td className="px-5 py-3.5">
                          <span className={cn('text-xs font-bold', ageLimit <= 5 ? 'text-emerald-500' : ageLimit <= 10 ? 'text-amber-500' : 'text-rose-500')}>Max {ageLimit} yrs old</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon-xs" onClick={() => openEditPolicy(p)} className="h-8 w-8 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg"><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon-xs" onClick={() => deletePolicy(p.modelId)} className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {policies.length === 0 && (
                    <tr><td colSpan={5} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center text-slate-400">
                        <Calendar className="h-10 w-10 mb-3 opacity-30" />
                        <p className="font-semibold">No age policies configured</p>
                        <p className="text-sm mt-1">Add a policy to set minimum year requirements</p>
                      </div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

