'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Settings2,
  Sliders,
  CreditCard,
  Shield,
  Save,
  CheckCircle2,
  DollarSign,
  MapPin,
  Car,
  Globe,
  Bell,
  Lock,
  ChevronDown,
  Database,
  Terminal,
  Activity,
  ToggleLeft,
  Key,
  Check,
  User,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { PageSection } from '@/components/page-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type ActiveTab = 'profile' | 'general' | 'currency' | 'payments' | 'security';

function SettingsContent() {
  const user = useAuthStore((state) => state.user);
  const userInitials = user?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase() || 'AD';
  
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as ActiveTab) || 'general';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  useEffect(() => {
    const tab = searchParams.get('tab') as ActiveTab;
    if (tab) setActiveTab(tab);
  }, [searchParams]);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [exchangeRateSaved, setExchangeRateSaved] = useState(false);
  const [conversionApplied, setConversionApplied] = useState(false);

  // Settings states
  // General Tab
  const [appLanguage, setAppLanguage] = useState('English');
  const [timezone, setTimezone] = useState('Asia/Phnom_Penh (GMT+7)');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [debugLogs, setDebugLogs] = useState(true);

  // Currency Tab
  const [exchangeRate, setExchangeRate] = useState('4100');

  // Calculator states
  const [calcUsd, setCalcUsd] = useState('10');

  // Payment Gateways Tab
  const [abaMerchantId, setAbaMerchantId] = useState('ABA_MERCH_0982');
  const [abaApiKey, setAbaApiKey] = useState('••••••••••••••••••••••••••••••••');
  const [khqrEnabled, setKhqrEnabled] = useState(true);
  const [abaSandbox, setAbaSandbox] = useState(true);
  const [wingEnabled, setWingEnabled] = useState(false);

  // Security Tab
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [twoFactorRequired, setTwoFactorRequired] = useState(true);
  const [backupFrequency, setBackupFrequency] = useState('Daily');

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'currency') {
      setExchangeRateSaved(true);
      setConversionApplied(false);
      showFeedback('Exchange rate saved. Apply updated conversion when ready.');
      return;
    }
    showFeedback('System configurations saved successfully!');
  };

  const handleApplyConversion = () => {
    if (!exchangeRateSaved) {
      showFeedback('Save the exchange rate before applying updated conversion.', 'error');
      return;
    }
    setConversionApplied(true);
    showFeedback('Updated USD/KHR conversion applied successfully!');
  };

  const calcKhr = parseFloat(calcUsd) ? (parseFloat(calcUsd) * parseFloat(exchangeRate)).toLocaleString() : '0';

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
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageSection
          eyebrow="System Configuration"
          title="System Settings"
          description="Adjust fare algorithms, configure local Cambodian payment gateways, adjust security policies, and manage general localized configurations."
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveTab('currency');
              showFeedback('Currency settings opened');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-650 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-950/75 dark:text-slate-300 dark:hover:border-slate-700"
          >
            <Globe className="h-3.5 w-3.5" />
            Open Currency Settings
          </button>
        </div>
      </div>

      {/* Settings Tab Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar Nav Buttons */}
        <div className="lg:col-span-3 space-y-1.5">
          {[
            { id: 'profile', label: 'My Profile', desc: 'Account & password', icon: User },
            { id: 'general', label: 'General Configuration', desc: 'Localization & features', icon: Settings2 },
            { id: 'currency', label: 'Currency Settings', desc: 'USD/KHR conversion', icon: Globe },
            { id: 'payments', label: 'Payment Gateways', desc: 'KHQR, ABA & Wing SDKs', icon: CreditCard },
            { id: 'security', label: 'Security & Access', desc: 'Access limits & logging', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={cn(
                  'w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left border transition-all duration-300',
                  isSelected
                    ? 'bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/20'
                    : 'bg-white/70 border-slate-200/50 hover:bg-slate-50 dark:bg-[#050b18]/80 dark:border-slate-900/40 dark:hover:bg-[#091122]'
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-300',
                    isSelected ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-900/60 dark:text-slate-400'
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className={cn('text-xs font-bold leading-none', isSelected ? 'text-white' : 'text-slate-800 dark:text-slate-200')}>
                    {tab.label}
                  </p>
                  <p className={cn('text-[10px] mt-1 leading-none font-medium', isSelected ? 'text-white/80' : 'text-slate-400 dark:text-slate-500')}>
                    {tab.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tab Panel Content Box */}
        <Card className="premium-glow-card lg:col-span-9 border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl transition-all duration-300">
          <CardHeader className="border-b border-slate-100/50 dark:border-slate-800/40 pb-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {activeTab === 'profile' && 'My Profile & Account'}
                {activeTab === 'general' && 'General Configuration'}
                {activeTab === 'currency' && 'Currency Conversion Settings'}
                {activeTab === 'payments' && 'Local Cambodian Payment Gateways'}
                {activeTab === 'security' && 'Security & Data Access Policies'}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSave} className="space-y-6">
              {/* ─── PROFILE TAB PANEL ──────────────────────────────────────── */}
              {activeTab === 'profile' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-xl font-bold text-white shadow-lg shrink-0">
                      {userInitials}
                    </div>
                    <div>
                      <button type="button" className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-8">
                        Upload New Picture
                      </button>
                      <p className="text-[10px] text-slate-400 mt-1">Recommended 256x256px JPG/PNG</p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Name</label>
                      <input type="text" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" defaultValue={user?.name || "Main Admin"} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Email Address</label>
                      <input type="email" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" defaultValue={user?.email || "admin@rtn-taxi.com"} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phone Number</label>
                      <input type="tel" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" defaultValue="+855 12 345 678" />
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-100 dark:border-slate-800/40 space-y-4">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">Change Password</h4>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Current Password</label>
                        <input type="password" placeholder="••••••••" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">New Password</label>
                        <input type="password" placeholder="••••••••" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Confirm Password</label>
                        <input type="password" placeholder="••••••••" className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── GENERAL TAB PANEL ──────────────────────────────────────── */}
              {activeTab === 'general' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Default App Language</label>
                      <div className="relative">
                        <select
                          value={appLanguage}
                          onChange={(e) => setAppLanguage(e.target.value)}
                          className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                        >
                          <option value="English">🇬🇧 English (Default)</option>
                          <option value="Khmer">🇰🇭 Khmer (Cambodia)</option>
                          <option value="French">🇫🇷 French</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">System Timezone</label>
                      <div className="relative">
                        <select
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                          className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                        >
                          <option value="Asia/Phnom_Penh (GMT+7)">🇰🇭 Phnom Penh (GMT+7)</option>
                          <option value="Asia/Singapore (GMT+8)">🇸🇬 Singapore (GMT+8)</option>
                          <option value="UTC">🌍 Greenwich Mean Time (UTC)</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* System maintenance mode toggler */}
                  <div className="rounded-xl border border-slate-200/50 dark:border-slate-800/60 p-4 bg-slate-50/50 dark:bg-slate-900/20 flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 shrink-0 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                        <Activity className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">System Maintenance Mode</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed max-w-xl">
                          Offline match engines and push in-app alerts. Only authorized admin roles will be able to log in or initiate ride matching services.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMaintenanceMode((v) => !v)}
                      className={cn(
                        'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out',
                        maintenanceMode ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out',
                          maintenanceMode ? 'translate-x-5' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>

                  {/* Logging options */}
                  <div className="rounded-xl border border-slate-200/50 dark:border-slate-800/60 p-4 bg-slate-50/50 dark:bg-slate-900/20 flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 shrink-0 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                        <Terminal className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Verbose Debug Logging</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed max-w-xl">
                          Write extensive JSON logs to the monitoring dashboard for API Matching and payment reconciliations. Turns off automatically in 7 days.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDebugLogs((v) => !v)}
                      className={cn(
                        'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out',
                        debugLogs ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out',
                          debugLogs ? 'translate-x-5' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* Currency Settings Tab Panel */}
              {activeTab === 'currency' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="grid gap-3 md:grid-cols-4">
                    {[
                      { label: 'Open Currency Settings', done: true, icon: Globe },
                      { label: 'Update USD/KHR Exchange Rate', done: true, icon: DollarSign },
                      { label: 'Save Exchange Rate', done: exchangeRateSaved, icon: Save },
                      { label: 'Apply Updated Conversion', done: conversionApplied, icon: CheckCircle2 },
                    ].map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div
                          key={step.label}
                          className={cn(
                            'rounded-xl border p-3 transition-all',
                            step.done
                              ? 'border-sky-500/30 bg-sky-500/5 text-sky-600 dark:text-sky-400'
                              : 'border-slate-200/70 bg-slate-50/60 text-slate-400 dark:border-slate-800 dark:bg-slate-900/30'
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-black', step.done ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-slate-800')}>
                              {step.done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                            </span>
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <p className="mt-2 text-[10px] font-black uppercase tracking-wider">{step.label}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-slate-200/50 bg-slate-50/50 p-4 dark:border-slate-800/60 dark:bg-slate-900/20">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">USD / KHR Exchange Rate</label>
                        <input
                          type="number"
                          required
                          value={exchangeRate}
                          onChange={(e) => {
                            setExchangeRate(e.target.value);
                            setExchangeRateSaved(false);
                            setConversionApplied(false);
                          }}
                          className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-white text-xs font-bold text-slate-850 outline-none focus:border-sky-500 dark:border-slate-800/80 dark:bg-slate-950 dark:text-slate-100 font-mono"
                        />
                      </div>
                      <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
                        <p className="text-[10px] font-black uppercase tracking-wider text-sky-500">Active Conversion Preview</p>
                        <p className="mt-2 text-lg font-black text-slate-900 dark:text-white">
                          1 USD = {Number(exchangeRate || 0).toLocaleString()} KHR
                        </p>
                        <p className="text-[10px] text-slate-400">
                          This value is used by passenger fares, driver payouts, and payment reconciliation displays after applying conversion.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-500/20 bg-gradient-to-br from-[#76e026]/5 to-transparent p-4 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4.5 w-4.5 text-emerald-500" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-white leading-none">USD / KHR Exchange Converter</h4>
                        <p className="text-[9px] text-slate-400 mt-0.5">Real-time local currency translation preview</p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 items-center">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Input USD Amount</span>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={calcUsd}
                            onChange={(e) => setCalcUsd(e.target.value)}
                            className="w-full h-9 pl-7 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-bold font-mono"
                          />
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">Converted KHR Amount</span>
                        <span className="text-sm font-black text-emerald-500 font-mono block mt-1">
                          ៛ {calcKhr} KHR
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ─── PAYMENTS TAB PANEL ─────────────────────────────────────── */}
              {activeTab === 'payments' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="rounded-xl border border-slate-200/50 dark:border-slate-800/60 p-4 bg-slate-50/50 dark:bg-slate-900/20 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200/30 pb-3 dark:border-slate-800/30">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">ABA Pay integration</p>
                      </div>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-500">Live Gateway</span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Merchant Account ID</label>
                        <input
                          type="text"
                          required
                          value={abaMerchantId}
                          onChange={(e) => setAbaMerchantId(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-mono text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Gateway Private API Key</label>
                        <div className="relative">
                          <input
                            type="password"
                            required
                            value={abaApiKey}
                            onChange={(e) => setAbaApiKey(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-mono text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                          />
                          <Key className="absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Sandbox environment active for verification checks</p>
                      <button
                        type="button"
                        onClick={() => setAbaSandbox((v) => !v)}
                        className={cn(
                          'relative inline-flex h-4.5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out',
                          abaSandbox ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                        )}
                      >
                        <span
                          className={cn(
                            'pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition duration-200 ease-in-out',
                            abaSandbox ? 'translate-x-4.5' : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {/* KHQR & Wing Checkboxes */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setKhqrEnabled((v) => !v)}
                      className={cn(
                        'flex items-center justify-between p-4 rounded-xl border text-left transition',
                        khqrEnabled
                          ? 'bg-emerald-500/5 border-emerald-500/30 text-slate-800 dark:text-slate-200'
                          : 'bg-slate-50/50 border-slate-200/60 text-slate-400 dark:bg-slate-900/20 dark:border-slate-800/60'
                      )}
                    >
                      <div>
                        <p className="text-xs font-bold">KHQR Static & Dynamic QR</p>
                        <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Supports scan to pay with any local bank</p>
                      </div>
                      <div className={cn('h-4 w-4 rounded-full border flex items-center justify-center', khqrEnabled ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300')}>
                        {khqrEnabled && <Check className="h-2.5 w-2.5" />}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setWingEnabled((v) => !v)}
                      className={cn(
                        'flex items-center justify-between p-4 rounded-xl border text-left transition',
                        wingEnabled
                          ? 'bg-emerald-500/5 border-emerald-500/30 text-slate-800 dark:text-slate-200'
                          : 'bg-slate-50/50 border-slate-200/60 text-slate-400 dark:bg-slate-900/20 dark:border-slate-800/60'
                      )}
                    >
                      <div>
                        <p className="text-xs font-bold">Wing SDK Payments</p>
                        <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">Allow passengers to secure checkout via Wing App</p>
                      </div>
                      <div className={cn('h-4 w-4 rounded-full border flex items-center justify-center', wingEnabled ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300')}>
                        {wingEnabled && <Check className="h-2.5 w-2.5" />}
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* ─── SECURITY TAB PANEL ─────────────────────────────────────── */}
              {activeTab === 'security' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Admin Session Timeout (Minutes)</label>
                      <input
                        type="number"
                        required
                        value={sessionTimeout}
                        onChange={(e) => setSessionTimeout(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200/80 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Database Backup Frequency</label>
                      <div className="relative">
                        <select
                          value={backupFrequency}
                          onChange={(e) => setBackupFrequency(e.target.value)}
                          className="w-full h-10 appearance-none rounded-xl border border-slate-200/80 bg-slate-50 pl-3 pr-9 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200"
                        >
                          <option value="Hourly">⚡ Hourly Replication</option>
                          <option value="Daily">📅 Daily Snapshot (04:00 AM)</option>
                          <option value="Weekly">📆 Weekly Full Audit</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/50 dark:border-slate-800/60 p-4 bg-slate-50/50 dark:bg-slate-900/20 flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 shrink-0 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                        <Lock className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Require Two-Factor Authentication</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed max-w-xl">
                          Enforce mandatory Google Authenticator 2FA credentials check for all admin logins and pricing update actions.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTwoFactorRequired((v) => !v)}
                      className={cn(
                        'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out',
                        twoFactorRequired ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out',
                          twoFactorRequired ? 'translate-x-5' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* Action buttons footer */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/40">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white font-bold transition-all dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-950 rounded-lg px-4 gap-1.5 text-xs h-9"
                >
                  <Save className="h-4 w-4" />
                  {activeTab === 'currency'
                    ? 'Save Exchange Rate'
                    : 'Save configurations'}
                </button>
                {activeTab === 'currency' && (
                  <button
                    type="button"
                    onClick={handleApplyConversion}
                    className={cn(
                      'flex-1 sm:flex-initial h-11 px-6 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98]',
                      exchangeRateSaved
                        ? 'bg-[#76e026] hover:bg-[#68ca1e] text-slate-950 shadow-[0_4px_12px_rgba(118,224,38,0.3)]'
                        : 'bg-slate-200 text-slate-500 shadow-none dark:bg-slate-800 dark:text-slate-400'
                    )}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Apply Updated Conversion
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'currency') {
                      setExchangeRateSaved(false);
                      setConversionApplied(false);
                    }
                    showFeedback('Configurations reset to factory defaults', 'error');
                  }}
                  className="h-11 px-4 border border-slate-200/80 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 rounded-xl text-xs font-semibold transition"
                >
                  Reset Defaults
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
