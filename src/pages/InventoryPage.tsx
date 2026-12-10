import React, { useMemo, useState } from 'react';
import { AlertTriangle, Minus, Package, Plus, Search } from 'lucide-react';
import { useReliefGrid } from '../context/ReliefGridContext';
import { getEffectiveAvailableStock } from '../engine/optimization';
import type { ResourceCategory } from '../types/domain';

const CATEGORIES: ResourceCategory[] = [
  'Drinking Water',
  'Food Packets',
  'Medicines',
  'First-Aid Kits',
  'Blankets',
  'Emergency Equipment',
];

export const InventoryPage: React.FC = () => {
  const { inventory, suppliers, addInventoryItem, updateInventoryQuantity } = useReliefGrid();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<ResourceCategory | 'All'>('All');
  const [stockError, setStockError] = useState<string | null>(null);

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [category, setCategory] = useState<ResourceCategory>('Drinking Water');
  const [itemName, setItemName] = useState('');
  const [unit, setUnit] = useState('cases');
  const [quantityAvailable, setQuantityAvailable] = useState('250');
  const [reorderThreshold, setReorderThreshold] = useState('100');
  const [formFeedback, setFormFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const lowStockItems = useMemo(
    () => inventory.filter((i) => getEffectiveAvailableStock(i) <= i.reorderThreshold),
    [inventory]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const sup = suppliers.find((s) => s.id === item.supplierId);
      const matchesCat = catFilter === 'All' || item.category === catFilter;
      const matchesQuery =
        !q ||
        item.itemName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (sup?.name.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesQuery;
    });
  }, [inventory, suppliers, search, catFilter]);

  const handleAdjust = (itemId: string, newQty: number) => {
    const res = updateInventoryQuantity(itemId, newQty);
    setStockError(res.ok ? null : res.message);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addInventoryItem({
      supplierId,
      category,
      itemName,
      unit,
      quantityAvailable: Number(quantityAvailable),
      reorderThreshold: Number(reorderThreshold),
    });
    setFormFeedback(res);
    if (res.ok) {
      setItemName('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-4">
        <h1 className="text-lg font-bold text-white">Supply & Inventory Management</h1>
        <p className="text-xs text-slate-400">
          Monitor unreserved stock across regional suppliers, replenish supplies, and prevent over-allocation below reserved commitments.
        </p>
      </div>

      {lowStockItems.length > 0 && (
        <section
          role="alert"
          aria-label="Inventory Shortage Alerts"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <span>Shortage Alerts ({lowStockItems.length} low-stock item(s))</span>
          </div>
          <p className="mt-1 text-rose-100/90">
            {lowStockItems
              .map((i) => `${i.itemName} (${getEffectiveAvailableStock(i)} ${i.unit} unreserved <= threshold ${i.reorderThreshold})`)
              .join(' • ')}
          </p>
        </section>
      )}

      {stockError && (
        <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-200">
          {stockError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="glass-panel rounded-2xl p-4 lg:col-span-4" aria-label="Add Supply Item">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">Add Supplies</h2>
          </div>

          <form onSubmit={handleAddItem} className="space-y-3 text-xs">
            <div>
              <label htmlFor="inv-sup" className="mb-1 block font-medium text-slate-300">
                Supplier
              </label>
              <select
                id="inv-sup"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.region})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inv-cat" className="mb-1 block font-medium text-slate-300">
                Resource Category
              </label>
              <select
                id="inv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inv-name" className="mb-1 block font-medium text-slate-300">
                Supply Item Name
              </label>
              <input
                id="inv-name"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Chlorination Tablets & Jerrycans"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="inv-qty" className="mb-1 block font-medium text-slate-300">
                  Quantity
                </label>
                <input
                  id="inv-qty"
                  type="number"
                  min={0}
                  required
                  value={quantityAvailable}
                  onChange={(e) => setQuantityAvailable(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="inv-unit" className="mb-1 block font-medium text-slate-300">
                  Unit
                </label>
                <input
                  id="inv-unit"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="inv-thresh" className="mb-1 block font-medium text-slate-300">
                  Min Alert
                </label>
                <input
                  id="inv-thresh"
                  type="number"
                  min={0}
                  required
                  value={reorderThreshold}
                  onChange={(e) => setReorderThreshold(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            {formFeedback && (
              <p
                role="status"
                className={`rounded-xl border px-3 py-2 ${
                  formFeedback.ok
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                {formFeedback.message}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Add Supply Stock
            </button>
          </form>
        </section>

        <section className="space-y-4 lg:col-span-8" aria-label="Inventory Table">
          <div className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <label htmlFor="inv-search" className="sr-only">
                Search inventory
              </label>
              <input
                id="inv-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item, category, or supplier..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-2 pl-9 pr-3 text-sm text-white"
              />
            </div>

            <label htmlFor="inv-cat-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="inv-cat-filter"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as ResourceCategory | 'All')}
              className="rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="glass-panel overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Item & Category</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Reserved</th>
                  <th className="px-4 py-3">Unreserved</th>
                  <th className="px-4 py-3">Adjust Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredItems.map((item) => {
                  const sup = suppliers.find((s) => s.id === item.supplierId);
                  const unreserved = getEffectiveAvailableStock(item);
                  const isLow = unreserved <= item.reorderThreshold;

                  return (
                    <tr key={item.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-white">{item.itemName}</p>
                            <p className="text-[11px] text-slate-400">{item.category}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{sup?.name ?? item.supplierId}</td>
                      <td className="px-4 py-3 font-medium text-white">
                        {item.quantityAvailable} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-amber-300">
                        {item.reservedQuantity} {item.unit}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isLow
                              ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          }`}
                        >
                          {isLow && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                          {unreserved} {item.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjust(item.id, item.quantityAvailable - 50)}
                            className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:border-cyan-400"
                            aria-label={`Decrease stock of ${item.itemName} by 50`}
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(item.id, item.quantityAvailable + 50)}
                            className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:border-cyan-400"
                            aria-label={`Increase stock of ${item.itemName} by 50`}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
