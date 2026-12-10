import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  LayoutDashboard,
  Map,
  Menu,
  Package,
  Route,
  Settings,
  Shield,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import { ReliefGridProvider, useReliefGrid } from './context/ReliefGridContext';
import { AgentControlCenterPage } from './pages/AgentControlCenterPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DeliveriesPage } from './pages/DeliveriesPage';
import { EmergenciesPage } from './pages/EmergenciesPage';
import { InventoryPage } from './pages/InventoryPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { VehiclesPage } from './pages/VehiclesPage';

type PageId =
  | 'dashboard'
  | 'emergencies'
  | 'map'
  | 'agents'
  | 'suppliers'
  | 'inventory'
  | 'vehicles'
  | 'deliveries'
  | 'analytics'
  | 'settings';

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Command Dashboard', icon: LayoutDashboard },
  { id: 'emergencies', label: 'Emergency Management', icon: AlertTriangle },
  { id: 'map', label: 'Live Monitoring Map', icon: Map },
  { id: 'agents', label: 'AI Agent Control Center', icon: Bot },
  { id: 'suppliers', label: 'Supplier Management', icon: Warehouse },
  { id: 'inventory', label: 'Inventory Management', icon: Package },
  { id: 'vehicles', label: 'Vehicle Management', icon: Truck },
  { id: 'deliveries', label: 'Delivery Coordination', icon: Route },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const AppShell: React.FC = () => {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { emergencies, deliveries, settings } = useReliefGrid();

  const activeEmergencyCount = emergencies.filter((e) => e.status !== 'Resolved').length;
  const pendingApprovalCount = deliveries.filter((d) => d.status === 'Pending').length;

  const navigate = (page: string) => {
    setActivePage(page as PageId);
    setMobileMenuOpen(false);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'emergencies':
        return <EmergenciesPage />;
      case 'map':
        return <LiveMapPage />;
      case 'agents':
        return <AgentControlCenterPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'vehicles':
        return <VehiclesPage />;
      case 'deliveries':
        return <DeliveriesPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_rgba(14,165,233,0.14),_transparent_50%),radial-gradient(ellipse_at_bottom_left,_rgba(37,99,235,0.12),_transparent_50%),#060d1f] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950"
      >
        Skip to main content
      </a>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#060d1f]/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-cyan-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-extrabold tracking-wider text-white">RELIEFGRID AI</p>
            <p className="text-[10px] text-cyan-300">Command Operations</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-200"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* Sidebar Navigation */}
        <aside
          aria-label="Primary Sidebar Navigation"
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 block' : 'hidden'
          } w-68 shrink-0 border-r border-slate-800/80 bg-[#071024]/95 p-4 backdrop-blur lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto`}
        >
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-wide text-white">RELIEFGRID AI</p>
              <p className="text-[11px] text-cyan-300">Emergency Coordination</p>
            </div>
          </div>

          <nav aria-label="Main pages" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                    isActive
                      ? 'border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 shadow-sm'
                      : 'border border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>

                  {item.id === 'emergencies' && activeEmergencyCount > 0 && (
                    <span className="rounded-full bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                      {activeEmergencyCount}
                    </span>
                  )}
                  {item.id === 'deliveries' && pendingApprovalCount > 0 && (
                    <span className="rounded-full bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {pendingApprovalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
            <p className="font-semibold text-slate-200">Mode Notice</p>
            <p className="mt-1">
              {settings.demoMode
                ? 'Demo Mode active: seeded flood scenario & simulated telemetry are clearly badged.'
                : 'Connected Mode'}
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <main id="main-content" className="min-w-0 flex-1 p-4 md:p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <ReliefGridProvider>
      <AppShell />
    </ReliefGridProvider>
  );
}

export default App;
