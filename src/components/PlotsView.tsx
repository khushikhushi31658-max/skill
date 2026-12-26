import React, { useMemo, useState } from 'react';
import { Compass, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AreaUnit, LandType, Owner, Plot, PlotStatus, Transfer } from '../types/landRecords';
import { formatArea, formatDisplayDate, todayIso } from '../utils/cryptoAndExport';
import { ConfirmDialog } from './ConfirmDialog';
import { BoundaryPoint, PlotBoundaryCanvas } from './PlotBoundaryCanvas';

interface PlotsViewProps {
  plots: Plot[];
  owners: Owner[];
  transfers: Transfer[];
  onAddPlot: (plot: Omit<Plot, 'plotId'>) => void;
  onUpdatePlot: (plot: Plot) => void;
  onDeletePlot: (plotId: number) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

const LAND_TYPES: LandType[] = ['Residential', 'Agricultural', 'Commercial', 'Industrial', 'Institutional'];
const AREA_UNITS: AreaUnit[] = ['Sq. Ft.', 'Sq. Meters', 'Acres', 'Hectares', 'Guntas'];
const PLOT_STATUSES: PlotStatus[] = ['Active', 'Under Dispute', 'Restricted', 'Archived'];

interface PlotFormState {
  surveyNumber: string;
  ownerId: string;
  landArea: string;
  areaUnit: AreaUnit;
  landType: LandType;
  village: string;
  taluk: string;
  district: string;
  state: string;
  registrationDate: string;
  landDescription: string;
  status: PlotStatus;
}

const statusTextClass = (status: PlotStatus) => {
  switch (status) {
    case 'Active':
      return 'text-emerald-700';
    case 'Under Dispute':
      return 'text-amber-700';
    case 'Restricted':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
};

export function PlotsView({
  plots,
  owners,
  transfers,
  onAddPlot,
  onUpdatePlot,
  onDeletePlot,
  onNotify,
}: PlotsViewProps) {
  const [query, setQuery] = useState('');
  const [landTypeFilter, setLandTypeFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'boundary'>('table');
  const [selectedBoundaryPlotId, setSelectedBoundaryPlotId] = useState<number | null>(plots[0]?.plotId ?? null);
  const [savedBoundaries, setSavedBoundaries] = useState<Record<number, BoundaryPoint[]>>(() => {
    try {
      const raw = localStorage.getItem('land_registry_boundaries_v1');
      return raw ? (JSON.parse(raw) as Record<number, BoundaryPoint[]>) : {};
    } catch {
      return {};
    }
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<Plot | null>(null);
  const [formError, setFormError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Plot | null>(null);

  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);

  const handleSaveBoundaryPoints = (plotId: number, pts: BoundaryPoint[]) => {
    setSavedBoundaries((prev) => {
      const next = { ...prev, [plotId]: pts };
      try {
        localStorage.setItem('land_registry_boundaries_v1', JSON.stringify(next));
      } catch {
        // Ignore quota issues
      }
      return next;
    });
  };

  const emptyForm = (): PlotFormState => ({
    surveyNumber: '',
    ownerId: owners[0] ? String(owners[0].ownerId) : '',
    landArea: '',
    areaUnit: 'Sq. Ft.',
    landType: 'Residential',
    village: '',
    taluk: '',
    district: '',
    state: 'Karnataka',
    registrationDate: todayIso(),
    landDescription: '',
    status: 'Active',
  });

  const [form, setForm] = useState<PlotFormState>(emptyForm());

  const filteredPlots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plots.filter((p) => {
      if (landTypeFilter !== 'ALL' && p.landType !== landTypeFilter) return false;
      if (!q) return true;
      return (
        String(p.plotId).includes(q) ||
        p.surveyNumber.toLowerCase().includes(q) ||
        p.village.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q)
      );
    });
  }, [plots, query, landTypeFilter]);

  const openAdd = () => {
    if (owners.length === 0) {
      onNotify('error', 'No Owners Available', 'Register at least one landowner before adding a plot.');
      return;
    }
    setEditingPlot(null);
    setForm(emptyForm());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (plot: Plot) => {
    setEditingPlot(plot);
    setForm({
      surveyNumber: plot.surveyNumber,
      ownerId: String(plot.ownerId),
      landArea: String(plot.landArea),
      areaUnit: plot.areaUnit,
      landType: plot.landType,
      village: plot.village,
      taluk: plot.taluk,
      district: plot.district,
      state: plot.state,
      registrationDate: plot.registrationDate,
      landDescription: plot.landDescription,
      status: plot.status,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const surveyNumber = form.surveyNumber.trim().toUpperCase();
    const areaNum = Number(form.landArea);
    const ownerIdNum = Number(form.ownerId);

    if (surveyNumber.length < 3) {
      setFormError('Survey number is required (minimum 3 characters).');
      return;
    }
    const duplicateSurvey = plots.some(
      (p) => p.surveyNumber.toUpperCase() === surveyNumber && p.plotId !== editingPlot?.plotId
    );
    if (duplicateSurvey) {
      setFormError(`Survey Number "${surveyNumber}" is already registered.`);
      return;
    }
    if (!ownerIdNum || !ownerMap.has(ownerIdNum)) {
      setFormError('Please select a valid current landowner.');
      return;
    }
    if (!Number.isFinite(areaNum) || areaNum <= 0) {
      setFormError('Land area must be a positive number.');
      return;
    }
    if (!form.village.trim() || !form.taluk.trim() || !form.district.trim() || !form.state.trim()) {
      setFormError('Village, taluk, district, and state are all required.');
      return;
    }

    const payload = {
      surveyNumber,
      ownerId: editingPlot ? editingPlot.ownerId : ownerIdNum,
      landArea: areaNum,
      areaUnit: form.areaUnit,
      landType: form.landType,
      village: form.village.trim(),
      taluk: form.taluk.trim(),
      district: form.district.trim(),
      state: form.state.trim(),
      registrationDate: form.registrationDate,
      landDescription: form.landDescription.trim(),
      status: form.status,
    };

    if (editingPlot) {
      onUpdatePlot({ ...payload, plotId: editingPlot.plotId });
    } else {
      onAddPlot(payload);
    }
    setFormOpen(false);
  };

  const requestDelete = (plot: Plot) => {
    const hasHistory = transfers.some((t) => t.plotId === plot.plotId);
    if (hasHistory) {
      onNotify(
        'error',
        'Cannot Delete Plot',
        `Plot ${plot.surveyNumber} has permanent transfer history and cannot be removed. Mark it as Archived instead.`
      );
      return;
    }
    setPendingDelete(plot);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Plot ID, survey no., or village"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by land type"
            value={landTypeFilter}
            onChange={(e) => setLandTypeFilter(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
          >
            <option value="ALL">All land types</option>
            {LAND_TYPES.map((lt) => (
              <option key={lt} value={lt}>
                {lt}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'table' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedBoundaryPlotId === null && filteredPlots[0]) {
                  setSelectedBoundaryPlotId(filteredPlots[0].plotId);
                }
                setViewMode('boundary');
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'boundary' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Boundary Preview
            </button>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B365D]"
          >
            <Plus className="h-4 w-4" />
            Register Plot
          </button>
        </div>
      </div>

      {/* Boundary Preview Split View OR Table View */}
      {viewMode === 'boundary' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <aside className="overflow-hidden rounded-lg border border-slate-200 bg-white xl:col-span-4">
            <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-700">
              Select Plot ({filteredPlots.length})
            </div>
            {filteredPlots.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                No plots match your current search or filter.
              </p>
            ) : (
              <ul className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
                {filteredPlots.map((p) => {
                  const active =
                    (filteredPlots.find((fp) => fp.plotId === selectedBoundaryPlotId)?.plotId ??
                      filteredPlots[0]?.plotId) === p.plotId;
                  const owner = ownerMap.get(p.ownerId);
                  return (
                    <li key={p.plotId}>
                      <button
                        type="button"
                        onClick={() => setSelectedBoundaryPlotId(p.plotId)}
                        className={`w-full px-4 py-3 text-left transition-colors ${
                          active ? 'bg-[#0F2744]/8' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F2744] tabular-nums">
                            {p.surveyNumber}
                          </span>
                          <span className={`text-[11px] font-medium ${statusTextClass(p.status)}`}>
                            {p.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-slate-900">
                          {owner?.fullName ?? `Owner #${p.ownerId}`}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {p.village} · {formatArea(p.landArea, p.areaUnit)} · {p.landType}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <div className="xl:col-span-8">
            {(() => {
              const targetPlot =
                filteredPlots.find((fp) => fp.plotId === selectedBoundaryPlotId) ?? filteredPlots[0] ?? null;
              if (!targetPlot) {
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                    Register or filter a plot to preview its graphical SVG boundary.
                  </div>
                );
              }
              return (
                <PlotBoundaryCanvas
                  plot={targetPlot}
                  owner={ownerMap.get(targetPlot.ownerId)}
                  savedPoints={savedBoundaries[targetPlot.plotId]}
                  onSavePoints={handleSaveBoundaryPoints}
                  onNotify={onNotify}
                />
              );
            })()}
          </div>
        </div>
      ) : (
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Plot / Survey</th>
                <th className="px-4 py-3">Current Owner</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Area</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Registered</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPlots.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    No plots match the current search or land type filter.
                  </td>
                </tr>
              ) : (
                filteredPlots.map((plot) => {
                  const owner = ownerMap.get(plot.ownerId);
                  return (
                    <tr key={plot.plotId} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3">
                        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {plot.surveyNumber}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">Plot #{plot.plotId}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{owner?.fullName ?? `Owner #${plot.ownerId}`}</p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {owner?.mobileNumber ?? '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <p>{plot.village}, {plot.taluk}</p>
                        <p className="text-slate-500">{plot.district}, {plot.state}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{plot.landType}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {formatArea(plot.landArea, plot.areaUnit)}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium ${statusTextClass(plot.status)}`}>
                        {plot.status}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatDisplayDate(plot.registrationDate)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBoundaryPlotId(plot.plotId);
                              setViewMode('boundary');
                            }}
                            title="Preview plot boundary"
                            aria-label={`Preview boundary for plot ${plot.surveyNumber}`}
                            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#15803D]"
                          >
                            <Compass className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(plot)}
                            aria-label={`Edit plot ${plot.surveyNumber}`}
                            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDelete(plot)}
                            aria-label={`Delete plot ${plot.surveyNumber}`}
                            className="rounded p-1.5 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Add / Edit Plot Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingPlot ? `Update Plot #${editingPlot.plotId} (${editingPlot.surveyNumber})` : 'Register New Land Plot'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Survey Number (Unique) *</label>
                  <input
                    type="text"
                    value={form.surveyNumber}
                    onChange={(e) => setForm({ ...form, surveyNumber: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="e.g., SY-512/1A"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Current Owner * {editingPlot && <span className="text-slate-400">(Use Transfers to change)</span>}
                  </label>
                  <select
                    disabled={editingPlot !== null}
                    value={form.ownerId}
                    onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  >
                    {owners.map((o) => (
                      <option key={o.ownerId} value={o.ownerId}>
                        #{o.ownerId} — {o.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Land Area *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.landArea}
                    onChange={(e) => setForm({ ...form, landArea: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="e.g., 2400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Area Unit *</label>
                  <select
                    value={form.areaUnit}
                    onChange={(e) => setForm({ ...form, areaUnit: e.target.value as AreaUnit })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  >
                    {AREA_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Land Type *</label>
                  <select
                    value={form.landType}
                    onChange={(e) => setForm({ ...form, landType: e.target.value as LandType })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  >
                    {LAND_TYPES.map((lt) => (
                      <option key={lt} value={lt}>
                        {lt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status *</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as PlotStatus })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  >
                    {PLOT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Village *</label>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Taluk *</label>
                  <input
                    type="text"
                    value={form.taluk}
                    onChange={(e) => setForm({ ...form, taluk: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">District *</label>
                  <input
                    type="text"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">State *</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Registration Date *</label>
                  <input
                    type="date"
                    value={form.registrationDate}
                    onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Land Description</label>
                  <textarea
                    rows={2}
                    value={form.landDescription}
                    onChange={(e) => setForm({ ...form, landDescription: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="Boundaries, soil type, approach road, or zoning details"
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B365D]"
                >
                  {editingPlot ? 'Save Plot Changes' : 'Register Plot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete Plot Record"
        description={
          pendingDelete
            ? `Permanently delete plot ${pendingDelete.surveyNumber} (#${pendingDelete.plotId})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Plot"
        variant="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeletePlot(pendingDelete.plotId);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
