import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Owner, Plot, Transfer, TransferStatus } from '../types/landRecords';
import { formatDisplayDate } from '../utils/cryptoAndExport';

interface HistoryViewProps {
  transfers: Transfer[];
  plots: Plot[];
  owners: Owner[];
}

export function HistoryView({ transfers, plots, owners }: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransferStatus>('ALL');

  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);
  const plotMap = useMemo(() => new Map(plots.map((p) => [p.plotId, p])), [plots]);

  const filteredTransfers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...transfers]
      .sort((a, b) => b.transferDate.localeCompare(a.transferDate) || b.transferId - a.transferId)
      .filter((t) => {
        if (statusFilter !== 'ALL' && t.transferStatus !== statusFilter) return false;
        if (!q) return true;
        const plot = plotMap.get(t.plotId);
        const prevName = ownerMap.get(t.previousOwnerId)?.fullName.toLowerCase() ?? '';
        const newName = ownerMap.get(t.newOwnerId)?.fullName.toLowerCase() ?? '';
        return (
          String(t.transferId).includes(q) ||
          String(t.plotId).includes(q) ||
          (plot?.surveyNumber.toLowerCase().includes(q) ?? false) ||
          prevName.includes(q) ||
          newName.includes(q) ||
          t.transferReason.toLowerCase().includes(q)
        );
      });
  }, [transfers, query, statusFilter, plotMap, ownerMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search transfer ID, plot, owner, or reason"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by transfer status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TransferStatus)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Verified">Verified</option>
            <option value="Rolled Back">Rolled Back</option>
          </select>
        </div>
        <p className="text-xs text-slate-500">
          {filteredTransfers.length} immutable record(s)
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Transfer ID</th>
                <th className="px-4 py-3">Plot / Survey</th>
                <th className="px-4 py-3">Previous Owner</th>
                <th className="px-4 py-3">New Owner</th>
                <th className="px-4 py-3">Transfer Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Transfer Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    No ownership transfer records match your filter.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((tr) => {
                  const plot = plotMap.get(tr.plotId);
                  const prev = ownerMap.get(tr.previousOwnerId);
                  const next = ownerMap.get(tr.newOwnerId);
                  const statusColor =
                    tr.transferStatus === 'Completed' || tr.transferStatus === 'Verified'
                      ? 'text-emerald-700'
                      : 'text-red-700';

                  return (
                    <tr key={tr.transferId} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        TR-{tr.transferId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                          {plot?.surveyNumber ?? `Plot #${tr.plotId}`}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">Plot #{tr.plotId}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p>{prev?.fullName ?? `Owner #${tr.previousOwnerId}`}</p>
                        <p className="font-mono text-xs text-slate-400 tabular-nums">#{tr.previousOwnerId}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-900">
                        <p className="font-medium">{next?.fullName ?? `Owner #${tr.newOwnerId}`}</p>
                        <p className="font-mono text-xs text-slate-400 tabular-nums">#{tr.newOwnerId}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{tr.transferReason}</td>
                      <td className={`px-4 py-3 text-xs font-medium ${statusColor}`}>
                        {tr.transferStatus}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {formatDisplayDate(tr.transferDate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
