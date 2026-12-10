import React, { useState } from 'react';
import { AlertTriangle, CloudRain, Plus, Users } from 'lucide-react';
import { EmergencyStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { useReliefGrid } from '../context/ReliefGridContext';
import type { EmergencyStatus, EmergencyType, SeverityLevel } from '../types/domain';

const EMERGENCY_TYPES: EmergencyType[] = [
  'Flood',
  'Earthquake',
  'Cyclone',
  'Landslide',
  'Fire',
  'Supply disruption',
  'Other',
];

const SEVERITIES: SeverityLevel[] = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES: EmergencyStatus[] = ['Active', 'Monitoring', 'Contained', 'Resolved'];

export const EmergenciesPage: React.FC = () => {
  const {
    emergencies,
    weather,
    createEmergency,
    updateEmergencyStatus,
    refreshWeather,
    isFetchingWeather,
  } = useReliefGrid();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<EmergencyType>('Flood');
  const [locationName, setLocationName] = useState('');
  const [lat, setLat] = useState('13.065');
  const [lng, setLng] = useState('80.235');
  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [affectedPopulation, setAffectedPopulation] = useState('2500');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [weatherChecked, setWeatherChecked] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createEmergency({
      title,
      type,
      locationName,
      lat: Number(lat),
      lng: Number(lng),
      severity,
      affectedPopulation: Number(affectedPopulation),
      description,
    });
    setFeedback(res);
    if (res.ok) {
      setTitle('');
      setLocationName('');
      setDescription('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4">
        <h1 className="text-lg font-bold text-white">Emergency Management</h1>
        <p className="text-xs text-slate-400">
          Log incidents, monitor severity & affected population, check local Open-Meteo conditions, and close resolved emergencies.
        </p>
      </div>

      {weatherChecked && (
        <div
          role="status"
          className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-3 text-xs text-cyan-100"
        >
          <span className="font-semibold">Weather Checked ({weather.source}):</span>{' '}
          {weather.locationName} — {weather.condition}, {weather.temperatureC}°C, Rainfall{' '}
          {weather.rainfallMm} mm, Wind {weather.windSpeedKmh} km/h. {weather.aiRiskAssessment}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Create Emergency Form */}
        <section className="glass-panel rounded-2xl p-4 lg:col-span-5" aria-label="Create Emergency Form">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Report New Emergency
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label htmlFor="emg-title" className="mb-1 block font-medium text-slate-300">
                Emergency Title
              </label>
              <input
                id="emg-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Northern Basin Flash Flood"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="emg-type" className="mb-1 block font-medium text-slate-300">
                  Emergency Type
                </label>
                <select
                  id="emg-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as EmergencyType)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                >
                  {EMERGENCY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="emg-severity" className="mb-1 block font-medium text-slate-300">
                  Severity
                </label>
                <select
                  id="emg-severity"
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
            </div>

            <div>
              <label htmlFor="emg-location" className="mb-1 block font-medium text-slate-300">
                Affected Location
              </label>
              <input
                id="emg-location"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g., East River Ward 7"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="emg-lat" className="mb-1 block font-medium text-slate-300">
                  Latitude
                </label>
                <input
                  id="emg-lat"
                  type="number"
                  step="0.0001"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="emg-lng" className="mb-1 block font-medium text-slate-300">
                  Longitude
                </label>
                <input
                  id="emg-lng"
                  type="number"
                  step="0.0001"
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="emg-pop" className="mb-1 block font-medium text-slate-300">
                  Affected Pop.
                </label>
                <input
                  id="emg-pop"
                  type="number"
                  min={0}
                  required
                  value={affectedPopulation}
                  onChange={(e) => setAffectedPopulation(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="emg-desc" className="mb-1 block font-medium text-slate-300">
                Description & Access Notes
              </label>
              <textarea
                id="emg-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe impact, road obstructions, and immediate shelter conditions..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            {feedback && (
              <p
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs ${
                  feedback.ok
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                {feedback.message}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Create Emergency
            </button>
          </form>
        </section>

        {/* Active & Historical Emergencies */}
        <section className="space-y-3 lg:col-span-7" aria-label="Emergencies List">
          {emergencies.map((emg) => (
            <article key={emg.id} className="glass-panel rounded-2xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
                    <h3 className="text-base font-bold text-white">{emg.title}</h3>
                    <SeverityBadge severity={emg.severity} />
                    <EmergencyStatusBadge status={emg.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Type: {emg.type} • Location: {emg.locationName} ({emg.coordinates.lat.toFixed(4)},{' '}
                    {emg.coordinates.lng.toFixed(4)})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isFetchingWeather}
                    onClick={() => {
                      void refreshWeather(emg.locationName, emg.coordinates.lat, emg.coordinates.lng).then(() =>
                        setWeatherChecked(true)
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-cyan-200 hover:border-cyan-400/50"
                  >
                    <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Check Weather</span>
                  </button>
                </div>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-300">{emg.description}</p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Users className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  Estimated Affected Population:{' '}
                  <strong className="text-white">{emg.affectedPopulation.toLocaleString()}</strong>
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <label htmlFor={`status-${emg.id}`} className="text-slate-400">
                    Status:
                  </label>
                  <select
                    id={`status-${emg.id}`}
                    value={emg.status}
                    onChange={(e) => updateEmergencyStatus(emg.id, e.target.value as EmergencyStatus)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {emg.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => updateEmergencyStatus(emg.id, 'Resolved')}
                      className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Close Resolved
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
};
