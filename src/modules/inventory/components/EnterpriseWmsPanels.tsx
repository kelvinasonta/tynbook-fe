import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  Truck,
} from 'lucide-react';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { apiFetch } from '@shared/api/api';
import { formatDate, formatDateTime, formatNaira, nairaToKobo } from '@shared/utils/format';

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === 'received' || s === 'approved' || s === 'delivered' || s === 'shipped' || s === 'in_stock'
      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
      : s === 'in_transit' || s === 'pending_approval' || s === 'partially_received' || s === 'reserved'
        ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]'
        : 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export type WmsExtraTab = 'transfers' | 'counts' | 'lots' | 'fulfillment' | 'analytics';

interface SimpleWarehouse {
  id: number;
  name: string;
  code: string;
}

interface SimpleItem {
  id: number;
  sku: string;
  name: string;
  unit: string;
  unit_cost_kobo: number;
}

interface StockTransfer {
  id: number;
  transfer_number: string;
  status: string;
  dispatched_at: string | null;
  received_at: string | null;
  notes: string | null;
  from_warehouse?: SimpleWarehouse | null;
  to_warehouse?: SimpleWarehouse | null;
  items?: Array<{
    id: number;
    inventory_item_id: number;
    quantity_requested: number;
    quantity_dispatched: number;
    quantity_received: number;
    item?: SimpleItem | null;
  }>;
}

interface StockCount {
  id: number;
  count_number: string;
  scope: string;
  scope_value: string | null;
  blind_mode: boolean;
  status: string;
  approved_at: string | null;
  warehouse?: SimpleWarehouse | null;
  items?: Array<{
    id: number;
    inventory_item_id: number;
    system_quantity: number;
    counted_quantity: number | null;
    variance: number;
    reason_code: string | null;
    item?: SimpleItem | null;
  }>;
}

interface InventoryLot {
  id: number;
  lot_number: string;
  quantity_on_hand: number;
  quantity_committed: number;
  expires_at: string | null;
  unit_cost_kobo: number;
  item?: SimpleItem | null;
  warehouse?: SimpleWarehouse | null;
}

interface InventorySerial {
  id: number;
  serial_number: string;
  status: string;
  unit_cost_kobo: number;
  item?: SimpleItem | null;
  warehouse?: SimpleWarehouse | null;
}

interface DeliveryNote {
  id: number;
  delivery_number: string;
  status: string;
  shipped_at: string | null;
  carrier: string | null;
  tracking_number: string | null;
  warehouse?: SimpleWarehouse | null;
  items?: Array<{ id: number; quantity: number; cogs_kobo: number; item?: SimpleItem | null }>;
}

interface SalesReturn {
  id: number;
  rma_number: string;
  status: string;
  reason: string | null;
  received_at: string | null;
  warehouse?: SimpleWarehouse | null;
  items?: Array<{ id: number; quantity: number; disposition: string; item?: SimpleItem | null }>;
}

interface ReplenishmentSuggestion {
  inventory_item_id: number;
  sku: string;
  name: string;
  warehouse_id: number;
  warehouse_name: string | null;
  preferred_supplier_id: number | null;
  preferred_supplier_name: string | null;
  quantity_available: number;
  quantity_incoming: number;
  reorder_point: number;
  safety_stock: number;
  lead_time_days: number;
  suggested_order_qty: number;
  unit_cost_kobo: number;
}

interface AnalyticsReport {
  valuation_by_warehouse: Array<{
    warehouse_id: number;
    warehouse_name: string;
    warehouse_code: string;
    total_units: number;
    cost_valuation_kobo: number;
    retail_valuation_kobo: number;
  }>;
  aging_kobo: Record<string, number>;
  dead_stock: Array<{
    inventory_item_id: number;
    sku: string;
    name: string;
    quantity_on_hand: number;
    valuation_kobo: number;
    days_since_last_movement: number;
  }>;
  total_cogs_kobo: number;
  stock_turnover_ratio: number;
  expiring_lots: InventoryLot[];
  margin_by_sku: Array<{
    inventory_item_id: number;
    sku: string;
    name: string;
    units_sold: number;
    cogs_kobo: number;
    estimated_revenue_kobo: number;
    gross_margin_kobo: number;
  }>;
}

