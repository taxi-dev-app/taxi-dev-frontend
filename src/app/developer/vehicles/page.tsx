'use client';

import { useState, useEffect } from 'react';
import { 
  Car, ShieldAlert, Plus, Grid, List, Tag, Settings, Save, 
  Trash2, PlusCircle, CheckCircle2, AlertCircle, Sparkles, Edit2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getGlobalVehicleBrands, saveGlobalVehicleBrands, GlobalVehicleBrand,
  getGlobalVehicleModels, saveGlobalVehicleModels, GlobalVehicleModel,
  getGlobalAgePolicies, saveGlobalAgePolicies, GlobalAgePolicy,
  getSeatMapTemplates, saveSeatMapTemplates, SeatMapTemplate,
  getGlobalServices, GlobalService,
  logDeveloperAction
} from '../../admin/terminals/mock-db';
import { api } from '@/lib/axios';


interface GridCell {
  row: number;
  col: number;
  type: 'Standard' | 'VIP' | 'Gap';
  seatNumber: number;
}

export default function DeveloperVehiclesPage() {
  const addToast = useUIStore((state) => state.addToast);

  // Lists
  const [brands, setBrands] = useState<GlobalVehicleBrand[]>([]);
  const [models, setModels] = useState<GlobalVehicleModel[]>([]);
  const [policies, setPolicies] = useState<GlobalAgePolicy[]>([]);
  const [seatTemplates, setSeatTemplates] = useState<SeatMapTemplate[]>([]);

  // Sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'fleet' | 'policies' | 'seats'>('fleet');

  // Add Brand/Model States
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [brandName, setBrandName] = useState('');

  const [showAddModel, setShowAddModel] = useState(false);
  const [modelName, setModelName] = useState('');
  const [modelBrandId, setModelBrandId] = useState('');
  const [modelCategory, setModelCategory] = useState<GlobalVehicleModel['category']>('VIP Van');
  const [modelSeats, setModelSeats] = useState('7');

  // Add/Edit Policy State
  const [showAddPolicy, setShowAddPolicy] = useState(false);
  const [policyModelId, setPolicyModelId] = useState('');
  const [policyMinYear, setPolicyMinYear] = useState('2010');
  const [isEditingPolicy, setIsEditingPolicy] = useState(false);

  // Edit Model States
  const [showEditModel, setShowEditModel] = useState(false);
  const [editModelId, setEditModelId] = useState('');
  const [editModelName, setEditModelName] = useState('');
  const [editModelBrandId, setEditModelBrandId] = useState('');
  const [editModelCategory, setEditModelCategory] = useState<GlobalVehicleModel['category']>('VIP Van');
  const [editModelSeats, setEditModelSeats] = useState('7');
  const [editModelDisabledServices, setEditModelDisabledServices] = useState<string[]>([]);
  const [globalServices, setGlobalServices] = useState<GlobalService[]>([]);

  // Custom Seat Builder States
  const [tplName, setTplName] = useState('');
  const [tplRows, setTplRows] = useState(4);
  const [tplCols, setTplCols] = useState(3);
  const [gridCells, setGridCells] = useState<GridCell[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    // 1. Fetch live vehicle data from API
    try {
      const [vtypesRes, vehiclesRes] = await Promise.all([
        api.get('/api/fleet/vehicle-types').catch(() => null),
        api.get('/api/admin/fleet/vehicles').catch(() => null)
      ]);

      if (vtypesRes?.data) {
        const list = Array.isArray(vtypesRes.data) ? vtypesRes.data : [];
        const mappedModels: GlobalVehicleModel[] = list.map((t: any) => ({
          id: t.id,
          brandId: 'b-toyota', // Toyota fallback
          name: t.name || 'Prius',
          category: t.name === 'tuktuk_bajaj' ? 'TukTuk' : 'Sedan',
          seatsTotal: t.capacity || 4
        }));
        setModels(mappedModels);
      } else {
        setModels(getGlobalVehicleModels());
      }
    } catch (err) {
      console.warn('[Vehicles API] Connection issue:', err);
      setModels(getGlobalVehicleModels());
    }

    // 2. Fetch remaining local configurations
    setBrands(getGlobalVehicleBrands());
    setPolicies(getGlobalAgePolicies());
    setSeatTemplates(getSeatMapTemplates());
    setGlobalServices(getGlobalServices());
  };

  useEffect(() => {
    // Generate initial grid cells whenever rows/cols dimensions edit
    const list: GridCell[] = [];
    let seatNum = 1;
    for (let r = 1; r <= tplRows; r++) {
      for (let c = 1; c <= tplCols; c++) {
        // Default layout: column 2 row 1 is corridor, row 1 col 3 is driver
        const isCorridor = c === 2;
        const isDriverSeat = r === 1 && c === 3;
        
        const type = (isCorridor || isDriverSeat) ? 'Gap' as const : 'Standard' as const;
        list.push({
          row: r,
          col: c,
          type,
          seatNumber: type === 'Gap' ? 0 : seatNum++
        });
      }
    }
    setGridCells(list);
  }, [tplRows, tplCols]);

  const handleCellClick = (row: number, col: number) => {
    // Toggle cell type cycling: Standard ➔ VIP ➔ Gap ➔ Standard
    const updated = [...gridCells];
    const cellIdx = updated.findIndex(c => c.row === row && c.col === col);
    if (cellIdx === -1) return;

    const currentType = updated[cellIdx].type;
    let nextType: GridCell['type'] = 'Standard';
    if (currentType === 'Standard') nextType = 'VIP';
    else if (currentType === 'VIP') nextType = 'Gap';

    updated[cellIdx].type = nextType;

    // Re-index seat numbers
    let seatNum = 1;
    for (let r = 1; r <= tplRows; r++) {
      for (let c = 1; c <= tplCols; c++) {
        const idx = updated.findIndex(cell => cell.row === r && cell.col === c);
        if (idx !== -1) {
          if (updated[idx].type === 'Gap') {
            updated[idx].seatNumber = 0;
          } else {
            updated[idx].seatNumber = seatNum++;
          }
        }
      }
    }
    setGridCells(updated);
  };

  const handleSaveSeatTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName) {
      addToast({ title: 'Validation Error', message: 'Name your custom template.', type: 'warning' });
      return;
    }

    const newTemplate: SeatMapTemplate = {
      id: `tpl-${Math.floor(100 + Math.random() * 900)}`,
      name: tplName,
      rows: tplRows,
      cols: tplCols,
      seatLayout: gridCells.map(c => ({
        seatNumber: c.seatNumber,
        row: c.row,
        col: c.col,
        type: c.type
      }))
    };

    const updated = [...seatTemplates, newTemplate];
    setSeatTemplates(updated);
    saveSeatMapTemplates(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Create Seating Template',
      `Created custom seating map layout "${tplName}" (${tplRows}x${tplCols} grid).`,
      'Vehicles'
    );

    setTplName('');
    addToast({ title: 'Template Saved', message: `Predefined layout "${tplName}" is active.`, type: 'success' });
  };

  const handleAddBrandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName) return;

    const newBrand: GlobalVehicleBrand = {
      id: `b-${Math.floor(10 + Math.random() * 90)}`,
      name: brandName
    };

    const updated = [...brands, newBrand];
    setBrands(updated);
    saveGlobalVehicleBrands(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Create Fleet Brand',
      `Added vehicle manufacturer brand "${brandName}".`,
      'Vehicles'
    );

    setShowAddBrand(false);
    setBrandName('');
    addToast({ title: 'Manufacturer Added', message: `Brand ${brandName} created.`, type: 'success' });
  };

  const handleAddModelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelName || !modelBrandId) return;

    const newModel: GlobalVehicleModel = {
      id: `m-${Math.floor(100 + Math.random() * 900)}`,
      brandId: modelBrandId,
      name: modelName,
      category: modelCategory,
      seatsTotal: parseInt(modelSeats) || 7
    };

    const updated = [...models, newModel];
    setModels(updated);
    saveGlobalVehicleModels(updated);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Create Fleet Model',
      `Registered model template "${modelName}" under brand ID ${modelBrandId}.`,
      'Vehicles'
    );

    setShowAddModel(false);
    setModelName('');
    addToast({ title: 'Model Template Added', message: `Model ${modelName} registered.`, type: 'success' });
  };

  const handleEditModelClick = (model: GlobalVehicleModel) => {
    setEditModelId(model.id);
    setEditModelName(model.name);
    setEditModelBrandId(model.brandId);
    setEditModelCategory(model.category);
    setEditModelSeats(model.seatsTotal.toString());
    setEditModelDisabledServices(model.disabledServices || []);
    setShowEditModel(true);
  };

  const handleEditModelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModelName || !editModelBrandId) return;

    const currentModels = getGlobalVehicleModels();
    const idx = currentModels.findIndex(m => m.id === editModelId);
    if (idx === -1) return;

    const updatedModel: GlobalVehicleModel = {
      id: editModelId,
      brandId: editModelBrandId,
      name: editModelName,
      category: editModelCategory,
      seatsTotal: parseInt(editModelSeats) || 7,
      disabledServices: editModelDisabledServices
    };

    currentModels[idx] = updatedModel;
    saveGlobalVehicleModels(currentModels);
    setModels(currentModels);

    logDeveloperAction(
      'SuperAdmin Dev',
      'Update Fleet Model',
      `Updated vehicle model "${editModelName}" (ID: ${editModelId}, Category: ${editModelCategory}, Seats: ${editModelSeats}, Exclusions: ${editModelDisabledServices.join(', ') || 'None'}).`,
      'Vehicles'
    );

    setShowEditModel(false);
    addToast({ title: 'Model Updated', message: `Model ${editModelName} settings saved.`, type: 'success' });
  };

  const handleAddPolicySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyModelId) return;

    const currentPolicies = getGlobalAgePolicies();
    const idx = currentPolicies.findIndex(p => p.modelId === policyModelId);

    const newPolicy: GlobalAgePolicy = {
      modelId: policyModelId,
      minimumYear: parseInt(policyMinYear) || 2010
    };

    if (idx !== -1) {
      currentPolicies[idx] = newPolicy;
    } else {
      currentPolicies.push(newPolicy);
    }

    saveGlobalAgePolicies(currentPolicies);
    setPolicies(currentPolicies);

    const modelObj = models.find(m => m.id === policyModelId);

    logDeveloperAction(
      'SuperAdmin Dev',
      isEditingPolicy ? 'Update Age Policy' : 'Configure Age Policy',
      `Set minimum manufacturing age limit for model ${modelObj?.name || policyModelId} to Year >= ${policyMinYear}.`,
      'Vehicles'
    );

    setShowAddPolicy(false);
    addToast({ 
      title: isEditingPolicy ? 'Age Limit Updated' : 'Age Limit Registered', 
      message: isEditingPolicy ? 'Age validation policy updated.' : 'Age policy configuration updated.', 
      type: 'success' 
    });
  };

  const deletePolicy = (modelId: string) => {
    if (confirm('Are you sure you want to delete this age validation policy?')) {
      const currentPolicies = getGlobalAgePolicies();
      const updated = currentPolicies.filter(p => p.modelId !== modelId);
      setPolicies(updated);
      saveGlobalAgePolicies(updated);
      
      const modelObj = models.find(m => m.id === modelId);
      logDeveloperAction(
        'SuperAdmin Dev',
        'Delete Age Policy',
        `Deleted minimum manufacturing age policy for model ${modelObj?.name || modelId}.`,
        'Vehicles'
      );
      
      addToast({ title: 'Policy Removed', message: 'Age validation policy deleted.', type: 'success' });
    }
  };

  const deleteTemplate = (id: string) => {
    if (confirm('Are you sure you want to delete this seat template?')) {
      const updated = seatTemplates.filter(t => t.id !== id);
      setSeatTemplates(updated);
      saveSeatMapTemplates(updated);
      addToast({ title: 'Template Removed', message: 'Seat template removed.', type: 'success' });
    }
  };

  const totalSeatsCount = gridCells.filter(c => c.type !== 'Gap').length;

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Platform Config</p>
          <h1 className="text-2xl font-black text-white tracking-tight">Fleet & Seat Maps</h1>
          <p className="text-[13px] text-slate-600 mt-1.5">Register vehicle brands, models, age limit policies, and draw custom seating layout grids.</p>
        </div>
        
        <div className="flex gap-2">
          {activeSubTab === 'fleet' && (
            <>
              <button onClick={() => setShowAddBrand(true)}
                className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all text-slate-400 hover:text-slate-200"
                style={{ border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
                + Register Brand
              </button>
              <button onClick={() => { setShowAddModel(true); setModelBrandId(brands[0]?.id || ''); }}
                className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all"
                style={{ color: '#34d399', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}>
                + Register Model
              </button>
            </>
          )}
          {activeSubTab === 'policies' && (
            <button onClick={() => { setIsEditingPolicy(false); setPolicyModelId(models[0]?.id || ''); setPolicyMinYear('2010'); setShowAddPolicy(true); }}
              className="flex items-center gap-2 text-[12px] font-bold px-4 py-2.5 rounded-xl transition-all"
              style={{ color: '#34d399', border: '1px solid rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}>
              + Add Age Rule
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex">
        <div className="flex p-1 rounded-xl gap-0.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {([['fleet', List, 'Models Database'], ['policies', ShieldAlert, 'Age Limits'], ['seats', Grid, 'Seat Maps']] as const).map(([key, Icon, label]) => (
            <button key={key} onClick={() => setActiveSubTab(key as any)}
              className={cn('flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-bold transition-all',
                activeSubTab === key ? 'text-white' : 'text-slate-600 hover:text-slate-400')}
              style={activeSubTab === key ? { background: 'rgba(255,255,255,0.08)' } : {}}>
              <Icon className="h-3.5 w-3.5" />{label}
            </button>
          ))}
        </div>
      </div>

      {/* Renders Tab content */}
      {activeSubTab === 'fleet' && (
        <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <Car className="h-4 w-4 text-slate-500" />
            <span className="text-[12px] font-bold text-white uppercase tracking-wider">Global Vehicle Models</span>
            <span className="text-[10px] font-bold rounded-full px-2 py-0.5 text-slate-600" style={{ background: 'rgba(255,255,255,0.05)' }}>{models.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  {['Model ID', 'Brand', 'Model Name', 'Category', 'Seats', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-[9px] font-black text-slate-600 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                  {models.map((m) => {
                    const brand = brands.find(b => b.id === m.brandId);
                    return (
                      <tr key={m.id} className="group transition-colors hover:bg-white/[0.02]" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td className="px-5 py-3.5 text-[10px] font-mono text-slate-700">{m.id}</td>
                        <td className="px-5 py-3.5 text-[12px] font-bold text-slate-300">{brand?.name || m.brandId}</td>
                        <td className="px-5 py-3.5 text-[12px] font-bold text-white">{m.name}</td>
                        <td className="px-5 py-3.5 text-[12px] text-slate-500">{m.category}</td>
                        <td className="px-5 py-3.5 text-[12px] font-bold text-slate-300">{m.seatsTotal} seats</td>
                        <td className="px-5 py-3.5 text-right">
                          <button onClick={() => handleEditModelClick(m)}
                            className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-bold text-emerald-400 hover:bg-emerald-500/10 ml-auto transition-all"
                            style={{ border: '1px solid rgba(16,185,129,0.2)' }}>
                            <Edit2 className="h-3 w-3" /> Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'policies' && (
        <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <ShieldAlert className="h-4 w-4 text-slate-500" />
            <span className="text-[12px] font-bold text-white uppercase tracking-wider">Age Validation Rules</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  {['Model', 'Category', 'Min Year', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-[9px] font-black text-slate-600 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {policies.map((p) => {
                  const model = models.find(m => m.id === p.modelId);
                  return (
                    <tr key={p.modelId} className="group transition-colors hover:bg-white/[0.02]" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td className="px-5 py-3.5 text-[12px] font-bold text-white">{model?.name || p.modelId}</td>
                      <td className="px-5 py-3.5 text-[12px] text-slate-500">{model?.category}</td>
                      <td className="px-5 py-3.5 text-[13px] font-black text-emerald-400">≥ {p.minimumYear}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 text-[9px] font-black text-emerald-400 uppercase rounded-full px-2.5 py-1"
                          style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)' }}>
                          <CheckCircle2 className="h-3 w-3" /> Enforced
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button onClick={() => { setPolicyModelId(p.modelId); setPolicyMinYear(p.minimumYear.toString()); setIsEditingPolicy(true); setShowAddPolicy(true); }}
                            className="flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-bold text-emerald-400 hover:bg-emerald-500/10 transition-all"
                            style={{ border: '1px solid rgba(16,185,129,0.2)' }}>
                            <Edit2 className="h-3 w-3" /> Edit
                          </button>
                          <button onClick={() => deletePolicy(p.modelId)}
                            className="flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-bold text-rose-400 hover:bg-rose-500/10 transition-all"
                            style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'seats' && (
        <div className="grid gap-5 md:grid-cols-2">
          {/* Seat Layout Builder */}
          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <span className="text-[12px] font-bold text-white uppercase tracking-wider">Layout Template Builder</span>
            </div>
            <div className="p-5">
              <form onSubmit={handleSaveSeatTemplate} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Template Name</label>
                  <input type="text" placeholder="e.g. 10-Seat Hiace Standard" value={tplName} onChange={e => setTplName(e.target.value)}
                    className="w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 placeholder-slate-700 outline-none"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }} required />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1.5">Grid Rows</label>
                    <input type="number" min={2} max={8} value={tplRows} onChange={e => setTplRows(parseInt(e.target.value) || 2)}
                      className="w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 outline-none"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1.5">Grid Cols</label>
                    <input type="number" min={2} max={4} value={tplCols} onChange={e => setTplCols(parseInt(e.target.value) || 2)}
                      className="w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 outline-none"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }} />
                  </div>
                </div>

                {/* Seat Map Grid visualizer */}
                <div>
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                    <span>Grid Preview</span>
                    <span className="text-emerald-400">{totalSeatsCount} seats mapped</span>
                  </div>
                  
                  <div className="rounded-xl p-6 flex items-center justify-center"
                    style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div 
                      className="grid gap-2 text-center"
                      style={{ gridTemplateColumns: `repeat(${tplCols}, minmax(0, 1fr))` }}
                    >
                      {gridCells.map((cell, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleCellClick(cell.row, cell.col)}
                          className={cn(
                            "h-10 w-12 rounded-lg flex items-center justify-center text-[10px] font-bold cursor-pointer transition-all hover:scale-105 border select-none",
                            cell.type === 'Standard' && 'bg-[#0c1626] border-slate-700 text-slate-200',
                            cell.type === 'VIP' && 'bg-violet-500/10 border-violet-500/40 text-violet-400',
                            cell.type === 'Gap' && 'bg-transparent border-dashed border-[#152542] text-[#152542]'
                          )}
                        >
                          {cell.type === 'Gap' ? 'Corrid' : `Seat ${cell.seatNumber}`}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl px-4 py-3 text-[11px] text-slate-600"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p className="font-bold text-slate-500 mb-0.5">HOW TO USE</p>
                  <p>Click any slot to cycle: Standard → VIP → Gap/Aisle. Gaps don't count toward schedule capacities.</p>
                </div>
                <button type="submit" className="w-full h-11 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                  <Save className="h-4 w-4" /> Save Layout Template
                </button>
              </form>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Grid className="h-4 w-4 text-slate-500" />
              <span className="text-[12px] font-bold text-white uppercase tracking-wider">Predefined Templates</span>
            </div>
            <div className="p-4 space-y-3">
              {seatTemplates.map((tpl) => {
                const totalSeats = tpl.seatLayout.filter(l => l.type !== 'Gap').length;
                const vipSeats = tpl.seatLayout.filter(l => l.type === 'VIP').length;
                return (
                  <div key={tpl.id} className="flex items-center justify-between rounded-xl px-4 py-3.5"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <p className="text-[12px] font-bold text-white">{tpl.name}</p>
                      <div className="flex gap-2 text-[10px] font-bold mt-0.5">
                        <span className="text-slate-600">Grid: {tpl.rows}x{tpl.cols}</span>
                        <span className="text-emerald-400">{totalSeats} seats</span>
                        {vipSeats > 0 && <span className="text-violet-400">{vipSeats} VIP</span>}
                      </div>
                    </div>
                    <button onClick={() => deleteTemplate(tpl.id)}
                      className="h-8 w-8 flex items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/10 transition-all"
                      style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── DIALOG: ADD MANUFACTURER BRAND ──────────────────────────────────── */}
      <Dialog open={showAddBrand} onOpenChange={setShowAddBrand}>
        <DialogContent className="max-w-xs rounded-2xl p-6" style={{ background: '#070d1a', border: '1px solid rgba(255,255,255,0.1)' }}>
          <DialogHeader style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: '12px', marginBottom: '16px' }}>
            <DialogTitle className="text-[13px] font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Tag className="h-4 w-4 text-emerald-400" /> Add Manufacturer Brand
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddBrandSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1.5">Manufacturer Name</label>
              <input type="text" placeholder="e.g. Mercedes-Benz" value={brandName} onChange={e => setBrandName(e.target.value)}
                className="w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 placeholder-slate-700 outline-none"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }} required />
            </div>
            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
              <button type="button" onClick={() => setShowAddBrand(false)}
                className="px-4 py-2 rounded-xl text-[12px] font-bold text-slate-500 hover:text-slate-300 transition-all"
                style={{ border: '1px solid rgba(255,255,255,0.08)' }}>Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl text-[12px] font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>Add Brand</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: ADD MODEL TEMPLATE ─────────────────────────────────────── */}
      <Dialog open={showAddModel} onOpenChange={setShowAddModel}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Car className="h-5 w-5 text-emerald-400" /> Register Model Template
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddModelSubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Manufacturer Brand</label>
              <select
                value={modelBrandId}
                onChange={e => setModelBrandId(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Model Name</label>
              <input 
                type="text" 
                placeholder="e.g. Hiace Commuter"
                value={modelName}
                onChange={e => setModelName(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Category Class</label>
              <select
                value={modelCategory}
                onChange={e => setModelCategory(e.target.value as any)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                <option value="VIP Van">VIP Van</option>
                <option value="Standard Van">Standard Van</option>
                <option value="SUV">SUV</option>
                <option value="Sedan">Sedan</option>
                <option value="TukTuk">TukTuk</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Total Passenger Seats</label>
              <input 
                type="number" 
                placeholder="e.g. 12"
                value={modelSeats}
                onChange={e => setModelSeats(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModel(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                Register Model
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: ADD/EDIT AGE POLICY RULE ────────────────────────────────── */}
      <Dialog open={showAddPolicy} onOpenChange={setShowAddPolicy}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-emerald-400" /> {isEditingPolicy ? 'Edit Age Validation Rule' : 'Create Age Validation Rule'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddPolicySubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Select Target Vehicle Model</label>
              <select
                value={policyModelId}
                onChange={e => setPolicyModelId(e.target.value)}
                disabled={isEditingPolicy}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500 disabled:opacity-50"
              >
                {models.map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.category})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Minimum Manufacturing Year required</label>
              <input 
                type="number" 
                min={1990}
                max={2026}
                value={policyMinYear}
                onChange={e => setPolicyMinYear(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAddPolicy(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                {isEditingPolicy ? 'Save Age Rule' : 'Enforce Age Rule'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── DIALOG: EDIT MODEL TEMPLATE ───────────────────────────────────── */}
      <Dialog open={showEditModel} onOpenChange={setShowEditModel}>
        <DialogContent className="max-w-md border-[#152542] bg-[#050b16] text-[#86a1c1] rounded-2xl p-6 font-mono">
          <DialogHeader className="border-b border-[#152542]/55 pb-3">
            <DialogTitle className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-400" /> Edit Model Settings
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleEditModelSubmit} className="mt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Manufacturer Brand</label>
              <select
                value={editModelBrandId}
                onChange={e => setEditModelBrandId(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Model Name</label>
              <input 
                type="text" 
                placeholder="e.g. Hiace Commuter"
                value={editModelName}
                onChange={e => setEditModelName(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 placeholder-[#354968] outline-none focus:border-emerald-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Category Class</label>
              <select
                value={editModelCategory}
                onChange={e => setEditModelCategory(e.target.value as any)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
              >
                <option value="VIP Van">VIP Van</option>
                <option value="Standard Van">Standard Van</option>
                <option value="SUV">SUV</option>
                <option value="Sedan">Sedan</option>
                <option value="TukTuk">TukTuk</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f]">Total Passenger Seats</label>
              <input 
                type="number" 
                placeholder="e.g. 12"
                value={editModelSeats}
                onChange={e => setEditModelSeats(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#1b2f4f] bg-[#070f1e] px-3 text-xs text-slate-100 outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#526a8f] block">Allowed Services</label>
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#152542] bg-[#03070f] p-3">
                {globalServices.map(srv => {
                  const isEnabled = !editModelDisabledServices.includes(srv.id);
                  return (
                    <label key={srv.id} className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEditModelDisabledServices(editModelDisabledServices.filter(id => id !== srv.id));
                          } else {
                            setEditModelDisabledServices([...editModelDisabledServices, srv.id]);
                          }
                        }}
                        className="rounded bg-[#050b16] border-[#1b2f4f] text-emerald-500 focus:ring-emerald-500/20"
                      />
                      <span className="text-xs text-slate-200">{srv.name} <span className="text-[10px] text-[#526a8f]">({srv.operationalMode})</span></span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-[#152542]/30">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowEditModel(false)} className="border-[#1b2f4f] hover:bg-[#0c1626]">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold border-0">
                Save Settings
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
