import { Phone, MessageSquare, History, Map, Navigation2, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DialogHeader, DialogTitle } from '../ui/dialog';

export const DisputeDetailModal = ({ data }: { data: any }) => {
  const { selectedDispute, STATUS_META, updateStatus, showFeedback, closeModal } = data;

  if (!selectedDispute) return null;

  return (
    <>
      <DialogHeader className="p-5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 -mx-6 -mt-6 rounded-t-xl mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', STATUS_META[selectedDispute.status].cls)}>
            {(() => {
              const Icon = STATUS_META[selectedDispute.status].icon;
              return <Icon className="h-5 w-5" />;
            })()}
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">Case {selectedDispute.id}</DialogTitle>
            <p className="text-xs text-slate-500 font-medium">Filed on {selectedDispute.date} &bull; {selectedDispute.type}</p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto space-y-6 max-h-[60vh] -mx-2 px-2">
        {/* Top Details & Contact */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Complainant Information</h4>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedDispute.complainant}</p>
                <p className="text-xs text-slate-500">Account verified</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => showFeedback('Initiating secure VoIP call to Complainant')} className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-colors">
                  <Phone className="h-4 w-4" />
                </button>
                <button onClick={() => showFeedback('Opening secure chat channel')} className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors">
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Respondent Information</h4>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedDispute.respondent}</p>
                <p className="text-xs text-slate-500">Account verified</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => showFeedback('Initiating secure VoIP call to Respondent')} className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-colors">
                  <Phone className="h-4 w-4" />
                </button>
                <button onClick={() => showFeedback('Opening secure chat channel')} className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors">
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Review Sections */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Timeline */}
          <div className="lg:col-span-1 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><History className="h-4 w-4" /> Ride Timeline</h4>
            <div className="relative pl-3 space-y-4 border-l border-slate-200 dark:border-slate-800">
              <div className="relative">
                <div className="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700 ring-4 ring-white dark:ring-[#0a1120]" />
                <p className="text-[10px] font-bold text-slate-400">14:02 PM</p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">Ride Requested</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700 ring-4 ring-white dark:ring-[#0a1120]" />
                <p className="text-[10px] font-bold text-slate-400">14:05 PM</p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">Driver Arrived</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-sky-500 ring-4 ring-white dark:ring-[#0a1120]" />
                <p className="text-[10px] font-bold text-slate-400">14:15 PM</p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">Route Deviation Detected</p>
                <p className="text-[10px] text-slate-500 mt-0.5">GPS signal shows detour of 2.1km</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-rose-500 ring-4 ring-white dark:ring-[#0a1120]" />
                <p className="text-[10px] font-bold text-rose-400">14:32 PM</p>
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-0.5">Dispute Filed</p>
                <p className="text-[10px] text-slate-500 mt-0.5 italic">"{selectedDispute.reason}"</p>
              </div>
            </div>
          </div>

          {/* GPS Route Mock */}
          <div className="lg:col-span-1 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><Map className="h-4 w-4" /> GPS Route Log</h4>
            <div className="h-48 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative group">
              <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />
              <div className="absolute top-1/4 left-1/4 h-20 w-32 border-l-4 border-b-4 border-sky-500 rounded-bl-xl border-dashed" />
              <div className="absolute top-1/4 left-1/4 h-3 w-3 bg-emerald-500 rounded-full shadow-lg transform -translate-x-1.5 -translate-y-1.5" />
              <div className="absolute bottom-1/4 right-1/4 h-3 w-3 bg-rose-500 rounded-full shadow-lg transform translate-x-1.5 translate-y-1.5" />
              
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => showFeedback('Opening interactive route playback...')} className="bg-white text-slate-900 text-[10px] font-bold px-3 py-1.5 rounded-lg shadow-xl flex items-center gap-1">
                  <Navigation2 className="h-3 w-3" /> View Full Route
                </button>
              </div>
            </div>
            <div className="text-[10px] text-slate-500 space-y-1">
              <p className="flex justify-between"><span>Origin:</span> <span className="font-semibold text-slate-700 dark:text-slate-300">Aeon Mall 1</span></p>
              <p className="flex justify-between"><span>Destination:</span> <span className="font-semibold text-slate-700 dark:text-slate-300">Royal Palace</span></p>
            </div>
          </div>

          {/* Payment Info */}
          <div className="lg:col-span-1 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2"><CreditCard className="h-4 w-4" /> Payment Information</h4>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-xs text-slate-500">Ride Fare</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">$4.50</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-xs text-slate-500">Wait Time Penalty</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">$0.50</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Total Charged</span>
                <span className="text-sm font-black text-rose-500">$5.00</span>
              </div>
              <div className="mt-2 text-[10px] font-mono text-slate-400 bg-slate-200 dark:bg-slate-800 p-2 rounded text-center">
                TXN-8472910384
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Resolution Footer */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4 -mx-6 -mb-6 p-5 rounded-b-xl mt-4">
        <div className="space-y-1 w-full sm:w-auto">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Update Case Status</p>
          <div className="flex gap-2">
            <button 
              onClick={() => {
                updateStatus(selectedDispute.id, 'In Progress');
                closeModal();
              }}
              className={cn("flex-1 sm:flex-none px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedDispute.status === 'In Progress' ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-amber-500")}
            >
              In Progress
            </button>
            <button 
              onClick={() => {
                updateStatus(selectedDispute.id, 'Resolved');
                closeModal();
              }}
              className={cn("flex-1 sm:flex-none px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedDispute.status === 'Resolved' ? "bg-emerald-500 text-white border-emerald-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-emerald-500")}
            >
              Resolve
            </button>
            <button 
              onClick={() => {
                updateStatus(selectedDispute.id, 'Closed');
                closeModal();
              }}
              className={cn("flex-1 sm:flex-none px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedDispute.status === 'Closed' ? "bg-slate-500 text-white border-slate-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-slate-500")}
            >
              Close
            </button>
          </div>
        </div>
        
        <button 
          onClick={() => {
            showFeedback('Refund processed for $5.00');
            updateStatus(selectedDispute.id, 'Resolved');
            closeModal();
          }} 
          className="w-full sm:w-auto px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs shadow-lg shadow-rose-500/20 transition-transform active:scale-95 whitespace-nowrap"
        >
          Issue Full Refund & Resolve
        </button>
      </div>
    </>
  );
};
