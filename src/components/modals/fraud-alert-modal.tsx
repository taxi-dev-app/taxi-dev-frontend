import { ShieldAlert, AlertOctagon, Ban, AlertTriangle, Shield, UserX, UserMinus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DialogHeader, DialogTitle } from '../ui/dialog';

export const FraudAlertModal = ({ data }: { data: any }) => {
  const { selectedAlert, STATUS_META, updateStatus, showFeedback, closeModal } = data;

  if (!selectedAlert) return null;

  return (
    <>
      <DialogHeader className="p-5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 -mx-6 -mt-6 rounded-t-xl mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', STATUS_META[selectedAlert.status].cls)}>
            {(() => {
              const Icon = STATUS_META[selectedAlert.status].icon;
              return <Icon className="h-5 w-5" />;
            })()}
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {selectedAlert.type}
              <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider', selectedAlert.riskScore >= 90 ? 'bg-rose-500/10 text-rose-500' : selectedAlert.riskScore >= 70 ? 'bg-amber-500/10 text-amber-500' : 'bg-sky-500/10 text-sky-500')}>
                Risk Score: {selectedAlert.riskScore}/100
              </span>
            </DialogTitle>
            <p className="text-xs text-slate-500 font-medium">Alert {selectedAlert.id} &bull; Detected on {selectedAlert.date}</p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto space-y-6 max-h-[60vh] -mx-2 px-2">
        <div className="p-4 rounded-xl border border-rose-200/50 bg-rose-50 dark:border-rose-900/30 dark:bg-rose-950/20">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-rose-600/80 dark:text-rose-500/80 mb-1">System Detection Details</h4>
          <p className="text-sm font-medium text-rose-900 dark:text-rose-200">{selectedAlert.description}</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Target Actor</h4>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedAlert.actor}</p>
                <p className="text-xs text-slate-500">{selectedAlert.actorType}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Previous Offenses</p>
                <p className="text-sm font-bold text-rose-500">{selectedAlert.riskScore >= 90 ? '2 Flags' : '0 Flags'}</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Related Event Context</h4>
            {selectedAlert.rideId ? (
              <div className="space-y-1">
                <p className="text-xs text-slate-500 flex justify-between"><span>Ride ID:</span> <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{selectedAlert.rideId}</span></p>
                <p className="text-xs text-slate-500 flex justify-between"><span>Payment Method:</span> <span className="font-semibold text-slate-700 dark:text-slate-300">KHQR App</span></p>
                <p className="text-xs text-slate-500 flex justify-between"><span>Device ID:</span> <span className="font-mono text-[10px] text-slate-400">DEV-92837492A</span></p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-xs text-slate-500 flex justify-between"><span>Trigger:</span> <span className="font-semibold text-slate-700 dark:text-slate-300">Background Scan</span></p>
                <p className="text-xs text-slate-500 flex justify-between"><span>Device ID:</span> <span className="font-mono text-[10px] text-slate-400">DEV-M9837482</span></p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Investigation Analysis</h4>
          <div className="space-y-3">
            {selectedAlert.type === 'Fake GPS' && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">
                <AlertOctagon className="h-4 w-4 mt-0.5 shrink-0" />
                <p className="text-xs font-semibold">GPS telemetry shows impossible speed variations (&gt;250km/h). Highly likely usage of GPS spoofing applications.</p>
              </div>
            )}
            {selectedAlert.type === 'Fake Payment' && (
              <div className="flex items-start gap-3 rounded-lg bg-rose-500/10 p-3 text-rose-600 dark:text-rose-400">
                <AlertOctagon className="h-4 w-4 mt-0.5 shrink-0" />
                <p className="text-xs font-semibold">Multiple KHQR checkout sessions timed out simultaneously with local bank API failure anomalies. Potential fake receipt generation.</p>
              </div>
            )}
            {selectedAlert.type === 'Fraudulent Ride Activity' && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">
                <AlertOctagon className="h-4 w-4 mt-0.5 shrink-0" />
                <p className="text-xs font-semibold">Actor is rapidly accepting and canceling short-distance rides to manipulate the daily quest bonus threshold. Pattern matches known syndicate behavior.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col gap-4 -mx-6 -mb-6 p-5 rounded-b-xl mt-4">
        
        <div className="flex items-center gap-2 mb-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex-1">Take Action</p>
          <button onClick={() => { updateStatus(selectedAlert.id, 'Dismissed'); closeModal(); }} className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">Dismiss Alert</button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <button 
            onClick={() => {
              showFeedback(`Warning issued to ${selectedAlert.actorType}`);
              updateStatus(selectedAlert.id, 'Action Taken');
              closeModal();
            }} 
            className="flex flex-col items-center justify-center p-3 gap-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400 dark:hover:bg-amber-900/40"
          >
            <AlertTriangle className="h-5 w-5" />
            <span className="text-xs font-bold">Issue Warning</span>
          </button>

          <button 
            onClick={() => {
              showFeedback(`Account restrictions applied to ${selectedAlert.actor}`);
              updateStatus(selectedAlert.id, 'Action Taken');
              closeModal();
            }} 
            className="flex flex-col items-center justify-center p-3 gap-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-900/40"
          >
            <UserMinus className="h-5 w-5" />
            <span className="text-xs font-bold">Restrict Features</span>
          </button>

          <button 
            onClick={() => {
              showFeedback(`Account permanently suspended.`);
              updateStatus(selectedAlert.id, 'Action Taken');
              closeModal();
            }} 
            className="flex flex-col items-center justify-center p-3 gap-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 shadow-lg shadow-rose-500/20 transition-transform active:scale-95"
          >
            <Ban className="h-5 w-5" />
            <span className="text-xs font-bold">Suspend Account</span>
          </button>
        </div>

        {selectedAlert.status !== 'Investigating' && (
          <div className="mt-2 text-center">
            <button onClick={() => { updateStatus(selectedAlert.id, 'Investigating'); closeModal(); }} className="text-[11px] font-bold text-sky-500 hover:text-sky-600 underline underline-offset-2">
              Mark as Investigating
            </button>
          </div>
        )}
      </div>
    </>
  );
};
