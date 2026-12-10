import React from 'react';
import { AlertTriangle, MapPin, ShieldAlert } from 'lucide-react';
import { EmergencyMap } from '../components/EmergencyMap';
import { DeliveryStatusBadge } from '../components/StatusBadge';
import { useReliefGrid } from '../context/ReliefGridContext';

export const LiveMapPage: React.FC = () => {
  const { emergencies, deliveries, requests } = useReliefGrid();

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4">
        <h1 className="text-lg font-bold text-white">Live Monitoring Map</h1>
        <p className="text-xs text-slate-400">
          Interactive visualization of affected hazard zones, relief centers, regional suppliers, fleet locations, and advisory routes.
        </p>
      </div>

      <EmergencyMap heightClass="h-[540px]" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-2xl p-4" aria-label="Affected Zones Breakdown">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Affected Zones & Access Advisories
            </h2>
          </div>
          <div className="space-y-2.5 text-xs">
            {emergencies.flatMap((emg) =>
              emg.affectedLocations.map((loc) => (
                <div
                  key={loc.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                      <MapPin className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      {loc.name}
                    </span>
                    <span className="text-slate-400">
                      Radius {loc.hazardRadiusKm} km • {loc.populationAffected.toLocaleString()} people
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">{loc.accessNotes}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-4" aria-label="Active Route Advisories">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Planned & Active Delivery Corridors
            </h2>
          </div>
          <div className="space-y-2.5 text-xs">
            {deliveries.map((plan) => {
              const req = requests.find((r) => r.id === plan.requestId);
              return (
                <div
                  key={plan.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-cyan-200">{plan.selectedRoute.label}</span>
                    <DeliveryStatusBadge status={plan.status} />
                  </div>
                  <p className="mt-1 text-slate-300">
                    Destination: {req?.targetLocationName ?? plan.requestId} •{' '}
                    {plan.selectedRoute.distanceKm} km (~{plan.selectedRoute.estimatedMinutes} min) • Risk{' '}
                    {plan.selectedRoute.riskScore}/100
                  </p>
                  <p className="mt-1 text-[11px] text-amber-200/90">
                    {plan.selectedRoute.uncertaintyNote}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
