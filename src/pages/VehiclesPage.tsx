import React, { useState } from 'react';
import { LocateFixed, Plus, Truck } from 'lucide-react';
import { DeliveryStatusBadge } from '../components/StatusBadge';
import { useReliefGrid } from '../context/ReliefGridContext';
import type { Vehicle, VehicleAvailability } from '../types/domain';

const VEHICLE_TYPES: Vehicle['vehicleType'][] = [
  '4x4 Relief Truck',
  'Heavy Cargo Van',
  'Refrigerated Medical Van',
  'Water Tanker',
  'Utility Pickup',
];

export const VehiclesPage: React.FC = () => {
  const {
    vehicles,
    deliveries,
    settings,
    registerVehicle,
    updateVehicleAvailability,
    enableLiveGpsForVehicle,
    updateSettings,
  } = useReliefGrid();

  const [vehicleCode, setVehicleCode] = useState('');
  const [driverName, setDriverName] = useState('');
  const [vehicleType, setVehicleType] = useState<Vehicle['vehicleType']>('4x4 Relief Truck');
  const [capacityUnits, setCapacityUnits] = useState('500');
  const [currentLocationName, setCurrentLocationName] = useState('Central Staging Yard');
  const [lat, setLat] = useState('13.072');
  const [lng, setLng] = useState('80.212');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerVehicle({
      vehicleCode,
      driverName,
      vehicleType,
      capacityUnits: Number(capacityUnits),
      currentLocationName,
      lat: Number(lat),
      lng: Number(lng),
    });
    setFeedback(res);
    if (res.ok) {
      setVehicleCode('');
      setDriverName('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h1 className="text-lg font-bold text-white">Vehicle & Fleet Management</h1>
          <p className="text-xs text-slate-400">
            Track registered relief vehicles, monitor availability & capacity, and switch between simulated movement or live GPS fixes.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={settings.simulatedVehicleMovement}
            onChange={(e) => updateSettings({ simulatedVehicleMovement: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
          <span>Simulate En-Route Movement (Demo)</span>
        </label>
      </div>

      {feedback && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2 text-xs ${
            feedback.ok
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-panel rounded-2xl p-4 lg:col-span-4" aria-label="Register Vehicle">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Register Fleet Vehicle
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="veh-code" className="mb-1 block font-medium text-slate-300">
                  Vehicle ID
                </label>
                <input
                  id="veh-code"
                  required
                  value={vehicleCode}
                  onChange={(e) => setVehicleCode(e.target.value)}
                  placeholder="RG-TRK-06"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="veh-driver" className="mb-1 block font-medium text-slate-300">
                  Driver Name
                </label>
                <input
                  id="veh-driver"
                  required
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="K. Arjun"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="veh-type" className="mb-1 block font-medium text-slate-300">
                  Vehicle Type
                </label>
                <select
                  id="veh-type"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as Vehicle['vehicleType'])}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="veh-cap" className="mb-1 block font-medium text-slate-300">
                  Capacity (Units)
                </label>
                <input
                  id="veh-cap"
                  type="number"
                  min={1}
                  required
                  value={capacityUnits}
                  onChange={(e) => setCapacityUnits(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="veh-loc" className="mb-1 block font-medium text-slate-300">
                Current Location
              </label>
              <input
                id="veh-loc"
                required
                value={currentLocationName}
                onChange={(e) => setCurrentLocationName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="veh-lat" className="mb-1 block font-medium text-slate-300">
                  Latitude
                </label>
                <input
                  id="veh-lat"
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="veh-lng" className="mb-1 block font-medium text-slate-300">
                  Longitude
                </label>
                <input
                  id="veh-lng"
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Add Vehicle to Fleet
            </button>
          </form>
        </section>

        <section className="glass-panel overflow-x-auto rounded-2xl lg:col-span-8" aria-label="Fleet Vehicles Table">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Vehicle & Driver</th>
                <th className="px-4 py-3">Type & Capacity</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">Assigned Delivery</th>
                <th className="px-4 py-3">GPS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {vehicles.map((veh) => {
                const assignedPlan = veh.assignedDeliveryId
                  ? deliveries.find((d) => d.id === veh.assignedDeliveryId)
                  : null;

                return (
                  <tr key={veh.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-bold text-white">{veh.vehicleCode}</p>
                          <p className="text-[11px] text-slate-400">{veh.driverName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-200">{veh.vehicleType}</p>
                      <p className="text-[11px] text-slate-400">Cap: {veh.capacityUnits} units</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-200">{veh.currentLocationName}</p>
                      <p className="text-[11px] text-slate-400">
                        {veh.coordinates.lat.toFixed(4)}, {veh.coordinates.lng.toFixed(4)} ({veh.locationSource})
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <label htmlFor={`avail-${veh.id}`} className="sr-only">
                        Availability for {veh.vehicleCode}
                      </label>
                      <select
                        id={`avail-${veh.id}`}
                        value={veh.availability}
                        onChange={(e) => {
                          const res = updateVehicleAvailability(
                            veh.id,
                            e.target.value as VehicleAvailability
                          );
                          if (!res.ok) setFeedback(res);
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                      >
                        <option value="Available">Available</option>
                        <option value="Assigned">Assigned</option>
                        <option value="In Maintenance">In Maintenance</option>
                        <option value="Offline">Offline</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {assignedPlan ? (
                        <div className="space-y-1">
                          <p className="font-mono text-[11px] text-cyan-300">{assignedPlan.id}</p>
                          <DeliveryStatusBadge status={assignedPlan.status} />
                        </div>
                      ) : (
                        <span className="text-slate-500">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void enableLiveGpsForVehicle(veh.id).then(setFeedback)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-cyan-200 hover:border-cyan-400"
                        title="Use live browser GPS coordinates for this vehicle"
                      >
                        <LocateFixed className="h-3 w-3" aria-hidden="true" />
                        <span>Live GPS</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
