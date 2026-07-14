'use client';

import { useState, useEffect } from 'react';
import { 
  Server, Save, Key, MapPin, Bell, Phone, Send, AlertTriangle, ShieldCheck, Info, Globe, Settings, DollarSign
} from 'lucide-react';
import { useUIStore } from '@/store/ui';
import { logDeveloperAction } from '../../admin/terminals/mock-db';
import { api } from '@/lib/axios';


// ─── Interfaces ──────────────────────────────────────────────────────────────
export interface SystemConfigs {
  appName: string;
  appMode: 'Live' | 'Maintenance' | 'Staging';
  currency: 'USD' | 'KHR';
  supportEmail: string;

  mapProvider: 'Google' | 'Mapbox' | 'OpenStreetMap';
  googleMapsKey: string;
  mapboxToken: string;
  defaultLat: string;
  defaultLng: string;

  smsProvider: 'CambodiaSMS' | 'Twilio' | 'Sinch';
  smsGatewayUrl: string;
  smsApiKey: string;
  smsSenderId: string;

  fcmSecret: string;
  enablePush: boolean;
  enableEmail: boolean;
  enableSms: boolean;

  telegramHookUrl: string;
  telegramChatId: string;
  broadcastSystem: boolean;
  broadcastCashier: boolean;
  broadcastRides: boolean;
  broadcastSecurity: boolean;

  sessionTimeout: string;
  failedLockouts: string;
  mfaEnforced: boolean;
  passwordStrength: 'Simple' | 'Strong' | 'Strict';
  ipWhitelist: string;
}

// ─── Default Initial Configs ──────────────────────────────────────────────────
const DEFAULT_CONFIGS: SystemConfigs = {
  appName: 'RTN Taxi Operations Console',
  appMode: 'Live',
  currency: 'USD',
  supportEmail: 'tech-operations@rtn-taxi.com.kh',

  mapProvider: 'Google',
  googleMapsKey: 'AIzaSyA1b2c3d4e5f6g7h8i9j0k_rtn_map',
  mapboxToken: 'pk.eyJ1IjoicnRuLXRheGkiLCJhIjoiY2x4MWJj...',
  defaultLat: '11.5564',
  defaultLng: '104.9282',

  smsProvider: 'CambodiaSMS',
  smsGatewayUrl: 'https://api.cambodiasmsgateway.com.kh/v1/send',
  smsApiKey: 'csg_api_key_live_2026_secured',
  smsSenderId: 'RTN_TAXI',

  fcmSecret: 'fcm:service-account:key-rtn-delivery-firebase',
  enablePush: true,
  enableEmail: true,
  enableSms: false,

  telegramHookUrl: 'https://api.telegram.org/bot77884422:rtn-alerts-bot/sendMessage',
  telegramChatId: '-100220304050',
  broadcastSystem: true,
  broadcastCashier: true,
  broadcastRides: false,
  broadcastSecurity: true,

  sessionTimeout: '30',
  failedLockouts: '5',
  mfaEnforced: true,
  passwordStrength: 'Strong',
  ipWhitelist: '103.16.26.0/24, 127.0.0.1'
};

const INPUT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 placeholder-slate-700 outline-none transition-all';
const INPUT_STYLE: React.CSSProperties = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' };
const LABEL_CLS = 'block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5';
const SELECT_CLS = 'w-full h-10 rounded-xl px-3 text-[12px] text-slate-200 outline-none transition-all bg-slate-900 border border-slate-800';

