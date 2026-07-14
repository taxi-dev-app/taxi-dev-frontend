import { Check, X, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { type KycStatus, type KycApplication, STATUS_META } from './shared';

export function StatusBadge({ status }: { status: KycStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', m.cls)}>
      {m.dot && <span className={cn('h-1.5 w-1.5 rounded-full', m.dot)} />}
      {status === 'Approved' && <Check className="h-3 w-3" />}
      {status === 'Rejected' && <X className="h-3 w-3" />}
      {m.label}
    </span>
  );
}

export function CambodianPeopleCard({ app }: { app: KycApplication }) {
  return (
    <div className="relative aspect-[1.586] w-full overflow-hidden rounded-2xl border border-slate-300 bg-[#f8fbff] text-slate-900 shadow-sm">
      <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-r from-[#153e75] via-[#1d5fa7] to-[#153e75]" />
      <div className="absolute left-0 top-16 h-1.5 w-full bg-gradient-to-r from-red-600 via-white to-blue-700" />
      <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:12px_12px]" />
      <div className="relative z-10 flex h-full flex-col p-5">
        <div className="mb-5 flex items-start justify-between text-white">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.28em]">Kingdom of Cambodia</p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-blue-100">National Identity Card</p>
          </div>
          <div className="rounded-md border border-white/30 bg-white/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider">
            KHM
          </div>
        </div>

        <div className="grid flex-1 grid-cols-[112px_1fr] gap-5">
          <div>
            <div className="flex h-32 w-28 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-gradient-to-b from-slate-100 to-slate-200 shadow-inner">
              <User className="h-20 w-20 text-slate-500" />
            </div>
            <div className="mt-3 rounded-md bg-slate-900 px-2 py-1 text-center text-[8px] font-black uppercase tracking-[0.18em] text-white">
              Cambodian
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500">Full name</p>
              <p className="text-xl font-black uppercase leading-tight text-slate-950">{app.driver}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">ID Number</p>
                <p className="font-black text-[#153e75]">{app.nationalId}</p>
              </div>
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">Nationality</p>
                <p className="font-black">Cambodian</p>
              </div>
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">Date of Birth</p>
                <p className="font-black">17 Apr 1992</p>
              </div>
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">Address</p>
                <p className="font-black">{app.city}</p>
              </div>
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">Issue Date</p>
                <p className="font-black">{app.submitted}</p>
              </div>
              <div>
                <p className="font-black uppercase tracking-wider text-slate-500">Expiry Date</p>
                <p className="font-black text-emerald-600">12 May 2034</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between border-t border-slate-300 pt-2">
          <div className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-slate-500">
            IDKHM{app.nationalId.replace(/[^0-9A-Z]/gi, '').toUpperCase().padEnd(14, '0').slice(0, 14)}
          </div>
          <div className="grid h-12 w-12 grid-cols-4 gap-0.5 rounded bg-white p-1 shadow-sm">
            {Array.from({ length: 16 }).map((_, i) => (
              <span
                key={i}
                className={cn('rounded-[1px]', (i + app.id.length) % 3 === 0 ? 'bg-slate-900' : 'bg-slate-200')}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function IdCardDoc({ app }: { app: KycApplication }) {
  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-xl" style={{ aspectRatio: '1.586' }}>
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0f2748] via-[#0a1e3d] to-[#071529]" />
      {/* Security pattern */}
      <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:10px_10px]" />
      {/* Diagonal stripe overlay */}
      <div className="absolute inset-0 opacity-[0.03] bg-[repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />
      {/* Blue accent edge */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-blue-400 via-blue-600 to-blue-800" />
      {/* Glow orb */}
      <div className="absolute -right-10 -top-10 h-36 w-36 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col p-4 pl-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-[7px] font-extrabold tracking-[0.2em] text-blue-300 uppercase">Kingdom of Cambodia</div>
            <div className="text-[5.5px] text-blue-400/70 tracking-widest uppercase mt-0.5">National Identity Card</div>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <div className="text-[5px] text-blue-400/60 uppercase tracking-wider">Ministry of Interior</div>
            <div className="w-8 h-0.5 bg-gradient-to-r from-blue-500 to-transparent rounded" />
          </div>
        </div>

        {/* Body */}
        <div className="flex gap-3 flex-1 items-center">
          {/* Photo box */}
          <div className="shrink-0">
            <div className="h-16 w-12 rounded-lg bg-gradient-to-b from-slate-600/60 to-slate-800/60 border border-blue-500/30 flex items-center justify-center overflow-hidden shadow-inner">
              <User className="h-9 w-9 text-slate-400/70" />
            </div>
            <div className="mt-1 h-2 w-12 bg-gradient-to-r from-blue-600/80 to-blue-800/60 rounded-sm flex items-center justify-center">
              <span className="text-[4px] text-blue-200 font-bold tracking-widest">BIOMETRIC</span>
            </div>
          </div>

          {/* Fields */}
          <div className="flex-1 space-y-2">
            <div>
              <div className="text-[4.5px] text-blue-400/60 uppercase tracking-widest mb-0.5">Full Name / ឈ្មោះ</div>
              <div className="text-[8px] font-extrabold text-white uppercase tracking-wide leading-tight">{app.driver}</div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              <div>
                <div className="text-[4px] text-blue-400/60 uppercase tracking-wider">National ID No.</div>
                <div className="text-[6px] font-bold text-blue-200 font-mono">{app.nationalId}</div>
              </div>
              <div>
                <div className="text-[4px] text-blue-400/60 uppercase tracking-wider">Date of Birth</div>
                <div className="text-[6px] font-bold text-blue-200">17 / 04 / 1992</div>
              </div>
              <div>
                <div className="text-[4px] text-blue-400/60 uppercase tracking-wider">Address</div>
                <div className="text-[6px] font-semibold text-blue-300">{app.city}, Cambodia</div>
              </div>
              <div>
                <div className="text-[4px] text-blue-400/60 uppercase tracking-wider">Expiry</div>
                <div className="text-[6px] font-bold text-emerald-400">12 / 05 / 2034</div>
              </div>
            </div>
          </div>
        </div>

        {/* MRZ footer */}
        <div className="mt-2 pt-2 border-t border-blue-500/20">
          <div className="text-[4px] font-mono text-blue-400/40 tracking-[0.05em] leading-tight truncate">
            {'IDKHM' + app.nationalId.replace(/[^0-9A-Z]/gi, '').toUpperCase().padEnd(14, '0').slice(0, 14) + '<<<<<<<<'}
          </div>
          <div className="text-[4px] font-mono text-blue-400/40 tracking-[0.05em] leading-tight truncate mt-0.5">
            {app.driver.toUpperCase().replace(/\s/g, '<').padEnd(22, '<').slice(0, 22) + '<<'}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DrivingLicenseDoc({ app }: { app: KycApplication }) {
  const bars = [2,1,3,1,2,2,1,3,1,1,2,3,1,2,1,2,1,3,2,1,1,2,3,1,2,2,1,3,1,2];
  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-xl" style={{ aspectRatio: '1.586' }}>
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1a0f02] via-[#241504] to-[#1a0c02]" />
      <div className="absolute inset-0 opacity-[0.05] bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:9px_9px]" />
      {/* Gold edge */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-amber-400 via-yellow-500 to-amber-700" />
      {/* Glow */}
      <div className="absolute -right-8 -bottom-8 h-32 w-32 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col p-4 pl-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-[7px] font-extrabold tracking-[0.2em] text-amber-300 uppercase">Driver&apos;s License</div>
            <div className="text-[5.5px] text-amber-500/70 tracking-widest uppercase mt-0.5">Ministry of Public Works &amp; Transport</div>
          </div>
          <div className="bg-amber-500/20 border border-amber-500/30 rounded px-1.5 py-0.5">
            <span className="text-[5.5px] font-extrabold text-amber-400 uppercase tracking-wider">CLASS B</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex gap-3 flex-1 items-center">
          {/* Photo */}
          <div className="shrink-0">
            <div className="h-16 w-12 rounded-lg bg-gradient-to-b from-slate-700/60 to-slate-900/60 border border-amber-500/30 flex items-center justify-center overflow-hidden shadow-inner">
              <User className="h-9 w-9 text-amber-400/50" />
            </div>
            <div className="mt-1 h-2 w-12 bg-gradient-to-r from-amber-600/80 to-yellow-800/60 rounded-sm flex items-center justify-center">
              <span className="text-[4px] text-amber-200 font-bold tracking-widest">VERIFIED</span>
            </div>
          </div>

          {/* Fields */}
          <div className="flex-1 space-y-2">
            <div>
              <div className="text-[4.5px] text-amber-500/60 uppercase tracking-widest mb-0.5">License Number</div>
              <div className="text-[8px] font-extrabold text-amber-300 font-mono">
                DL-{app.id.replace('KYC-', '')}-KH-B
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              <div>
                <div className="text-[4px] text-amber-500/60 uppercase tracking-wider">Full Name</div>
                <div className="text-[6px] font-bold text-amber-200 uppercase truncate">{app.driver}</div>
              </div>
              <div>
                <div className="text-[4px] text-amber-500/60 uppercase tracking-wider">Plate No.</div>
                <div className="text-[6px] font-bold text-amber-300 font-mono">{app.vehiclePlate}</div>
              </div>
              <div>
                <div className="text-[4px] text-amber-500/60 uppercase tracking-wider">Vehicle Type</div>
                <div className="text-[5.5px] font-semibold text-amber-200/80 truncate">{app.vehicleType}</div>
              </div>
              <div>
                <div className="text-[4px] text-amber-500/60 uppercase tracking-wider">Expiry Date</div>
                <div className="text-[6px] font-bold text-emerald-400">12 / 05 / 2034</div>
              </div>
            </div>
          </div>
        </div>

        {/* Barcode footer */}
        <div className="mt-2 pt-2 border-t border-amber-500/20 flex items-end gap-[1.5px]">
          {bars.map((w, i) => (
            <div
              key={i}
              className="bg-amber-400/60 rounded-[0.5px]"
              style={{ width: `${w + 1}px`, height: `${6 + (i % 5) * 1.5}px` }}
            />
          ))}
          <span className="text-[4px] font-mono text-amber-400/40 ml-1.5 self-center">SECURE SCAN</span>
        </div>
      </div>
    </div>
  );
}
