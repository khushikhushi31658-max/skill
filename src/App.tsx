import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Code2,
  FileBarChart2,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog, ToastStack } from './components/ConfirmDialog';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { JavaSourceView } from './components/JavaSourceView';
import { LoginView } from './components/LoginView';
import { OwnersView } from './components/OwnersView';
import { PlotsView } from './components/PlotsView';
import { ReportsView } from './components/ReportsView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { TransfersView } from './components/TransfersView';
import { DEFAULT_ADMIN, INITIAL_OWNERS, INITIAL_PLOTS, INITIAL_TRANSFERS } from './data/seedData';
import { getApiBaseUrl, landRegistryApi, setApiBaseUrl, setApiToken } from './services/api';
import {
  AdminUser,
  DataSourceMode,
  NavSection,
  Owner,
  Plot,
  ToastMessage,
  Transfer,
} from './types/landRecords';

const STORAGE_KEY = 'land_registry_preview_v2';

interface PersistedState {
  owners: Owner[];
  plots: Plot[];
  transfers: Transfer[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.owners) &&
        Array.isArray(parsed.plots) &&
        Array.isArray(parsed.transfers)
      ) {
        return {
          owners: parsed.owners,
          plots: parsed.plots,
          transfers: parsed.transfers,
        };
      }
    }
  } catch {
    // Fallback to demonstration data
  }
  return {
    owners: INITIAL_OWNERS,
    plots: INITIAL_PLOTS,
    transfers: INITIAL_TRANSFERS,
  };
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'owners', label: 'Owners', icon: Users },
  { id: 'plots', label: 'Plot Management', icon: MapIcon },
  { id: 'transfers', label: 'Ownership Transfer', icon: ArrowLeftRight },
  { id: 'search', label: 'Land Search', icon: Search },
  { id: 'history', label: 'Transfer History', icon: History },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'java-source', label: 'Backend & SQL', icon: Code2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Registry statistics, land classification analytics, and recent ownership activity.',
  },
  owners: {
    title: 'Owners Management',
    subtitle: 'Register, edit, search, and audit property owner profiles.',
  },
  plots: {
    title: 'Plot Management',
    subtitle: 'Maintain survey numbers, parcel dimensions, land types, and availability statuses.',
  },
  transfers: {
    title: 'Ownership Transfer',
    subtitle: 'Execute atomic title transfers with permanent immutable ledger history.',
  },
  search: {
    title: 'Land Search',
    subtitle: 'Multi-criteria lookup across Plot ID, Survey Number, Owner Name, Village, Taluk, and District.',
  },
  history: {
    title: 'Transfer History',
    subtitle: 'Chronological audit trail of every completed land ownership transfer.',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Generate, export as CSV, or print PDF summaries across six report categories.',
  },
  'java-source': {
    title: 'Backend & SQL Reference',
    subtitle: 'Java 21 Maven REST backend, JDBC DAOs, atomic TransferService, and MySQL land_records_db schema.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Switch between Browser Preview Mode and Live Java 21 + MySQL API mode.',
  },
};

