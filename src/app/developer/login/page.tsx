'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, Eye, EyeOff, ArrowRight, RotateCw, Smartphone, CheckCircle2, Zap, Globe, Server } from 'lucide-react';
import { useUIStore } from '@/store/ui';
import { logDevLoginAttempt, addDevSession } from '../../admin/terminals/mock-db';

export default function DeveloperLoginPage() {
  const router = useRouter();
  const addToast = useUIStore((state: any) => state.addToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 2FA state
  const [show2FA, setShow2FA] = useState(false);
  const [pin, setPin] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('rtn_dev_session');
      if (session) router.push('/developer/dashboard');
    }
  }, [router]);

  useEffect(() => {
    if (!show2FA || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [show2FA, timeLeft]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      addToast({ title: 'Validation Error', message: 'Enter your credentials.', type: 'warning' });
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      if (email === 'owner@rtn.com' && password === 'rtnowner2026') {
        logDevLoginAttempt(email, 'PENDING_2FA', 'Developer credentials matched. 2FA verification challenge triggered.');
        setIsSubmitting(false);
        setShow2FA(true);
        setTimeLeft(60);
        addToast({ title: 'Credentials Approved', message: 'Security key match. Verification PIN dispatched via SMS.', type: 'success' });
      } else {
        logDevLoginAttempt(email || 'unknown@rtn.com', 'FAILED_PASSWORD', 'Authentication rejected. Cryptographic password mismatch for platform owner.');
        setIsSubmitting(false);
        addToast({ title: 'Access Denied', message: 'Invalid developer credentials. Audit log entry recorded.', type: 'error' });
      }
    }, 1200);
  };

  const handle2FAVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const pinStr = pin.join('');
    if (pinStr.length !== 6) {
      addToast({ title: 'Invalid Code', message: 'The 2FA token must be exactly 6 digits.', type: 'warning' });
      return;
    }
    setIsVerifying(true);
    setTimeout(() => {
      if (pinStr === '882194' || pinStr === '123456') {
        const token = `dev_tkn_${Math.random().toString(36).substring(2)}`;
        const loginTime = new Date().toISOString();
        if (typeof window !== 'undefined') {
          localStorage.setItem('rtn_dev_session', JSON.stringify({ ownerEmail: email, loggedInAt: loginTime, token, is2FAVerified: true }));
          addDevSession({ email, token, loggedInAt: loginTime, ipAddress: '103.16.26.194', device: 'Chrome on Windows (Simulated)', location: 'Phnom Penh, KH' });
        }
        logDevLoginAttempt(email, 'SUCCESS', '2FA authentication succeeded. Console access granted.');
        setIsVerifying(false);
        addToast({ title: 'Session Authenticated', message: 'Developer cryptographic tokens loaded. Redirecting to console...', type: 'success' });
        router.push('/developer/dashboard');
      } else {
        logDevLoginAttempt(email, 'FAILED_2FA', 'Verification failed. Incorrect OTP code challenge response.');
        setIsVerifying(false);
        addToast({ title: 'Verification Failed', message: 'Cryptographic hash mismatch. Please try again.', type: 'error' });
      }
    }, 1200);
  };

  const handlePinInput = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    if (value && index < 5) {
      const next = document.getElementById(`pin-${index + 1}`);
      next?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      const prev = document.getElementById(`pin-${index - 1}`);
      prev?.focus();
    }
  };

  const features = [
    { icon: Globe, label: 'Multi-Tenant Architecture', desc: 'Isolated database sandboxes per client org' },
    { icon: Shield, label: 'Zero-Trust Security', desc: 'AES-256 + SMS 2FA for all sessions' },
    { icon: Server, label: 'Real-Time Telemetry', desc: 'Live server metrics & API gateway health' },
    { icon: Zap, label: 'Instant Feature Gates', desc: 'Toggle client modules without redeployment' },
  ];

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'Inter', sans-serif", background: '#030712' }}>

      {/* ── Left Panel — Brand/Info ────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[520px] xl:w-[580px] flex-col relative overflow-hidden shrink-0">
        {/* Gradient background */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #060d1f 0%, #040a14 60%, #02060e 100%)' }} />
        
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.15) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

        {/* Ambient glows */}
        <div className="absolute -top-32 -left-32 w-[400px] h-[400px] rounded-full bg-emerald-500/8 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[350px] h-[350px] rounded-full bg-cyan-500/6 blur-[120px] pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-10">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ background: 'linear-gradient(135deg, #064e3b, #065f46)', boxShadow: '0 0 24px rgba(16,185,129,0.3), inset 0 1px 0 rgba(255,255,255,0.1)' }}>
              <Shield className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-[13px] font-black text-white uppercase tracking-[0.15em]">RTN Platform</p>
              <p className="text-[9px] font-bold text-emerald-500/60 uppercase tracking-[0.2em]">Owner Console · v1.4.0</p>
            </div>
          </div>

          {/* Hero text */}
          <div className="mt-auto mb-auto pt-16">
            <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mb-5 text-[10px] font-bold text-emerald-400 tracking-widest uppercase"
              style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Secure Access Portal
            </div>
            <h1 className="text-3xl xl:text-4xl font-black text-white leading-tight tracking-tight">
              Platform Owner<br />
              <span className="text-emerald-400">Control Center</span>
            </h1>
            <p className="mt-4 text-[13px] text-slate-500 leading-relaxed max-w-[380px]">
              Centralized command interface for managing multi-tenant deployments, global fleet configurations, payment webhooks, and real-time platform observability.
            </p>

            {/* Feature list */}
            <div className="mt-10 space-y-4">
              {features.map((f) => (
                <div key={f.label} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                    <f.icon className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-slate-200">{f.label}</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer note */}
          <div className="flex items-center gap-4 text-[10px] text-slate-700">
            <span>© 2026 RTN Platform</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              All Systems Operational
            </span>
          </div>
        </div>
      </div>

      {/* ── Right Panel — Login Form ───────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative"
        style={{ background: 'linear-gradient(180deg, #040a14 0%, #030712 100%)' }}>

        {/* Subtle glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-emerald-500/4 blur-[100px] pointer-events-none" />

        <div className="w-full max-w-[400px] relative z-10">
          {/* Mobile brand header */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: 'linear-gradient(135deg, #064e3b, #065f46)' }}>
              <Shield className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <div>
              <p className="text-[12px] font-black text-white uppercase tracking-wider">RTN Platform</p>
              <p className="text-[9px] text-emerald-500/60 font-bold uppercase tracking-widest">Owner Console</p>
            </div>
          </div>

          {!show2FA ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-black text-white tracking-tight">Sign In</h2>
                <p className="mt-1 text-[13px] text-slate-600">Authenticate with your platform owner credentials.</p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Email */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
                    <input
                      type="email"
                      required
                      placeholder="owner@rtn.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-12 rounded-xl pl-11 pr-4 text-[13px] font-medium text-white placeholder-slate-700 outline-none transition-all"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)' }}
                      onFocus={e => { e.currentTarget.style.border = '1px solid rgba(16,185,129,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.08)'; }}
                      onBlur={e => { e.currentTarget.style.border = '1px solid rgba(255,255,255,0.08)'; e.currentTarget.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,0.03)'; }}
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-12 rounded-xl pl-11 pr-12 text-[13px] font-medium text-white placeholder-slate-700 outline-none transition-all"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)' }}
                      onFocus={e => { e.currentTarget.style.border = '1px solid rgba(16,185,129,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.08)'; }}
                      onBlur={e => { e.currentTarget.style.border = '1px solid rgba(255,255,255,0.08)'; e.currentTarget.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,0.03)'; }}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Hint */}
                <p className="text-[10px] text-slate-700">Demo: owner@rtn.com / rtnowner2026</p>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                  style={{ background: isSubmitting ? 'rgba(16,185,129,0.5)' : 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 24px rgba(16,185,129,0.3), inset 0 1px 0 rgba(255,255,255,0.1)' }}
                >
                  {isSubmitting ? (
                    <><RotateCw className="h-4 w-4 animate-spin" /> Authenticating...</>
                  ) : (
                    <>Authenticate <ArrowRight className="h-4 w-4" /></>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <Smartphone className="h-5 w-5 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white tracking-tight">Two-Factor Auth</h2>
                    <p className="text-[12px] text-slate-600">SMS OTP dispatched to your device</p>
                  </div>
                </div>

                <div className="rounded-xl p-4 text-[12px] text-slate-400"
                  style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.1)' }}>
                  <span className="text-emerald-400 font-bold">Simulation PIN: </span>
                  <span className="font-mono font-black text-emerald-300 tracking-widest">882194</span>
                </div>
              </div>

              <form onSubmit={handle2FAVerify} className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Enter 6-Digit Code</label>
                  <div className="flex gap-2 justify-between">
                    {pin.map((digit, i) => (
                      <input
                        key={i}
                        id={`pin-${i}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={e => handlePinInput(i, e.target.value)}
                        onKeyDown={e => handlePinKeyDown(i, e)}
                        className="w-12 h-14 rounded-xl text-center text-xl font-black text-white outline-none transition-all"
                        style={{
                          background: digit ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
                          border: digit ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(255,255,255,0.08)',
                          fontFamily: 'JetBrains Mono, monospace'
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Timer */}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600">OTP expires in</span>
                  <span className={`font-mono font-bold tabular-nums ${timeLeft < 15 ? 'text-rose-400' : 'text-slate-400'}`}>
                    00:{String(timeLeft).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex gap-3">
                  <button type="button" onClick={() => { setShow2FA(false); setPin(['','','','','','']); }}
                    disabled={isVerifying}
                    className="flex-1 h-12 rounded-xl text-[13px] font-bold text-slate-500 transition-all hover:text-slate-300 disabled:opacity-40"
                    style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                    Back
                  </button>
                  <button type="submit" disabled={isVerifying || pin.some(d => !d)}
                    className="flex-[2] h-12 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 24px rgba(16,185,129,0.25)' }}>
                    {isVerifying ? <><RotateCw className="h-4 w-4 animate-spin" /> Verifying...</> : <><CheckCircle2 className="h-4 w-4" /> Verify Code</>}
                  </button>
                </div>
              </form>
            </>
          )}

          {/* Footer */}
          <div className="mt-8 flex items-center justify-between text-[10px] text-slate-700 pt-6"
            style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <span>Client Tenant Isolation: Active</span>
            <span>v1.4.0-Prod</span>
          </div>
        </div>
      </div>
    </div>
  );
}
