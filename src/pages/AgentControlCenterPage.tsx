import React, { useState } from 'react';
import { Bot, CheckCircle2, CloudRain, Cpu, Map, PackageSearch, Play, Truck } from 'lucide-react';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { useReliefGrid } from '../context/ReliefGridContext';
import type { AgentId } from '../types/domain';

const AGENTS: Array<{
  id: AgentId;
  name: string;
  role: string;
  steps: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'disaster-monitoring',
    name: '1. Disaster Monitoring Agent',
    role: 'Tracks weather telemetry, flood thresholds, and active hazard zones.',
    steps: 'Steps 1–2',
    icon: CloudRain,
    accent: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
  },
  {
    id: 'supply-discovery',
    name: '2. Supply Discovery Agent',
    role: 'Scans regional suppliers, unreserved inventory, and shortage thresholds.',
    steps: 'Step 4',
    icon: PackageSearch,
    accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    id: 'route-optimization',
    name: '3. Route Optimization Agent',
    role: 'Computes hazard-avoiding routes with uncertainty advisories (Google Routes / Demo).',
    steps: 'Step 5',
    icon: Map,
    accent: 'text-blue-300 border-blue-500/30 bg-blue-500/10',
  },
  {
    id: 'fleet-coordination',
    name: '4. Fleet Coordination Agent',
    role: 'Matches available vehicles by capacity/type and tracks live or simulated transit.',
    steps: 'Steps 6 & 10',
    icon: Truck,
    accent: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
  },
  {
    id: 'command-coordination',
    name: '5. Command & Coordination Agent',
    role: 'Synthesizes all agent outputs, ranks priority scores, and awaits operator approval.',
    steps: 'Steps 3, 7–9',
    icon: Cpu,
    accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
];

const WORKFLOW_STEPS = [
  '1. Emergency Detected',
  '2. Disaster Analysis',
  '3. Request Prioritized',
  '4. Supplier Matched',
  '5. Route Evaluated',
  '6. Vehicle Assigned',
  '7. Command Synthesis',
  '8. Delivery Plan Built',
  '9. Operator Approval',
  '10. Dispatch Tracked',
];

export const AgentControlCenterPage: React.FC = () => {
  const { agentLogs, deliveries, requests, isOrchestrating, triggerMultiAgentWorkflow, approveDeliveryPlan } =
    useReliefGrid();
  const [agentFilter, setAgentFilter] = useState<AgentId | 'all'>('all');
  const [runMessage, setRunMessage] = useState<string | null>(null);

  const filteredLogs =
    agentFilter === 'all' ? agentLogs : agentLogs.filter((l) => l.agentId === agentFilter);

  const pendingPlans = deliveries.filter((d) => d.status === 'Pending');

  const handleRun = async () => {
    const res = await triggerMultiAgentWorkflow();
    setRunMessage(res.message);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h1 className="text-lg font-bold text-white">AI Agent Control Center</h1>
          <p className="text-xs text-slate-400">
            Five specialized agents collaborating through a shared 10-step orchestration pipeline with human-in-the-loop dispatch approval.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={isOrchestrating}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isOrchestrating ? 'Orchestrating...' : 'Execute Shared Workflow'}</span>
        </button>
      </div>

      {runMessage && (
        <div
          role="status"
          className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs text-cyan-100"
        >
          {runMessage}
        </div>
      )}

      {/* 10-Step Workflow Pipeline */}
      <section className="glass-panel rounded-2xl p-4" aria-label="10-Step Collaboration Pipeline">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
          Shared Multi-Agent Collaboration Pipeline (Steps 1–10)
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {WORKFLOW_STEPS.map((step, idx) => (
            <div
              key={step}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/70 px-2.5 py-2 text-xs text-slate-200"
            >
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-500 text-[9px] font-bold text-slate-300"
                aria-hidden="true"
              >
                {idx + 1}
              </span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Specialized Agents */}
      <section aria-label="Specialized AI Agents" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {AGENTS.map((agent) => {
          const Icon = agent.icon;
          const count = agentLogs.filter((l) => l.agentId === agent.id).length;
          return (
            <article key={agent.id} className="glass-panel rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-xl border p-2 ${agent.accent}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                  {agent.steps}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-white">{agent.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{agent.role}</p>
              <p className="mt-3 text-[11px] font-medium text-cyan-300">{count} logged actions</p>
            </article>
          );
        })}
      </section>

      {/* Pending Approvals + Activity Logs */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="glass-panel rounded-2xl p-4 xl:col-span-7" aria-label="Agent Collaboration Activity Log">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
                Agent Activity & Decision Log
              </h2>
            </div>

            <label htmlFor="agent-filter" className="sr-only">
              Filter logs by agent
            </label>
            <select
              id="agent-filter"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value as AgentId | 'all')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
            >
              <option value="all">All 5 Agents ({agentLogs.length})</option>
              {AGENTS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                      Step {log.workflowStep}
                    </span>
                    <span className="font-semibold text-white">{log.agentName}</span>
                    <span className="text-[11px] text-slate-400">({log.action})</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${log.isSimulated
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'}`}
                    >
                      {log.isSimulated ? 'SIMULATED' : 'LIVE INPUTS'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-200">{log.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-5 xl:col-span-5">
          {pendingPlans.length > 0 && (
            <section className="glass-panel rounded-2xl p-4" aria-label="Step 9 Operator Approval Gate">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-300">
                Step 9: Operator Approval Gate ({pendingPlans.length})
              </h2>
              <div className="space-y-2.5 text-xs">
                {pendingPlans.map((plan) => {
                  const req = requests.find((r) => r.id === plan.requestId);
                  return (
                    <div
                      key={plan.id}
                      className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3"
                    >
                      <p className="font-semibold text-white">
                        {plan.quantityAllocated} {req?.unit} {req?.category} → {req?.targetLocationName}
                      </p>
                      <p className="mt-1 text-slate-300">{plan.priority.explanation}</p>
                      <button
                        type="button"
                        onClick={() => approveDeliveryPlan(plan.id)}
                        className="mt-2 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        Approve & Release for Dispatch
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <AiAssistantPanel />
        </div>
      </div>
    </div>
  );
};