export default function App() {
  const [admin, setAdmin] = useState<AdminUser | null>(DEFAULT_ADMIN);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [dataMode, setDataMode] = useState<DataSourceMode>('preview');
  const [apiBaseUrl, setLocalApiBaseUrl] = useState<string>(() => getApiBaseUrl());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    if (dataMode === 'preview') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [state, dataMode]);

  const notify = useCallback((type: ToastMessage['type'], title: string, message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncFromJavaApi = useCallback(async () => {
    try {
      const [owners, plots, transfers] = await Promise.all([
        landRegistryApi.getOwners(),
        landRegistryApi.getPlots(),
        landRegistryApi.getTransfers(),
      ]);
      setState({ owners, plots, transfers });
      notify('success', 'Synced with MySQL', `Loaded ${plots.length} plots and ${owners.length} owners via Java API.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Java backend.';
      notify('error', 'Java API Sync Failed', `${msg} Ensure mvn exec:java is running locally and sign in.`);
    }
  }, [notify]);

  const handleChangeDataMode = async (mode: DataSourceMode) => {
    setDataMode(mode);
    if (mode === 'live-api') {
      await syncFromJavaApi();
    } else {
      setState(loadInitialState());
      notify('info', 'Browser Preview Active', 'Showing local demonstration data. Not connected to MySQL.');
    }
  };

  // Owners CRUD
  const handleAddOwner = async (ownerData: Omit<Owner, 'ownerId'>) => {
    if (dataMode === 'live-api') {
      try {
        const created = await landRegistryApi.createOwner(ownerData);
        setState((prev) => ({ ...prev, owners: [created, ...prev.owners] }));
        notify('success', 'Owner Saved to MySQL', `${created.fullName} registered (#${created.ownerId}).`);
      } catch (err) {
        notify('error', 'API Error', err instanceof Error ? err.message : 'Failed to create owner.');
      }
      return;
    }

    setState((prev) => {
      const nextId = prev.owners.reduce((max, o) => Math.max(max, o.ownerId), 1000) + 1;
      return { ...prev, owners: [{ ...ownerData, ownerId: nextId }, ...prev.owners] };
    });
    notify('success', 'Owner Added (Preview)', `${ownerData.fullName} saved in browser preview storage.`);
  };

  const handleUpdateOwner = async (updated: Owner) => {
    if (dataMode === 'live-api') {
      try {
        const { ownerId, ...payload } = updated;
        const saved = await landRegistryApi.updateOwner(ownerId, payload);
        setState((prev) => ({
          ...prev,
          owners: prev.owners.map((o) => (o.ownerId === ownerId ? saved : o)),
        }));
        notify('success', 'Owner Updated in MySQL', `Updated ${saved.fullName}.`);
      } catch (err) {
        notify('error', 'API Error', err instanceof Error ? err.message : 'Failed to update owner.');
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      owners: prev.owners.map((o) => (o.ownerId === updated.ownerId ? updated : o)),
    }));
    notify('success', 'Owner Updated (Preview)', `Updated details for ${updated.fullName}.`);
  };

  const handleDeleteOwner = async (ownerId: number) => {
    if (dataMode === 'live-api') {
      try {
        await landRegistryApi.deleteOwner(ownerId);
        setState((prev) => ({ ...prev, owners: prev.owners.filter((o) => o.ownerId !== ownerId) }));
        notify('success', 'Owner Deleted from MySQL', `Removed Owner #${ownerId}.`);
      } catch (err) {
        notify('error', 'Cannot Delete Owner', err instanceof Error ? err.message : 'Delete failed.');
      }
      return;
    }

    setState((prev) => ({ ...prev, owners: prev.owners.filter((o) => o.ownerId !== ownerId) }));
    notify('success', 'Owner Deleted (Preview)', `Removed Owner #${ownerId} from preview storage.`);
  };

  // Plots CRUD
  const handleAddPlot = async (plotData: Omit<Plot, 'plotId'>) => {
    if (dataMode === 'live-api') {
      try {
        const created = await landRegistryApi.createPlot(plotData);
        setState((prev) => ({ ...prev, plots: [created, ...prev.plots] }));
        notify('success', 'Plot Saved to MySQL', `Survey ${created.surveyNumber} registered.`);
      } catch (err) {
        notify('error', 'API Error', err instanceof Error ? err.message : 'Failed to register plot.');
      }
      return;
    }

    setState((prev) => {
      const nextId = prev.plots.reduce((max, p) => Math.max(max, p.plotId), 2000) + 1;
      return { ...prev, plots: [{ ...plotData, plotId: nextId }, ...prev.plots] };
    });
    notify('success', 'Plot Registered (Preview)', `Survey ${plotData.surveyNumber} saved locally.`);
  };

  const handleUpdatePlot = async (updated: Plot) => {
    if (dataMode === 'live-api') {
      try {
        const { plotId, ...payload } = updated;
        const saved = await landRegistryApi.updatePlot(plotId, payload);
        setState((prev) => ({
          ...prev,
          plots: prev.plots.map((p) => (p.plotId === plotId ? saved : p)),
        }));
        notify('success', 'Plot Updated in MySQL', `Updated ${saved.surveyNumber}.`);
      } catch (err) {
        notify('error', 'API Error', err instanceof Error ? err.message : 'Failed to update plot.');
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      plots: prev.plots.map((p) => (p.plotId === updated.plotId ? updated : p)),
    }));
    notify('success', 'Plot Updated (Preview)', `Updated record for ${updated.surveyNumber}.`);
  };

  const handleDeletePlot = async (plotId: number) => {
    if (dataMode === 'live-api') {
      try {
        await landRegistryApi.deletePlot(plotId);
        setState((prev) => ({ ...prev, plots: prev.plots.filter((p) => p.plotId !== plotId) }));
        notify('success', 'Plot Deleted from MySQL', `Removed Plot #${plotId}.`);
      } catch (err) {
        notify('error', 'Cannot Delete Plot', err instanceof Error ? err.message : 'Delete failed.');
      }
      return;
    }

    setState((prev) => ({ ...prev, plots: prev.plots.filter((p) => p.plotId !== plotId) }));
    notify('success', 'Plot Deleted (Preview)', `Removed Plot #${plotId} from preview storage.`);
  };

  // Atomic Ownership Transfer
  const handleExecuteTransfer = async (payload: {
    plotId: number;
    newOwnerId: number;
    transferDate: string;
    transferReason: string;
  }) => {
    const plot = state.plots.find((p) => p.plotId === payload.plotId);
    const newOwner = state.owners.find((o) => o.ownerId === payload.newOwnerId);

    if (dataMode === 'live-api') {
      try {
        const created = await landRegistryApi.createTransfer(payload);
        setState((prev) => ({
          ...prev,
          plots: prev.plots.map((p) =>
            p.plotId === payload.plotId ? { ...p, ownerId: payload.newOwnerId } : p
          ),
          transfers: [created, ...prev.transfers],
        }));
        notify(
          'success',
          'JDBC Transaction Committed',
          `Transfer TR-${created.transferId} saved permanently in MySQL.`
        );
        setActiveSection('history');
      } catch (err) {
        notify(
          'error',
          'Transaction Rolled Back',
          err instanceof Error ? err.message : 'Transfer failed and was rolled back.'
        );
      }
      return;
    }

    if (!plot || !newOwner || plot.ownerId === payload.newOwnerId) {
      notify('error', 'Transfer Aborted', 'Invalid plot or transferee owner selection.');
      return;
    }

    const previousOwnerId = plot.ownerId;
    setState((prev) => {
      const nextTransferId = prev.transfers.reduce((max, t) => Math.max(max, t.transferId), 3000) + 1;
      const newTransfer: Transfer = {
        transferId: nextTransferId,
        plotId: payload.plotId,
        previousOwnerId,
        newOwnerId: payload.newOwnerId,
        transferDate: payload.transferDate,
        transferReason: payload.transferReason,
        transferStatus: 'Completed',
      };
      return {
        ...prev,
        plots: prev.plots.map((p) =>
          p.plotId === payload.plotId ? { ...p, ownerId: payload.newOwnerId } : p
        ),
        transfers: [newTransfer, ...prev.transfers],
      };
    });

    notify(
      'success',
      'Transfer Recorded (Preview)',
      `${plot.surveyNumber} transferred to ${newOwner.fullName} in browser preview.`
    );
    setActiveSection('history');
  };

  const handleResetDemo = () => {
    setState({
      owners: INITIAL_OWNERS,
      plots: INITIAL_PLOTS,
      transfers: INITIAL_TRANSFERS,
    });
    setResetConfirmOpen(false);
    notify('info', 'Preview Data Restored', 'Sample demonstration records reset.');
  };

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    if (dataMode === 'live-api') {
      try {
        await landRegistryApi.logout();
      } catch {
        // Ignore network errors during logout
      }
      setApiToken(null);
    }
    setAdmin(null);
  };

  if (!admin) {
    return (
      <>
        <LoginView
          onLoginSuccess={(loggedInAdmin) => {
            setAdmin(loggedInAdmin);
            setActiveSection('dashboard');
            notify('success', 'Signed In', `Welcome back, ${loggedInAdmin.fullName}.`);
          }}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const currentMeta = SECTION_META[activeSection];

  const renderSidebar = () => (
    <div className="flex h-full flex-col bg-[#0F2744] text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#15803D] text-white">
            <Landmark className="h-4 w-4" />
          </div>
          <span className="truncate font-display text-sm font-semibold tracking-wide text-white">
            LAND REGISTRY
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="px-3 py-2">
          <p className="truncate text-xs font-semibold text-white">{admin.fullName}</p>
          <p className="truncate text-xs text-slate-300">{admin.role}</p>
        </div>
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      <aside className="no-print hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {renderSidebar()}
      </aside>

      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-50 w-64 max-w-[80vw]">{renderSidebar()}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-500 sm:inline">LAND REGISTRY</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">/</span>
              <h1 className="truncate font-display font-semibold text-[#0F2744]">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            {dataMode === 'live-api' ? 'Live Java API' : 'Preview Mode'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="no-print mb-6">
            <p className="text-sm text-slate-600">{currentMeta.subtitle}</p>
          </div>

          {activeSection === 'dashboard' && (
            <DashboardView
              owners={state.owners}
              plots={state.plots}
              transfers={state.transfers}
              dataMode={dataMode}
              onNavigate={setActiveSection}
            />
          )}
          {activeSection === 'owners' && (
            <OwnersView
              owners={state.owners}
              plots={state.plots}
              transfers={state.transfers}
              onAddOwner={handleAddOwner}
              onUpdateOwner={handleUpdateOwner}
              onDeleteOwner={handleDeleteOwner}
              onNotify={notify}
            />
          )}
          {activeSection === 'plots' && (
            <PlotsView
              plots={state.plots}
              owners={state.owners}
              transfers={state.transfers}
              onAddPlot={handleAddPlot}
              onUpdatePlot={handleUpdatePlot}
              onDeletePlot={handleDeletePlot}
              onNotify={notify}
            />
          )}
          {activeSection === 'transfers' && (
            <TransfersView
              plots={state.plots}
              owners={state.owners}
              onExecuteTransfer={handleExecuteTransfer}
            />
          )}
          {activeSection === 'search' && (
            <SearchView
              plots={state.plots}
              owners={state.owners}
              transfers={state.transfers}
            />
          )}
          {activeSection === 'history' && (
            <HistoryView
              transfers={state.transfers}
              plots={state.plots}
              owners={state.owners}
            />
          )}
          {activeSection === 'reports' && (
            <ReportsView
              owners={state.owners}
              plots={state.plots}
              transfers={state.transfers}
              onNotify={notify}
            />
          )}
          {activeSection === 'java-source' && <JavaSourceView onNotify={notify} />}
          {activeSection === 'settings' && (
            <SettingsView
              admin={admin}
              dataMode={dataMode}
              apiBaseUrl={apiBaseUrl}
              onChangeDataMode={handleChangeDataMode}
              onChangeApiBaseUrl={(url) => {
                setApiBaseUrl(url);
                setLocalApiBaseUrl(url);
              }}
              onRequestResetDemo={() => setResetConfirmOpen(true)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Preview Records"
        description="Restore all browser preview landowners, plots, and transfer history back to the initial demonstration data?"
        confirmLabel="Reset Data"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDemo}
      />

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign Out of LAND REGISTRY"
        description="Return to the administrator login screen?"
        confirmLabel="Logout"
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={handleLogout}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
