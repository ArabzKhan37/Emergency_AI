import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { ANALYTICS_HISTORY } from '../data/demoData';
import { useReliefGrid } from '../context/ReliefGridContext';
import { getEffectiveAvailableStock } from '../engine/optimization';

const PIE_COLORS = ['#f43f5e', '#f59e0b', '#22d3ee', '#10b981'];

export const AnalyticsPage: React.FC = () => {
  const { emergencies, requests, inventory, vehicles, deliveries } = useReliefGrid();
  const [daysWindow, setDaysWindow] = useState<'3' | '7'>('7');

  const historyData = useMemo(
    () => (daysWindow === '3' ? ANALYTICS_HISTORY.slice(-3) : ANALYTICS_HISTORY),
    [daysWindow]
  );

  const resourceChartData = useMemo(() => {
    const map = new Map<string, { category: string; available: number; reserved: number }>();
    for (const item of inventory) {
      const entry = map.get(item.category) ?? { category: item.category, available: 0, reserved: 0 };
      entry.available += getEffectiveAvailableStock(item);
      entry.reserved += item.reservedQuantity;
      map.set(item.category, entry);
    }
    return Array.from(map.values());
  }, [inventory]);

  const severityDistribution = useMemo(() => {
    const counts: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    emergencies.forEach((e) => {
      counts[e.severity] = (counts[e.severity] ?? 0) + 1;
    });
    requests.forEach((r) => {
      counts[r.severity] = (counts[r.severity] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [emergencies, requests]);

  const vehicleUtilData = useMemo(() => {
    const counts: Record<string, number> = {
      Available: 0,
      Assigned: 0,
      'In Maintenance': 0,
      Offline: 0,
    };
    vehicles.forEach((v) => {
      counts[v.availability] = (counts[v.availability] ?? 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [vehicles]);

  const handleExportReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      totals: {
        emergencies: emergencies.length,
        requests: requests.length,
        deliveriesCompleted: deliveries.filter((d) => d.status === 'Delivered').length,
        deliveriesPending: deliveries.filter((d) => d.status !== 'Delivered' && d.status !== 'Cancelled').length,
      },
      resourceChartData,
      vehicleUtilData,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reliefgrid-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h1 className="text-lg font-bold text-white">Analytics & Operational Reports</h1>
          <p className="text-xs text-slate-400">
            Track relief requests, distributed supplies, vehicle utilization, severity breakdown, and delivery performance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="date-range" className="text-xs text-slate-300">
            Window:
          </label>
          <select
            id="date-range"
            value={daysWindow}
            onChange={(e) => setDaysWindow(e.target.value as '3' | '7')}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
          >
            <option value="7">Last 7 Days (Simulated History)</option>
            <option value="3">Last 3 Days (Simulated History)</option>
          </select>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Total Requests</p>
          <p className="mt-1 text-2xl font-bold text-white">{requests.length}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Completed Deliveries</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">
            {deliveries.filter((d) => d.status === 'Delivered').length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Pending / Active Deliveries</p>
          <p className="mt-1 text-2xl font-bold text-cyan-300">
            {deliveries.filter((d) => d.status !== 'Delivered' && d.status !== 'Cancelled').length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-xs text-slate-400">Fleet Utilization</p>
          <p className="mt-1 text-2xl font-bold text-amber-300">
            {Math.round(
              (vehicles.filter((v) => v.availability === 'Assigned').length / Math.max(1, vehicles.length)) *
                100
            )}
            %
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="glass-panel rounded-2xl p-4" aria-label="Requests and Deliveries Trend">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Requests vs Completed Deliveries (Simulated Trend)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Legend />
                <Line type="monotone" dataKey="requestsReceived" name="Requests" stroke="#38bdf8" strokeWidth={2} />
                <Line type="monotone" dataKey="deliveriesCompleted" name="Completed" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-4" aria-label="Resource Consumption and Availability">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Supply Inventory: Available vs Reserved
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Legend />
                <Bar dataKey="available" name="Unreserved" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                <Bar dataKey="reserved" name="Reserved/Allocated" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-4" aria-label="Emergency Severity Distribution">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Emergency & Request Severity Distribution
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label
                >
                  {severityDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-4" aria-label="Vehicle Utilization">
          <h2 className="mb-3 text-sm font-semibold text-white">Fleet Availability & Utilization</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vehicleUtilData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="status" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Bar dataKey="count" name="Vehicles" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
