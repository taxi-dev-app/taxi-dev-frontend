import { Phone, MessageSquare, PackageSearch, Navigation, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DialogHeader, DialogTitle } from '../ui/dialog';

export const LostItemModal = ({ data }: { data: any }) => {
  const { selectedItem, STATUS_META, updateStatus, showFeedback, closeModal } = data;

  if (!selectedItem) return null;

  return (
    <>
      <DialogHeader className="p-5 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/30 -mx-6 -mt-6 rounded-t-xl mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', STATUS_META[selectedItem.status].cls)}>
            {(() => {
              const Icon = STATUS_META[selectedItem.status].icon;
              return <Icon className="h-5 w-5" />;
            })()}
          </div>
          <div>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">{selectedItem.item}</DialogTitle>
            <p className="text-xs text-slate-500 font-medium">Case {selectedItem.id} &bull; Reported {selectedItem.date}</p>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto space-y-6 max-h-[60vh] -mx-2 px-2">
        <div className="p-4 rounded-xl border border-amber-200/50 bg-amber-50 dark:border-amber-900/30 dark:bg-amber-950/20">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-amber-600/80 dark:text-amber-500/80 mb-1">Item Description</h4>
          <p className="text-sm font-medium text-amber-900 dark:text-amber-200">{selectedItem.description}</p>
          <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Trip: {selectedItem.rideId}</span>
            <span className="flex items-center gap-1.5"><Navigation className="h-3.5 w-3.5" /> Status: {STATUS_META[selectedItem.status].label}</span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Passenger (Owner)</h4>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedItem.passenger}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => showFeedback('Calling passenger...')} className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-colors">
                  <Phone className="h-4 w-4" />
                </button>
                <button onClick={() => showFeedback('Messaging passenger...')} className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors">
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Driver</h4>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedItem.driver}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => {
                  showFeedback('Initiating secure call with driver...');
                  if (selectedItem.status === 'Reported') {
                    updateStatus(selectedItem.id, 'Locating');
                  }
                }} className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-colors">
                  <Phone className="h-4 w-4" />
                </button>
                <button onClick={() => showFeedback('Messaging driver...')} className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center hover:bg-blue-500 hover:text-white transition-colors">
                  <MessageSquare className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Coordination Steps</h4>
          <div className="space-y-2">
            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={['Locating', 'Found', 'Returned'].includes(selectedItem.status)} readOnly className="rounded text-emerald-500 focus:ring-emerald-500" />
              Contacted driver regarding the lost item
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={['Found', 'Returned'].includes(selectedItem.status)} readOnly className="rounded text-emerald-500 focus:ring-emerald-500" />
              Driver confirmed finding the item
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={selectedItem.status === 'Returned'} readOnly className="rounded text-emerald-500 focus:ring-emerald-500" />
              Coordinated return and passenger received item
            </label>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-4 -mx-6 -mb-6 p-5 rounded-b-xl mt-4">
        <div className="space-y-1 w-full sm:w-auto">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Update Status</p>
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => { updateStatus(selectedItem.id, 'Locating'); closeModal(); }}
              className={cn("px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedItem.status === 'Locating' ? "bg-amber-500 text-white border-amber-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-amber-500")}
            >
              Locating
            </button>
            <button 
              onClick={() => { updateStatus(selectedItem.id, 'Found'); closeModal(); }}
              className={cn("px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedItem.status === 'Found' ? "bg-sky-500 text-white border-sky-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-sky-500")}
            >
              Found Item
            </button>
            <button 
              onClick={() => { updateStatus(selectedItem.id, 'Lost'); closeModal(); }}
              className={cn("px-3 py-2 text-xs font-bold rounded-lg transition-colors border", selectedItem.status === 'Lost' ? "bg-slate-500 text-white border-slate-500" : "bg-white dark:bg-slate-950 text-slate-600 border-slate-200 hover:border-slate-500")}
            >
              Mark Lost
            </button>
          </div>
        </div>
        
        <button 
          onClick={() => {
            showFeedback('Item successfully marked as returned!');
            updateStatus(selectedItem.id, 'Returned');
            closeModal();
          }} 
          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 whitespace-nowrap"
        >
          <PackageSearch className="h-4 w-4 inline-block mr-1.5 -mt-0.5" />
          Coordinate & Mark Returned
        </button>
      </div>
    </>
  );
};
