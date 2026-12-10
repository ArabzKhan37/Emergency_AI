import React, { useMemo, useState } from 'react';
import { MapPin, Phone, Plus, Search, Warehouse } from 'lucide-react';
import { useReliefGrid } from '../context/ReliefGridContext';
import { getEffectiveAvailableStock } from '../engine/optimization';
import type { ResourceCategory, Supplier } from '../types/domain';

const CATEGORIES: ResourceCategory[] = [
  'Drinking Water',
  'Food Packets',
  'Medicines',
  'First-Aid Kits',
  'Blankets',
  'Emergency Equipment',
];

export const SuppliersPage: React.FC = () => {
  const { suppliers, inventory, registerSupplier } = useReliefGrid();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | 'All'>('All');

  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [lat, setLat] = useState('13.095');
  const [lng, setLng] = useState('80.215');
  const [status, setStatus] = useState<Supplier['operationalStatus']>('Operational');
  const [selectedCats, setSelectedCats] = useState<ResourceCategory[]>(['Drinking Water']);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      const matchesQuery =
        !q || s.name.toLowerCase().includes(q) || s.region.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'All' || s.categoriesSupplied.includes(categoryFilter);
      return matchesQuery && matchesCat;
    });
  }, [suppliers, search, categoryFilter]);

  const toggleCategory = (cat: ResourceCategory) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerSupplier({
      name,
      region,
      lat: Number(lat),
      lng: Number(lng),
      contactPhone,
      operationalStatus: status,
      categoriesSupplied: selectedCats,
    });
    setFeedback(res);
    if (res.ok) {
      setName('');
      setRegion('');
      setContactPhone('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4">
        <h1 className="text-lg font-bold text-white">Supplier Management</h1>
        <p className="text-xs text-slate-400">
          Register regional relief suppliers, verify operational readiness, and inspect regional stock coverage.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-panel rounded-2xl p-4 lg:col-span-4" aria-label="Register Supplier">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Register Regional Supplier
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label htmlFor="sup-name" className="mb-1 block font-medium text-slate-300">
                Supplier Name
              </label>
              <input
                id="sup-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Highland Relief Depot"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="sup-region" className="mb-1 block font-medium text-slate-300">
                Region / Hub
              </label>
              <input
                id="sup-region"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g., West Industrial Park"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="sup-phone" className="mb-1 block font-medium text-slate-300">
                  Dispatch Phone
                </label>
                <input
                  id="sup-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91-44-5550-0199"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="sup-status" className="mb-1 block font-medium text-slate-300">
                  Status
                </label>
                <select
                  id="sup-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Supplier['operationalStatus'])}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                >
                  <option value="Operational">Operational</option>
                  <option value="Limited">Limited</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="sup-lat" className="mb-1 block font-medium text-slate-300">
                  Latitude
                </label>
                <input
                  id="sup-lat"
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="sup-lng" className="mb-1 block font-medium text-slate-300">
                  Longitude
                </label>
                <input
                  id="sup-lng"
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <fieldset>
              <legend className="mb-1.5 font-medium text-slate-300">Categories Supplied</legend>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = selectedCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      aria-pressed={active}
                      className={`rounded-lg border px-2 py-1 text-[11px] transition ${
                        active
                          ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {feedback && (
              <p
                role="status"
                className={`rounded-xl border px-3 py-2 ${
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
              className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Register Supplier
            </button>
          </form>
        </section>

        <section className="space-y-4 lg:col-span-8" aria-label="Suppliers Directory">
          <div className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <label htmlFor="sup-search" className="sr-only">
                Search suppliers
              </label>
              <input
                id="sup-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by supplier name or region..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-2 pl-9 pr-3 text-sm text-white"
              />
            </div>
            <label htmlFor="sup-cat-filter" className="sr-only">
              Filter by resource category
            </label>
            <select
              id="sup-cat-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ResourceCategory | 'All')}
              className="rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
            >
              <option value="All">All Resource Types</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredSuppliers.map((sup) => {
              const supItems = inventory.filter((i) => i.supplierId === sup.id);
              const totalUnreserved = supItems.reduce(
                (sum, i) => sum + getEffectiveAvailableStock(i),
                0
              );

              return (
                <article key={sup.id} className="glass-panel rounded-2xl p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Warehouse className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <div>
                        <h3 className="text-sm font-bold text-white">{sup.name}</h3>
                        <p className="text-slate-400">{sup.region}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        sup.operationalStatus === 'Operational'
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : sup.operationalStatus === 'Limited'
                            ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                            : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                      }`}
                    >
                      {sup.operationalStatus}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {sup.categoriesSupplied.map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-cyan-200"
                      >
                        {c}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 space-y-1 text-slate-300">
                    <p className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {sup.coordinates.lat.toFixed(4)}, {sup.coordinates.lng.toFixed(4)}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {sup.contactPhone}
                    </p>
                  </div>

                  <div className="mt-3 border-t border-slate-800 pt-2.5 flex items-center justify-between">
                    <span className="text-slate-400">{supItems.length} inventory SKU(s)</span>
                    <span className="font-semibold text-emerald-300">
                      {totalUnreserved.toLocaleString()} unreserved units
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
