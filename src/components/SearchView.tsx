import { useMemo, useState } from 'react';
import { History, RotateCcw, Search } from 'lucide-react';
import { Owner, Plot, Transfer } from '../types/landRecords';
import { formatArea, formatDisplayDate } from '../utils/cryptoAndExport';

interface SearchViewProps {
  plots: Plot[];
  owners: Owner[];
  transfers: Transfer[];
}

export function SearchView({ plots, owners, transfers }: SearchViewProps) {
  const [plotIdQuery, setPlotIdQuery] = useState('');
  const [surveyQuery, setSurveyQuery] = useState('');
  const [ownerQuery, setOwnerQuery] = useState('');
  const [villageQuery, setVillageQuery] = useState('');
  const [talukQuery, setTalukQuery] = useState('');
  const [districtQuery, setDistrictQuery] = useState('');
  const [selectedPlotId, setSelectedPlotId] = useState<number | null>(plots[0]?.plotId ?? null);

  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);

  const results = useMemo(() => {
    const pid = plotIdQuery.trim();
    const sy = surveyQuery.trim().toLowerCase();
    const ow = ownerQuery.trim().toLowerCase();
    const vg = villageQuery.trim().toLowerCase();
    const tk = talukQuery.trim().toLowerCase();
    const dt = districtQuery.trim().toLowerCase();

    return plots.filter((p) => {
      const ownerName = ownerMap.get(p.ownerId)?.fullName.toLowerCase() ?? '';
      if (pid && !String(p.plotId).includes(pid)) return false;
      if (sy && !p.surveyNumber.toLowerCase().includes(sy)) return false;
      if (ow && !ownerName.includes(ow)) return false;
      if (vg && !p.village.toLowerCase().includes(vg)) return false;
      if (tk && !p.taluk.toLowerCase().includes(tk)) return false;
      if (dt && !p.district.toLowerCase().includes(dt)) return false;
      return true;
    });
  }, [plots, ownerMap, plotIdQuery, surveyQuery, ownerQuery, villageQuery, talukQuery, districtQuery]);

  const activePlot =
    results.find((p) => p.plotId === selectedPlotId) ?? results[0] ?? null;
  const activeOwner = activePlot ? ownerMap.get(activePlot.ownerId) ?? null : null;
  const plotHistory = useMemo(() => {
    if (!activePlot) return [];
    return transfers
      .filter((t) => t.plotId === activePlot.plotId)
      .sort((a, b) => b.transferDate.localeCompare(a.transferDate) || b.transferId - a.transferId);
  }, [transfers, activePlot]);

  const resetFilters = () => {
    setPlotIdQuery('');
    setSurveyQuery('');
    setOwnerQuery('');
    setVillageQuery('');
    setTalukQuery('');
    setDistrictQuery('');
  };

  return (
    <div className="space-y-6">
      {/* Multi-field Search Criteria */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Advanced Land Record Search</h2>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2744]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600">Plot ID</label>
            <input
              type="text"
              value={plotIdQuery}
              onChange={(e) => setPlotIdQuery(e.target.value)}
              placeholder="e.g., 2001"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Survey Number</label>
            <input
              type="text"
              value={surveyQuery}
              onChange={(e) => setSurveyQuery(e.target.value)}
              placeholder="e.g., SY-104/2A"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Owner Name</label>
            <input
              type="text"
              value={ownerQuery}
              onChange={(e) => setOwnerQuery(e.target.value)}
              placeholder="e.g., Rajeshwari"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Village</label>
            <input
              type="text"
              value={villageQuery}
              onChange={(e) => setVillageQuery(e.target.value)}
              placeholder="e.g., Kundgol"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">Taluk</label>
            <input
              type="text"
              value={talukQuery}
              onChange={(e) => setTalukQuery(e.target.value)}
              placeholder="e.g., Belagavi"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">District</label>
            <input
              type="text"
              value={districtQuery}
              onChange={(e) => setDistrictQuery(e.target.value)}
              placeholder="e.g., Dharwad"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Results & Detail Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Matching Plots List */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-5">
          <div className="border-b border-slate-200 px-5 py-3.5 text-xs font-semibold text-slate-700">
            Matching Records ({results.length})
          </div>
          {results.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No land records match your combined filters.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((plot) => {
                const isSelected = activePlot?.plotId === plot.plotId;
                const owner = ownerMap.get(plot.ownerId);
                return (
                  <li key={plot.plotId}>
                    <button
                      type="button"
                      onClick={() => setSelectedPlotId(plot.plotId)}
                      className={`w-full px-5 py-3.5 text-left transition-colors ${
                        isSelected ? 'bg-[#0F2744]/8' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {plot.surveyNumber}
                        </span>
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          Plot #{plot.plotId}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900">
                        {owner?.fullName ?? `Owner #${plot.ownerId}`}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {plot.village}, {plot.taluk}, {plot.district} · {plot.landType}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Full Record Dossier */}
        <section className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-7">
          {!activePlot ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Adjust your search criteria to inspect a land record dossier.
            </p>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    Plot #{activePlot.plotId} · {activePlot.status}
                  </p>
                  <h3 className="mt-1 font-mono text-xl font-semibold text-slate-900">
                    {activePlot.surveyNumber}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatArea(activePlot.landArea, activePlot.areaUnit)}
                  </p>
                  <p className="text-xs text-slate-500">{activePlot.landType}</p>
                </div>
              </div>

              {/* Plot & Location Details */}
              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {activePlot.village}, {activePlot.taluk}
                  </p>
                  <p className="text-xs text-slate-600">
                    {activePlot.district}, {activePlot.state}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Registration Date</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {formatDisplayDate(activePlot.registrationDate)}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">Land Description</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-700">
                    {activePlot.landDescription || 'No description recorded.'}
                  </p>
                </div>
              </div>

              {/* Current Owner */}
              <div className="border-t border-slate-200 pt-5">
                <h4 className="text-xs font-semibold text-slate-700">Current Registered Owner</h4>
                {activeOwner ? (
                  <div className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-900">{activeOwner.fullName}</p>
                      <p className="text-xs text-slate-600">
                        Owner #{activeOwner.ownerId} · {activeOwner.gender}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {activeOwner.mobileNumber}
                      </p>
                      <p className="text-xs text-slate-600">{activeOwner.email || '—'}</p>
                    </div>
                    <p className="text-xs text-slate-600 sm:col-span-2">{activeOwner.address}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">Owner #{activePlot.ownerId}</p>
                )}
              </div>

              {/* Ownership History */}
              <div className="border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-500" />
                  <h4 className="text-xs font-semibold text-slate-700">
                    Ownership Transfer History ({plotHistory.length})
                  </h4>
                </div>
                {plotHistory.length === 0 ? (
                  <p className="mt-2.5 text-xs text-slate-500">
                    No prior ownership transfers recorded for this plot. Original registration remains current.
                  </p>
                ) : (
                  <ol className="mt-3 divide-y divide-slate-100 rounded-md border border-slate-200">
                    {plotHistory.map((t) => (
                      <li key={t.transferId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                        <div>
                          <p className="font-medium text-slate-900">
                            {ownerMap.get(t.previousOwnerId)?.fullName ?? `#${t.previousOwnerId}`}
                            <span className="mx-1.5 text-slate-400">→</span>
                            {ownerMap.get(t.newOwnerId)?.fullName ?? `#${t.newOwnerId}`}
                          </p>
                          <p className="mt-0.5 text-slate-500">
                            TR-{t.transferId} · {t.transferReason} · {t.transferStatus}
                          </p>
                        </div>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {formatDisplayDate(t.transferDate)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
