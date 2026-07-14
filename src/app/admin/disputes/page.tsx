'use client';

import { useState, useEffect } from 'react';
import {
  AlertTriangle, CheckCircle2, Clock, Search, ChevronDown, Eye,
  XCircle, ShieldAlert, Phone, Mail, FileText, X, MessageSquare,
  AlertOctagon, Shield, Send, Image as ImageIcon, Film, FileDown, 
  Paperclip, Calendar, MapPin, Play, PlayCircle, Lock
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { cn } from '@/lib/utils';
import { useUIStore } from '@/store/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { EcosystemSupport } from '@/components/ecosystem-support';
import { api } from '@/lib/axios';

import { 
  DisputeStatus, 
  DisputeType, 
  AdminNote, 
  TimelineEvent, 
  EvidenceFile, 
  Dispute, 
  DISPUTES 
} from './mock-data';

const STATUS_META: Record<DisputeStatus, { icon: any; cls: string; label: string }> = {
  'Open': { icon: AlertTriangle, cls: 'bg-rose-500/10 text-rose-500 border-rose-500/20 dark:border-rose-500/30', label: 'Open' },
  'In Progress': { icon: Clock, cls: 'bg-amber-500/10 text-amber-500 border-amber-500/20 dark:border-amber-500/30', label: 'In Progress' },
  'Resolved': { icon: CheckCircle2, cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:border-emerald-500/30', label: 'Resolved' },
  'Closed': { icon: XCircle, cls: 'bg-slate-500/10 text-slate-500 border-slate-500/20 dark:border-slate-500/30', label: 'Closed' }
};

const PRIORITY_META: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  Medium: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  Low: 'bg-slate-500/10 text-slate-500 border-slate-500/20'
};

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function DisputeDetailModal({
  dispute,
  onClose,
  onUpdateStatus,
  onAddNote,
  onIssueWarning,
  onSuspendParty,
}: {
  dispute: Dispute | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: DisputeStatus) => void;
  onAddNote: (id: string, note: string) => void;
  onIssueWarning: (id: string) => void;
  onSuspendParty: (id: string, party: 'Complainant' | 'Respondent' | 'Both' | 'None') => void;
}) {
  const [activeDispute, setActiveDispute] = useState<Dispute | null>(null);
  const [noteText, setNoteText] = useState('');
  const [previewFile, setPreviewFile] = useState<EvidenceFile | null>(null);

  useEffect(() => {
    if (dispute) {
      setActiveDispute(dispute);
    }
  }, [dispute]);

  const handleAddNote = () => {
    if (!noteText.trim() || !activeDispute) return;
    onAddNote(activeDispute.id, noteText.trim());
    setNoteText('');
  };

  const StatusMeta = activeDispute ? STATUS_META[activeDispute.status] : null;
  const StatusIcon = StatusMeta ? StatusMeta.icon : null;
  const isSuspended = activeDispute && activeDispute.suspendedParty && activeDispute.suspendedParty !== 'None';

  return (
    <Dialog open={!!dispute} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-5xl p-0 overflow-hidden bg-white dark:bg-[#06091a] border-slate-200 dark:border-slate-800/60 rounded-3xl flex flex-col max-h-[90vh]">
        {activeDispute && StatusMeta && StatusIcon && (
          <>
            {/* Top accent bar */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-400" />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-7 pt-7 pb-5 border-b border-slate-100 dark:border-slate-800/50">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="font-mono text-xs font-black text-slate-500 dark:text-slate-400">{activeDispute.id}</span>
                  <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', StatusMeta.cls)}>
                    <StatusIcon className="h-3 w-3" />{StatusMeta.label}
                  </span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-bold', PRIORITY_META[activeDispute.priority])}>
                    {activeDispute.priority} Priority
                  </span>
                  {activeDispute.warned && (
                    <span className="rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20 px-2.5 py-0.5 text-[10px] font-bold flex items-center gap-1">
                      <AlertOctagon className="h-3 w-3 text-orange-500" /> Warning Issued
                    </span>
                  )}
                  {isSuspended && (
                    <span className="rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold flex items-center gap-1">
                      <ShieldAlert className="h-3 w-3 text-rose-500 animate-pulse" /> {activeDispute.suspendedParty} Suspended
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{activeDispute.reason}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {activeDispute.type} &middot; Ride <span className="font-mono font-bold text-slate-500">{activeDispute.rideId}</span> &middot; Filed {activeDispute.date}
                </p>
              </div>
              <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all flex-shrink-0">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto p-7 min-w-0">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Column - Tabs for Details, Timeline and Evidence */}
                <div className="lg:col-span-7 space-y-6">
                  <Tabs defaultValue="details" className="w-full">
                    <TabsList className="grid w-full grid-cols-3 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl">
                      <TabsTrigger value="details" className="text-xs font-bold py-1.5 rounded-lg">Case Info</TabsTrigger>
                      <TabsTrigger value="timeline" className="text-xs font-bold py-1.5 rounded-lg">Ride Timeline</TabsTrigger>
                      <TabsTrigger value="evidence" className="text-xs font-bold py-1.5 rounded-lg">Evidence Locker ({activeDispute.evidenceLocker?.length || 0})</TabsTrigger>
                    </TabsList>
                    
                    {/* Details Tab */}
                    <TabsContent value="details" className="space-y-6 mt-4">
                      {/* Incident Description */}
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Incident Description</p>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{activeDispute.detail}</p>
                      </div>

                      {/* Complainant & Respondent Side-by-Side */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        
                        {/* Complainant Card */}
                        <div className={cn(
                          'relative overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md',
                          activeDispute.suspendedParty === 'Complainant' || activeDispute.suspendedParty === 'Both'
                            ? 'border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/10'
                            : 'border-slate-100 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/10'
                        )}>
                          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-slate-200/20 dark:from-slate-800/20 to-transparent blur-md pointer-events-none" />
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Complainant</span>
                            {activeDispute.suspendedParty === 'Complainant' || activeDispute.suspendedParty === 'Both' ? (
                              <span className="rounded-full bg-rose-500/15 text-rose-500 text-[9px] font-bold px-2 py-0.5 border border-rose-500/20 animate-pulse">SUSPENDED</span>
                            ) : (
                              <span className="rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 text-[9px] font-bold px-2 py-0.5">ACTIVE</span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activeDispute.complainant}</h3>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{activeDispute.complainantPhone}</p>
                          
                          <div className="flex gap-2 mt-4">
                            <a href={`tel:${activeDispute.complainantPhone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm">
                              <Phone className="h-3.5 w-3.5 text-slate-400" /> Call
                            </a>
                            <a href={`mailto:${activeDispute.complainant.replace(/\s+/g, '').toLowerCase()}@rtn-taxi.com`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm">
                              <Mail className="h-3.5 w-3.5 text-slate-400" /> Email
                            </a>
                          </div>
                        </div>

                        {/* Respondent Card */}
                        <div className={cn(
                          'relative overflow-hidden rounded-2xl border p-4 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-md',
                          activeDispute.suspendedParty === 'Respondent' || activeDispute.suspendedParty === 'Both'
                            ? 'border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/10'
                            : 'border-slate-100 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/10'
                        )}>
                          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-slate-200/20 dark:from-slate-800/20 to-transparent blur-md pointer-events-none" />
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Respondent</span>
                            {activeDispute.suspendedParty === 'Respondent' || activeDispute.suspendedParty === 'Both' ? (
                              <span className="rounded-full bg-rose-500/15 text-rose-500 text-[9px] font-bold px-2 py-0.5 border border-rose-500/20 animate-pulse">SUSPENDED</span>
                            ) : (
                              <span className="rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 text-[9px] font-bold px-2 py-0.5">ACTIVE</span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activeDispute.respondent}</h3>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{activeDispute.respondentPhone}</p>
                          
                          <div className="flex gap-2 mt-4">
                            <a href={`tel:${activeDispute.respondentPhone}`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm">
                              <Phone className="h-3.5 w-3.5 text-slate-400" /> Call
                            </a>
                            <a href={`mailto:${activeDispute.respondent.replace(/\s+/g, '').toLowerCase()}@rtn-taxi.com`} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm">
                              <Mail className="h-3.5 w-3.5 text-slate-400" /> Email
                            </a>
                          </div>
                        </div>

                      </div>
                    </TabsContent>

                    {/* Ride Timeline Tab */}
                    <TabsContent value="timeline" className="mt-4">
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-5 space-y-6">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800/60">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-emerald-500" /> Chronological Ride Event Log
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">Telemetry Active</span>
                        </div>

                        {/* Vertical Timeline */}
                        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                          {activeDispute.rideTimeline && activeDispute.rideTimeline.length > 0 ? (
                            activeDispute.rideTimeline.map((item, index) => (
                              <div key={index} className="relative">
                                {/* Bullet indicator */}
                                <div className={cn(
                                  "absolute -left-[22px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-[#06091a] flex items-center justify-center",
                                  item.type === 'alert' && 'bg-rose-500',
                                  item.type === 'success' && 'bg-emerald-500',
                                  item.type === 'info' && 'bg-sky-500'
                                )} />
                                
                                <div className="text-xs">
                                  <span className="font-bold font-mono text-slate-400 block sm:inline mr-2">{item.time}</span>
                                  <span className={cn(
                                    "font-semibold",
                                    item.type === 'alert' ? 'text-rose-500 font-bold' : 'text-slate-700 dark:text-slate-350'
                                  )}>
                                    {item.event}
                                  </span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="py-6 text-center text-xs text-slate-400 italic">No telemetry timeline events logged for this trip type.</div>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    {/* Evidence Locker Tab */}
                    <TabsContent value="evidence" className="mt-4">
                      <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 p-5 space-y-4">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800/60">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Paperclip className="h-4 w-4 text-emerald-500" /> Attachments Locker
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">Tamper Proof Secured</span>
                        </div>

                        {activeDispute.evidenceLocker && activeDispute.evidenceLocker.length > 0 ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {activeDispute.evidenceLocker.map((file, idx) => (
                              <div key={idx} className="rounded-xl border border-slate-200/60 bg-white dark:border-slate-850 dark:bg-slate-950/40 p-3 flex items-center justify-between gap-3 shadow-sm hover:border-emerald-500 hover:dark:border-emerald-500/40 transition-colors group">
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                  <div className={cn(
                                    "h-9 w-9 rounded-lg flex items-center justify-center shrink-0",
                                    file.type === 'pdf' && 'bg-rose-500/10 text-rose-500',
                                    file.type === 'image' && 'bg-emerald-500/10 text-emerald-500',
                                    file.type === 'video' && 'bg-violet-500/10 text-violet-500'
                                  )}>
                                    {file.type === 'pdf' && <FileText className="h-5 w-5" />}
                                    {file.type === 'image' && <ImageIcon className="h-5 w-5" />}
                                    {file.type === 'video' && <Film className="h-5 w-5" />}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-500 transition-colors">{file.name}</p>
                                    <p className="text-[10px] text-slate-400">{file.size}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Button 
                                    onClick={() => setPreviewFile(file)}
                                    variant="ghost" 
                                    size="icon-xs" 
                                    className="text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-900 h-7 w-7 rounded-lg"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    onClick={() => useUIStore.getState().addToast({ title: 'Downloading Evidence', message: `Saved ${file.name} to local downloads.`, type: 'success' })}
                                    variant="ghost" 
                                    size="icon-xs" 
                                    className="text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-slate-900 h-7 w-7 rounded-lg"
                                  >
                                    <FileDown className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-10 text-center">
                            <Lock className="h-8 w-8 text-slate-350 dark:text-slate-700 mb-2" />
                            <p className="text-xs font-semibold text-slate-450 italic">No attachments or files submitted for this case.</p>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>

                {/* Right Column - Actions & Notes */}
                <div className="lg:col-span-5 space-y-6">
                  
                  {/* Case Management Actions */}
                  <div className="rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/10 dark:bg-[#040813]/40 p-4 space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Case Actions</p>
                    
                    {/* Status Transitions */}
                    <div className="grid grid-cols-1 gap-2">
                      {activeDispute.status === 'Open' && (
                        <Button
                          variant="outline"
                          onClick={() => onUpdateStatus(activeDispute.id, 'In Progress')}
                          className="w-full h-10 rounded-xl gap-2 text-xs font-bold"
                        >
                          <Clock className="h-4 w-4" /> Start Investigation
                        </Button>
                      )}
                      {(activeDispute.status === 'Open' || activeDispute.status === 'In Progress') && (
                        <Button
                          variant="default"
                          onClick={() => onUpdateStatus(activeDispute.id, 'Resolved')}
                          className="w-full h-10 rounded-xl gap-2 text-xs font-bold"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Resolve Case
                        </Button>
                      )}
                      {activeDispute.status === 'Resolved' && (
                        <Button
                          variant="outline"
                          onClick={() => onUpdateStatus(activeDispute.id, 'Closed')}
                          className="w-full h-10 rounded-xl gap-2 text-xs font-bold"
                        >
                          <XCircle className="h-4 w-4" /> Close Incident
                        </Button>
                      )}
                    </div>

                    <div className="h-px bg-slate-100 dark:bg-slate-800/60" />

                    {/* Operational options (Issue Warning / Suspend) */}
                    <div className="grid grid-cols-2 gap-2 relative">
                      
                      {/* Issue Warning */}
                      <Button
                        variant="outline"
                        disabled={activeDispute.warned || activeDispute.status === 'Closed'}
                        onClick={() => onIssueWarning(activeDispute.id)}
                        className="flex-1 h-10 rounded-xl gap-1.5 text-xs font-bold"
                      >
                        <AlertOctagon className="h-4 w-4" /> Issue Warning
                      </Button>

                      {/* Suspend Party Toggle Dropdown */}
                      <div className="flex-1 relative group/menu">
                        <Button
                          variant="destructive"
                          disabled={activeDispute.status === 'Closed'}
                          className="w-full h-10 flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold"
                        >
                          <Shield className="h-4 w-4" /> Suspend
                        </Button>
                        <div className="absolute right-0 bottom-full mb-1 w-44 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#070b19] shadow-xl p-1 hidden group-hover/menu:block hover:block z-50">
                          <button
                            onClick={() => onSuspendParty(activeDispute.id, 'Complainant')}
                            className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            Suspend Complainant
                          </button>
                          <button
                            onClick={() => onSuspendParty(activeDispute.id, 'Respondent')}
                            className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            Suspend Respondent
                          </button>
                          {isSuspended && (
                            <button
                              onClick={() => onSuspendParty(activeDispute.id, 'None')}
                              className="w-full text-left rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-t border-slate-100 dark:border-slate-800 mt-1 pt-1.5"
                            >
                              Lift Suspensions
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Notes Timeline */}
                  <div className="flex flex-col h-[280px] border border-slate-100 dark:border-slate-800/60 rounded-2xl overflow-hidden bg-slate-50/10 dark:bg-[#040813]/20">
                    <div className="border-b border-slate-100 dark:border-slate-800/60 px-4 py-2.5 bg-slate-50/30 dark:bg-slate-900/40">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5" /> Notes Timeline ({activeDispute.adminNotes.length})
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {activeDispute.adminNotes.length > 0 ? (
                        activeDispute.adminNotes.map((n, i) => (
                          <div key={i} className="rounded-xl border border-slate-100/80 dark:border-slate-800/40 bg-white/60 dark:bg-slate-950/40 p-3 shadow-sm">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-500/10 text-[9px] font-black text-blue-500">AD</span>
                                <span className="text-[10px] font-black text-slate-600 dark:text-slate-300">Admin</span>
                              </div>
                              <span className="text-[9px] text-slate-400">{n.time}</span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{n.text}</p>
                          </div>
                        ))
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-4">
                          <MessageSquare className="h-8 w-8 text-slate-300 dark:text-slate-700 mb-1.5" />
                          <p className="text-xs font-semibold text-slate-440 italic">No notes recorded yet.</p>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800/60 p-3 bg-white/50 dark:bg-[#050915]/50 flex gap-2">
                      <textarea
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        placeholder="Type admin notes..."
                        rows={1}
                        className="flex-1 rounded-xl border border-slate-200/80 bg-slate-50 dark:border-slate-800/80 dark:bg-slate-900/60 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-emerald-500 dark:focus:border-emerald-500 resize-none font-medium"
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleAddNote();
                          }
                        }}
                      />
                      <button
                        onClick={handleAddNote}
                        disabled={!noteText.trim()}
                        className="flex items-center justify-center h-8 w-8 rounded-xl bg-emerald-500 hover:bg-[#66c81f] text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          </>
        )}
      </DialogContent>

      {/* Sub-Dialog for Evidence Preview */}
      {previewFile && (
        <Dialog open={!!previewFile} onOpenChange={(open) => !open && setPreviewFile(null)}>
          <DialogContent className="sm:max-w-2xl bg-white dark:bg-[#080d22] border-slate-200 dark:border-slate-800 rounded-3xl p-6">
            <DialogHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <DialogTitle className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-500" /> Secure Evidence Viewer
                </DialogTitle>
                <DialogDescription className="text-xs font-mono mt-0.5">{previewFile.name} ({previewFile.size})</DialogDescription>
              </div>
              <Button variant="ghost" size="icon-xs" onClick={() => setPreviewFile(null)} className="h-7 w-7 rounded-lg">
                <X className="h-4 w-4" />
              </Button>
            </DialogHeader>

            <div className="py-6 space-y-4">
              {previewFile.type === 'image' ? (
                <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 flex justify-center items-center p-2">
                  <img src={previewFile.url} alt={previewFile.name} className="max-h-[360px] rounded-lg object-contain" />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 flex flex-col justify-center items-center py-20 text-white min-h-[300px]">
                    
                    <PlayCircle className="h-14 w-14 text-emerald-500 cursor-pointer drop-shadow-md transform hover:scale-105 active:scale-95 transition-all" />
                    <span className="text-xs font-bold font-mono tracking-widest mt-2">STREAMING DASHCAM FOOTAGE</span>
                    
                    {/* Video Player Controls bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-10 bg-slate-900/90 border-t border-white/5 px-4 flex items-center justify-between text-[10px] font-mono">
                      <div className="flex items-center gap-2">
                        <Play className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500" />
                        <span>0:00 / 0:45</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                        <span>1080P CH2</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-455 font-semibold text-center italic">{previewFile.previewContent}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button 
                onClick={() => setPreviewFile(null)}
                variant="outline" 
                className="text-xs font-bold rounded-xl h-9 px-4"
              >
                Close Preview
              </Button>
              <Button 
                onClick={() => {
                  setPreviewFile(null);
                  useUIStore.getState().addToast({ title: 'Evidence Certified', message: 'Attachment verification logged in audit history.', type: 'success' });
                }}
                variant="default" className="font-bold text-xs rounded-xl h-9 px-4"
              >
                Verify & Lock File
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>(DISPUTES);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | DisputeStatus>('All');
  const [selected, setSelected] = useState<Dispute | null>(null);
  const addToast = useUIStore((state) => state.addToast);

  // Fetch real cancelled bookings from backend and convert to Dispute entries
  useEffect(() => {
    const fetchRealDisputes = async () => {
      try {
        const response = await api.get('/api/bookings');
        const bookings = response.data;
        const cancelledBookings: Dispute[] = bookings
          .filter((b: any) => b.status === 'cancelled')
          .map((b: any) => ({
            id: `DSP-${b.id.slice(0, 8).toUpperCase()}`,
            type: 'Fare Dispute' as DisputeType,
            status: 'Open' as DisputeStatus,
            priority: 'Medium' as 'High' | 'Medium' | 'Low',
            complainant: b.passengerName || 'Passenger',
            complainantRole: 'Passenger' as 'Passenger' | 'Driver',
            respondent: 'Driver',
            respondentRole: 'Driver' as 'Passenger' | 'Driver',
            rideId: b.id,
            date: new Date(b.createdAt || Date.now()).toLocaleDateString('en-US'),
            pickup: b.pickup || 'N/A',
            dropoff: b.destination || 'N/A',
            fare: Number(b.fare) || 0,
            description: `Cancelled ride dispute — passenger: ${b.passengerName || 'Unknown'}, route: ${b.pickup || '?'} → ${b.destination || '?'}.`,
            adminNotes: [],
            timeline: [],
            evidence: [],
            warned: false,
            suspendedParty: 'None',
          }));

        // Merge real disputes first, then static mock ones (avoiding duplicate IDs)
        setDisputes(prev => {
          const merged = [...cancelledBookings];
          DISPUTES.forEach(d => {
            if (!merged.some(m => m.id === d.id)) merged.push(d);
          });
          return merged;
        });
      } catch (err) {
        console.error('Failed to fetch bookings for disputes:', err);
      }
    };
    fetchRealDisputes();
  }, []);

  const filtered = disputes.filter(d => {
    const matchStatus = statusFilter === 'All' || d.status === statusFilter;
    const matchSearch = search === '' ||
      d.complainant.toLowerCase().includes(search.toLowerCase()) ||
      d.id.toLowerCase().includes(search.toLowerCase()) ||
      d.respondent.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const updateStatus = (id: string, newStatus: DisputeStatus) => {
    setDisputes(prev => prev.map(d => d.id === id ? { ...d, status: newStatus } : d));
    setSelected(prev => prev?.id === id ? { ...prev, status: newStatus } : prev);
    addToast({ title: 'Status Updated', message: `Dispute marked as ${newStatus}`, type: 'success' });
  };

  const addNote = (id: string, note: string) => {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    setDisputes(prev => prev.map(d => d.id === id ? { ...d, adminNotes: [{ text: note, time: now }, ...d.adminNotes] } : d));
    setSelected(prev => prev?.id === id ? { ...prev, adminNotes: [{ text: note, time: now }, ...prev.adminNotes] } : prev);
    addToast({ title: 'Note Added', message: 'Admin note saved to dispute record.', type: 'success' });
  };

  const issueWarning = (id: string) => {
    setDisputes(prev => prev.map(d => d.id === id ? { ...d, warned: true } : d));
    setSelected(prev => prev?.id === id ? { ...prev, warned: true } : prev);
    addToast({ title: '⚠️ Warning Issued', message: 'Official warning recorded on this dispute.', type: 'warning' });
  };

  const suspendParty = (id: string, party: 'Complainant' | 'Respondent' | 'Both' | 'None') => {
    setDisputes(prev => prev.map(d => d.id === id ? { ...d, suspendedParty: party } : d));
    setSelected(prev => prev?.id === id ? { ...prev, suspendedParty: party } : prev);
    if (party === 'None') {
      addToast({ title: 'Suspension Lifted', message: 'All active account suspensions for this case have been resolved.', type: 'success' });
    } else {
      addToast({ title: `🚫 Account Suspended`, message: `Administrative block applied to the party.`, type: 'error' });
    }
  };

  return (
    <div className="space-y-6 relative">
      <DisputeDetailModal
        dispute={selected}
        onClose={() => setSelected(null)}
        onUpdateStatus={updateStatus}
        onAddNote={addNote}
        onIssueWarning={issueWarning}
        onSuspendParty={suspendParty}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-100 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Disputes</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">All Disputes</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Review, annotate, and resolve disputes. Issue warnings and contact parties directly.</p>
          <EcosystemSupport
            passenger="Safety & Conflict Escalation (allows passengers to file behavior complaints and trigger live safety Panic alerts)."
            driver="Review Warnings & Uplift Actions (allows drivers to see warning logs and upload dashcam counters to lift suspensions)."
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Disputes" value={disputes.length.toString()} trend="+3 this week" icon={AlertTriangle} gradient="orange" sub="all time" />
        <StatCard label="Open" value={disputes.filter(d => d.status === 'Open').length.toString()} trend="action needed" icon={ShieldAlert} gradient="red" sub="unresolved" />
        <StatCard label="In Progress" value={disputes.filter(d => d.status === 'In Progress').length.toString()} trend="being handled" icon={Clock} gradient="purple" sub="under review" />
        <StatCard label="Resolved" value={disputes.filter(d => d.status === 'Resolved' || d.status === 'Closed').length.toString()} trend="+2 today" icon={CheckCircle2} gradient="green" sub="closed cases" />
      </div>

      {/* Table */}
      <Card className="premium-glow-card border-slate-200/50 dark:border-slate-900/40 bg-white/70 dark:bg-[#050b18]/80 backdrop-blur-xl" padding="none">
        <div className="flex flex-col gap-3 border-b border-slate-100/60 px-5 pb-4 pt-5 dark:border-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Dispute Cases</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search by name or ID..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-8 rounded-lg border border-slate-200/80 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-slate-400 dark:focus:border-slate-600 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200" />
            </div>
            <div className="relative">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
                className="h-8 appearance-none rounded-lg border border-slate-200/80 bg-slate-50 pl-3 pr-7 text-xs font-medium text-slate-700 outline-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-200">
                {(['All', 'Open', 'In Progress', 'Resolved', 'Closed'] as const).map(f => <option key={f}>{f}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="space-y-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">No disputes found matching your criteria.</div>
          ) : filtered.map((d, i) => {
            const StatusMeta = STATUS_META[d.status];
            const StatusIcon = StatusMeta.icon;
            return (
              <div key={d.id}
                className={cn('group border-b border-slate-100/30 px-5 py-4 transition-colors hover:bg-slate-50/60 dark:border-slate-800/20 dark:hover:bg-slate-900/40 cursor-pointer', i === filtered.length - 1 && 'border-b-0')}
                onClick={() => setSelected(d)}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border', StatusMeta.cls)}>
                      <StatusIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">{d.id}</span>
                        <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider', PRIORITY_META[d.priority])}>{d.priority}</span>
                        <span className="text-[10px] text-slate-400">{d.type}</span>
                        {d.warned && <span className="text-[9px] font-bold bg-orange-500/10 text-orange-500 rounded-full px-2 py-0.5 flex items-center gap-1"><AlertOctagon className="h-2.5 w-2.5" />Warned</span>}
                        {d.suspendedParty && d.suspendedParty !== 'None' && (
                          <span className="text-[9px] font-bold bg-rose-500/10 text-rose-500 rounded-full px-2 py-0.5 flex items-center gap-1">
                            <ShieldAlert className="h-2.5 w-2.5" />Suspended: {d.suspendedParty}
                          </span>
                        )}
                        {d.adminNotes.length > 0 && <span className="text-[9px] font-bold bg-blue-500/10 text-blue-500 rounded-full px-2 py-0.5">{d.adminNotes.length} note{d.adminNotes.length > 1 ? 's' : ''}</span>}
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{d.reason}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                        <span>Ride: <span className="font-mono font-bold text-slate-500">{d.rideId}</span></span>
                        <span>Complainant: <span className="font-semibold text-slate-600 dark:text-slate-300">{d.complainant}</span></span>
                        <span>vs <span className="font-semibold text-slate-600 dark:text-slate-300">{d.respondent}</span></span>
                        <span>Filed: {d.date}</span>
                        {d.resolvedDate && <span>Resolved: {d.resolvedDate}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold', StatusMeta.cls)}>
                      <StatusIcon className="h-2.5 w-2.5" />{StatusMeta.label}
                    </span>
                    <Button
                      variant="default"
                      className="rounded-xl px-4 gap-1.5 text-xs h-10 font-bold"
                    >
                      <Eye className="h-3.5 w-3.5" /> Review Case
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
