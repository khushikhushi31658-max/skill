import { useState } from 'react';
import { CheckCircle2, Database, RefreshCw, RotateCcw, Server, XCircle } from 'lucide-react';
import { landRegistryApi, setApiBaseUrl } from '../services/api';
import { AdminUser, DataSourceMode } from '../types/landRecords';

interface SettingsViewProps {
  admin: AdminUser;
  dataMode: DataSourceMode;
  apiBaseUrl: string;
  onChangeDataMode: (mode: DataSourceMode) => void;
  onChangeApiBaseUrl: (url: string) => void;
  onRequestResetDemo: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export function SettingsView({
  admin,
  dataMode,
  apiBaseUrl,
  onChangeDataMode,
  onChangeApiBaseUrl,
  onRequestResetDemo,
  onNotify,
}: SettingsViewProps) {
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSaveUrl = () => {
    const cleaned = urlInput.trim().replace(/\/+$/, '');
    if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
      onNotify('error', 'Invalid URL', 'API base URL must start with http:// or https://');
      return;
    }
    setApiBaseUrl(cleaned);
    onChangeApiBaseUrl(cleaned);
    setTestResult(null);
    onNotify('success', 'API URL Updated', `Target backend set to ${cleaned}`);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setApiBaseUrl(urlInput.trim().replace(/\/+$/, ''));
    try {
      const stats = await landRegistryApi.getDashboardStats();
      setTestResult({
        ok: true,
        message: `Connected! MySQL reported ${stats.totalRegisteredPlots} plots and ${stats.totalLandowners} owners.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach Java backend.';
      setTestResult({
        ok: false,
        message: `Could not reach ${urlInput.trim()}: ${message}. Start the Java Maven backend locally and sign in with Live API mode.`,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Data Source Selection */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2744]" />
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900">Data Source Mode</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Switch between browser-local preview records (used when running inside the cloud preview without MySQL) and your live local Java 21 + JDBC + MySQL REST backend.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onChangeDataMode('preview')}
                className={`rounded-md border p-4 text-left transition-colors ${
                  dataMode === 'preview'
                    ? 'border-[#0F2744] bg-[#0F2744]/5'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">Browser Preview Mode</p>
                <p className="mt-1 text-xs text-slate-600">
                  Local demonstration storage inside the browser. Not persisted in MySQL.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeDataMode('live-api')}
                className={`rounded-md border p-4 text-left transition-colors ${
                  dataMode === 'live-api'
                    ? 'border-[#15803D] bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">Live Java + MySQL API</p>
                <p className="mt-1 text-xs text-slate-600">
                  Sends authenticated REST requests directly to your running Java 21 JDBC backend.
                </p>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Java Backend URL Configuration */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <Server className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2744]" />
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900">Java REST API Endpoint</h2>
            <p className="mt-1 text-xs text-slate-600">
              Default local server started by <span className="font-mono">mvn exec:java</span> inside <span className="font-mono">backend/</span>.
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://localhost:8080/api"
                className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveUrl}
                className="whitespace-nowrap rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B365D]"
              >
                Save URL
              </button>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
                Test Connection
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-4 flex items-start gap-2 rounded-md border px-3.5 py-2.5 text-xs ${
                  testResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Active Session & Maintenance */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Session &amp; Preview Maintenance</h2>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            <p>
              Signed in as <span className="font-semibold text-slate-900">{admin.fullName}</span> ({admin.username})
            </p>
            <p className="mt-0.5">Role: {admin.role}</p>
          </div>
          <button
            type="button"
            onClick={onRequestResetDemo}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Preview Data
          </button>
        </div>
      </section>
    </div>
  );
}
