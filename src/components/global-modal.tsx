'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useUIStore } from '@/store/ui';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { DisputeDetailModal } from './modals/dispute-detail-modal';
import { LostItemModal } from './modals/lost-item-modal';
import { FraudAlertModal } from './modals/fraud-alert-modal';
import { ResolveIssueModal } from './modals/resolve-issue-modal';
import { AddAdminModal } from './modals/add-admin-modal';
import { AddSharedRouteModal } from './modals/add-shared-route-modal';

// Commission CRUD form component
const CommissionCrudModal = ({ data }: { data: { record: any; onSave: (rec: any) => void; closeModal: () => void } }) => {
  const { record, onSave, closeModal } = data;
  const [formRecord, setFormRecord] = useState(record || {});

  useEffect(() => {
    if (record) {
      setFormRecord(record);
    }
  }, [record]);

  if (!record) return null;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
          {formRecord.id ? `Edit Commission ${formRecord.id}` : 'Add New Commission'}
        </DialogTitle>
      </DialogHeader>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(formRecord);
          closeModal();
        }}
        className="mt-4 space-y-4"
      >
        {/* Driver Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Driver Name</label>
          <input
            type="text"
            required
            placeholder="e.g. Makara Chhun"
            value={formRecord.driver || ''}
            onChange={(e) => setFormRecord((prev: any) => ({ ...prev, driver: e.target.value }))}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
          />
        </div>

        {/* Trip ID */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Trip ID</label>
          <input
            type="text"
            required
            placeholder="e.g. R-1089"
            value={formRecord.tripId || ''}
            onChange={(e) => setFormRecord((prev: any) => ({ ...prev, tripId: e.target.value }))}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
          />
        </div>

        {/* Service Type */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Service Type</label>
          <select
            value={formRecord.serviceType || 'RTN Car'}
            onChange={(e) => {
              const serv = e.target.value;
              const defaultRate = serv === 'RTN TukTuk' ? 12 : 15;
              const fare = formRecord.fare || 0;
              const commAmt = parseFloat((fare * (defaultRate / 100)).toFixed(2));
              const net = parseFloat((fare - commAmt).toFixed(2));
              setFormRecord((prev: any) => ({
                ...prev,
                serviceType: serv,
                commissionRate: defaultRate,
                commissionAmt: commAmt,
                netEarning: net
              }));
            }}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white font-sans"
          >
            <option value="RTN Car">RTN Car (15%)</option>
            <option value="RTN Executive">RTN Executive (15%)</option>
            <option value="RTN TukTuk">RTN TukTuk (12%)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Fare */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Fare ($)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="0.00"
              value={formRecord.fare ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                const fare = val === '' ? 0 : parseFloat(val);
                const rate = formRecord.commissionRate || 15;
                const commAmt = parseFloat((fare * (rate / 100)).toFixed(2));
                const net = parseFloat((fare - commAmt).toFixed(2));
                setFormRecord((prev: any) => ({ ...prev, fare, commissionAmt: commAmt, netEarning: net }));
              }}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* Commission Rate */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Rate (%)</label>
            <input
              type="number"
              step="1"
              min="0"
              max="100"
              required
              placeholder="15"
              value={formRecord.commissionRate ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                const rate = val === '' ? 0 : parseFloat(val);
                const fare = formRecord.fare || 0;
                const commAmt = parseFloat((fare * (rate / 100)).toFixed(2));
                const net = parseFloat((fare - commAmt).toFixed(2));
                setFormRecord((prev: any) => ({ ...prev, commissionRate: rate, commissionAmt: commAmt, netEarning: net }));
              }}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/40">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Commission Amt</p>
            <p className="text-sm font-extrabold text-rose-500">
              -${(formRecord.commissionAmt || 0).toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-sans">Net Earning</p>
            <p className="text-sm font-extrabold text-[#76e026]">
              +${(formRecord.netEarning || 0).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 font-sans">Status</label>
          <select
            value={formRecord.status || 'Pending'}
            onChange={(e) => setFormRecord((prev: any) => ({ ...prev, status: e.target.value }))}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
          >
            <option value="Deducted">Deducted</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full h-9 mt-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md transition-all active:scale-[0.98]"
        >
          {formRecord.id ? 'Save Changes' : 'Create Commission Record'}
        </button>
      </form>
    </>
  );
};

const DeleteConfirmModal = ({
  data,
}: {
  data: {
    title?: string;
    message?: string;
    itemLabel?: string;
    confirmLabel?: string;
    onConfirm: () => void;
    closeModal: () => void;
  };
}) => {
  const {
    title = 'Delete item?',
    message = 'This action cannot be undone.',
    itemLabel,
    confirmLabel = 'Delete',
    onConfirm,
    closeModal,
  } = data;

  return (
    <>
      <DialogHeader>
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">{title}</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {message}
        </DialogDescription>
      </DialogHeader>

      {itemLabel ? (
        <div className="mt-4 rounded-xl border border-rose-200/70 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-300">
          {itemLabel}
        </div>
      ) : null}

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={closeModal}
          className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            closeModal();
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-xs font-black text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-600 active:scale-[0.98]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {confirmLabel}
        </button>
      </div>
    </>
  );
};

// Map of all global modal components
// You can add your specific modals here later as your app grows.
const MODAL_REGISTRY: Record<string, React.FC<any>> = {
  'demo-modal': ({ data }) => (
    <>
      <DialogHeader>
        <DialogTitle>It Works!</DialogTitle>
        <DialogDescription>
          This is a demonstration of the global modal system powered by Zustand.
        </DialogDescription>
      </DialogHeader>
      <div className="py-4">
        <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span className="font-semibold text-emerald-500">Passed Data:</span>{' '}
          <pre className="mt-2 text-xs">{JSON.stringify(data, null, 2)}</pre>
        </div>
      </div>
    </>
  ),
  'commission-crud': ({ data }) => <CommissionCrudModal data={data} />,
  'delete-confirm': ({ data }) => <DeleteConfirmModal data={data} />,
  'dispute-detail': ({ data }) => <DisputeDetailModal data={data} />,
  'lost-item-detail': ({ data }) => <LostItemModal data={data} />,
  'fraud-alert-detail': ({ data }) => <FraudAlertModal data={data} />,
  'resolve-issue-detail': ({ data }) => <ResolveIssueModal data={data} />,
  'add-admin': ({ data }) => <AddAdminModal data={data} />,
  'add-shared-route': ({ data }) => <AddSharedRouteModal data={data} />,
};

export function GlobalModal() {
  const { activeModal, modalData, closeModal } = useUIStore();

  const isOpen = activeModal !== null;
  const ActiveComponent = activeModal ? MODAL_REGISTRY[activeModal] : null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent className={modalData?.maxWidth || "sm:max-w-md"}>
        {ActiveComponent ? <ActiveComponent data={{...modalData, closeModal}} /> : null}
      </DialogContent>
    </Dialog>
  );
}
