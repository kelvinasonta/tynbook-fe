import { ClipboardList, Eye, PackageCheck } from 'lucide-react';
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
import { PO_STATUS_STYLES } from '../types';
import type { InventoryState } from '../hooks/useInventoryState';

export function PurchaseOrdersTab({ state }: { state: InventoryState }) {
  const poStatusFilterId = useId();
  const {
    purchaseOrders,
    poStatusFilter,
    setPoStatusFilter,
    setSelectedPo,
    setReceivePo,
    openNewPoModal,
    handleConvertPoToBill,
  } = state;

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} p-4`}>
        <div className="max-w-xs">
          <label htmlFor={poStatusFilterId} className={LABEL_CLASS}>
            Filter by PO Status
          </label>
          <select
            id={poStatusFilterId}
            value={poStatusFilter}
            onChange={(e) => setPoStatusFilter(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="ordered">Ordered</option>
            <option value="sent">Sent</option>
            <option value="approved">Approved</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div className="divide-y divide-[#EAECF0] md:hidden">
          {purchaseOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={poStatusFilter ? 'No purchase orders with this status' : 'No purchase orders yet'}
              description={
                poStatusFilter
                  ? 'Try viewing all statuses or create a new replenishment purchase order.'
                  : 'Create a purchase order to restock warehouse inventory and track supplier deliveries.'
              }
              action={
                <button type="button" onClick={openNewPoModal} className={BTN_PRIMARY}>
                  <ClipboardList className="h-4 w-4" /> New Purchase Order
                </button>
              }
              secondaryAction={
                poStatusFilter ? (
                  <button
                    type="button"
                    onClick={() => setPoStatusFilter('')}
                    className={BTN_SECONDARY}
                  >
                    Show All Statuses
                  </button>
                ) : undefined
              }
            />
          ) : (
            purchaseOrders.map((po) => {
              const canReceive = po.status !== 'received' && po.status !== 'cancelled';
              return (
                <div key={po.id} className="space-y-2 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPo(po)}
                      className="min-w-0 text-left"
                    >
                      <div className="font-mono font-semibold text-[#101828]">
                        {po.po_number}
                      </div>
                      <div className="mt-0.5 truncate text-sm font-semibold text-[#101828]">
                        {po.supplier?.name || `#${po.supplier_id}`}
                      </div>
                      <div className="text-[#667085] tabular-nums">
                        {po.warehouse ? `${po.warehouse.name} (${po.warehouse.code})` : '—'} ·{' '}
                        {po.items?.length ?? 0} item(s)
                      </div>
                    </button>
                    <span
                      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        PO_STATUS_STYLES[po.status] ?? PO_STATUS_STYLES.draft
                      }`}
                    >
                      {po.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 tabular-nums">
                    <span className="text-[#667085]">
                      {formatDate(po.order_date)}
                      {po.expected_date ? ` · Due ${formatDate(po.expected_date)}` : ''}
                    </span>
                    <span className="text-sm font-bold text-[#101828]">
                      {formatNaira(po.total_kobo)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EAECF0] pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPo(po)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-medium text-[#344054]"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                    {canReceive && (
                      <button
                        type="button"
                        onClick={() => setReceivePo(po)}
                        className={BTN_MINT}
                      >
                        <PackageCheck className="h-3.5 w-3.5" /> Receive Stock
                      </button>
                    )}
                    {!po.expense_id && po.total_kobo > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleConvertPoToBill(po)}
                        className="inline-flex min-h-[34px] items-center rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-medium text-[#344054]"
                      >
                        Convert to Bill
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div tabIndex={0} role="region" aria-label="Purchase orders" className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">PO Number</th>
                <th className="whitespace-nowrap px-4 py-3">Supplier</th>
                <th className="whitespace-nowrap px-4 py-3">Warehouse</th>
                <th className="whitespace-nowrap px-4 py-3">Order Date</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Total</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyState
                      icon={ClipboardList}
                      title={poStatusFilter ? 'No purchase orders with this status' : 'No purchase orders yet'}
                      description={
                        poStatusFilter
                          ? 'Try viewing all statuses or create a new replenishment purchase order.'
                          : 'Create a purchase order to restock warehouse inventory and track supplier deliveries.'
                      }
                      action={
                        <button type="button" onClick={openNewPoModal} className={BTN_PRIMARY}>
                          <ClipboardList className="h-4 w-4" /> New Purchase Order
                        </button>
                      }
                      secondaryAction={
                        poStatusFilter ? (
                          <button
                            type="button"
                            onClick={() => setPoStatusFilter('')}
                            className={BTN_SECONDARY}
                          >
                            Show All Statuses
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => {
                  const canReceive = po.status !== 'received' && po.status !== 'cancelled';
                  return (
                    <tr key={po.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelectedPo(po)}
                          className="font-mono font-semibold text-[#101828] hover:text-[#0B5D38]"
                        >
                          {po.po_number}
                        </button>
                        <div className="text-xs text-[#667085] tabular-nums">
                          {po.items?.length ?? 0} line item(s)
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#101828]">
                        {po.supplier?.name || `#${po.supplier_id}`}
                      </td>
                      <td className="px-4 py-3 text-[#4B5563]">
                        {po.warehouse ? `${po.warehouse.name} (${po.warehouse.code})` : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                        {formatDate(po.order_date)}
                        {po.expected_date ? ` · Due ${formatDate(po.expected_date)}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#101828] tabular-nums">
                        {formatNaira(po.total_kobo)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            PO_STATUS_STYLES[po.status] ?? PO_STATUS_STYLES.draft
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPo(po)}
                            aria-label={`View ${po.po_number}`}
                            className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {canReceive ? (
                            <button
                              type="button"
                              onClick={() => setReceivePo(po)}
                              className={BTN_MINT}
                            >
                              <PackageCheck className="h-3.5 w-3.5" /> Receive Stock
                            </button>
                          ) : (
                            <span className="text-xs text-[#667085] tabular-nums">
                              {po.received_at ? `Received ${formatDate(po.received_at)}` : '—'}
                            </span>
                          )}
                          {!po.expense_id && po.total_kobo > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleConvertPoToBill(po)}
                              className="inline-flex min-h-[34px] items-center rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
                            >
                              Convert to Bill
                            </button>
                          )}
                          {po.expense_id && (
                            <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-0.5 text-[11px] font-medium text-[#0B5D38]">
                              Billed
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
