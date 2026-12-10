import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Layers, MapPin, Navigation, ShieldCheck, Truck, Warehouse } from 'lucide-react';
import { useReliefGrid } from '../context/ReliefGridContext';
import { getGoogleMapsApiKey, hasGoogleMapsClientKey } from '../services/mapsService';
import type { Coordinates } from '../types/domain';

interface SelectedMarkerInfo {
  kind: string;
  title: string;
  subtitle: string;
  details: string;
  coordinates: Coordinates;
  isSimulated: boolean;
}

interface EmergencyMapProps {
  heightClass?: string;
  compact?: boolean;
}

declare global {
  interface Window {
    google?: {
      maps?: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => unknown;
        Marker: new (opts: Record<string, unknown>) => unknown;
        Circle: new (opts: Record<string, unknown>) => unknown;
        Polyline: new (opts: Record<string, unknown>) => unknown;
      };
    };
  }
}

export const EmergencyMap: React.FC<EmergencyMapProps> = ({
  heightClass = 'h-[430px]',
  compact = false,
}) => {
  const { emergencies, reliefCenters, suppliers, vehicles, deliveries, requests } = useReliefGrid();
  const [selected, setSelected] = useState<SelectedMarkerInfo | null>(null);
  const [showZones, setShowZones] = useState(true);
  const [showSuppliers, setShowSuppliers] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [googleMapReady, setGoogleMapReady] = useState(false);
  const googleMapContainerRef = useRef<HTMLDivElement | null>(null);

  const usingGoogleMaps = hasGoogleMapsClientKey();

  // Attempt to load Google Maps JS API only when VITE_GOOGLE_MAPS_API_KEY is configured
  useEffect(() => {
    if (!usingGoogleMaps) return;
    const apiKey = getGoogleMapsApiKey();
    if (!apiKey) return;

    if (window.google?.maps) {
      setGoogleMapReady(true);
      return;
    }

    const existing = document.getElementById('google-maps-js-sdk');
    if (existing) return;

    const script = document.createElement('script');
    script.id = 'google-maps-js-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    script.async = true;
    script.onload = () => setGoogleMapReady(true);
    document.head.appendChild(script);
  }, [usingGoogleMaps]);

  useEffect(() => {
    if (!usingGoogleMaps || !googleMapReady || !googleMapContainerRef.current || !window.google?.maps) return;
    const maps = window.google.maps;
    const center = emergencies[0]?.coordinates ?? { lat: 13.0674, lng: 80.2376 };

    const map = new maps.Map(googleMapContainerRef.current, {
      center,
      zoom: 12,
      mapTypeId: 'roadmap',
    });

    if (showZones) {
      for (const emg of emergencies) {
        if (emg.status === 'Resolved') continue;
        for (const loc of emg.affectedLocations) {
          new maps.Circle({
            map,
            center: loc.coordinates,
            radius: loc.hazardRadiusKm * 1000,
            fillColor: '#f43f5e',
            fillOpacity: 0.2,
            strokeColor: '#fb7185',
            strokeWeight: 1.5,
          });
        }
      }
    }

    if (showSuppliers) {
      for (const sup of suppliers) {
        new maps.Marker({
          map,
          position: sup.coordinates,
          title: `Supplier: ${sup.name}`,
        });
      }
    }

    if (showVehicles) {
      for (const veh of vehicles) {
        new maps.Marker({
          map,
          position: veh.coordinates,
          title: `Vehicle: ${veh.vehicleCode} (${veh.availability})`,
        });
      }
    }

    if (showRoutes) {
      for (const plan of deliveries) {
        if (plan.status === 'Cancelled') continue;
        new maps.Polyline({
          map,
          path: plan.selectedRoute.waypoints,
          strokeColor: plan.status === 'In Transit' ? '#22d3ee' : '#60a5fa',
          strokeWeight: 4,
        });
      }
    }
  }, [usingGoogleMaps, googleMapReady, emergencies, suppliers, vehicles, deliveries, showZones, showSuppliers, showVehicles, showRoutes]);

  // Calculate dynamic SVG bounding box across all entities for the Demo Tactical Map
  const bounds = useMemo(() => {
    const allPoints: Coordinates[] = [];
    emergencies.forEach((e) => {
      allPoints.push(e.coordinates);
      e.affectedLocations.forEach((l) => allPoints.push(l.coordinates));
    });
    reliefCenters.forEach((r) => allPoints.push(r.coordinates));
    suppliers.forEach((s) => allPoints.push(s.coordinates));
    vehicles.forEach((v) => allPoints.push(v.coordinates));
    requests.forEach((r) => allPoints.push(r.targetCoordinates));

    if (allPoints.length === 0) {
      return { minLat: 12.98, maxLat: 13.15, minLng: 80.14, maxLng: 80.32 };
    }

    const lats = allPoints.map((p) => p.lat);
    const lngs = allPoints.map((p) => p.lng);
    const padLat = 0.025;
    const padLng = 0.03;

    return {
      minLat: Math.min(...lats) - padLat,
      maxLat: Math.max(...lats) + padLat,
      minLng: Math.min(...lngs) - padLng,
      maxLng: Math.max(...lngs) + padLng,
    };
  }, [emergencies, reliefCenters, suppliers, vehicles, requests]);

  const project = (c: Coordinates) => {
    const width = 900;
    const height = 500;
    const x = ((c.lng - bounds.minLng) / Math.max(0.001, bounds.maxLng - bounds.minLng)) * (width - 80) + 40;
    const y =
      height -
      40 -
      ((c.lat - bounds.minLat) / Math.max(0.001, bounds.maxLat - bounds.minLat)) * (height - 80);
    return { x, y };
  };

  return (
    <section
      className="glass-panel rounded-2xl p-4"
      aria-label="Emergency Tactical Operations Map"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            Live Emergency & Logistics Map
          </h2>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              usingGoogleMaps && googleMapReady
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
            }`}
          >
            {usingGoogleMaps && googleMapReady
              ? 'Google Maps JS API Active'
              : 'Demo Tactical Map (Simulated Locations)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 inline-flex items-center gap-1 text-slate-400">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Layers:
          </span>
          <button
            type="button"
            onClick={() => setShowZones((v) => !v)}
            aria-pressed={showZones}
            className={`rounded-lg border px-2 py-1 transition ${
              showZones
                ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400'
            }`}
          >
            Hazard Zones
          </button>
          <button
            type="button"
            onClick={() => setShowSuppliers((v) => !v)}
            aria-pressed={showSuppliers}
            className={`rounded-lg border px-2 py-1 transition ${
              showSuppliers
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400'
            }`}
          >
            Suppliers
          </button>
          <button
            type="button"
            onClick={() => setShowVehicles((v) => !v)}
            aria-pressed={showVehicles}
            className={`rounded-lg border px-2 py-1 transition ${
              showVehicles
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400'
            }`}
          >
            Vehicles
          </button>
          <button
            type="button"
            onClick={() => setShowRoutes((v) => !v)}
            aria-pressed={showRoutes}
            className={`rounded-lg border px-2 py-1 transition ${
              showRoutes
                ? 'border-blue-400/50 bg-blue-500/20 text-blue-200'
                : 'border-slate-700 bg-slate-900/60 text-slate-400'
            }`}
          >
            Routes
          </button>
        </div>
      </div>

      {usingGoogleMaps && googleMapReady ? (
        <div
          ref={googleMapContainerRef}
          className={`${heightClass} w-full overflow-hidden rounded-xl border border-slate-700/80`}
        />
      ) : (
        <div
          className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-cyan-500/20 bg-[#040a18]`}
        >
          <svg
            viewBox="0 0 900 500"
            className="h-full w-full"
            role="img"
            aria-label="Simulated emergency operations map showing hazard zones, suppliers, relief centers, vehicles, and planned delivery routes"
          >
            <defs>
              <pattern id="grid" width="45" height="45" patternUnits="userSpaceOnUse">
                <path
                  d="M 45 0 L 0 0 0 45"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.08)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="hazardGrad">
                <stop offset="0%" stopColor="rgba(244, 63, 94, 0.42)" />
                <stop offset="100%" stopColor="rgba(244, 63, 94, 0.04)" />
              </radialGradient>
            </defs>

            <rect width="900" height="500" fill="url(#grid)" />

            {/* Stylized river / coastal basin reference lines */}
            <path
              d="M 40 270 Q 280 230, 490 250 T 870 215"
              fill="none"
              stroke="rgba(14, 165, 233, 0.22)"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <text x="58" y="295" fill="rgba(125, 211, 252, 0.45)" fontSize="11">
              Simulated Coastal Basin Waterway
            </text>

            {/* Planned / Active Routes */}
            {showRoutes &&
              deliveries.map((plan) => {
                if (plan.status === 'Cancelled') return null;
                const pts = plan.selectedRoute.waypoints
                  .map((wp) => {
                    const p = project(wp);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ');
                const isTransit = plan.status === 'In Transit';
                const isDelivered = plan.status === 'Delivered';
                return (
                  <g key={plan.id}>
                    <polyline
                      points={pts}
                      fill="none"
                      stroke={isTransit ? '#22d3ee' : isDelivered ? '#34d399' : '#60a5fa'}
                      strokeWidth={isTransit ? 3.5 : 2.2}
                      strokeDasharray={isTransit ? '8 5' : isDelivered ? undefined : '4 4'}
                      opacity={0.85}
                    />
                  </g>
                );
              })}

            {/* Affected Hazard Zones */}
            {showZones &&
              emergencies.map((emg) => {
                if (emg.status === 'Resolved') return null;
                return emg.affectedLocations.map((loc) => {
                  const p = project(loc.coordinates);
                  const r = Math.max(26, loc.hazardRadiusKm * 18);
                  return (
                    <g
                      key={loc.id}
                      className="cursor-pointer"
                      onClick={() =>
                        setSelected({
                          kind: 'Affected Hazard Zone',
                          title: loc.name,
                          subtitle: `${emg.title} • ${emg.severity}`,
                          details: `${loc.populationAffected.toLocaleString()} affected. ${loc.accessNotes}`,
                          coordinates: loc.coordinates,
                          isSimulated: emg.isSimulated,
                        })
                      }
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={r}
                        fill="url(#hazardGrad)"
                        stroke="rgba(251, 113, 133, 0.65)"
                        strokeWidth="1.5"
                        strokeDasharray="5 3"
                      />
                      <circle cx={p.x} cy={p.y} r="7" fill="#f43f5e" stroke="#fff1f2" strokeWidth="1.5" />
                      <text
                        x={p.x}
                        y={p.y - 12}
                        textAnchor="middle"
                        fill="#fecdd3"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {loc.name}
                      </text>
                    </g>
                  );
                });
              })}

            {/* Relief Centers */}
            {reliefCenters.map((rc) => {
              const p = project(rc.coordinates);
              return (
                <g
                  key={rc.id}
                  className="cursor-pointer"
                  onClick={() =>
                    setSelected({
                      kind: 'Relief Center',
                      title: rc.name,
                      subtitle: `Occupancy: ${rc.currentOccupancy}/${rc.capacityPeople}`,
                      details: 'Designated emergency shelter & drop-off destination.',
                      coordinates: rc.coordinates,
                      isSimulated: rc.isSimulated,
                    })
                  }
                >
                  <polygon
                    points={`${p.x},${p.y - 8} ${p.x + 8},${p.y + 6} ${p.x - 8},${p.y + 6}`}
                    fill="#38bdf8"
                    stroke="#e0f2fe"
                    strokeWidth="1.5"
                  />
                  {!compact && (
                    <text x={p.x + 11} y={p.y + 4} fill="#bae6fd" fontSize="10">
                      {rc.name.split(' ').slice(0, 2).join(' ')}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Suppliers */}
            {showSuppliers &&
              suppliers.map((sup) => {
                const p = project(sup.coordinates);
                return (
                  <g
                    key={sup.id}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelected({
                        kind: 'Regional Supplier',
                        title: sup.name,
                        subtitle: `${sup.operationalStatus} • ${sup.region}`,
                        details: `Supplies: ${sup.categoriesSupplied.join(', ')}`,
                        coordinates: sup.coordinates,
                        isSimulated: sup.isSimulated,
                      })
                    }
                  >
                    <rect
                      x={p.x - 7}
                      y={p.y - 7}
                      width="14"
                      height="14"
                      rx="3"
                      fill={sup.operationalStatus === 'Operational' ? '#10b981' : '#f59e0b'}
                      stroke="#ecfdf5"
                      strokeWidth="1.5"
                    />
                    <text x={p.x + 11} y={p.y + 3} fill="#a7f3d0" fontSize="10.5" fontWeight="500">
                      {sup.name.split(' ').slice(0, 2).join(' ')}
                    </text>
                  </g>
                );
              })}

            {/* Vehicles */}
            {showVehicles &&
              vehicles.map((veh) => {
                const p = project(veh.coordinates);
                const isAssigned = veh.availability === 'Assigned';
                return (
                  <g
                    key={veh.id}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelected({
                        kind: 'Fleet Vehicle',
                        title: `${veh.vehicleCode} (${veh.vehicleType})`,
                        subtitle: `${veh.availability} • Driver: ${veh.driverName}`,
                        details: `Location: ${veh.currentLocationName} (${veh.locationSource}). Capacity: ${veh.capacityUnits} units.`,
                        coordinates: veh.coordinates,
                        isSimulated: veh.isSimulated,
                      })
                    }
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="8"
                      fill={isAssigned ? '#06b6d4' : '#3b82f6'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text x={p.x} y={p.y + 18} textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="700">
                      {veh.vehicleCode}
                    </text>
                  </g>
                );
              })}
          </svg>

          {/* Selected Marker Popup */}
          {selected && (
            <div className="absolute bottom-3 left-3 right-3 z-10 flex items-start justify-between gap-3 rounded-xl border border-cyan-400/40 bg-[#061026]/95 p-3 shadow-xl backdrop-blur md:right-auto md:max-w-md">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                    {selected.kind}
                  </span>
                  {selected.isSimulated && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                      Simulated
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-white">{selected.title}</p>
                <p className="text-xs text-cyan-200">{selected.subtitle}</p>
                <p className="mt-1 text-xs text-slate-300">{selected.details}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Coords: {selected.coordinates.lat.toFixed(4)}, {selected.coordinates.lng.toFixed(4)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
                aria-label="Close marker details"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      {/* Map Legend & Safety Disclaimer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            Affected Zone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Relief Center
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Warehouse className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Supplier Depot
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Vehicle
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
            Advisory Route
          </span>
        </div>
        <p className="text-[11px] text-amber-200/90">
          Note: Displayed routes use modeled hazard avoidance and are advisory only—no route is guaranteed safe.
        </p>
      </div>
    </section>
  );
};
