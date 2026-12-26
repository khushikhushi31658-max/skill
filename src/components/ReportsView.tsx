import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Owner, Plot, Transfer } from '../types/landRecords';
import { exportToCsv, formatArea, formatDisplayDate, todayIso } from '../utils/cryptoAndExport';

type ReportType = 'plots' | 'owners' | 'village' | 'transfers' | 'agricultural' | 'residential';

interface ReportsViewProps {
  owners: Owner[];
  plots: Plot[];
  transfers: Transfer[];
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'plots', label: 'Complete Land Records' },
  { id: 'owners', label: 'Owner Details' },
  { id: 'village', label: 'Village-Wise' },
  { id: 'transfers', label: 'Transfers' },
  { id: 'agricultural', label: 'Agricultural Land' },
  { id: 'residential', label: 'Residential Land' },
];

export function ReportsView({ owners, plots, transfers, onNotify }: ReportsViewProps) {
  const [reportType, setReportType] = useState<ReportType>('plots');

  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.ownerId, o])), [owners]);
  const plotMap = useMemo(() => new Map(plots.map((p) => [p.plotId, p])), [plots]);

  const villageRows = useMemo(() => {
    const groups = new Map<
      string,
      { village: string; taluk: string; district: string; state: string; plotCount: number; ownerIds: Set<number>; types: Set<string> }
    >();

    plots.forEach((p) => {
      const key = `${p.village}|${p.taluk}|${p.district}`;
      const existing = groups.get(key) ?? {
        village: p.village,
        taluk: p.taluk,
        district: p.district,
        state: p.state,
        plotCount: 0,
        ownerIds: new Set<number>(),
        types: new Set<string>(),
      };
      existing.plotCount += 1;
      existing.ownerIds.add(p.ownerId);
      existing.types.add(p.landType);
      groups.set(key, existing);
    });

    return Array.from(groups.values()).sort((a, b) => b.plotCount - a.plotCount || a.village.localeCompare(b.village));
  }, [plots]);

  const buildPlotReport = (subset: Plot[], title: string, filePrefix: string) => ({
    title,
    filename: `${filePrefix}_${todayIso()}.csv`,
    headers: ['Plot ID', 'Survey Number', 'Owner', 'Area', 'Land Type', 'Village', 'Taluk', 'District', 'State', 'Status', 'Registered Date'],
    rows: subset.map((p) => [
      p.plotId,
      p.surveyNumber,
      ownerMap.get(p.ownerId)?.fullName ?? `Owner #${p.ownerId}`,
      formatArea(p.landArea, p.areaUnit),
      p.landType,
      p.village,
      p.taluk,
      p.district,
      p.state,
      p.status,
      p.registrationDate,
    ]),
  });

  const reportData = useMemo(() => {
    if (reportType === 'plots') {
      return buildPlotReport(plots, 'Complete Land Records Report', 'complete_land_records');
    }
    if (reportType === 'agricultural') {
      return buildPlotReport(
        plots.filter((p) => p.landType === 'Agricultural'),
        'Agricultural Land Records Report',
        'agricultural_land_report'
      );
    }
    if (reportType === 'residential') {
      return buildPlotReport(
        plots.filter((p) => p.landType === 'Residential'),
        'Residential Land Records Report',
        'residential_land_report'
      );
    }
    if (reportType === 'owners') {
      return {
        title: 'Registered Owner Details Report',
        filename: `owner_details_report_${todayIso()}.csv`,
        headers: ['Owner ID', 'Full Name', 'Gender', 'DOB', 'Mobile', 'Email', 'Address', 'Plots Owned', 'Registered Date'],
        rows: owners.map((o) => [
          o.ownerId,
          o.fullName,
          o.gender,
          o.dateOfBirth,
          o.mobileNumber,
          o.email || '—',
          o.address,
          plots.filter((p) => p.ownerId === o.ownerId).length,
          o.registrationDate,
        ]),
      };
    }
    if (reportType === 'transfers') {
      return {
        title: 'Land Ownership Transfers Report',
        filename: `land_transfers_report_${todayIso()}.csv`,
        headers: ['Transfer ID', 'Plot ID', 'Survey Number', 'Previous Owner', 'New Owner', 'Transfer Date', 'Reason', 'Status'],
        rows: transfers.map((t) => [
          `TR-${t.transferId}`,
          t.plotId,
          plotMap.get(t.plotId)?.surveyNumber ?? '—',
          ownerMap.get(t.previousOwnerId)?.fullName ?? `Owner #${t.previousOwnerId}`,
          ownerMap.get(t.newOwnerId)?.fullName ?? `Owner #${t.newOwnerId}`,
          t.transferDate,
          t.transferReason,
          t.transferStatus,
        ]),
      };
    }
    return {
      title: 'Village-Wise Land Records Report',
      filename: `village_wise_report_${todayIso()}.csv`,
      headers: ['Village', 'Taluk', 'District', 'State', 'Registered Plots', 'Distinct Owners', 'Land Categories'],
      rows: villageRows.map((v) => [
        v.village,
        v.taluk,
        v.district,
        v.state,
        v.plotCount,
        v.ownerIds.size,
        Array.from(v.types).join(', '),
      ]),
    };
  }, [reportType, plots, owners, transfers, ownerMap, plotMap, villageRows]);

  const handleExportCsv = () => {
    exportToCsv(reportData.filename, reportData.headers, reportData.rows);
    onNotify('success', 'CSV Exported', `Downloaded ${reportData.filename} with ${reportData.rows.length} row(s).`);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportType(tab.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                reportType === tab.id
                  ? 'bg-white text-[#0F2744] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B365D]"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      <section className="print-area overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-[#0F2744]">{reportData.title}</h2>
          <p className="mt-1 text-xs text-slate-500">
            Generated {formatDisplayDate(todayIso())} · {reportData.rows.length} record(s) · LAND REGISTRY
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
              <tr>
                {reportData.headers.map((header) => (
                  <th key={header} className="whitespace-nowrap px-4 py-3">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.headers.length} className="px-4 py-10 text-center text-slate-500">
                    No records available for this report category.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-4 py-2.5 text-slate-800 ${
                          typeof cell === 'number' ? 'font-mono tabular-nums' : ''
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
