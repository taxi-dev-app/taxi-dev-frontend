'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  Shield, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Activity, 
  Server,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Key,
  Smartphone,
  RotateCw
} from 'lucide-react';

import { api } from '@/lib/axios';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { getClientOrganizations, logDevLoginAttempt, addDevSession } from '../admin/terminals/mock-db';

export default function LoginPage() {
  const [view, setView] = useState<'login' | 'dev_2fa'>('login');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0); // seconds remaining before resend allowed

  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeRides, setActiveRides] = useState(1482);
  const [ping, setPing] = useState(12);

  const setToken = useAuthStore((state) => state.setToken);
  const setUser = useAuthStore((state) => state.setUser);
  const setExpiresAt = useAuthStore((state) => state.setExpiresAt);
  const router = useRouter();

  // Multi-tenant status tracking
  const [tenantStatus, setTenantStatus] = useState<'Active' | 'Suspended' | null>(null);
  const [tenantName, setTenantName] = useState('');

  // 2FA state hooks for Platform Owner
  const [pin, setPin] = useState('');
  const [is2FAVerifying, setIs2FAVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hostname = window.location.hostname;
    const params = new URLSearchParams(window.location.search);
    const subParam = params.get('subdomain') || params.get('tenant');
    const orgs = getClientOrganizations();

    // Match subdomain by hostname or query param
    let matchedOrg = orgs.find(o => 
      hostname.includes(o.subdomain) || 
      (subParam && o.subdomain.includes(subParam))
    );

    if (matchedOrg) {
      setTenantStatus(matchedOrg.status);
      setTenantName(matchedOrg.name);
    } else {
      setTenantStatus(null);
      setTenantName('');
    }
  }, []);

  // Developer 2FA Countdown Timer
  useEffect(() => {
    if (view !== 'dev_2fa') return;
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [view, timeLeft]);

  // OTP Resend Cooldown Timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Legacy forgot password logic removed

  useEffect(() => {
    const telemetryInterval = setInterval(() => {
      setActiveRides((prev) => prev + Math.floor((Math.random() - 0.5) * 6));
      setPing((prev) => Math.max(8, Math.min(22, prev + Math.floor((Math.random() - 0.5) * 4))));
    }, 3000);
    return () => clearInterval(telemetryInterval);
  }, []);

  const validate = () => {
    if (!phone) { setFormError('Phone number is required.'); return false; }
    if (phone.length < 8) { setFormError('Enter a valid phone number.'); return false; }
    if (isOtpSent && (!otp || otp.length !== 6)) { setFormError('Enter a valid 6-digit OTP code.'); return false; }
    return true;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;
    setLoading(true);

    // Tenant Admin Mock Login Bypass (Only active in local development)
    if (process.env.NODE_ENV === 'development' && phone === '010111222' && isOtpSent && otp === '123456') {
      try {
        const res = await fetch('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: '010111222', otp: '123456' }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `HTTP ${res.status}`);
        }
        const data = await res.json();
        setToken(data.accessToken);
        setUser({ name: data.user.name, phone: data.user.phone, role: data.user.role?.toLowerCase() });
        setExpiresAt(Date.now() + 3600 * 1000);
        router.push('/admin/dashboard');
      } catch (err: any) {
        // Fallback to local dev session if backend fetch fails or OTP_BYPASS is not active
        setToken('dev_mock_admin_jwt_token_2026');
        setUser({ name: 'RTN Dev Admin', phone: '010111222', role: 'admin' });
        setExpiresAt(Date.now() + 3600 * 1000);
        router.push('/admin/dashboard');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Platform Owner/Developer Unified Login Trigger
    if (
      (phone === '099999999' && isOtpSent && otp === '882194') ||
      (phone === '088888888' && isOtpSent && otp === '882194')
    ) {
      logDevLoginAttempt(phone, 'PENDING_2FA', 'Credentials matched. Dispatched OTP code challenge via SMS.');
      setLoading(false);
      setView('dev_2fa');
      setTimeLeft(60);
      return;
    }

    // Multi-tenant check: Block suspended client organizations
    const orgs = getClientOrganizations();
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const subParam = params?.get('subdomain') || params?.get('tenant');

    let matchedOrg = orgs.find(o => 
      hostname.includes(o.subdomain) || 
      (subParam && o.subdomain.includes(subParam))
    );

    if (matchedOrg && matchedOrg.status === 'Suspended') {
      setFormError(`Organization "${matchedOrg.name}" is Suspended. Admin access is revoked.`);
      setLoading(false);
      return;
    }

    try {
      if (!isOtpSent) {
        // Dev bypass: phones ending in known magic suffixes skip request-otp
        const isDevBypass = phone === '010111222' || phone === '088888888' || phone === '099999999';
        if (!isDevBypass) {
          await api.post('/api/auth/request-otp', { phone, channel: 'sms' });
          setResendCooldown(60);
        }
        setIsOtpSent(true);
      } else {
        const response = await api.post('/api/auth/login', { phone, otp });
        const { accessToken, user } = response.data;
        setToken(accessToken);
        setUser({ name: user.name, phone: user.phone, role: user.role?.toLowerCase() });
        setExpiresAt(Date.now() + 3600 * 1000);
        if (user.role?.toLowerCase() === 'cashier') {
          router.push('/cashier/dashboard');
        } else {
          router.push('/admin/dashboard');
        }
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handle2FAVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (pin.length !== 6) {
      setFormError('The 2FA token must be exactly 6 digits.');
      return;
    }

    setIs2FAVerifying(true);
    setTimeout(() => {
      if (pin === '882194' || pin === '123456') {
        const token = `dev_tkn_${Math.random().toString(36).substring(2)}`;
        const loginTime = new Date().toISOString();
        if (typeof window !== 'undefined') {
          localStorage.setItem('rtn_dev_session', JSON.stringify({
            ownerPhone: phone,
            loggedInAt: loginTime,
            token: token,
            is2FAVerified: true
          }));
          
          addDevSession({
            email: phone, // Mock fallback
            token: token,
            loggedInAt: loginTime,
            ipAddress: '103.16.26.194',
            device: 'Chrome on Windows (Simulated)',
            location: 'Phnom Penh, KH'
          });
        }
        logDevLoginAttempt(phone, 'SUCCESS', '2FA authentication succeeded. Console access granted.');
        setIs2FAVerifying(false);
        router.push('/developer/dashboard');
      } else {
        logDevLoginAttempt(phone, 'FAILED_2FA', 'Verification failed. Incorrect OTP code challenge response.');
        setIs2FAVerifying(false);
        setFormError('Verification Failed. Cryptographic OTP code mismatch.');
      }
    }, 1200);
  };

  const handleAutoFill = () => {
    setPhone('010111222');
    setOtp('123456');
    setIsOtpSent(true);
    setFormError('');
  };

  const handleSuperAdminFill = () => {
    setPhone('088888888');
    setOtp('882194');
    setIsOtpSent(true);
    setFormError('');
  };

  return (
    <main className="relative flex min-h-screen overflow-hidden font-sans">

      {/* ── Full-page background image ── */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/assets/login_bg.png"
          alt="City background"
          fill
          priority
          className="object-cover object-center"
          quality={90}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/75 to-black/55" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#76e026]/8 via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent" />
      </div>

      {/* Ambient blobs */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-[#76e026]/6 blur-[160px] rounded-full pointer-events-none z-10 animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[-20%] right-[30%] w-[400px] h-[400px] bg-emerald-500/5 blur-[140px] rounded-full pointer-events-none z-10" />

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex lg:w-[55%] flex-col justify-start py-14 pl-20 pr-14 relative z-20 shrink-0 min-h-screen gap-10">

        {/* Logo + Brand block */}
        <div className="flex items-center gap-4">
          <div className="relative w-40 h-40 shrink-0 drop-shadow-[0_0_45px_rgba(118,224,38,0.6)]">
            <Image
              src="/assets/logo.png"
              alt="RTN Taxi VIP"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div>
            <span className="block font-black text-2xl uppercase tracking-[0.2em] text-[#76e026] leading-none drop-shadow-[0_0_10px_rgba(118,224,38,0.5)]">RTN TAXI VIP</span>
            <span className="block text-[11px] text-slate-400 uppercase tracking-[0.18em] font-semibold mt-1.5">Admin Operations Portal</span>
          </div>
        </div>

        {/* Headline */}
        <div className="space-y-4 max-w-lg">
          <h1 className="text-5xl font-black tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_20px_rgba(0,0,0,0.8)]">
            Realtime Fleet<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#76e026] to-emerald-400">Command Center</span>
          </h1>
          <p className="text-slate-300/75 text-[15px] leading-relaxed font-medium max-w-md">
            Manage VIP transport networks across Cambodia. Audit driver documents, reconcile financial records, and handle active client disputes.
          </p>
        </div>

        {/* Telemetry Widgets */}
        <div className="grid grid-cols-3 gap-4 max-w-lg">
          {[
            { label: 'Active Trips', value: `${activeRides.toLocaleString()}`, icon: Activity, color: 'text-[#76e026]', valueBg: 'text-[#76e026]', border: 'border-[#76e026]/20', bg: 'bg-[#76e026]/5' },
            { label: 'Uptime', value: '98.7%', icon: Shield, color: 'text-sky-400', valueBg: 'text-sky-400', border: 'border-sky-500/20', bg: 'bg-sky-500/5' },
            { label: 'API Latency', value: `${ping}ms`, icon: Server, color: 'text-emerald-400', valueBg: 'text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5' },
          ].map((stat) => (
            <div key={stat.label} className={cn(
              'p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 hover:translate-y-[-3px] hover:shadow-lg',
              stat.border, stat.bg
            )}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[9px] text-slate-400 uppercase tracking-widest font-black leading-none">{stat.label}</span>
                <div className={cn('h-7 w-7 rounded-xl flex items-center justify-center bg-black/20 border', stat.border)}>
                  <stat.icon className={cn('h-3.5 w-3.5 shrink-0', stat.color)} />
                </div>
              </div>
              <p className={cn('text-2xl font-black font-mono leading-none', stat.valueBg)}>{stat.value}</p>
            </div>
          ))}
        </div>

      </div>

      {/* ── RIGHT PANEL — Login Form ── */}
      <div className="w-full lg:w-[45%] flex items-center justify-center p-8 relative z-20">

        <div className="w-full max-w-[420px]">

          {/* Card */}
          <div className="relative rounded-[28px] overflow-hidden">

            {/* Gradient border via pseudo-wrapper */}
            <div className="absolute inset-0 rounded-[28px] p-[1px] bg-gradient-to-b from-white/15 via-white/5 to-[#76e026]/20 pointer-events-none" />

            {/* Glass card body */}
            <div className="relative rounded-[28px] bg-gradient-to-b from-white/[0.07] to-black/60 backdrop-blur-3xl shadow-[0_32px_80px_rgba(0,0,0,0.6)] min-h-[700px] flex flex-col">

              {/* Green glow top bar */}
              <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#76e026]/80 to-transparent" />

              {/* Inner glow corner */}
              <div className="absolute top-0 left-0 w-48 h-48 bg-[#76e026]/5 blur-[60px] rounded-full pointer-events-none" />

              <div className="relative px-10 py-12 flex flex-col flex-1 justify-between gap-8">

                {view === 'login' && (
                  <>
                    {/* Header */}
                    <div className="space-y-2 animate-fadeIn">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#76e026]/10 border border-[#76e026]/20 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#76e026] animate-pulse" />
                        <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#76e026]">
                          {tenantName ? `Admin Portal · ${tenantName}` : 'Admin Portal · RTN Taxi VIP'}
                        </p>
                      </div>
                      <h2 className="text-[32px] font-black text-white leading-tight tracking-tight">Welcome back</h2>
                      <p className="text-[13px] text-slate-400 font-medium leading-relaxed">Sign in to access the operations dashboard</p>
                    </div>

                    {tenantStatus === 'Suspended' && (
                      <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono space-y-1.5 animate-fadeIn">
                        <p className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <AlertTriangle className="h-4 w-4" /> Tenant Suspended
                        </p>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          All administrative controls and console logins for <strong>{tenantName}</strong> have been suspended by the platform owner.
                        </p>
                      </div>
                    )}

                    {/* Form */}
                    <form className="space-y-4 animate-fadeIn" onSubmit={handleSubmit}>

                      {/* Phone */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">Phone Number</label>
                          {isOtpSent && (
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => { setIsOtpSent(false); setOtp(''); setFormError(''); }}
                              className="h-auto p-0 text-[11px] text-[#76e026]/60 hover:text-[#76e026] hover:no-underline font-medium"
                            >
                              Change Number
                            </Button>
                          )}
                        </div>
                        <div className="relative group">
                          <div className="absolute inset-0 rounded-2xl opacity-0 group-focus-within:opacity-100 bg-[#76e026]/8 transition-opacity duration-300 pointer-events-none" />
                          <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 h-[17px] w-[17px] text-slate-600 group-focus-within:text-[#76e026] transition-colors duration-200 pointer-events-none" />
                          <Input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            placeholder="012345678"
                            type="tel"
                            autoComplete="tel"
                            disabled={isOtpSent}
                            className={cn(
                              "pl-11 h-[54px] w-full bg-white/[0.04] border border-white/[0.08] group-focus-within:border-[#76e026]/60 rounded-2xl text-white text-sm placeholder:text-slate-600 focus-visible:ring-0 focus-visible:outline-none transition-all duration-200 font-medium tracking-wide",
                              isOtpSent && "opacity-60 cursor-not-allowed"
                            )}
                          />
                        </div>
                      </div>

                      {/* OTP */}
                      {isOtpSent && (
                        <div className="space-y-2 animate-fadeIn">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">6-Digit OTP Code</label>
                            {resendCooldown > 0 ? (
                              <span className="text-[11px] text-slate-500 font-mono font-bold">
                                Resend in {resendCooldown}s
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  setFormError('');
                                  try {
                                    await api.post('/api/auth/request-otp', { phone, channel: 'sms' });
                                    setResendCooldown(60);
                                  } catch (err: any) {
                                    setFormError(err.response?.data?.message || 'Failed to resend OTP.');
                                  }
                                }}
                                className="text-[11px] text-[#76e026]/60 hover:text-[#76e026] font-medium transition-colors"
                              >
                                Resend OTP
                              </button>
                            )}
                          </div>
                          <div className="relative group">
                            <div className="absolute inset-0 rounded-2xl opacity-0 group-focus-within:opacity-100 bg-[#76e026]/8 transition-opacity duration-300 pointer-events-none" />
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 h-[17px] w-[17px] text-slate-600 group-focus-within:text-[#76e026] transition-colors duration-200 pointer-events-none" />
                            <Input
                              value={otp}
                              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').substring(0, 6))}
                              placeholder="123456"
                              type="text"
                              autoComplete="one-time-code"
                              maxLength={6}
                              className="pl-11 h-[54px] w-full bg-white/[0.04] border border-white/[0.08] group-focus-within:border-[#76e026]/60 rounded-2xl text-white text-sm placeholder:text-slate-600 focus-visible:ring-0 focus-visible:outline-none transition-all duration-200 font-bold tracking-[0.5em]"
                            />
                          </div>
                        </div>
                      )}


                      {/* Error */}
                      {formError && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/8 px-4 py-3">
                          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="text-xs font-medium text-rose-400 leading-relaxed">{formError}</span>
                        </div>
                      )}

                      {/* Security note */}
                      <div className="flex items-center gap-2 py-1">
                        <Shield className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                        <span className="text-[11px] text-slate-600 font-medium">Protected by 256-bit SSL encryption</span>
                      </div>

                      {/* Submit */}
                      <Button
                        type="submit"
                        disabled={loading}
                        variant="default"
                        className="w-full h-[54px] rounded-2xl text-[15px] tracking-wide font-black"
                      >
                        {loading ? (
                          <div className="flex items-center justify-center gap-2.5">
                            <svg className="animate-spin h-4 w-4 text-slate-950" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <span>{isOtpSent ? 'Authenticating...' : 'Sending OTP...'}</span>
                          </div>
                        ) : (
                          <span className="flex items-center justify-center gap-2.5">
                            {isOtpSent ? 'Verify & Sign In' : 'Request OTP Code'}
                            <ArrowRight className="h-[18px] w-[18px]" />
                          </span>
                        )}
                      </Button>

                    </form>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-white/[0.06] pt-5 animate-fadeIn">
                      <span className="text-[10px] text-slate-600 uppercase tracking-widest font-bold">Dev Sandbox</span>
                      <div className="flex items-center gap-3">
                        <Button
                          type="button"
                          variant="link"
                          onClick={handleSuperAdminFill}
                          className="h-auto p-0 text-[11px] font-semibold text-purple-400/70 hover:text-purple-400 hover:no-underline"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1 inline" />
                          Super Admin
                        </Button>
                        <span className="text-slate-700 text-[10px]">|</span>
                        <Button
                          type="button"
                          variant="link"
                          onClick={handleAutoFill}
                          className="h-auto p-0 text-[11px] font-semibold text-[#76e026]/60 hover:text-[#76e026] hover:no-underline"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1 inline" />
                          Admin
                        </Button>
                      </div>
                    </div>
                  </>
                )}

                {view === 'dev_2fa' && (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header */}
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-1">
                        <Shield className="h-3.5 w-3.5 text-emerald-400" />
                        <p className="text-[9px] font-black uppercase tracking-[0.25em] text-emerald-400">Platform Owner Portal</p>
                      </div>
                      <h2 className="text-[32px] font-black text-white leading-tight tracking-tight">Security Check</h2>
                      <p className="text-[13px] text-slate-400 font-medium leading-relaxed">Cryptographic validation challenge required to load developer console.</p>
                    </div>

                    <form onSubmit={handle2FAVerify} className="space-y-5">
                      <div className="rounded-2xl bg-emerald-500/5 p-4 border border-emerald-500/10 text-xs text-emerald-400 space-y-1">
                        <p className="font-bold flex items-center gap-1.5">
                          <Smartphone className="h-4 w-4 shrink-0 text-emerald-400 animate-pulse" /> SMS OTP Dispatched
                        </p>
                        <p className="text-[11px] text-[#86a1c1] leading-relaxed">
                          Enter the code sent to your developer terminal. (Simulation Pin: <span className="font-black text-emerald-400 underline">882194</span>)
                        </p>
                      </div>

                      {formError && (
                        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/8 px-4 py-3">
                          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                          <span className="text-xs font-medium text-rose-400 leading-relaxed">{formError}</span>
                        </div>
                      )}

                      <div className="space-y-2">
                        <label className="text-[11px] font-black uppercase tracking-[0.15em] text-slate-400">Verification OTP Code</label>
                        <input
                          type="text"
                          maxLength={6}
                          required
                          placeholder="e.g. 882194"
                          value={pin}
                          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full h-[54px] rounded-2xl border border-white/[0.08] bg-white/[0.04] text-center text-sm tracking-[0.5em] font-black text-white placeholder:text-slate-700 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/25 transition-all"
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                        <span>OTP TOKEN TIMEOUT</span>
                        <span>{timeLeft}s remaining</span>
                      </div>

                      <div className="flex gap-3 pt-2">
                        <Button
                          type="button"
                          onClick={() => { setView('login'); setFormError(''); }}
                          disabled={is2FAVerifying}
                          variant="outline"
                          className="w-1/3 h-[54px] border-white/[0.08] hover:bg-white/[0.04] text-slate-350 rounded-2xl text-xs font-bold bg-transparent"
                        >
                          Back
                        </Button>
                        <Button
                          type="submit"
                          disabled={is2FAVerifying}
                          className="flex-1 h-[54px] bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black border-0 rounded-2xl text-sm flex items-center justify-center gap-1.5"
                        >
                          {is2FAVerifying ? (
                            <>
                              <RotateCw className="h-4 w-4 animate-spin" /> Verifying...
                            </>
                          ) : (
                            'Verify OTP'
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>
                )}



              </div>
            </div>
          </div>

        </div>
      </div>

    </main>
  );
}