interface InventorySettings {
  default_costing_method: 'wac' | 'fifo';
  oversell_policy: 'block' | 'warn';
  require_po_approval: boolean;
  auto_reserve_on_order_confirm: boolean;
}

export function EnterpriseWmsPanels({
  activeTab,
  warehouses,
  items,
  onChanged,
  onSuccess,
  onError,
}: {
  activeTab: WmsExtraTab;
  warehouses: SimpleWarehouse[];
  items: SimpleItem[];
  onChanged: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [counts, setCounts] = useState<StockCount[]>([]);
  const [lots, setLots] = useState<InventoryLot[]>([]);
  const [serials, setSerials] = useState<InventorySerial[]>([]);
  const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([]);
  const [salesReturns, setSalesReturns] = useState<SalesReturn[]>([]);
  const [suggestions, setSuggestions] = useState<ReplenishmentSuggestion[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsReport | null>(null);
  const [settings, setSettings] = useState<InventorySettings | null>(null);
  const [loading, setLoading] = useState(false);

  // Transfer modal state
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [trFromId, setTrFromId] = useState('');
  const [trToId, setTrToId] = useState('');
  const [trItemId, setTrItemId] = useState('');
  const [trQty, setTrQty] = useState('1');
  const [trDispatchNow, setTrDispatchNow] = useState(true);

  // Cycle count modal & drawer
  const [countModalOpen, setCountModalOpen] = useState(false);
  const [cntWhId, setCntWhId] = useState('');
  const [cntScope, setCntScope] = useState<'full' | 'category' | 'abc'>('full');
  const [cntScopeValue, setCntScopeValue] = useState('');
  const [cntBlind, setCntBlind] = useState(true);
  const [activeCount, setActiveCount] = useState<StockCount | null>(null);
  const [countInputs, setCountInputs] = useState<Record<number, string>>({});

  // RMA modal
  const [rmaModalOpen, setRmaModalOpen] = useState(false);
  const [rmaWhId, setRmaWhId] = useState('');
  const [rmaItemId, setRmaItemId] = useState('');
  const [rmaQty, setRmaQty] = useState('1');
  const [rmaDisposition, setRmaDisposition] = useState<'restock' | 'damaged'>('restock');
  const [rmaReason, setRmaReason] = useState('Customer return');

  const [refreshTick, setRefreshTick] = useState(0);

  const reloadTab = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        if (activeTab === 'transfers') {
          const res = await apiFetch<{ transfers: StockTransfer[] }>('/inventory/transfers');
          if (active) setTransfers(res.transfers);
        } else if (activeTab === 'counts') {
          const res = await apiFetch<{ stock_counts: StockCount[] }>('/inventory/stock-counts');
          if (active) setCounts(res.stock_counts);
        } else if (activeTab === 'lots') {
          const [l, s] = await Promise.all([
            apiFetch<{ lots: InventoryLot[] }>('/inventory/lots'),
            apiFetch<{ serials: InventorySerial[] }>('/inventory/serials'),
          ]);
          if (active) {
            setLots(l.lots);
            setSerials(s.serials);
          }
        } else if (activeTab === 'fulfillment') {
          const [dn, rma] = await Promise.all([
            apiFetch<{ delivery_notes: DeliveryNote[] }>('/inventory/delivery-notes'),
            apiFetch<{ sales_returns: SalesReturn[] }>('/inventory/sales-returns'),
          ]);
          if (active) {
            setDeliveryNotes(dn.delivery_notes);
            setSalesReturns(rma.sales_returns);
          }
        } else if (activeTab === 'analytics') {
          const [rep, sug, st] = await Promise.all([
            apiFetch<AnalyticsReport>('/inventory/analytics'),
            apiFetch<{ suggestions: ReplenishmentSuggestion[] }>('/inventory/replenishment'),
            apiFetch<{ settings: InventorySettings }>('/inventory/settings'),
          ]);
          if (active) {
            setAnalytics(rep);
            setSuggestions(sug.suggestions);
            setSettings(st.settings);
          }
        }
      } catch (err) {
        if (active) onError(err instanceof Error ? err.message : 'Failed to load WMS data.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [activeTab, refreshTick, onError]);

  async function handleCreateTransfer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/inventory/transfers', {
        method: 'POST',
        body: JSON.stringify({
          from_warehouse_id: Number(trFromId),
          to_warehouse_id: Number(trToId),
          dispatch_immediately: trDispatchNow,
          items: [{ inventory_item_id: Number(trItemId), quantity: Number(trQty) }],
        }),
      });
      setTransferModalOpen(false);
      onSuccess('Stock transfer created.');
      void reloadTab();
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not create transfer.');
    }
  }

  async function handleTransferAction(id: number, action: 'dispatch' | 'receive') {
    try {
      await apiFetch(`/inventory/transfers/${id}/${action}`, { method: 'POST', body: JSON.stringify({}) });
      onSuccess(`Transfer ${action === 'dispatch' ? 'dispatched' : 'received'}.`);
      void reloadTab();
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : `Could not ${action} transfer.`);
    }
  }

  async function handleStartCount(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<{ stock_count: StockCount }>('/inventory/stock-counts', {
        method: 'POST',
        body: JSON.stringify({
          warehouse_id: Number(cntWhId),
          scope: cntScope,
          scope_value: cntScope === 'full' ? null : cntScopeValue,
          blind_mode: cntBlind,
        }),
      });
      setCountModalOpen(false);
      setActiveCount(res.stock_count);
      onSuccess(`Cycle count ${res.stock_count.count_number} started.`);
      void reloadTab();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not start cycle count.');
    }
  }

  async function handleSubmitCount() {
    if (!activeCount) return;
    const lines = (activeCount.items ?? [])
      .filter((i) => countInputs[i.id] !== undefined && countInputs[i.id] !== '')
      .map((i) => ({
        stock_count_item_id: i.id,
        counted_quantity: Number(countInputs[i.id]),
        reason_code: 'recount',
      }));
    if (lines.length === 0) {
      onError('Enter at least one counted quantity.');
      return;
    }
    try {
      const res = await apiFetch<{ stock_count: StockCount }>(`/inventory/stock-counts/${activeCount.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ items: lines }),
      });
      setActiveCount(res.stock_count);
      onSuccess('Cycle count submitted for approval.');
      void reloadTab();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not submit count.');
    }
  }

  async function handleApproveCount(countId: number) {
    try {
      await apiFetch(`/inventory/stock-counts/${countId}/approve`, { method: 'POST', body: JSON.stringify({}) });
      setActiveCount(null);
      onSuccess('Cycle count approved and ledger variances posted.');
      void reloadTab();
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not approve cycle count.');
    }
  }

  async function handleCreateRma(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/inventory/sales-returns', {
        method: 'POST',
        body: JSON.stringify({
          warehouse_id: Number(rmaWhId),
          reason: rmaReason,
          items: [
            {
              inventory_item_id: Number(rmaItemId),
              quantity: Number(rmaQty),
              disposition: rmaDisposition,
            },
          ],
        }),
      });
      setRmaModalOpen(false);
      onSuccess('Sales return (RMA) recorded.');
      void reloadTab();
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not record sales return.');
    }
  }

  async function handleGeneratePoFromSuggestion(s: ReplenishmentSuggestion) {
    if (!s.preferred_supplier_id) {
      onError(`Assign a preferred supplier to ${s.sku} before auto-generating a PO.`);
      return;
    }
    try {
      await apiFetch('/inventory/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: s.preferred_supplier_id,
          warehouse_id: s.warehouse_id,
          status: 'draft',
          notes: `Auto-replenishment for ${s.sku}`,
          items: [
            {
              line_type: 'inventory',
              inventory_item_id: s.inventory_item_id,
              quantity_ordered: s.suggested_order_qty,
              unit_cost_kobo: s.unit_cost_kobo || nairaToKobo('0'),
            },
          ],
        }),
      });
      onSuccess(`Draft PO created for ${s.sku}.`);
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not generate draft PO.');
    }
  }

  async function handleUpdateSetting(patch: Partial<InventorySettings>) {
    try {
      const res = await apiFetch<{ settings: InventorySettings }>('/inventory/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setSettings(res.settings);
      onSuccess('Inventory costing & policy settings updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not update settings.');
    }
  }

  return (
    <div className="space-y-4">
      {activeTab === 'transfers' && (
        <div className={CARD_CLASS}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#101828]">
                <ArrowRightLeft className="h-4 w-4 text-[#027A48]" />
                Inter-Warehouse Stock Transfers
              </h3>
              <p className="text-xs text-[#667085]">
                Move stock between warehouses with in-transit tracking and ledger auditability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTrFromId(String(warehouses[0]?.id ?? ''));
                setTrToId(String(warehouses[1]?.id ?? warehouses[0]?.id ?? ''));
                setTrItemId(String(items[0]?.id ?? ''));
                setTransferModalOpen(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" />
              New Transfer
            </button>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-[#667085]">Loading transfers...</p>
          ) : transfers.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#667085]">No inter-warehouse transfers yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3">Transfer #</th>
                    <th className="whitespace-nowrap px-4 py-3">Route</th>
                    <th className="whitespace-nowrap px-4 py-3">Items</th>
                    <th className="whitespace-nowrap px-4 py-3">Status</th>
                    <th className="whitespace-nowrap px-4 py-3">Dispatched</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {transfers.map((tr) => (
                    <tr key={tr.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#101828]">
                        {tr.transfer_number}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#344054]">
                        {tr.from_warehouse?.name ?? '—'} → {tr.to_warehouse?.name ?? '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#667085]">
                        {(tr.items ?? []).map((l) => `${l.item?.sku ?? l.inventory_item_id} (${l.quantity_requested})`).join(', ')}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={tr.status} />
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#667085]">
                        {tr.dispatched_at ? formatDateTime(tr.dispatched_at) : '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        {tr.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => void handleTransferAction(tr.id, 'dispatch')}
                            className={BTN_SECONDARY}
                          >
                            Dispatch
                          </button>
                        )}
                        {(tr.status === 'in_transit' || tr.status === 'partially_received') && (
                          <button
                            type="button"
                            onClick={() => void handleTransferAction(tr.id, 'receive')}
                            className={BTN_PRIMARY}
                          >
                            Receive
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'counts' && (
        <div className={CARD_CLASS}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#101828]">
                <ClipboardCheck className="h-4 w-4 text-[#027A48]" />
                Cycle Counts & Stock Takes
              </h3>
              <p className="text-xs text-[#667085]">
                Blind or guided warehouse counts with variance approval before posting to the ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCntWhId(String(warehouses[0]?.id ?? ''));
                setCountModalOpen(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" />
              Start Cycle Count
            </button>
          </div>

          {counts.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#667085]">No cycle counts recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {counts.map((c) => (
                <div key={c.id} className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3`}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#101828]">{c.count_number}</span>
                      <StatusBadge status={c.status} />
                      {c.blind_mode && (
                        <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 text-[10px] font-medium text-[#475467]">
                          Blind
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#667085]">
                      {c.warehouse?.name} · Scope: {c.scope} {c.scope_value ? `(${c.scope_value})` : ''} · {(c.items ?? []).length} SKUs
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCount(c);
                        const prefill: Record<number, string> = {};
                        for (const item of c.items ?? []) {
                          if (item.counted_quantity !== null) {
                            prefill[item.id] = String(item.counted_quantity);
                          }
                        }
                        setCountInputs(prefill);
                      }}
                      className={BTN_SECONDARY}
                    >
                      {c.status === 'in_progress' ? 'Enter Counts' : 'Review'}
                    </button>
                    {c.status === 'pending_approval' && (
                      <button
                        type="button"
                        onClick={() => void handleApproveCount(c.id)}
                        className={BTN_PRIMARY}
                      >
                        Approve & Post
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'lots' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={CARD_CLASS}>
            <h3 className="mb-3 text-base font-semibold text-[#101828]">Lots & Expiry (FEFO Order)</h3>
            {lots.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#667085]">No active lots in stock.</p>
            ) : (
              <div className="space-y-2">
                {lots.map((lot) => (
                  <div key={lot.id} className={SUBTLE_PANEL_CLASS}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#101828]">{lot.lot_number}</span>
                      <span className="text-xs font-semibold text-[#027A48] tabular-nums">
                        {lot.quantity_on_hand} {lot.item?.unit}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-[#667085]">
                      <span>{lot.item?.name} ({lot.warehouse?.name})</span>
                      <span>Exp: {lot.expires_at ? formatDate(lot.expires_at) : 'No expiry'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={CARD_CLASS}>
            <h3 className="mb-3 text-base font-semibold text-[#101828]">Serial Numbers</h3>
            {serials.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#667085]">No serialized units recorded.</p>
            ) : (
              <div className="space-y-2">
                {serials.map((sn) => (
                  <div key={sn.id} className={SUBTLE_PANEL_CLASS}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#101828]">{sn.serial_number}</span>
                      <StatusBadge status={sn.status} />
                    </div>
                    <div className="mt-1 text-xs text-[#667085]">
                      {sn.item?.name} · {sn.warehouse?.name} · {formatNaira(sn.unit_cost_kobo)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'fulfillment' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={CARD_CLASS}>
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#101828]">
              <Truck className="h-4 w-4 text-[#027A48]" />
              Delivery Notes (Pick / Pack / Ship)
            </h3>
            {deliveryNotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#667085]">No delivery notes generated yet.</p>
            ) : (
              <div className="space-y-2">
                {deliveryNotes.map((dn) => (
                  <div key={dn.id} className={SUBTLE_PANEL_CLASS}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#101828]">{dn.delivery_number}</span>
                      <StatusBadge status={dn.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#667085]">
                      {dn.warehouse?.name} · {(dn.items ?? []).length} line(s) · Shipped:{' '}
                      {dn.shipped_at ? formatDateTime(dn.shipped_at) : 'Pending'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={CARD_CLASS}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#101828]">
                <RotateCcw className="h-4 w-4 text-[#B42318]" />
                Sales Returns (RMA)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setRmaWhId(String(warehouses[0]?.id ?? ''));
                  setRmaItemId(String(items[0]?.id ?? ''));
                  setRmaModalOpen(true);
                }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-4 w-4" />
                Record RMA
              </button>
            </div>
            {salesReturns.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#667085]">No customer returns recorded.</p>
            ) : (
              <div className="space-y-2">
                {salesReturns.map((rma) => (
                  <div key={rma.id} className={SUBTLE_PANEL_CLASS}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#101828]">{rma.rma_number}</span>
                      <StatusBadge status={rma.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#667085]">
                      {rma.warehouse?.name} · {rma.reason ?? 'Return'} ·{' '}
                      {(rma.items ?? []).map((i) => `${i.item?.sku}: ${i.quantity} (${i.disposition})`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-4">
          {settings && (
            <div className={CARD_CLASS}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-[#027A48]" />
                  <span className="text-sm font-semibold text-[#101828]">Enterprise WMS Policies</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-2">
                    <span className="text-[#667085]">Costing Method:</span>
                    <select
                      value={settings.default_costing_method}
                      onChange={(e) =>
                        void handleUpdateSetting({ default_costing_method: e.target.value as 'wac' | 'fifo' })
                      }
                      className="rounded-md border border-[#D0D5DD] px-2 py-1 text-xs font-medium text-[#101828]"
                    >
                      <option value="wac">Weighted Average (WAC)</option>
                      <option value="fifo">First-In, First-Out (FIFO)</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="text-[#667085]">Oversell Policy:</span>
                    <select
                      value={settings.oversell_policy}
                      onChange={(e) =>
                        void handleUpdateSetting({ oversell_policy: e.target.value as 'block' | 'warn' })
                      }
                      className="rounded-md border border-[#D0D5DD] px-2 py-1 text-xs font-medium text-[#101828]"
                    >
                      <option value="block">Block Overselling</option>
                      <option value="warn">Warn Only</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className={CARD_CLASS}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#101828]">
                <RefreshCw className="h-4 w-4 text-[#027A48]" />
                Replenishment Suggestions ({suggestions.length})
              </h3>
            </div>
            {suggestions.length === 0 ? (
              <p className="py-4 text-sm text-[#667085]">All SKUs are above reorder point + safety stock.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-2.5">SKU</th>
                      <th className="whitespace-nowrap px-3 py-2.5">Warehouse</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Available</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Incoming</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Reorder + Safety</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Suggested Order</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                    {suggestions.map((s) => (
                      <tr key={`${s.inventory_item_id}-${s.warehouse_id}`}>
                        <td className="py-2 pr-3 font-medium text-[#101828]">
                          {s.name} <span className="font-mono text-[#667085]">({s.sku})</span>
                        </td>
                        <td className="py-2 pr-3 text-[#667085]">{s.warehouse_name}</td>
                        <td className="py-2 pr-3 text-right text-[#B42318] font-semibold">{s.quantity_available}</td>
                        <td className="py-2 pr-3 text-right">{s.quantity_incoming}</td>
                        <td className="py-2 pr-3 text-right">{s.reorder_point + s.safety_stock}</td>
                        <td className="py-2 pr-3 text-right font-semibold text-[#027A48]">{s.suggested_order_qty}</td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => void handleGeneratePoFromSuggestion(s)}
                            className={BTN_SECONDARY}
                          >
                            Generate Draft PO
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {analytics && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className={CARD_CLASS}>
                <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#101828]">
                  <BarChart3 className="h-4 w-4 text-[#027A48]" />
                  Valuation by Warehouse & Turnover
                </h3>
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div className={SUBTLE_PANEL_CLASS}>
                    <div className="text-xs text-[#667085]">Total COGS (Tracked)</div>
                    <div className="mt-1 text-lg font-semibold text-[#101828] tabular-nums">
                      {formatNaira(analytics.total_cogs_kobo)}
                    </div>
                  </div>
                  <div className={SUBTLE_PANEL_CLASS}>
                    <div className="text-xs text-[#667085]">Stock Turnover Ratio</div>
                    <div className="mt-1 text-lg font-semibold text-[#027A48] tabular-nums">
                      {analytics.stock_turnover_ratio}x
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  {analytics.valuation_by_warehouse.map((w) => (
                    <div key={w.warehouse_id} className="flex items-center justify-between border-b border-[#EAECF0] py-2 text-xs">
                      <div>
                        <span className="font-medium text-[#101828]">{w.warehouse_name}</span>{' '}
                        <span className="text-[#667085]">({w.total_units} units)</span>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-semibold text-[#101828]">{formatNaira(w.cost_valuation_kobo)} cost</div>
                        <div className="text-[#667085]">{formatNaira(w.retail_valuation_kobo)} retail</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={CARD_CLASS}>
                <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-[#101828]">
                  <AlertTriangle className="h-4 w-4 text-[#B54708]" />
                  Inventory Aging & Dead Stock
                </h3>
                <div className="grid grid-cols-1 gap-2 text-xs tabular-nums sm:grid-cols-3">
                  <div className={SUBTLE_PANEL_CLASS}>
                    <div className="text-[#667085]">0–30 Days</div>
                    <div className="font-semibold text-[#101828]">{formatNaira(analytics.aging_kobo['0_30'] ?? 0)}</div>
                  </div>
                  <div className={SUBTLE_PANEL_CLASS}>
                    <div className="text-[#667085]">31–90 Days</div>
                    <div className="font-semibold text-[#101828]">
                      {formatNaira((analytics.aging_kobo['31_60'] ?? 0) + (analytics.aging_kobo['61_90'] ?? 0))}
                    </div>
                  </div>
                  <div className={SUBTLE_PANEL_CLASS}>
                    <div className="text-[#B42318]">180+ Days</div>
                    <div className="font-semibold text-[#B42318]">{formatNaira(analytics.aging_kobo['180_plus'] ?? 0)}</div>
                  </div>
                </div>
                {analytics.dead_stock.length > 0 && (
                  <div className="mt-3 space-y-1 text-xs">
                    <div className="font-medium text-[#344054]">Dead Stock Items (180+ days idle)</div>
                    {analytics.dead_stock.map((d) => (
                      <div key={d.inventory_item_id} className="flex justify-between text-[#667085]">
                        <span>{d.name} ({d.sku})</span>
                        <span className="tabular-nums">{formatNaira(d.valuation_kobo)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Transfer Modal */}
      <ModalDialog open={transferModalOpen} onClose={() => setTransferModalOpen(false)} title="New Stock Transfer">
        <form onSubmit={(e) => void handleCreateTransfer(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>From Warehouse</label>
              <select value={trFromId} onChange={(e) => setTrFromId(e.target.value)} className={INPUT_CLASS} required>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>To Warehouse</label>
              <select value={trToId} onChange={(e) => setTrToId(e.target.value)} className={INPUT_CLASS} required>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Item</label>
              <select value={trItemId} onChange={(e) => setTrItemId(e.target.value)} className={INPUT_CLASS} required>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Quantity</label>
              <input type="number" step="0.01" min="0.01" value={trQty} onChange={(e) => setTrQty(e.target.value)} className={INPUT_CLASS} required />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#344054]">
            <input type="checkbox" checked={trDispatchNow} onChange={(e) => setTrDispatchNow(e.target.checked)} />
            Dispatch immediately (mark In Transit)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTransferModalOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Create Transfer</button>
          </div>
        </form>
      </ModalDialog>

      {/* Start Cycle Count Modal */}
      <ModalDialog open={countModalOpen} onClose={() => setCountModalOpen(false)} title="Start Cycle Count">
        <form onSubmit={(e) => void handleStartCount(e)} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Warehouse</label>
            <select value={cntWhId} onChange={(e) => setCntWhId(e.target.value)} className={INPUT_CLASS} required>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Scope</label>
              <select value={cntScope} onChange={(e) => setCntScope(e.target.value as 'full' | 'category' | 'abc')} className={INPUT_CLASS}>
                <option value="full">Full Warehouse</option>
                <option value="category">By Category</option>
                <option value="abc">By ABC Class</option>
              </select>
            </div>
            {cntScope !== 'full' && (
              <div>
                <label className={LABEL_CLASS}>Scope Value</label>
                <input value={cntScopeValue} onChange={(e) => setCntScopeValue(e.target.value)} placeholder={cntScope === 'abc' ? 'A / B / C' : 'Category'} className={INPUT_CLASS} />
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs text-[#344054]">
            <input type="checkbox" checked={cntBlind} onChange={(e) => setCntBlind(e.target.checked)} />
            Blind count mode (hide expected system quantities)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCountModalOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Start Count</button>
          </div>
        </form>
      </ModalDialog>

      {/* Active Cycle Count Entry Modal */}
      <ModalDialog
        open={Boolean(activeCount)}
        onClose={() => setActiveCount(null)}
        title={activeCount ? `Cycle Count ${activeCount.count_number}` : 'Cycle Count'}
      >
        {activeCount && (
          <div className="space-y-4">
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {(activeCount.items ?? []).map((line) => (
                <div key={line.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#EAECF0] p-2.5 text-xs">
                  <div>
                    <div className="font-medium text-[#101828]">{line.item?.name}</div>
                    <div className="font-mono text-[#667085]">{line.item?.sku}</div>
                    {(!activeCount.blind_mode || activeCount.status !== 'in_progress') && (
                      <div className="text-[#475467]">System: {line.system_quantity}</div>
                    )}
                  </div>
                  <div className="w-28">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={activeCount.status === 'approved'}
                      value={countInputs[line.id] ?? (line.counted_quantity ?? '')}
                      onChange={(e) => setCountInputs((p) => ({ ...p, [line.id]: e.target.value }))}
                      placeholder="Counted"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActiveCount(null)} className={BTN_SECONDARY}>Close</button>
              {activeCount.status === 'in_progress' && (
                <button type="button" onClick={() => void handleSubmitCount()} className={BTN_PRIMARY}>
                  <CheckCircle2 className="h-4 w-4" />
                  Submit Count
                </button>
              )}
              {activeCount.status === 'pending_approval' && (
                <button type="button" onClick={() => void handleApproveCount(activeCount.id)} className={BTN_PRIMARY}>
                  <PackageCheck className="h-4 w-4" />
                  Approve & Post
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Record RMA Modal */}
      <ModalDialog open={rmaModalOpen} onClose={() => setRmaModalOpen(false)} title="Record Sales Return (RMA)">
        <form onSubmit={(e) => void handleCreateRma(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Warehouse</label>
              <select value={rmaWhId} onChange={(e) => setRmaWhId(e.target.value)} className={INPUT_CLASS} required>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Disposition</label>
              <select value={rmaDisposition} onChange={(e) => setRmaDisposition(e.target.value as 'restock' | 'damaged')} className={INPUT_CLASS}>
                <option value="restock">Restock (Sellable)</option>
                <option value="damaged">Damaged (Write-off)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Item</label>
              <select value={rmaItemId} onChange={(e) => setRmaItemId(e.target.value)} className={INPUT_CLASS} required>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Qty</label>
              <input type="number" step="0.01" min="0.01" value={rmaQty} onChange={(e) => setRmaQty(e.target.value)} className={INPUT_CLASS} required />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Reason</label>
            <input value={rmaReason} onChange={(e) => setRmaReason(e.target.value)} className={INPUT_CLASS} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRmaModalOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Record Return</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
