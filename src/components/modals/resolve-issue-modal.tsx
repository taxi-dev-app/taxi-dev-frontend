import { AlertTriangle, Server, CheckCircle2, RotateCw, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DialogHeader, DialogTitle } from '../ui/dialog';

export const ResolveIssueModal = ({ data }: { data: any }) => {
  const { selectedIssue, resolveIssue, showFeedback, STATUS_STYLE, closeModal } = data;

  if (!selectedIssue) return null;

  const isResolved = selectedIssue.status === 'Resolved';

  return (
    <>
      <DialogHeader className="p-5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 -mx-6 -mt-6 rounded-t-xl mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', STATUS_STYLE(selectedIssue.status))}>
            {isResolved ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">{selectedIssue.title}</DialogTitle>
            <p className="text-xs text-slate-500 font-medium">Incident {selectedIssue.id} &bull; {selectedIssue.time}</p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 space-y-6 -mx-2 px-2">
        <div className={cn('p-4 rounded-xl border', isResolved ? 'bg-slate-50 border-slate-200 dark:bg-slate-900/50 dark:border-slate-800' : 'border-rose-200/50 bg-rose-50 dark:border-rose-900/30 dark:bg-rose-950/20')}>
          <h4 className={cn('text-[10px] font-bold uppercase tracking-wider mb-1', isResolved ? 'text-slate-500' : 'text-rose-600/80 dark:text-rose-500/80')}>Issue Description</h4>
          <p className={cn('text-sm font-medium', isResolved ? 'text-slate-700 dark:text-slate-300' : 'text-rose-900 dark:text-rose-200')}>{selectedIssue.description}</p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-3">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Affected Subsystems</h4>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-bold text-slate-600 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
              <Server className="h-3.5 w-3.5" />
              {selectedIssue.service}
            </span>
          </div>
        </div>

        {!isResolved && (
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-500/80 mb-2">Recommended Action</h4>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              The system recommends restarting the associated worker pods or flushing the queue to restore baseline operational thresholds.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col gap-4 -mx-6 -mb-6 p-5 rounded-b-xl mt-4">
        {isResolved ? (
          <button 
            onClick={() => closeModal()} 
            className="w-full h-11 px-6 bg-slate-200 text-slate-600 hover:bg-slate-300 rounded-xl text-xs font-bold transition-colors dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Close Incident Log
          </button>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            <button 
              onClick={() => {
                showFeedback(`Restarting ${selectedIssue.service} workers...`);
              }} 
              className="flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <RotateCw className="h-4 w-4" />
              <span className="text-xs font-bold">Restart Workers</span>
            </button>

            <button 
              onClick={() => {
                showFeedback(`Incident resolved. System metrics normalizing.`);
                resolveIssue(selectedIssue.id);
                closeModal();
              }} 
              className="inline-flex items-center justify-center bg-gradient-to-r from-[#a6ff66] to-[#10b981] hover:from-[#8bf233] hover:to-[#059669] text-slate-900 font-bold shadow-[0_4px_14px_rgba(118,224,38,0.3)] hover:shadow-[0_6px_20px_rgba(118,224,38,0.4)] border-0 rounded-lg px-4 gap-1.5 text-xs transition-all h-9"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="text-xs font-bold">Auto-Resolve & Clear</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
};
