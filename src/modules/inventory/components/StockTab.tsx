import { AlertTriangle, ArrowDownUp, Boxes, Plus, Search } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { formatDate, formatNaira } from '@shared/utils/format';
import type { InventoryState } from '../hooks/useInventoryState';

export function StockTab({ state }: { state: InventoryState }) {
  const itemSearchId = useId();
  const warehouseFilterId = useId();

  const {
    overview,
    items,
    warehouses,
    itemSearch,
    setItemSearch,
    warehouseFilter,
    setWarehouseFilter,
    lowStockOnly,
    setLowStockOnly,
    openAdjustModal,
    openNewItemModal,
  } = state;

  const lowStockItems = overview?.low_stock_items ?? [];
  const recentMovements = overview?.recent_movements ?? [];

  return (
    <div className="space-y-6">
      {lowStockItems.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 tabular-nums">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>{lowStockItems.length} item(s) at or below reorder threshold</span>
            </div>
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className="text-xs font-semibold text-amber-800 underline"
            >
              {lowStockOnly ? 'Show All SKUs' : 'Filter Low Stock Only'}
            </button>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {lowStockItems.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#101828]">{item.name}</div>
                  <div className="font-mono text-[11px] text-[#667085] tabular-nums">
                    {item.sku} · {item.quantity_on_hand} / {item.reorder_level} {item.unit}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openAdjustModal(item)}
                  className="ml-2 shrink-0 rounded-md bg-[#F4FBF7] px-2 py-1 text-[11px] font-semibold text-[#0B5D38] hover:bg-[#E7F5ED]"
                >
                  Restock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className={`${CARD_CLASS} p-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={itemSearchId} className={LABEL_CLASS}>
              Search SKUs
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={itemSearchId}
                type="text"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search item name or SKU..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={warehouseFilterId} className={LABEL_CLASS}>
              Warehouse
            </label>
            <select
              id={warehouseFilterId}
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">All warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={String(wh.id)}>
                  {wh.name} ({wh.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className={`w-full rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                lowStockOnly
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-[#D0D5DD] bg-white text-[#101828] hover:bg-[#F9FAFB]'
              }`}
            >
              {lowStockOnly ? 'Showing Low-Stock Only' : 'Show Low-Stock Alerts Only'}
            </button>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div tabIndex={0} role="region" aria-label="Inventory stock items" className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">SKU &amp; Item</th>
                <th className="whitespace-nowrap px-4 py-3">Warehouse</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">On Hand</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Reorder At</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Unit Cost</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Selling Price</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    <EmptyState
                      icon={Boxes}
                      title={
                        itemSearch || warehouseFilter || lowStockOnly
                          ? 'No inventory items match your filters'
                          : 'No inventory SKUs yet'
                      }
                      description={
                        itemSearch || warehouseFilter || lowStockOnly
                          ? 'Try clearing or broadening your search, warehouse, or low-stock filters.'
                          : 'Add your first tracked product or material to monitor stock levels and reorder alerts.'
                      }
                      action={
                        <button type="button" onClick={openNewItemModal} className={BTN_PRIMARY}>
                          <Plus className="h-4 w-4" /> Add SKU
                        </button>
                      }
                      secondaryAction={
                        itemSearch || warehouseFilter || lowStockOnly ? (
                          <button
                            type="button"
                            onClick={() => {
                              setItemSearch('');
                              setWarehouseFilter('');
                              setLowStockOnly(false);
                            }}
                            className={BTN_SECONDARY}
                          >
                            Clear Filters
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const isOut = item.quantity_on_hand <= 0;
                  const isLow = item.quantity_on_hand <= item.reorder_level;
                  return (
                    <tr key={item.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#101828]">{item.name}</div>
                        <div className="font-mono text-xs text-[#667085]">{item.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-[#4B5563]">
                        {item.warehouse ? `${item.warehouse.name} (${item.warehouse.code})` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#101828] tabular-nums">
                        {item.quantity_on_hand} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-[#667085] tabular-nums">
                        {item.reorder_level} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-[#101828] tabular-nums">
                        {formatNaira(item.unit_cost_kobo)}
                      </td>
                      <td className="px-4 py-3 text-right text-[#101828] tabular-nums">
                        {formatNaira(item.selling_price_kobo)}
                      </td>
                      <td className="px-4 py-3">
                        {isOut ? (
                          <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAdjustModal(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB]"
                        >
                          <ArrowDownUp className="h-3.5 w-3.5 text-[#667085]" /> Adjust
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div className="border-b border-[#EAECF0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#101828]">Recent Stock Movements</h2>
        </div>
        <div tabIndex={0} role="region" aria-label="Recent stock movements" className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Date</th>
                <th className="whitespace-nowrap px-4 py-3">Item</th>
                <th className="whitespace-nowrap px-4 py-3">Type</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Delta</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Balance</th>
                <th className="whitespace-nowrap px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {recentMovements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EmptyState
                      compact
                      tone="neutral"
                      icon={ArrowDownUp}
                      title="No stock movements recorded yet"
                      description="Stock adjustments, purchase order receipts, and warehouse transfers will be logged here."
                      action={
                        items.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => openAdjustModal(items[0])}
                            className={BTN_SECONDARY}
                          >
                            <ArrowDownUp className="h-3.5 w-3.5 text-[#667085]" /> Record Adjustment
                          </button>
                        ) : (
                          <button type="button" onClick={openNewItemModal} className={BTN_MINT}>
                            <Plus className="h-3.5 w-3.5" /> Add First SKU
                          </button>
                        )
                      }
                    />
                  </td>
                </tr>
              ) : (
                recentMovements.map((mov) => (
                  <tr key={mov.id}>
                    <td className="px-4 py-2.5 text-xs text-[#667085] tabular-nums">
                      {formatDate(mov.created_at)}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#101828]">
                      {mov.item ? `${mov.item.name} (${mov.item.sku})` : `#${mov.inventory_item_id}`}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-md bg-[#F9FAFB] px-2 py-0.5 text-xs font-medium capitalize text-[#4B5563]">
                        {mov.movement_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                        mov.quantity_delta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {mov.quantity_delta >= 0 ? `+${mov.quantity_delta}` : mov.quantity_delta}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-[#101828] tabular-nums">
                      {mov.balance_after}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#667085]">{mov.reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
