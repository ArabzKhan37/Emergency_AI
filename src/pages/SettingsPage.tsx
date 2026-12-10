import React, { useState } from 'react';
import { Database, KeyRound, RotateCcw, ShieldCheck, Sliders } from 'lucide-react';
import { useReliefGrid } from '../context/ReliefGridContext';
import { hasGoogleMapsClientKey } from '../services/mapsService';

export const SettingsPage: React.FC = () => {
  const { settings, firebaseStatus, weather, updateSettings, resetDemoScenario } = useReliefGrid();
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const mapsConfigured = hasGoogleMapsClientKey();

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4">
        <h1 className="text-lg font-bold text-white">Platform Settings & Service Status</h1>
        <p className="text-xs text-slate-400">
          Configure weather alert thresholds, demo behavior, and inspect live vs fallback service status. Secret API keys are never stored in browser code.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-2xl p-4 space-y-4 text-xs" aria-label="Operational Preferences">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Alert Thresholds & Demo Mode
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="thresh-rain" className="mb-1 block font-medium text-slate-300">
                Rainfall Alert Threshold (mm)
              </label>
              <input
                id="thresh-rain"
                type="number"
                min={1}
                value={settings.rainfallAlertThresholdMm}
                onChange={(e) =>
                  updateSettings({ rainfallAlertThresholdMm: Math.max(1, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="thresh-wind" className="mb-1 block font-medium text-slate-300">
                Wind Alert Threshold (km/h)
              </label>
              <input
                id="thresh-wind"
                type="number"
                min={1}
                value={settings.windAlertThresholdKmh}
                onChange={(e) =>
                  updateSettings({ windAlertThresholdKmh: Math.max(1, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3 cursor-pointer">
              <div>
                <p className="font-semibold text-white">Simulated Vehicle Movement</p>
                <p className="text-slate-400">Move In-Transit demo vehicles along planned corridors</p>
              </div>
              <input
                type="checkbox"
                checked={settings.simulatedVehicleMovement}
                onChange={(e) => updateSettings({ simulatedVehicleMovement: e.target.checked })}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3 cursor-pointer">
              <div>
                <p className="font-semibold text-white">High-Contrast Status Badges</p>
                <p className="text-slate-400">Icon + text + border reinforcement for accessibility</p>
              </div>
              <input
                type="checkbox"
                checked={settings.highContrastBadges}
                onChange={(e) => updateSettings({ highContrastBadges: e.target.checked })}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemoScenario();
              setResetMessage('Demo flood scenario restored to baseline.');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Flood Relief Demo Scenario</span>
          </button>

          {resetMessage && (
            <p
              role="status"
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200"
            >
              {resetMessage}
            </p>
          )}
        </section>

        <section className="glass-panel rounded-2xl p-4 space-y-3 text-xs" aria-label="External Integrations Status">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Cloud & API Integration Status
            </h2>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Database className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Firebase Firestore & Auth
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  firebaseStatus.connected
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                {firebaseStatus.mode}
              </span>
            </div>
            <p className="mt-1 text-slate-400">{firebaseStatus.note}</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <KeyRound className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Google Maps & Routes API
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  mapsConfigured ? 'bg-emerald-500/20 text-emerald-200' : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                {mapsConfigured ? 'CLIENT KEY CONFIGURED' : 'DEMO MAP FALLBACK'}
              </span>
            </div>
            <p className="mt-1 text-slate-400">
              Google Routes API and Gemini API calls route through Firebase Cloud Functions (`/api/routes`, `/api/ai-assistant`) so server secrets never ship to the browser.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Open-Meteo Weather Telemetry</span>
              <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                {weather.source}
              </span>
            </div>
            <p className="mt-1 text-slate-400">
              Last checked: {new Date(weather.observedAt).toLocaleString()} ({weather.locationName}).
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
