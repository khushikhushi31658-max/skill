import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeftRight, ArrowRight, FileSpreadsheet, MapPin, Plus, UserPlus } from 'lucide-react';
import { DataSourceMode, NavSection, Owner, Plot, Transfer } from '../types/landRecords';
import { formatArea, formatDisplayDate } from '../utils/cryptoAndExport';

interface DashboardViewProps {
  owners: Owner[];
  plots: Plot[];
  transfers: Transfer[];
  dataMode: DataSourceMode;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  owners,
  plots,
  transfers,
  dataMode,
  onNavigate,
}: DashboardViewProps) {
  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);
  const plotMap = useMemo(() => new Map(plots.map((p) => [p.plotId, p])), [plots]);

  const recentPlots = useMemo(
    () =>
      [...plots]
        .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate) || b.plotId - a.plotId)
        .slice(0, 5),
    [plots]
  );

  const recentTransfers = useMemo(
    () =>
      [...transfers]
        .sort((a, b) => b.transferDate.localeCompare(a.transferDate) || b.transferId - a.transferId)
        .slice(0, 5),
    [transfers]
  );

  const availablePlotsCount = plots.filter((p) => p.status === 'Active').length;
  const distinctVillages = new Set(plots.map((p) => p.village.toLowerCase())).size;

  const landTypeData = useMemo(() => {
    const counts = new Map<string, number>();
    ['Agricultural', 'Residential', 'Commercial', 'Industrial', 'Institutional'].forEach((t) =>
      counts.set(t, 0)
    );
    plots.forEach((p) => counts.set(p.landType, (counts.get(p.landType) ?? 0) + 1));
    return Array.from(counts.entries()).map(([landType, count]) => ({ landType, count }));
  }, [plots]);

  const transferByQuarterData = useMemo(() => {
    const counts = new Map<string, number>();
    transfers.forEach((t) => {
      const [year, month] = t.transferDate.split('-');
      if (!year || !month) return;
      const quarter = `Q${Math.ceil(Number(month) / 3)} ${year}`;
      counts.set(quarter, (counts.get(quarter) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([period, count]) => ({ period, count }))
      .sort((a, b) => {
        const [qa, ya] = a.period.split(' ');
        const [qb, yb] = b.period.split(' ');
        return Number(ya) - Number(yb) || qa.localeCompare(qb);
      });
  }, [transfers]);

  const stats = [
    {
      label: 'Total Registered Plots',
      value: plots.length,
      detail: `Across ${distinctVillages} villages`,
    },
    {
      label: 'Total Landowners',
      value: owners.length,
      detail: 'Verified owner profiles',
    },
    {
      label: 'Total Land Transfers',
      value: transfers.length,
      detail: 'Permanent transfer ledger',
    },
    {
      label: 'Total Available Plots',
      value: availablePlotsCount,
      detail: `${plots.length - availablePlotsCount} disputed or restricted`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Honest Data Source Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600">
        <div>
          <span className="font-semibold text-[#0F2744]">
            {dataMode === 'live-api' ? 'Connected to Java 21 + MySQL API' : 'Browser Preview Mode'}
          </span>
          <span className="mx-2 text-slate-300" aria-hidden="true">|</span>
          <span>
            {dataMode === 'live-api'
              ? 'Records are fetched from and persisted to land_records_db via JDBC REST APIs.'
              : 'Interactive preview stored locally in your browser. Not connected to a live MySQL instance.'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="whitespace-nowrap font-medium text-[#15803D] hover:underline"
        >
          Configure Java API
        </button>
      </div>

      {/* Statistics Strip */}
      <section aria-label="Registry Statistics">
        <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {stats.map((stat, idx) => (
            <div
              key={stat.label}
              className={`p-5 ${idx >= 2 ? 'sm:border-t sm:border-slate-200 lg:border-t-0' : ''} ${
                idx === 1 || idx === 3 ? 'sm:border-l sm:border-slate-200 lg:border-l-0' : ''
              }`}
            >
              <p className="text-xs font-medium text-slate-600">{stat.label}</p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#0F2744] tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">{stat.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="flex flex-wrap items-center gap-3" aria-label="Quick Actions">
        <button
          type="button"
          onClick={() => onNavigate('owners')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B365D]"
        >
          <UserPlus className="h-4 w-4" />
          Add Landowner
        </button>
        <button
          type="button"
          onClick={() => onNavigate('plots')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" />
          Register Land
        </button>
        <button
          type="button"
          onClick={() => onNavigate('transfers')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-[#15803D] bg-white px-4 py-2 text-sm font-medium text-[#15803D] transition-colors hover:bg-emerald-50"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Transfer Ownership
        </button>
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Generate Reports
        </button>
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Plots by Land Classification</h2>
            <p className="mt-0.5 text-xs text-slate-500">Distribution of registered parcels across land types</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={landTypeData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="landType"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Plots" fill="#0F2744" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Ownership Transfers by Quarter</h2>
            <p className="mt-0.5 text-xs text-slate-500">Completed title transfer volume over time</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={transferByQuarterData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F0FDF4' }}
                  contentStyle={{
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Transfers" fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Plots & Transfers */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recently Registered Lands</h2>
              <p className="mt-0.5 text-xs text-slate-500">Latest five survey entries in the registry</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('plots')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#0F2744] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-5 py-2.5">Survey No.</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5 text-right">Area</th>
                  <th className="px-5 py-2.5 text-right">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPlots.map((plot) => {
                  const owner = ownerMap.get(plot.ownerId);
                  return (
                    <tr key={plot.plotId} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-[#0F2744] tabular-nums">
                        {plot.surveyNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-800">{owner?.fullName ?? `Owner #${plot.ownerId}`}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {plot.village}, {plot.district}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {formatArea(plot.landArea, plot.areaUnit)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatDisplayDate(plot.registrationDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Ownership Transfers</h2>
              <p className="mt-0.5 text-xs text-slate-500">Permanent chronological transfer records</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#0F2744] hover:underline"
            >
              Full history <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-5 py-2.5">Transfer</th>
                  <th className="px-4 py-2.5">Plot</th>
                  <th className="px-4 py-2.5">Ownership Change</th>
                  <th className="px-5 py-2.5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransfers.map((tr) => {
                  const plot = plotMap.get(tr.plotId);
                  const prevOwner = ownerMap.get(tr.previousOwnerId);
                  const nextOwner = ownerMap.get(tr.newOwnerId);
                  return (
                    <tr key={tr.transferId} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-[#0F2744] tabular-nums">
                        TR-{tr.transferId}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                        {plot?.surveyNumber ?? `#${tr.plotId}`}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        <span className="text-slate-500">{prevOwner?.fullName ?? `#${tr.previousOwnerId}`}</span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-medium text-slate-900">{nextOwner?.fullName ?? `#${tr.newOwnerId}`}</span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatDisplayDate(tr.transferDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
