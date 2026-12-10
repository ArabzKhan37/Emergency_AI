import React, { useState } from 'react';
import { CheckCircle2, Play, Plus, Route, ShieldAlert } from 'lucide-react';
import { DeliveryStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { useReliefGrid } from '../context/ReliefGridContext';
import { calculatePriorityScore } from '../engine/optimization';
import type { DeliveryStatus, ResourceCategory, SeverityLevel } from '../types/domain';

const CATEGORIES: ResourceCategory[] = [
  'Drinking Water',
  'Food Packets',
  'Medicines',
  'First-Aid Kits',
  'Blankets',
  'Emergency Equipment',
];

const SEVERITIES: SeverityLevel[] = ['Low', 'Medium', 'High', 'Critical'];

export const DeliveriesPage: React.FC = () => {
  const {
    emergencies,
    requests,
    deliveries,
    suppliers,
    vehicles,
    isOrchestrating,
    createReliefRequest,
    triggerMultiAgentWorkflow,
    approveDeliveryPlan,
    updateDeliveryStatus,
  } = useReliefGrid();

  const [emergencyId, setEmergencyId] = useState(emergencies[0]?.id ?? '');
  const [targetLocationName, setTargetLocationName] = useState('Riverside Ward 4');
  const [lat, setLat] = useState('13.0732');
  const [lng, setLng] = useState('80.2215');
  const [category, setCategory] = useState<ResourceCategory>('Drinking Water');
  const [quantityRequested, setQuantityRequested] = useState('200');
  const [unit, setUnit] = useState('cases');
  const [affectedPeople, setAffectedPeople] = useState('3200');
  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [urgencyHours, setUrgencyHours] = useState('4');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const sortedRequests = [...requests].sort(
    (a, b) => calculatePriorityScore(b).totalScore - calculatePriorityScore(a).totalScore
  );

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createReliefRequest({
      emergencyId: emergencyId || emergencies[0]?.id || 'emg-flood-001',
      targetLocationName,
      lat: Number(lat),
      lng: Number(lng),
      category,
      quantityRequested: Number(quantityRequested),
      unit,
      affectedPeople: Number(affectedPeople),
      severity,
      urgencyHours: Number(urgencyHours),
      notes,
    });
    setFeedback(res);
    if (res.ok) setNotes('');
  };

  const handleStatusChange = (planId: string, status: DeliveryStatus) => {
    const res = updateDeliveryStatus(planId, status);
    setFeedback(res);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h1 className="text-lg font-bold text-white">Delivery Coordination & Resource Optimization</h1>
          <p className="text-xs text-slate-400">
            Prioritize relief requests with transparent scoring, review multi-agent supplier/vehicle/route rationale, approve plans, and track dispatch status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void triggerMultiAgentWorkflow().then(setFeedback)}
          disabled={isOrchestrating}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isOrchestrating ? 'Planning...' : 'Auto-Plan Open Requests (5 Agents)'}</span>
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.ok
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Create Relief Request Form */}
        <section className="glass-panel rounded-2xl p-4 lg:col-span-4" aria-label="Create Relief Request">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              New Relief Request
            </h2>
          </div>

          <form onSubmit={handleCreateRequest} className="space-y-3 text-xs">
            <div>
              <label htmlFor="req-emg" className="mb-1 block font-medium text-slate-300">
                Linked Emergency
              </label>
              <select
                id="req-emg"
                value={emergencyId}
                onChange={(e) => setEmergencyId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              >
                {emergencies.map((emg) => (
                  <option key={emg.id} value={emg.id}>
                    {emg.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-loc" className="mb-1 block font-medium text-slate-300">
                Destination Location
              </label>
              <input
                id="req-loc"
                required
                value={targetLocationName}
                onChange={(e) => setTargetLocationName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="req-lat" className="mb-1 block font-medium text-slate-300">
                  Latitude
                </label>
                <input
                  id="req-lat"
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="req-lng" className="mb-1 block font-medium text-slate-300">
                  Longitude
                </label>
                <input
                  id="req-lng"
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label htmlFor="req-cat" className="mb-1 block font-medium text-slate-300">
                  Resource Category
                </label>
                <select
                  id="req-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="req-qty" className="mb-1 block font-medium text-slate-300">
                  Quantity
                </label>
                <input
                  id="req-qty"
                  type="number"
                  min={1}
                  value={quantityRequested}
                  onChange={(e) => setQuantityRequested(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="req-unit" className="mb-1 block font-medium text-slate-300">
                  Unit
                </label>
                <input
                  id="req-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="req-pop" className="mb-1 block font-medium text-slate-300">
                  People
                </label>
                <input
                  id="req-pop"
                  type="number"
                  min={1}
                  value={affectedPeople}
                  onChange={(e) => setAffectedPeople(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="req-hrs" className="mb-1 block font-medium text-slate-300">
                  Window (h)
                </label>
                <input
                  id="req-hrs"
                  type="number"
                  min={1}
                  value={urgencyHours}
                  onChange={(e) => setUrgencyHours(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="req-sev" className="mb-1 block font-medium text-slate-300">
                Urgency Severity
              </label>
              <select
                id="req-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-notes" className="mb-1 block font-medium text-slate-300">
                Operational Notes
              </label>
              <textarea
                id="req-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Submit Relief Request
            </button>
          </form>
        </section>

        {/* Prioritized Requests + Delivery Plans */}
        <div className="space-y-5 lg:col-span-8">
          <section className="glass-panel rounded-2xl p-4" aria-label="Prioritized Relief Requests">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white">
              Prioritized Relief Requests Queue ({sortedRequests.length})
            </h2>
            <div className="space-y-2 text-xs">
              {sortedRequests.map((req) => {
                const score = calculatePriorityScore(req);
                return (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-cyan-500/20 px-2 py-0.5 font-bold text-cyan-200">
                          Priority {score.totalScore}/100
                        </span>
                        <span className="font-semibold text-white">
                          {req.quantityRequested} {req.unit} {req.category} → {req.targetLocationName}
                        </span>
                        <SeverityBadge severity={req.severity} />
                      </div>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                        Status: {req.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{score.explanation}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3" aria-label="Delivery Plans and Tracking">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Coordinated Delivery Plans ({deliveries.length})
            </h2>

            {deliveries.map((plan) => {
              const sup = suppliers.find((s) => s.id === plan.supplierId);
              const veh = vehicles.find((v) => v.id === plan.vehicleId);
              const req = requests.find((r) => r.id === plan.requestId);

              return (
                <article key={plan.id} className="glass-panel rounded-2xl p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-cyan-300">{plan.id}</span>
                      <span className="font-semibold text-white">
                        {plan.quantityAllocated} {req?.unit ?? 'units'} {req?.category ?? 'Relief'} →{' '}
                        {req?.targetLocationName ?? plan.requestId}
                      </span>
                      <DeliveryStatusBadge status={plan.status} />
                    </div>
                    <span className="text-slate-400">
                      ETA: {new Date(plan.estimatedArrival).toLocaleTimeString()}
                    </span>
                  </div>

                  {/* Transparent Decision Rationale */}
                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3 md:grid-cols-3">
                    <div>
                      <p className="font-semibold text-emerald-300">Supplier Selection</p>
                      <p className="mt-0.5 text-slate-300">
                        {sup?.name ?? plan.supplierId}: {plan.selectionRationale.supplierReason}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-cyan-300">Vehicle Assignment</p>
                      <p className="mt-0.5 text-slate-300">
                        {veh?.vehicleCode ?? plan.vehicleId}: {plan.selectionRationale.vehicleReason}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-blue-300">Route Assessment</p>
                      <p className="mt-0.5 text-slate-300">
                        <Route className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                        {plan.selectedRoute.label} ({plan.selectedRoute.distanceKm} km, ~
                        {plan.selectedRoute.estimatedMinutes} min). {plan.selectionRationale.routeReason}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-200/90">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{plan.selectedRoute.uncertaintyNote}</span>
                  </p>

                  {/* Operator Approval & Status Transition Controls */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                    <span className="text-[11px] text-slate-400">
                      {plan.approvedBy
                        ? `Approved by ${plan.approvedBy}`
                        : 'Awaiting operator authorization (Step 9)'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {plan.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => setFeedback(approveDeliveryPlan(plan.id))}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve Plan</span>
                        </button>
                      )}
                      {plan.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(plan.id, 'Assigned')}
                          className="rounded-lg bg-indigo-500 px-3 py-1.5 font-semibold text-white hover:bg-indigo-400"
                        >
                          Assign Driver
                        </button>
                      )}
                      {(plan.status === 'Approved' || plan.status === 'Assigned') && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(plan.id, 'In Transit')}
                          className="rounded-lg bg-cyan-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-cyan-400"
                        >
                          Dispatch (In Transit)
                        </button>
                      )}
                      {(plan.status === 'In Transit' || plan.status === 'Delayed') && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(plan.id, 'Delivered')}
                            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
                          >
                            Mark Delivered
                          </button>
                          {plan.status === 'In Transit' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(plan.id, 'Delayed')}
                              className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-500/30"
                            >
                              Flag Delayed
                            </button>
                          )}
                        </>
                      )}
                      {plan.status !== 'Delivered' && plan.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(plan.id, 'Cancelled')}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-300 hover:bg-slate-800"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
