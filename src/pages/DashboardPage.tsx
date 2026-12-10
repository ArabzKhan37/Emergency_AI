import React from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  CloudRain,
  Clock,
  Package,
  Play,
  RefreshCw,
  Truck,
  Wind,
} from 'lucide-react';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { EmergencyMap } from '../components/EmergencyMap';
import { DeliveryStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { useReliefGrid } from '../context/ReliefGridContext';
import { getEffectiveAvailableStock } from '../engine/optimization';

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    emergencies,
    requests,
    inventory,
    vehicles,
    deliveries,
    agentLogs,
    weather,
    settings,
    isOrchestrating,
    isFetchingWeather,
    triggerMultiAgentWorkflow,
    approveDeliveryPlan,
    refreshWeather,
    lastActionNote,
  } = useReliefGrid();

  const activeEmergenciesCount = emergencies.filter((e) => e.status !== 'Resolved').length;
  const totalRequestsCount = requests.length;
  const availableSuppliesTotal = inventory.reduce(
    (sum, item) => sum + getEffectiveAvailableStock(item),
    0
  );
  const activeVehiclesCount = vehicles.filter(
    (v) => v.availability === 'Available' || v.availability === 'Assigned'
  ).length;
  const completedDeliveriesCount = deliveries.filter((d) => d.status === 'Delivered').length;
  const pendingDeliveriesCount = deliveries.filter(
    (d) => d.status !== 'Delivered' && d.status !== 'Cancelled'
  ).length;
  const pendingApprovals = deliveries.filter((d) => d.status === 'Pending');

  const kpis = [
    {
      label: 'Active Emergencies',
      value: activeEmergenciesCount,
      sub: `${emergencies.filter((e) => e.severity === 'Critical' && e.status !== 'Resolved').length} Critical`,
      icon: AlertTriangle,
      accent: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
      page: 'emergencies',
    },
    {
      label: 'Total Relief Requests',
      value: totalRequestsCount,
      sub: `${requests.filter((r) => r.status === 'Open').length} Open`,
      icon: Activity,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
      page: 'deliveries',
    },
    {
      label: 'Available Supplies',
      value: availableSuppliesTotal.toLocaleString(),
      sub: 'Unreserved units',
      icon: Package,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
      page: 'inventory',
    },
    {
      label: 'Active Vehicles',
      value: `${activeVehiclesCount}/${vehicles.length}`,
      sub: `${vehicles.filter((v) => v.availability === 'Available').length} Ready`,
      icon: Truck,
      accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
      page: 'vehicles',
    },
    {
      label: 'Completed Deliveries',
      value: completedDeliveriesCount,
      sub: 'Verified drops',
      icon: CheckCircle2,
      accent: 'text-teal-400 bg-teal-500/15 border-teal-500/30',
      page: 'deliveries',
    },
    {
      label: 'Pending Deliveries',
      value: pendingDeliveriesCount,
      sub: `${pendingApprovals.length} Need Approval`,
      icon: Clock,
      accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
      page: 'deliveries',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-white md:text-xl">
              Command Operations Dashboard
            </h1>
            {settings.demoMode && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-200">
                Simulated Demo Scenario Active
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Smarter Coordination. Faster Relief. Safer Deliveries.
            {lastActionNote ? ` — ${lastActionNote}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshWeather()}
            disabled={isFetchingWeather}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetchingWeather ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isFetchingWeather ? 'Checking Weather...' : 'Sync Open-Meteo Weather'}</span>
          </button>

          <button
            type="button"
            onClick={() => void triggerMultiAgentWorkflow()}
            disabled={isOrchestrating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isOrchestrating ? 'Running 5 Agents...' : 'Run 5-Agent Coordination Workflow'}</span>
          </button>
        </div>
      </div>

      {/* Overview Statistics (6 KPI Cards) */}
      <section aria-label="Overview Statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.page)}
              className="glass-panel glass-panel-hover rounded-2xl p-3.5 text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <span className={`rounded-lg border p-1.5 ${kpi.accent}`}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-white">{kpi.value}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{kpi.sub}</p>
            </button>
          );
        })}
      </section>

      {/* Main Grid: Live Map + Weather & AI Operations Panel */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <EmergencyMap />
          <AiAssistantPanel />
        </div>

        <div className="space-y-5 xl:col-span-4">
          {/* Weather Observation vs AI Risk Assessment */}
          <section className="glass-panel rounded-2xl p-4" aria-label="Weather Monitoring Summary">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CloudRain className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
                  Weather & Hazard Telemetry
                </h2>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  weather.source === 'OPEN_METEO_LIVE'
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                {weather.source === 'OPEN_METEO_LIVE' ? 'Open-Meteo Live' : 'Demo Fallback'}
              </span>
            </div>

            <p className="text-xs text-slate-300">{weather.locationName}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2">
                <p className="text-[11px] text-slate-400">Temp</p>
                <p className="text-sm font-bold text-white">{weather.temperatureC}°C</p>
              </div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2">
                <p className="text-[11px] text-slate-400">Rainfall</p>
                <p className="text-sm font-bold text-cyan-300">{weather.rainfallMm} mm</p>
              </div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2">
                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Wind className="h-3 w-3" aria-hidden="true" />
                  Wind
                </p>
                <p className="text-sm font-bold text-white">{weather.windSpeedKmh} km/h</p>
              </div>
            </div>

            <div className="mt-3 space-y-1.5 text-xs">
              <p className="text-slate-300">
                <span className="font-semibold text-slate-100">Observation:</span> {weather.condition}.{' '}
                {weather.forecastSummary}
              </p>
              <p className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 p-2 text-[11px] text-cyan-100">
                {weather.aiRiskAssessment}
              </p>
              {weather.thresholdAlerts.map((alert) => (
                <p
                  key={alert}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200"
                >
                  Alert: {alert}
                </p>
              ))}
            </div>
          </section>

          {/* AI Operations Panel: Pending Approvals & Decisions */}
          <section className="glass-panel rounded-2xl p-4" aria-label="AI Operations and Pending Approvals">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
                  AI Operations Panel
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agents')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                Open Control Center →
              </button>
            </div>

            {pendingApprovals.length > 0 ? (
              <div className="mb-3 space-y-2">
                <p className="text-xs font-semibold text-amber-300">
                  Pending Operator Approval ({pendingApprovals.length})
                </p>
                {pendingApprovals.map((plan) => {
                  const req = requests.find((r) => r.id === plan.requestId);
                  return (
                    <div
                      key={plan.id}
                      className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          {req?.category ?? 'Relief'} → {req?.targetLocationName ?? plan.requestId}
                        </span>
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[11px] font-bold text-cyan-200">
                          Score {plan.priority.totalScore}/100
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">
                        {plan.selectionRationale.supplierReason}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <DeliveryStatusBadge status={plan.status} />
                        <button
                          type="button"
                          onClick={() => approveDeliveryPlan(plan.id)}
                          className="rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                        >
                          Approve Plan
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mb-3 rounded-xl border border-slate-700/70 bg-slate-900/60 p-3 text-xs text-slate-300">
                No plans currently awaiting approval. Run the 5-Agent Coordination Workflow to generate prioritized delivery plans for open requests.
              </div>
            )}

            {/* Active Emergencies Quick Status */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Active Emergency Snapshot</p>
              {emergencies.slice(0, 2).map((emg) => (
                <div
                  key={emg.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-900/60 p-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{emg.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {emg.type} • {emg.affectedPopulation.toLocaleString()} affected
                    </p>
                  </div>
                  <SeverityBadge severity={emg.severity} />
                </div>
              ))}
            </div>
          </section>

          {/* Emergency Activity Feed */}
          <section className="glass-panel rounded-2xl p-4" aria-label="Emergency Activity Feed">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
                Emergency Activity Feed
              </h2>
              <span className="text-[11px] text-slate-400">{agentLogs.length} events</span>
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {agentLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-cyan-300">{log.agentName}</span>
                    <span className="text-[10px] text-slate-500">
                      Step {log.workflowStep} • {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-200">{log.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