export default function DeveloperConfigPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'global' | 'map' | 'notif' | 'sms' | 'telegram' | 'security'>('global');

  // Config States
  const [appName, setAppName] = useState(DEFAULT_CONFIGS.appName);
  const [appMode, setAppMode] = useState(DEFAULT_CONFIGS.appMode);
  const [currency, setCurrency] = useState(DEFAULT_CONFIGS.currency);
  const [supportEmail, setSupportEmail] = useState(DEFAULT_CONFIGS.supportEmail);

  const [mapProvider, setMapProvider] = useState(DEFAULT_CONFIGS.mapProvider);
  const [googleMapsKey, setGoogleMapsKey] = useState(DEFAULT_CONFIGS.googleMapsKey);
  const [mapboxToken, setMapboxToken] = useState(DEFAULT_CONFIGS.mapboxToken);
  const [defaultLat, setDefaultLat] = useState(DEFAULT_CONFIGS.defaultLat);
  const [defaultLng, setDefaultLng] = useState(DEFAULT_CONFIGS.defaultLng);

  const [smsProvider, setSmsProvider] = useState(DEFAULT_CONFIGS.smsProvider);
  const [smsGatewayUrl, setSmsGatewayUrl] = useState(DEFAULT_CONFIGS.smsGatewayUrl);
  const [smsApiKey, setSmsApiKey] = useState(DEFAULT_CONFIGS.smsApiKey);
  const [smsSenderId, setSmsSenderId] = useState(DEFAULT_CONFIGS.smsSenderId);

  const [fcmSecret, setFcmSecret] = useState(DEFAULT_CONFIGS.fcmSecret);
  const [enablePush, setEnablePush] = useState(DEFAULT_CONFIGS.enablePush);
  const [enableEmail, setEnableEmail] = useState(DEFAULT_CONFIGS.enableEmail);
  const [enableSms, setEnableSms] = useState(DEFAULT_CONFIGS.enableSms);

  const [telegramHookUrl, setTelegramHookUrl] = useState(DEFAULT_CONFIGS.telegramHookUrl);
  const [telegramChatId, setTelegramChatId] = useState(DEFAULT_CONFIGS.telegramChatId);
  const [broadcastSystem, setBroadcastSystem] = useState(DEFAULT_CONFIGS.broadcastSystem);
  const [broadcastCashier, setBroadcastCashier] = useState(DEFAULT_CONFIGS.broadcastCashier);
  const [broadcastRides, setBroadcastRides] = useState(DEFAULT_CONFIGS.broadcastRides);
  const [broadcastSecurity, setBroadcastSecurity] = useState(DEFAULT_CONFIGS.broadcastSecurity);

  const [sessionTimeout, setSessionTimeout] = useState(DEFAULT_CONFIGS.sessionTimeout);
  const [failedLockouts, setFailedLockouts] = useState(DEFAULT_CONFIGS.failedLockouts);
  const [mfaEnforced, setMfaEnforced] = useState(DEFAULT_CONFIGS.mfaEnforced);
  const [passwordStrength, setPasswordStrength] = useState(DEFAULT_CONFIGS.passwordStrength);
  const [ipWhitelist, setIpWhitelist] = useState(DEFAULT_CONFIGS.ipWhitelist);

  // Live NestJS AppConfig States
  const [detourSurcharge, setDetourSurcharge] = useState(0.50);
  const [maxDetourKm, setMaxDetourKm] = useState(2.0);

  // Hydrate states
  useEffect(() => {
    // 1. Fetch live NestJS app configuration
    api.get('/api/fleet/system-configs')
      .then(res => {
        if (res?.data) {
          setDetourSurcharge(res.data.detourSurchargeUSD ?? 0.50);
          setMaxDetourKm(res.data.maxDetourKm ?? 2.0);
        }
      })
      .catch(err => {
        console.warn('[Config API] Live system-configs connection skipped, sandbox active:', err);
      });

    // 2. Load LocalStorage parameters
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('rtn_platform_sys_configs');
      if (stored) {
        try {
          const p = JSON.parse(stored) as SystemConfigs;
          if (p.appName) setAppName(p.appName);
          if (p.appMode) setAppMode(p.appMode);
          if (p.currency) setCurrency(p.currency);
          if (p.supportEmail) setSupportEmail(p.supportEmail);

          if (p.mapProvider) setMapProvider(p.mapProvider);
          if (p.googleMapsKey) setGoogleMapsKey(p.googleMapsKey);
          if (p.mapboxToken) setMapboxToken(p.mapboxToken);
          if (p.defaultLat) setDefaultLat(p.defaultLat);
          if (p.defaultLng) setDefaultLng(p.defaultLng);

          if (p.smsProvider) setSmsProvider(p.smsProvider);
          if (p.smsGatewayUrl) setSmsGatewayUrl(p.smsGatewayUrl);
          if (p.smsApiKey) setSmsApiKey(p.smsApiKey);
          if (p.smsSenderId) setSmsSenderId(p.smsSenderId);

          if (p.fcmSecret) setFcmSecret(p.fcmSecret);
          setEnablePush(p.enablePush ?? DEFAULT_CONFIGS.enablePush);
          setEnableEmail(p.enableEmail ?? DEFAULT_CONFIGS.enableEmail);
          setEnableSms(p.enableSms ?? DEFAULT_CONFIGS.enableSms);

          if (p.telegramHookUrl) setTelegramHookUrl(p.telegramHookUrl);
          if (p.telegramChatId) setTelegramChatId(p.telegramChatId);
          setBroadcastSystem(p.broadcastSystem ?? DEFAULT_CONFIGS.broadcastSystem);
          setBroadcastCashier(p.broadcastCashier ?? DEFAULT_CONFIGS.broadcastCashier);
          setBroadcastRides(p.broadcastRides ?? DEFAULT_CONFIGS.broadcastRides);
          setBroadcastSecurity(p.broadcastSecurity ?? DEFAULT_CONFIGS.broadcastSecurity);

          if (p.sessionTimeout) setSessionTimeout(p.sessionTimeout);
          if (p.failedLockouts) setFailedLockouts(p.failedLockouts);
          setMfaEnforced(p.mfaEnforced ?? DEFAULT_CONFIGS.mfaEnforced);
          if (p.passwordStrength) setPasswordStrength(p.passwordStrength);
          if (p.ipWhitelist) setIpWhitelist(p.ipWhitelist);
        } catch {}
      }
    }
  }, []);

  const handleSaveConfigs = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: SystemConfigs = {
      appName, appMode, currency, supportEmail,
      mapProvider, googleMapsKey, mapboxToken, defaultLat, defaultLng,
      smsProvider, smsGatewayUrl, smsApiKey, smsSenderId,
      fcmSecret, enablePush, enableEmail, enableSms,
      telegramHookUrl, telegramChatId, broadcastSystem, broadcastCashier, broadcastRides, broadcastSecurity,
      sessionTimeout, failedLockouts, mfaEnforced, passwordStrength, ipWhitelist
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('rtn_platform_sys_configs', JSON.stringify(payload));
    }

    try {
      await api.put('/api/fleet/system-configs', {
        detourSurchargeUSD: parseFloat(detourSurcharge.toString()) || 0,
        maxDetourKm: parseFloat(maxDetourKm.toString()) || 0
      });
      addToast({ title: 'Config Saved', message: 'Platform global configurations synchronized with backend.', type: 'success' });
    } catch (err) {
      addToast({ title: 'Sandbox Mode Active', message: 'Configurations saved locally.', type: 'info' });
    }
    
    logDeveloperAction(
      'SuperAdmin Dev', 
      'Save System Configurations', 
      `Modified configs under ${activeTab.toUpperCase()} section. Enforced new credentials/security gates.`, 
      'System'
    );
  };

  const CARD_STYLE: React.CSSProperties = { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' };
  const HEADER_STYLE: React.CSSProperties = { borderBottom: '1px solid rgba(255,255,255,0.06)' };

  return (
    <div className="flex flex-col flex-1 gap-6">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold text-emerald-500/80 uppercase tracking-[0.2em] mb-2">Platform Config</p>
        <h1 className="text-2xl font-black text-white tracking-tight">System Configuration</h1>
        <p className="text-[13px] text-slate-600 mt-1.5">
          Manage system parameters, map routing engines, alert notification endpoints, SMS gateway carriers, Telegram log broadsheets, and global security policies.
        </p>
      </div>

      {/* Tabs Menu */}
      <div className="flex rounded-xl overflow-hidden gap-0.5 p-1 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-white/[0.02] self-start">
        {[
          { key: 'global', label: 'Global Settings', icon: Globe },
          { key: 'map', label: 'Map Providers', icon: MapPin },
          { key: 'notif', label: 'Notifications', icon: Bell },
          { key: 'sms', label: 'SMS Gateways', icon: Phone },
          { key: 'telegram', label: 'Telegram Logs', icon: Send },
          { key: 'security', label: 'Security & Policies', icon: ShieldCheck },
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

      <form onSubmit={handleSaveConfigs} className="space-y-6 max-w-4xl">
        <div className="rounded-2xl overflow-hidden" style={CARD_STYLE}>
          
          {/* TAB 1: Global Application Settings */}
          {activeTab === 'global' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <Globe className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">Global App Configurations</span>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Console Brand Name</label>
                    <input type="text" value={appName} onChange={e => setAppName(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Primary Operational Environment</label>
                    <select value={appMode} onChange={e => setAppMode(e.target.value as any)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="Live">Live / Production</option>
                      <option value="Maintenance">Maintenance Mode (Block Operators)</option>
                      <option value="Staging">Staging / Development Sandbox</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Default Core Currency</label>
                    <select value={currency} onChange={e => setCurrency(e.target.value as any)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="USD">USD ($) — Standard</option>
                      <option value="KHR">KHR (៛) — Riel</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Tech Support Contact Email</label>
                    <input type="email" value={supportEmail} onChange={e => setSupportEmail(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Detour Surcharge (USD)</label>
                    <input type="number" step="0.01" value={detourSurcharge} onChange={e => setDetourSurcharge(parseFloat(e.target.value) || 0)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Max Detour Distance (KM)</label>
                    <input type="number" step="0.1" value={maxDetourKm} onChange={e => setMaxDetourKm(parseFloat(e.target.value) || 0)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: Map Provider Settings */}
          {activeTab === 'map' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <MapPin className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">Map & Location Providers</span>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className={LABEL_CLS}>Active Map Engine</label>
                  <select value={mapProvider} onChange={e => setMapProvider(e.target.value as any)} className={SELECT_CLS} style={INPUT_STYLE}>
                    <option value="Google">Google Maps API (Default)</option>
                    <option value="Mapbox">Mapbox GL SDK</option>
                    <option value="OpenStreetMap">OpenStreetMap / Leaflet (Self-hosted)</option>
                  </select>
                </div>

                {mapProvider === 'Google' && (
                  <div>
                    <label className={LABEL_CLS}>Google Maps API Key</label>
                    <input type="text" value={googleMapsKey} onChange={e => setGoogleMapsKey(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                )}

                {mapProvider === 'Mapbox' && (
                  <div>
                    <label className={LABEL_CLS}>Mapbox Access Token</label>
                    <input type="text" value={mapboxToken} onChange={e => setMapboxToken(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Default Center Latitude</label>
                    <input type="text" value={defaultLat} onChange={e => setDefaultLat(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Default Center Longitude</label>
                    <input type="text" value={defaultLng} onChange={e => setDefaultLng(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: Notification Settings */}
          {activeTab === 'notif' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <Bell className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">System Alert & Push Notifications</span>
              </div>
              <div className="p-5 space-y-5">
                <div>
                  <label className={LABEL_CLS}>Firebase Service Account Secret (FCM)</label>
                  <input type="password" value={fcmSecret} onChange={e => setFcmSecret(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                </div>

                <div className="space-y-3">
                  <label className={LABEL_CLS}>Enabled Notification Channels</label>
                  <div className="space-y-2">
                    {[
                      { key: 'push', label: 'Push Notifications (FCM)', state: enablePush, setter: setEnablePush, desc: 'Send real-time alerts directly to operator browser tabs and driver applications.' },
                      { key: 'email', label: 'Email Notifications (SMTP)', state: enableEmail, setter: setEnableEmail, desc: 'Deliver weekly transaction digests and PDF logs to support emails.' },
                      { key: 'sms', label: 'Backup SMS Alerts (Gateway)', state: enableSms, setter: setEnableSms, desc: 'Forward security lockout alerts to administrators via backup SMS gateway.' }
                    ].map(ch => (
                      <div key={ch.key} className="flex items-start justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div>
                          <p className="text-xs font-bold text-white">{ch.label}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">{ch.desc}</p>
                        </div>
                        <button type="button" onClick={() => ch.setter(!ch.state)}
                          className={`relative h-5 w-10 shrink-0 rounded-full transition-all duration-200 mt-0.5 ${ch.state ? 'bg-emerald-500' : 'bg-white/10'}`}>
                          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${ch.state ? 'left-5.5' : 'left-0.5'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 4: SMS Provider Settings */}
          {activeTab === 'sms' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <Phone className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">SMS Gateway Configuration</span>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Active SMS Provider</label>
                    <select value={smsProvider} onChange={e => setSmsProvider(e.target.value as any)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="CambodiaSMS">Cambodia SMS Gateway (Regional)</option>
                      <option value="Twilio">Twilio API</option>
                      <option value="Sinch">Sinch Carrier</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Custom SMS Sender ID</label>
                    <input type="text" value={smsSenderId} onChange={e => setSmsSenderId(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className={LABEL_CLS}>Gateway Endpoint URL</label>
                    <input type="text" value={smsGatewayUrl} onChange={e => setSmsGatewayUrl(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>API Secret/Key</label>
                    <input type="password" value={smsApiKey} onChange={e => setSmsApiKey(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 5: Telegram Integration Settings */}
          {activeTab === 'telegram' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <Send className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">Telegram Broadcast Alerts</span>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className={LABEL_CLS}>Bot HTTP Webhook Token</label>
                    <input type="text" value={telegramHookUrl} onChange={e => setTelegramHookUrl(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Destination Chat ID</label>
                    <input type="text" value={telegramChatId} onChange={e => setTelegramChatId(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} required />
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <label className={LABEL_CLS}>Alert Broadcasting Channels</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'System Deployments', state: broadcastSystem, setter: setBroadcastSystem, desc: 'Log code deployments, custom flags updates.' },
                      { label: 'Cashier Audit Exceptions', state: broadcastCashier, setter: setBroadcastCashier, desc: 'Log cash mismatch triggers, bank payouts.' },
                      { label: 'Ride Operations Alerts', state: broadcastRides, setter: setBroadcastRides, desc: 'Log live dispatch corridor issues.' },
                      { label: 'Security & Access Warnings', state: broadcastSecurity, setter: setBroadcastSecurity, desc: 'Log failed auth logs, revoked sessions.' }
                    ].map(ch => (
                      <div key={ch.label} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5">
                        <div className="max-w-[200px]">
                          <p className="text-xs font-bold text-white">{ch.label}</p>
                          <p className="text-[9px] text-slate-500 mt-0.5">{ch.desc}</p>
                        </div>
                        <button type="button" onClick={() => ch.setter(!ch.state)}
                          className={`relative h-5 w-10 shrink-0 rounded-full transition-all duration-200 ${ch.state ? 'bg-emerald-500' : 'bg-white/10'}`}>
                          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${ch.state ? 'left-5.5' : 'left-0.5'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 6: Security Policies */}
          {activeTab === 'security' && (
            <>
              <div className="flex items-center gap-2 px-5 py-4" style={HEADER_STYLE}>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-[12px] font-bold text-white uppercase tracking-wider">Security & Authorization Policies</span>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>Developer Session Idle Timeout</label>
                    <select value={sessionTimeout} onChange={e => setSessionTimeout(e.target.value)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="15">15 minutes (Highly Secure)</option>
                      <option value="30">30 minutes (Standard)</option>
                      <option value="60">60 minutes</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Failed Auth Lockout Threshold</label>
                    <select value={failedLockouts} onChange={e => setFailedLockouts(e.target.value)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="3">3 Attempts (Revokes Immediately)</option>
                      <option value="5">5 Attempts (Standard)</option>
                      <option value="10">10 Attempts</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLS}>MFA Enforcement Policy</label>
                    <select value={mfaEnforced ? 'Yes' : 'No'} onChange={e => setMfaEnforced(e.target.value === 'Yes')} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="Yes">Enforce SMS OTP / 2FA Verification (Required)</option>
                      <option value="No">Allow Password-Only Access (Dev Sandbox Only)</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Client Password Complexity</label>
                    <select value={passwordStrength} onChange={e => setPasswordStrength(e.target.value as any)} className={SELECT_CLS} style={INPUT_STYLE}>
                      <option value="Simple">Simple (6+ Characters)</option>
                      <option value="Strong">Strong (8+ Char, Numbers & Caps)</option>
                      <option value="Strict">Strict (12+ Char, Caps, Specials & Expiry)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLS}>Allowed Admin IP Whitelist (CSV)</label>
                  <input type="text" value={ipWhitelist} onChange={e => setIpWhitelist(e.target.value)} className={INPUT_CLS} style={INPUT_STYLE} placeholder="e.g. 192.168.1.1, 103.16.26.0/24" />
                </div>
              </div>
            </>
          )}

        </div>

        {/* Action Button */}
        <button type="submit"
          className="w-full h-12 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 20px rgba(16,185,129,0.25)' }}>
          <Save className="h-4 w-4" /> Save System Configuration Secrets
        </button>
      </form>

      {/* Info warning */}
      <div className="flex items-start gap-2 rounded-xl px-4 py-3 text-[11px] text-amber-400 max-w-4xl"
        style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 animate-bounce" style={{ animationDuration: '3s' }} />
        <p>
          Updating system configurations alters active API connectors across Cambodia SMS Gateway, Telegram, Map engines, and security thresholds instantly. Changes are logged to the platform owner logs.
        </p>
      </div>
    </div>
  );
}
