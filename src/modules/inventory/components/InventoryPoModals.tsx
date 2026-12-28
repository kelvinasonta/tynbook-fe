import { PackageCheck } from 'lucide-react';
import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_DARK,
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { formatDate, formatDateTime, formatNaira } from '@shared/utils/format';
import { PO_STATUS_STYLES } from '../types';
import type { InventoryState } from '../hooks/useInventoryState';

export function InventoryPoModals({ state }: { state: InventoryState }) {
  const recExpenseId = useId();
  const recMethodId = useId();
  const recNotesId = useId();

  const {
    receivePo,
    setReceivePo,
    receiveRecordExpense,
    setReceiveRecordExpense,
    receivePaymentMethod,
    setReceivePaymentMethod,
    receiveNotes,
    setReceiveNotes,
    receiveLandedCost,
    setReceiveLandedCost,
    receiveLandedMethod,
    setReceiveLandedMethod,
    receiveSaving,
    handleReceivePo,
    selectedPo,
    setSelectedPo,
    handleConvertPoToBill,
  } = state;

  return (
    <>
      <ModalDialog
        open={receivePo !== null}
        onClose={() => setReceivePo(null)}
        title={receivePo ? `Receive ${receivePo.po_number}` : 'Receive Purchase Order'}
        subtitle={
          receivePo
            ? `${receivePo.supplier?.name ?? 'Supplier'} · Total ${formatNaira(receivePo.total_kobo)}`
            : undefined
        }
      >
        <form onSubmit={handleReceivePo} className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} p-3 text-xs text-[#4B5563]`}>
            Confirming receipt will increment on-hand quantities in{' '}
            <span className="font-semibold text-[#101828]">
              {receivePo?.warehouse?.name ?? 'the destination warehouse'}
            </span>{' '}
            and log stock receipt movements.
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Landed Cost (₦ optional)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={receiveLandedCost}
                onChange={(e) => setReceiveLandedCost(e.target.value)}
                placeholder="Freight / customs / clearing"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Allocation Method</label>
              <select
                value={receiveLandedMethod}
                onChange={(e) =>
                  setReceiveLandedMethod(e.target.value as 'value' | 'quantity' | 'weight')
                }
                className={INPUT_CLASS}
              >
                <option value="value">By Line Value</option>
                <option value="quantity">By Quantity</option>
                <option value="weight">By Weight</option>
              </select>
            </div>
          </div>

          <label htmlFor={recExpenseId} className="flex items-center gap-2 text-sm text-[#101828] tabular-nums">
            <input
              id={recExpenseId}
              type="checkbox"
              checked={receiveRecordExpense}
              onChange={(e) => setReceiveRecordExpense(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Automatically record an approved procurement expense ({formatNaira(receivePo?.total_kobo ?? 0)})
          </label>

          {receiveRecordExpense && (
            <div>
              <label htmlFor={recMethodId} className={LABEL_CLASS}>
                Payment Method
              </label>
              <select
                id={recMethodId}
                value={receivePaymentMethod}
                onChange={(e) =>
                  setReceivePaymentMethod(e.target.value as typeof receivePaymentMethod)
                }
                className={INPUT_CLASS}
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
                <option value="other">Other</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor={recNotesId} className={LABEL_CLASS}>
              Receipt Notes
            </label>
            <input
              id={recNotesId}
              type="text"
              value={receiveNotes}
              onChange={(e) => setReceiveNotes(e.target.value)}
              placeholder="Waybill or inspection notes..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReceivePo(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={receiveSaving} className={BTN_DARK}>
              <PackageCheck className="h-4 w-4" />
              {receiveSaving ? 'Receiving...' : 'Confirm Stock Receipt'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(selectedPo)}
        onClose={() => setSelectedPo(null)}
        title={selectedPo ? `${selectedPo.po_number} — ${selectedPo.supplier?.name || `Supplier #${selectedPo.supplier_id}`}` : 'Purchase Order'}
        subtitle={
          selectedPo?.warehouse
            ? `Destination: ${selectedPo.warehouse.name} (${selectedPo.warehouse.code})`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {selectedPo && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  PO_STATUS_STYLES[selectedPo.status] ?? PO_STATUS_STYLES.draft
                }`}
              >
                {selectedPo.status}
              </span>
              {selectedPo.expense_id && (
                <span className="rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-medium text-[#0B5D38]">
                  Converted to Vendor Bill
                </span>
              )}
            </div>

            <div className={`${SUBTLE_PANEL_CLASS} grid grid-cols-2 gap-3 p-3.5 text-xs sm:grid-cols-3 tabular-nums`}>
              <div>
                <div className="text-[#667085]">Order Date</div>
                <div className="mt-0.5 font-medium text-[#101828]">
                  {formatDate(selectedPo.order_date)}
                </div>
              </div>
              <div>
                <div className="text-[#667085]">Expected Date</div>
                <div className="mt-0.5 font-medium text-[#101828]">
                  {formatDate(selectedPo.expected_date)}
                </div>
              </div>
              {selectedPo.received_at && (
                <div>
                  <div className="text-[#667085]">Received At</div>
                  <div className="mt-0.5 font-medium text-[#0B5D38]">
                    {formatDateTime(selectedPo.received_at)}
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border border-[#EAECF0]">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2.5">Item</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Qty</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Unit Cost</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                  {(selectedPo.items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-[#101828]">
                          {item.inventory_item?.name ?? `Item #${item.inventory_item_id}`}
                        </div>
                        {item.inventory_item?.sku && (
                          <div className="font-mono text-[10px] text-[#667085]">
                            {item.inventory_item.sku}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {item.quantity_ordered} {item.inventory_item?.unit ?? ''}
                        {item.quantity_received > 0 && (
                          <div className="text-[10px] text-[#0B5D38]">
                            {item.quantity_received} received
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">{formatNaira(item.unit_cost_kobo)}</td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {formatNaira(item.line_total_kobo)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-between border-t border-[#EAECF0] bg-[#F9FAFB] px-3 py-2.5 text-sm font-semibold text-[#101828] tabular-nums">
                <span>Total Order Value</span>
                <span>{formatNaira(selectedPo.total_kobo)}</span>
              </div>
            </div>

            {selectedPo.notes && (
              <div>
                <div className="mb-1 text-xs font-medium text-[#344054]">Notes</div>
                <p className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs text-[#475467]">
                  {selectedPo.notes}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button type="button" onClick={() => setSelectedPo(null)} className={BTN_SECONDARY}>
                Close
              </button>
              {!selectedPo.expense_id && selectedPo.total_kobo > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const po = selectedPo;
                    setSelectedPo(null);
                    void handleConvertPoToBill(po);
                  }}
                  className={BTN_SECONDARY}
                >
                  Convert to Bill
                </button>
              )}
              {selectedPo.status !== 'received' && selectedPo.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => {
                    const po = selectedPo;
                    setSelectedPo(null);
                    setReceivePo(po);
                  }}
                  className={BTN_PRIMARY}
                >
                  <PackageCheck className="h-3.5 w-3.5" /> Receive Stock
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </>
  );
}
