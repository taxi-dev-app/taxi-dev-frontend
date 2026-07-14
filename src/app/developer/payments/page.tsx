'use client';

import { useState, useEffect } from 'react';
import { 
  CreditCard, Globe, Key, Info, Send, RefreshCw, Settings, 
  CheckCircle2, XCircle, Plus, Trash2, Sliders, Shield, AlertTriangle,
  X, Landmark, Terminal, Lock, Activity, Wifi, Play, Trash, Check, FileCode
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUIStore } from '@/store/ui';
import { cn } from '@/lib/utils';
import { 
  getPaymentProviders, savePaymentProviders, PaymentProviderConfig,
  logDeveloperAction
} from '../../admin/terminals/mock-db';

interface WebhookLog { 
  timestamp: string; 
  payload: string; 
  responseStatus: number; 
  type: string; 
  event: string;
  signature: string;
}

export default function DeveloperPaymentsPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [providers, setProviders] = useState<PaymentProviderConfig[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProviderConfig | null>(null);
  
  // Webhook and credentials config states
  const [webhookUrl, setWebhookUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [autoRefund, setAutoRefund] = useState(false);
  
  // Custom config state dictionary
  const [configsState, setConfigsState] = useState<Record<string, string>>({});
  
  // Modal state for adding a provider
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProvName, setNewProvName] = useState('');
  const [newProvType, setNewProvType] = useState('aba'); 
  const [newProvWebhook, setNewProvWebhook] = useState('https://api.rtn-platform.com/v1/refunds/custom-webhook');
  
  // Simulator state
  const [simLog, setSimLog] = useState<WebhookLog[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simEventType, setSimEventType] = useState('transaction.refunded');
  const [terminalTab, setTerminalTab] = useState<'stream' | 'headers' | 'payload'>('stream');

  useEffect(() => {
    const list = getPaymentProviders();
    setProviders(list);
    if (list.length > 0) loadProviderIntoForm(list[0]);
  }, []);

  const loadProviderIntoForm = (prov: PaymentProviderConfig) => {
    setSelectedProvider(prov);
    setWebhookUrl(prov.autoRefundWebhookUrl);
    setApiKey(prov.autoRefundCredentials.apiKey || '');
    setPrivateKey(prov.autoRefundCredentials.privateKey || '');
    setAutoRefund(prov.autoRefundEnabled);
    setConfigsState(prov.configs || {});
  };

  const handleProviderSelect = (id: string) => {
    const prov = providers.find(p => p.id === id);
    if (prov) loadProviderIntoForm(prov);
  };

  const updateConfigValue = (key: string, value: string) => {
    setConfigsState(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    
    const updated = providers.map(p => {
      if (p.id === selectedProvider.id) {
        const next = {
          ...p,
          autoRefundEnabled: autoRefund,
          autoRefundWebhookUrl: webhookUrl,
          autoRefundCredentials: { apiKey, privateKey },
          configs: configsState
        };
        setSelectedProvider(next);
        return next;
      }
      return p;
    });

    setProviders(updated);
    savePaymentProviders(updated);
    logDeveloperAction('SuperAdmin Dev', 'Configure Payment Gateway', `Updated credentials and configurations for ${selectedProvider.name}.`, 'Payments');
    addToast({ title: 'Gateway Configured', message: `Saved integration variables for ${selectedProvider.name}.`, type: 'success' });
  };

  const toggleProviderStatus = (id: string) => {
    const updated = providers.map(p => {
      if (p.id === id) {
        const nextStatus: 'Active' | 'Inactive' = p.status === 'Active' ? 'Inactive' : 'Active';
        const up: PaymentProviderConfig = { ...p, status: nextStatus };
        if (selectedProvider?.id === id) setSelectedProvider(up);
        addToast({ 
          title: nextStatus === 'Active' ? 'Gateway Activated' : 'Gateway Suspended', 
          message: `${p.name} integration status is now ${nextStatus.toLowerCase()}.`, 
          type: nextStatus === 'Active' ? 'success' : 'warning' 
        });
        logDeveloperAction('SuperAdmin Dev', nextStatus === 'Active' ? 'Enable Gateway' : 'Disable Gateway', `${nextStatus}d API access for ${p.name}.`, 'Payments');
        return up;
      }
      return p;
    });
    setProviders(updated);
    savePaymentProviders(updated);
  };

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProvName.trim()) return;

    const newId = `pay-${newProvType}-${Math.floor(100 + Math.random() * 900)}`;
    
    let defaultConfigs: Record<string, string> = {};
    if (newProvType === 'aba') {
      defaultConfigs = { merchantId: 'M_ABA_NEW_01', apiEndpoint: 'https://checkout.ababank.com/api/payment' };
    } else if (newProvType === 'khqr') {
      defaultConfigs = { acquirerId: 'khqr_new_acquirer', bankId: 'new_central_bank', merchantId: 'M_KHQR_NEW_01', merchantName: newProvName.trim() };
    } else if (newProvType === 'bakong') {
      defaultConfigs = { merchantId: 'M_BKG_NEW_01', apiEndpoint: 'https://api-bakong.nbc.org.kh/v1/payments' };
    } else if (newProvType === 'wing') {
      defaultConfigs = { wingMerchantCode: 'WMC_NEW_01', apiEndpoint: 'https://api.wingmoney.com/v1/merchant/pay' };
    } else if (newProvType === 'acleda') {
      defaultConfigs = { acledaMerchantId: 'M_ACL_NEW_01', loginId: 'LID_NEW_RTN', apiEndpoint: 'https://xpay.acledabank.com.kh/api/v2/payment' };
    } else if (newProvType === 'acleda-payway') {
      defaultConfigs = { merchantId: 'M_ACL_PW_01', loginId: 'LID_ACL_PW_RTN', apiEndpoint: 'https://payway.acledabank.com.kh/api/v1/checkout' };
    } else {
      defaultConfigs = { merchantId: 'M_CUST_NEW_01', apiEndpoint: 'https://api.custom-gateway.com/v1' };
    }

    const newProvider: PaymentProviderConfig = {
      id: newId,
      name: newProvName.trim(),
      status: 'Inactive',
      autoRefundEnabled: false,
      autoRefundWebhookUrl: newProvWebhook,
      autoRefundCredentials: { apiKey: 'gen_sec_key_' + Math.random().toString(36).substring(7) },
      configs: defaultConfigs
    };

    const updated = [...providers, newProvider];
    setProviders(updated);
    savePaymentProviders(updated);
    
    logDeveloperAction('SuperAdmin Dev', 'Add Payment Provider', `Registered new payment gateway: ${newProvName.trim()} (${newProvType.toUpperCase()})`, 'Payments');
    addToast({ title: 'Gateway Registered', message: `${newProvName.trim()} registered.`, type: 'success' });
    
    setIsAddModalOpen(false);
    setNewProvName('');
    loadProviderIntoForm(newProvider);
  };

  const handleDeleteProvider = (id: string) => {
    if (providers.length <= 1) {
      addToast({ title: 'Action Denied', message: 'At least one payment provider must remain in system.', type: 'warning' });
      return;
    }
    if (confirm('Are you sure you want to delete this payment provider gateway integration?')) {
      const deleted = providers.find(p => p.id === id);
      const updated = providers.filter(p => p.id !== id);
      setProviders(updated);
      savePaymentProviders(updated);
      
      logDeveloperAction('SuperAdmin Dev', 'Delete Payment Provider', `Removed payment gateway: ${deleted?.name || id}`, 'Payments');
      addToast({ title: 'Gateway Removed', message: `Deleted ${deleted?.name || id} integration.`, type: 'error' });
      
      loadProviderIntoForm(updated[0]);
    }
  };

  const getSimulatedPayload = (prov: PaymentProviderConfig) => {
    const txId = `TX-${Math.floor(100000 + Math.random() * 900000)}`;
    const amount = simEventType === 'transaction.refunded' ? '18.50' : '24.00';
    const status = simEventType === 'payment.failed' ? 'FAILED' : 'SUCCESS';
    
    return {
      event: simEventType,
      provider: prov.name,
      gatewayId: prov.id,
      timestamp: new Date().toISOString(),
      data: {
        transactionId: txId,
        referenceId: `REF-${Math.floor(100000 + Math.random() * 900000)}`,
        amount: amount,
        currency: 'USD',
        status: status,
        merchantId: prov.configs.merchantId || prov.configs.acledaMerchantId || 'M_RTN_GENERIC',
        paymentMethod: prov.id.split('-')[1]?.toUpperCase() || 'CARD'
      }
    };
  };

  const simulateWebhookTrigger = () => {
    if (!selectedProvider || !webhookUrl) {
      addToast({ title: 'Setup Required', message: 'Set a Webhook URL to test callbacks.', type: 'warning' });
      return;
    }
    setIsSimulating(true);
    setTimeout(() => {
      const mockPayload = getSimulatedPayload(selectedProvider);
      const signature = 'sha256=' + Math.random().toString(16).substring(2) + Math.random().toString(16).substring(2);
      
      setSimLog(prev => [
        { 
          timestamp: new Date().toLocaleTimeString(), 
          payload: JSON.stringify(mockPayload, null, 2), 
          responseStatus: 200, 
          type: selectedProvider.name,
          event: simEventType,
          signature: signature
        }, 
        ...prev
      ]);
      setIsSimulating(false);
      addToast({ title: 'Event Dispatched', message: `${simEventType} sent to callback URL.`, type: 'success' });
    }, 1000);
  };

  const getBankBadgeStyle = (id: string) => {
    const key = id.toLowerCase();
    if (key.includes('aba')) return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-450 border-blue-100 dark:border-blue-500/20';
    if (key.includes('khqr')) return 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-450 border-rose-100 dark:border-rose-500/20';
    if (key.includes('bakong')) return 'bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-455 border-teal-100 dark:border-teal-500/20';
    if (key.includes('wing')) return 'bg-lime-50 dark:bg-lime-500/10 text-lime-650 dark:text-lime-450 border-lime-100 dark:border-lime-500/20';
    if (key.includes('acleda')) return 'bg-amber-50 dark:bg-amber-500/10 text-amber-650 dark:text-amber-450 border-amber-100 dark:border-amber-500/20';
    return 'bg-slate-50 dark:bg-slate-500/10 text-slate-600 dark:text-slate-450 border-slate-100 dark:border-slate-500/20';
  };

  const activeGatewaysCount = providers.filter(p => p.status === 'Active').length;

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black text-indigo-650 dark:text-indigo-400 uppercase tracking-[0.2em] mb-1.5">Platform Developer Console</p>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
            Payment Webhooks & Gateways
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure transaction webhooks, verify merchant payloads, and simulate API callback handshakes.
          </p>
        </div>
        
        <button 
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-750 text-white font-bold text-xs rounded-xl transition-all duration-200"
        >
          <Plus className="h-4 w-4" /> Add Payment Provider
        </button>
      </div>

      {/* Simplified Telemetry Row */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[{ label: 'Total Integrations', val: `${providers.length} Gateways` },
          { label: 'Active APIs', val: activeGatewaysCount, status: true },
          { label: 'Webhook Latency', val: '18ms (Stable)' },
          { label: 'Zero-Fee Refunds', val: 'Automatic' }
        ].map((item, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-slate-900/20 px-4 py-3 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">{item.label}</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">{item.val}</p>
            </div>
            {item.status && <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />}
          </div>
        ))}
      </div>

      {/* Gateway Cards Grid (Sleek, Clean UI) */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {providers.map(p => {
          const isActive = p.status === 'Active';
          const isSelected = selectedProvider?.id === p.id;
          
          return (
            <div 
              key={p.id} 
              onClick={() => handleProviderSelect(p.id)}
              className={cn(
                'group relative text-left rounded-2xl p-4 transition-all duration-250 cursor-pointer flex flex-col justify-between min-h-[170px] border shadow-sm',
                isSelected 
                  ? 'bg-slate-50/80 dark:bg-white/[0.04] border-slate-350 dark:border-slate-700/50 ring-1 ring-slate-300 dark:ring-white/10' 
                  : 'bg-white dark:bg-slate-900/25 border-slate-200 dark:border-slate-800/60 hover:border-slate-300 dark:hover:border-white/10 hover:shadow-md'
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className={cn(
                    'h-7.5 w-7.5 flex items-center justify-center rounded-lg border',
                    isSelected 
                      ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400' 
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800/60 text-slate-400'
                  )}>
                    <Landmark className="h-3.5 w-3.5" />
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <span className={cn('text-[8px] font-black rounded px-1.5 py-0.5 uppercase tracking-wider border shrink-0',
                      getBankBadgeStyle(p.id)
                    )}>
                      {p.id.split('-')[1]?.toUpperCase() || 'CUSTOM'}
                    </span>
                    
                    {!['pay-aba', 'pay-khqr', 'pay-wing'].includes(p.id) && (
                      <button 
                        onClick={e => { e.stopPropagation(); handleDeleteProvider(p.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 text-slate-400 rounded transition-all"
                        title="Delete integration"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[12px] font-extrabold text-slate-800 dark:text-white leading-tight mb-1">
                  {p.name}
                </p>
                <p className="text-[9px] text-slate-400 dark:text-slate-555 font-mono select-none">{p.id}</p>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/60 space-y-2">
                <div className="flex justify-between items-center text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                  <span>Auto-Refund:</span>
                  <span className={cn('font-black', p.autoRefundEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600')}>
                    {p.autoRefundEnabled ? 'ACTIVE' : 'OFF'}
                  </span>
                </div>
                
                <button 
                  onClick={e => { e.stopPropagation(); toggleProviderStatus(p.id); }}
                  className={cn(
                    'w-full h-7 rounded-xl text-[9px] font-bold transition-all uppercase tracking-wider border active:scale-98',
                    isActive 
                      ? 'text-rose-600 bg-rose-500/5 hover:bg-rose-500/10 border-rose-500/10' 
                      : 'text-emerald-600 bg-emerald-500/5 hover:bg-emerald-500/10 border-emerald-500/10'
                  )}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Editor + Simulator Grid Section */}
      {selectedProvider ? (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          
          {/* Config Editor Form */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-slate-900/30 overflow-hidden shadow-sm animate-in fade-in duration-300">
            <div className="flex items-center justify-between px-5 py-4.5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/20">
              <div className="flex items-center gap-2">
                <Sliders className="h-4.5 w-4.5 text-indigo-500" />
                <span className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-wider">
                  {selectedProvider.id === 'pay-acleda-payway' ? 'Gateway Specification Card' : 'Configuring Parameters'}
                </span>
              </div>
              <span className="text-[10px] text-slate-600 dark:text-slate-455 font-bold bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800/60">
                {selectedProvider.name}
              </span>
            </div>

            {selectedProvider.id === 'pay-acleda-payway' ? (
              <div className="p-5 space-y-5">
                {/* Info Alert Header */}
                <div className="flex gap-3 rounded-2xl p-4 bg-slate-50 dark:bg-slate-950/40 border border-slate-250/80 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <Lock className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Managed Core Gateway Data Card</h3>
                    <p className="text-[11px] mt-1 leading-normal">
                      This provider is a managed platform integration. Core credentials are configured as pre-defined system environment variables.
                    </p>
                  </div>
                </div>

                {/* Values list */}
                <div className="grid gap-4 sm:grid-cols-2 font-sans">
                  <div className="rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Acleda Merchant ID</p>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-200">{configsState.merchantId || 'M_ACL_PW_01'}</p>
                  </div>

                  <div className="rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Terminal ID / Login ID</p>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-slate-200">{configsState.loginId || 'LID_ACL_PW_RTN'}</p>
                  </div>

                  <div className="sm:col-span-2 rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">PayWay Gateway Checkout URL</p>
                    <code className="text-[10px] font-mono text-indigo-650 dark:text-indigo-400 break-all">{configsState.apiEndpoint || 'https://payway.acledabank.com.kh/api/v1/checkout'}</code>
                  </div>

                  <div className="sm:col-span-2 rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Webhook Notification Callback Target</p>
                    <code className="text-[10px] font-mono text-indigo-650 dark:text-indigo-400 break-all">{webhookUrl}</code>
                  </div>

                  <div className="rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Secret Security Key Status</p>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> SECURED & ACTIVE
                    </p>
                  </div>

                  <div className="rounded-xl p-4 border border-slate-150 dark:border-slate-800/60 bg-slate-50/50 dark:bg-[#000000]/10 space-y-1">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Refund Callback Policy</p>
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      {autoRefund ? 'ACTIVE (0% FEE)' : 'INACTIVE'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveConfig} className="p-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* 1. ABA PayWay Integration Fields */}
                  {(selectedProvider.id === 'pay-aba' || selectedProvider.id.includes('-aba')) && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">ABA Merchant ID</label>
                        <input type="text" value={configsState.merchantId || ''} 
                          onChange={e => updateConfigValue('merchantId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. M_ABA_RTN_09" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">ABA API Gateway Endpoint</label>
                        <input type="url" value={configsState.apiEndpoint || ''} 
                          onChange={e => updateConfigValue('apiEndpoint', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="https://checkout.ababank.com/api/..." required />
                      </div>
                    </>
                  )}

                  {/* 2. KHQR Bakong Net Integration Fields */}
                  {(selectedProvider.id === 'pay-khqr' || selectedProvider.id.includes('-khqr')) && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">KHQR Acquirer ID</label>
                        <input type="text" value={configsState.acquirerId || ''} 
                          onChange={e => updateConfigValue('acquirerId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. khqr_acquirer_rtn_hub" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Central Settlement Bank ID</label>
                        <input type="text" value={configsState.bankId || ''} 
                          onChange={e => updateConfigValue('bankId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. rtn_central_aba" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">KHQR Merchant ID</label>
                        <input type="text" value={configsState.merchantId || ''} 
                          onChange={e => updateConfigValue('merchantId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. M_KHQR_RTN_01" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Registered Merchant Name</label>
                        <input type="text" value={configsState.merchantName || ''} 
                          onChange={e => updateConfigValue('merchantName', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. RTN Taxi Co." required />
                      </div>
                    </>
                  )}

                  {/* 3. Bakong App/API Fields */}
                  {(selectedProvider.id === 'pay-bakong' || selectedProvider.id.includes('-bakong')) && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Bakong Merchant ID</label>
                        <input type="text" value={configsState.merchantId || ''} 
                          onChange={e => updateConfigValue('merchantId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. M_BKG_RTN_02" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Bakong Core API Endpoint</label>
                        <input type="url" value={configsState.apiEndpoint || ''} 
                          onChange={e => updateConfigValue('apiEndpoint', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="https://api-bakong.nbc.org.kh/v1/..." required />
                      </div>
                    </>
                  )}

                  {/* 4. Wing Bank Fields */}
                  {(selectedProvider.id === 'pay-wing' || selectedProvider.id.includes('-wing')) && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Wing Merchant Code</label>
                        <input type="text" value={configsState.wingMerchantCode || ''} 
                          onChange={e => updateConfigValue('wingMerchantCode', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. WMC_9981" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Wing API Endpoint</label>
                        <input type="url" value={configsState.apiEndpoint || ''} 
                          onChange={e => updateConfigValue('apiEndpoint', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="https://api.wingmoney.com/..." required />
                      </div>
                    </>
                  )}

                  {/* 5. ACLEDA Bank Fields */}
                  {(selectedProvider.id === 'pay-acleda' || selectedProvider.id.includes('-acleda')) && (
                    <>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">ACLEDA Merchant ID</label>
                        <input type="text" value={configsState.acledaMerchantId || configsState.merchantId || ''} 
                          onChange={e => {
                            updateConfigValue('acledaMerchantId', e.target.value);
                            updateConfigValue('merchantId', e.target.value);
                          }}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. M_ACL_RTN_05" required />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-450 dark:text-slate-550 tracking-wider">ACLEDA Terminal/Login ID</label>
                        <input type="text" value={configsState.loginId || ''} 
                          onChange={e => updateConfigValue('loginId', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="e.g. LID_RTN_TAXI" required />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">ACLEDA Web Gateway Endpoint</label>
                        <input type="url" value={configsState.apiEndpoint || ''} 
                          onChange={e => updateConfigValue('apiEndpoint', e.target.value)}
                          className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" placeholder="https://xpay.acledabank.com.kh/api/..." required />
                      </div>
                    </>
                  )}
                </div>

                {/* Webhook URLs & Secrets */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 space-y-4">
                  <p className="text-[9px] font-black uppercase text-slate-450 dark:text-slate-550 tracking-widest flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-indigo-500" /> Secure Webhook Notification Callback
                  </p>
                  
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Platform Webhook Callback URL</label>
                    <div className="flex rounded-xl overflow-hidden border border-slate-250 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-950">
                      <span className="px-3 flex items-center bg-slate-100 dark:bg-slate-900 border-r border-slate-250 dark:border-slate-800/60">
                        <Globe className="h-3.5 w-3.5 text-slate-455" />
                      </span>
                      <input type="url" placeholder="https://api.rtn-platform.com/v1/refunds/webhook" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)}
                        className="flex-1 h-10 bg-transparent px-3 text-xs outline-none text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-750" required />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Secret API Token Key</label>
                      <div className="flex rounded-xl overflow-hidden border border-slate-250 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-955">
                        <span className="px-3 flex items-center bg-slate-100 dark:bg-slate-900 border-r border-slate-250 dark:border-slate-800/60">
                          <Key className="h-3.5 w-3.5 text-slate-455" />
                        </span>
                        <input type="password" placeholder="••••••••••••••••" value={apiKey} onChange={e => setApiKey(e.target.value)}
                          className="flex-1 h-10 bg-transparent px-3 text-xs outline-none text-slate-900 dark:text-white" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">RSA Private Key Path (PEM / Base64)</label>
                      <div className="flex rounded-xl overflow-hidden border border-slate-255 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-955">
                        <span className="px-3 flex items-center bg-slate-100 dark:bg-slate-900 border-r border-slate-250 dark:border-slate-800/60">
                          <Key className="h-3.5 w-3.5 text-slate-455" />
                        </span>
                        <input type="password" placeholder="aba_private_key_pem (Optional)" value={privateKey} onChange={e => setPrivateKey(e.target.value)}
                          className="flex-1 h-10 bg-transparent px-3 text-xs outline-none text-slate-900 dark:text-white" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Zero-fee refund option */}
                <div className="flex items-center justify-between rounded-2xl p-4 bg-slate-50 dark:bg-[#000000]/10 border border-slate-200 dark:border-slate-800/60">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-black text-slate-900 dark:text-white">Zero-Fee Auto Refund Policy</p>
                      <span className="text-[8px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black px-1.5 py-0.5 rounded border border-emerald-500/20">PLATFORM TRIGGERED</span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 leading-normal">Dispatches rollback request payloads instantly if transit breakdowns are confirmed.</p>
                  </div>
                  <button type="button" onClick={() => setAutoRefund(!autoRefund)}
                    className={cn("relative h-6.5 w-12 rounded-full transition-all duration-300 outline-none border",
                      autoRefund ? 'bg-emerald-500 border-emerald-600 shadow' : 'bg-slate-200 dark:bg-slate-800 border-slate-350 dark:border-slate-800/60'
                    )}
                  >
                    <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-350"
                      style={{ left: autoRefund ? '24px' : '2px' }} />
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button type="submit" className="w-full sm:w-auto h-10 px-5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-98 transition-all shadow-md shadow-indigo-500/20">
                    Save Gateway Credentials
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Webhook Simulator Block */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-slate-900/30 overflow-hidden flex flex-col justify-between shadow-sm animate-in fade-in duration-300">
            <div>
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-950/20">
                <div className="flex items-center gap-2">
                  <Send className="h-4.5 w-4.5 text-indigo-500" />
                  <span className="text-[11px] font-black text-slate-850 dark:text-white uppercase tracking-wider">Webhook Event Simulator</span>
                </div>
              </div>
              
              <div className="p-5 space-y-4">
                {/* Event Type selector & Dispatched Trigger */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">Event Trigger Type</label>
                    <select 
                      value={simEventType} 
                      onChange={e => setSimEventType(e.target.value)}
                      className="w-full h-8.5 rounded-xl px-2.5 text-[11px] outline-none bg-slate-50 dark:bg-slate-95 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white"
                    >
                      <option value="transaction.refunded">transaction.refunded</option>
                      <option value="payment.completed">payment.completed</option>
                      <option value="payment.failed">payment.failed</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button 
                      onClick={simulateWebhookTrigger} 
                      disabled={isSimulating}
                      className="w-full h-8.5 rounded-xl text-[11px] font-bold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/10 active:scale-98"
                    >
                      {isSimulating ? (
                        <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Sending...</>
                      ) : (
                        <><Play className="h-3.5 w-3.5" /> Dispatch Event</>
                      )}
                    </button>
                  </div>
                </div>

                {/* Tabbed Interactive Terminal (Clean design) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1">
                      <Terminal className="h-3.5 w-3.5 text-indigo-500" /> Console Logs
                    </p>
                    {simLog.length > 0 && (
                      <button 
                        onClick={() => setSimLog([])}
                        className="text-[9px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1"
                      >
                        <Trash className="h-3 w-3" /> Clear Console
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-950 shadow-inner">
                    {/* Tab Navigation header */}
                    <div className="flex border-b border-slate-200 dark:border-slate-850 bg-slate-100 dark:bg-slate-900/50 px-2 py-1.5 gap-1">
                      <button 
                        type="button"
                        onClick={() => setTerminalTab('stream')}
                        className={cn(
                          "px-3 py-1 rounded-lg text-[9px] font-bold transition-all",
                          terminalTab === 'stream' 
                            ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border dark:border-transparent border-slate-200 shadow-sm" 
                            : "text-slate-500 hover:text-slate-750 dark:hover:text-slate-350"
                        )}
                      >
                        Callback Stream
                      </button>
                      <button 
                        type="button"
                        onClick={() => setTerminalTab('headers')}
                        className={cn(
                          "px-3 py-1 rounded-lg text-[9px] font-bold transition-all",
                          terminalTab === 'headers' 
                            ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border dark:border-transparent border-slate-200 shadow-sm" 
                            : "text-slate-500 hover:text-slate-750 dark:hover:text-slate-350"
                        )}
                      >
                        HTTP Headers
                      </button>
                      <button 
                        type="button"
                        onClick={() => setTerminalTab('payload')}
                        className={cn(
                          "px-3 py-1 rounded-lg text-[9px] font-bold transition-all",
                          terminalTab === 'payload' 
                            ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border dark:border-transparent border-slate-200 shadow-sm" 
                            : "text-slate-500 hover:text-slate-750 dark:hover:text-slate-350"
                        )}
                      >
                        JSON Payload
                      </button>
                    </div>

                    {/* Console View (Clean white on black/slate theme) */}
                    <div className="p-4 h-60 overflow-y-auto space-y-4 font-mono text-[10px]">
                      {simLog.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-600 text-center py-20 italic">
                          <Terminal className="h-6 w-6 mb-2 text-slate-400 dark:text-slate-700 animate-pulse" />
                          <p>Console idle.<br />Select an event & dispatch above.</p>
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                          {terminalTab === 'stream' && simLog.map((log, i) => (
                            <div key={i} className="space-y-2 pb-3 border-b border-slate-100 dark:border-slate-900 last:border-0 last:pb-0">
                              <div className="flex justify-between items-center text-[9px] font-black text-slate-600 dark:text-slate-400">
                                <span>{log.type} Event</span>
                                <span>{log.timestamp}</span>
                              </div>
                              <div className="flex justify-between items-center text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-450 border border-emerald-500/20 px-2.5 py-1 rounded-lg font-bold">
                                <span>POST {webhookUrl.slice(0, 35)}...</span>
                                <span className="flex items-center gap-1"><Wifi className="h-3 w-3" /> 200 OK</span>
                              </div>
                              <div className="text-[9px] text-slate-650 dark:text-slate-400 space-y-1 bg-slate-100/50 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-900">
                                <p><span className="text-slate-400">Event:</span> <span className="font-bold">{log.event}</span></p>
                                <p><span className="text-slate-400">Signature:</span> <span className="break-all">{log.signature}</span></p>
                              </div>
                            </div>
                          ))}

                          {terminalTab === 'headers' && (
                            <div className="text-[9.5px] text-slate-700 dark:text-emerald-400 space-y-1.5 bg-slate-100/50 dark:bg-slate-900/40 p-3 rounded-lg border border-slate-200 dark:border-slate-900 leading-relaxed">
                              <p><span className="text-slate-400">HTTP/1.1</span> <span className="text-emerald-650 dark:text-emerald-400 font-bold">200 OK</span></p>
                              <p><span className="text-slate-400">Content-Type:</span> application/json</p>
                              <p><span className="text-slate-400">X-RTN-Signature:</span> {simLog[0].signature}</p>
                              <p><span className="text-slate-400">X-Event-Type:</span> {simLog[0].event}</p>
                              <p><span className="text-slate-400">User-Agent:</span> RTN-Webhook-Dispatcher/2.0</p>
                              <p><span className="text-slate-400">Connection:</span> keep-alive</p>
                            </div>
                          )}

                          {terminalTab === 'payload' && (
                            <pre className="text-[9px] text-slate-805 dark:text-emerald-350 leading-relaxed overflow-x-auto rounded-lg p-3 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-900">
                              {simLog[0].payload}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 bg-slate-50/50 dark:bg-slate-900/20 border-t border-slate-100 dark:border-slate-800/60">
              <div className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs text-slate-450 dark:text-slate-550 bg-slate-100/50 dark:bg-[#000000]/10 border border-slate-200 dark:border-slate-800/60">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-500" />
                <p className="leading-normal">
                  Verify payload models to test client billing wallet API hooks and auto-refund procedures under vehicle breakdown alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl p-16 text-center border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-slate-900/30 animate-in fade-in duration-300">
          <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-900 dark:text-white">No active gateway configured</p>
          <p className="text-xs text-slate-455 dark:text-slate-500 mt-1">Please select an integrated gateway or click 'Add Payment Provider' to begin.</p>
        </div>
      )}

      {/* ADD PAYMENT PROVIDER DIALOG MODAL */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border border-slate-250 dark:border-slate-700/50 bg-white dark:bg-slate-950 p-6 shadow-2xl">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800/60 pb-3">
            <DialogTitle className="text-[13px] font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Plus className="h-4.5 w-4.5 text-indigo-500" /> Add Payment Provider Integration
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleAddProvider} className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black uppercase text-slate-450 dark:text-slate-550 tracking-wider">Gateway Name</label>
              <input type="text" required placeholder="e.g. ACLEDA X-Pay Terminal, J Trust Royal Bank" value={newProvName} onChange={e => setNewProvName(e.target.value)}
                className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-905 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-[9px] font-black uppercase text-slate-450 dark:text-slate-555 tracking-wider">Gateway Bank Type</label>
              <select value={newProvType} onChange={e => setNewProvType(e.target.value)}
                className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-905 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40"
              >
                <option value="aba">ABA PayWay Gateway</option>
                <option value="khqr">KHQR Bakong Net</option>
                <option value="bakong">Bakong App / Core API</option>
                <option value="wing">Wing Bank API</option>
                <option value="acleda">ACLEDA Bank X-Pay</option>
                <option value="acleda-payway">ACLEDA PayWay</option>
                <option value="custom">Custom Web API Gateway</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] font-black uppercase text-slate-450 dark:text-slate-555 tracking-wider">Refund Callback Webhook URL</label>
              <input type="url" required placeholder="https://api.rtn-platform.com/v1/..." value={newProvWebhook} onChange={e => setNewProvWebhook(e.target.value)}
                className="w-full h-10 rounded-xl px-3 text-xs outline-none bg-slate-50 dark:bg-slate-905 border border-slate-200 dark:border-slate-800/60 text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500/40" />
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800/60">
              <button type="button" onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700/50 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/20 transition-all">
                Integrate Provider
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
