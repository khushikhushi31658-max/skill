import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, ShieldAlert } from 'lucide-react';
import { Owner, Plot } from '../types/landRecords';
import { formatArea, todayIso } from '../utils/cryptoAndExport';
import { ConfirmDialog } from './ConfirmDialog';

interface TransfersViewProps {
  plots: Plot[];
  owners: Owner[];
  onExecuteTransfer: (payload: {
    plotId: number;
    newOwnerId: number;
    transferDate: string;
    transferReason: string;
  }) => void;
}

const REASONS = [
  'Registered Sale Deed',
  'Gift Deed Transfer',
  'Family Partition Deed',
  'Inheritance Succession',
  'Court Decree Settlement',
];

export function TransfersView({ plots, owners, onExecuteTransfer }: TransfersViewProps) {
  const [selectedPlotId, setSelectedPlotId] = useState<string>(plots[0] ? String(plots[0].plotId) : '');
  const [newOwnerId, setNewOwnerId] = useState<string>('');
  const [transferDate, setTransferDate] = useState<string>(todayIso());
  const [transferReason, setTransferReason] = useState<string>(REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);
  const selectedPlot = plots.find((p) => String(p.plotId) === selectedPlotId) ?? null;
  const currentOwner = selectedPlot ? ownerMap.get(selectedPlot.ownerId) ?? null : null;
  const selectedNewOwner = newOwnerId ? ownerMap.get(Number(newOwnerId)) ?? null : null;

  const effectiveReason = transferReason === 'Other' ? customReason.trim() : transferReason;

  const checks = [
    {
      label: 'Plot exists in registry',
      passed: selectedPlot !== null,
    },
    {
      label: 'New owner exists in registry',
      passed: selectedNewOwner !== null,
    },
    {
      label: 'New owner differs from current owner',
      passed:
        selectedPlot !== null &&
        selectedNewOwner !== null &&
        selectedPlot.ownerId !== selectedNewOwner.ownerId,
    },
    {
      label: 'Plot is eligible for ownership transfer',
      passed: selectedPlot !== null && selectedPlot.status === 'Active',
    },
  ];

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedPlot) {
      setError('Select an existing plot before executing a transfer.');
      return;
    }
    if (selectedPlot.status !== 'Active') {
      setError(`Plot ${selectedPlot.surveyNumber} has status "${selectedPlot.status}" and cannot be transferred.`);
      return;
    }
    if (!selectedNewOwner) {
      setError('Select a valid new landowner.');
      return;
    }
    if (selectedNewOwner.ownerId === selectedPlot.ownerId) {
      setError('New owner cannot be the same as the current owner.');
      return;
    }
    if (!transferDate) {
      setError('Transfer date is required.');
      return;
    }
    if (effectiveReason.length < 4) {
      setError('Please provide a valid transfer reason.');
      return;
    }

    setConfirmOpen(true);
  };

  const commitTransfer = () => {
    if (!selectedPlot || !selectedNewOwner) return;
    onExecuteTransfer({
      plotId: selectedPlot.plotId,
      newOwnerId: selectedNewOwner.ownerId,
      transferDate,
      transferReason: effectiveReason,
    });
    setConfirmOpen(false);
    setNewOwnerId('');
    setCustomReason('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Transfer Form */}
      <form
        onSubmit={handleReviewSubmit}
        className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-7"
        noValidate
      >
        <h2 className="text-base font-semibold text-slate-900">Execute Ownership Transfer</h2>
        <p className="mt-1 text-xs text-slate-500">
          Updates the plot&apos;s current owner and appends a permanent immutable row to the transfer history ledger inside one atomic transaction.
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="tr-plot" className="block text-xs font-medium text-slate-700">
              Select Existing Plot *
            </label>
            <select
              id="tr-plot"
              value={selectedPlotId}
              onChange={(e) => {
                setSelectedPlotId(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            >
              <option value="">-- Choose a registered plot --</option>
              {plots.map((p) => (
                <option key={p.plotId} value={p.plotId}>
                  {p.surveyNumber} — Plot #{p.plotId} ({p.village}, {p.district}) [{p.status}]
                </option>
              ))}
            </select>
          </div>

          {/* Current Owner Readout */}
          {selectedPlot && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-medium text-slate-900">Current Registered Owner</span>
                <span className="font-mono tabular-nums">
                  {formatArea(selectedPlot.landArea, selectedPlot.areaUnit)} · {selectedPlot.landType}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {currentOwner ? `${currentOwner.fullName} (Owner #${currentOwner.ownerId})` : `Owner #${selectedPlot.ownerId}`}
              </p>
              {currentOwner && (
                <p className="mt-0.5 text-xs text-slate-600">
                  Mobile {currentOwner.mobileNumber} · {currentOwner.address}
                </p>
              )}
              {selectedPlot.status !== 'Active' && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Plot status is {selectedPlot.status}. Only Active plots may be transferred.
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="tr-new-owner" className="block text-xs font-medium text-slate-700">
              Select New Owner *
            </label>
            <select
              id="tr-new-owner"
              value={newOwnerId}
              onChange={(e) => {
                setNewOwnerId(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            >
              <option value="">-- Choose transferee landowner --</option>
              {owners.map((o) => (
                <option key={o.ownerId} value={o.ownerId}>
                  #{o.ownerId} — {o.fullName} ({o.mobileNumber})
                  {selectedPlot && o.ownerId === selectedPlot.ownerId ? ' (Current Owner)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-date" className="block text-xs font-medium text-slate-700">
                Transfer Date *
              </label>
              <input
                id="tr-date"
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tr-reason" className="block text-xs font-medium text-slate-700">
                Transfer Reason *
              </label>
              <select
                id="tr-reason"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="Other">Other (Specify)</option>
              </select>
            </div>
          </div>

          {transferReason === 'Other' && (
            <div>
              <label htmlFor="tr-custom-reason" className="block text-xs font-medium text-slate-700">
                Specify Transfer Reason *
              </label>
              <input
                id="tr-custom-reason"
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="e.g., Municipal Land Acquisition"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B365D]"
            >
              Review &amp; Confirm Transfer
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Atomic Transaction Guardrails */}
      <aside className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-5">
        <h3 className="text-base font-semibold text-slate-900">JDBC Transaction Integrity Steps</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          In the Java backend (<span className="font-mono">TransferService.java</span>), all operations run inside <span className="font-mono">conn.setAutoCommit(false)</span> with automatic rollback on any SQL failure.
        </p>

        <ul className="mt-5 space-y-3 text-sm">
          {checks.map((c) => (
            <li key={c.label} className="flex items-start gap-2.5">
              {c.passed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
              )}
              <span className={c.passed ? 'text-slate-900' : 'text-slate-500'}>{c.label}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 border-t border-slate-200 pt-5 text-xs text-slate-600">
          <p className="font-semibold text-slate-900">Atomic Commit Sequence</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
            <li>Lock plot row (<span className="font-mono">SELECT ... FOR UPDATE</span>).</li>
            <li>Record previous owner ID and insert new transfer row.</li>
            <li>Update <span className="font-mono">plots.owner_id</span> to the new owner.</li>
            <li>Call <span className="font-mono">conn.commit()</span> — or <span className="font-mono">conn.rollback()</span> on error.</li>
          </ol>
          <p className="mt-3 text-slate-500">
            Historical rows in <span className="font-mono">transfers</span> are never overwritten or deleted.
          </p>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Permanent Ownership Transfer"
        description={
          selectedPlot && currentOwner && selectedNewOwner
            ? `Transfer plot ${selectedPlot.surveyNumber} (#${selectedPlot.plotId}) from ${currentOwner.fullName} to ${selectedNewOwner.fullName} on ${transferDate} for "${effectiveReason}"?`
            : ''
        }
        confirmLabel="Execute Transfer"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={commitTransfer}
      />
    </div>
  );
}
