import { Trash2 } from 'lucide-react';
import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { koboToNairaInput } from '@shared/utils/format';
import type { InventoryState } from '../hooks/useInventoryState';

export function InventoryProcurementModals({ state }: { state: InventoryState }) {
  const supNameId = useId();
  const supContactId = useId();
  const supEmailId = useId();
  const supPhoneId = useId();
  const supTinId = useId();
  const supTermsId = useId();
  const supAddressId = useId();

  const poSupId = useId();
  const poWhId = useId();
  const poExpectedId = useId();
  const poNotesId = useId();

  const {
    items,
    warehouses,
    suppliers,
    showSupplierModal,
    setShowSupplierModal,
    supName,
    setSupName,
    supContact,
    setSupContact,
    supEmail,
    setSupEmail,
    supPhone,
    setSupPhone,
    supTin,
    setSupTin,
    supTerms,
    setSupTerms,
    supAddress,
    setSupAddress,
    supSaving,
    handleCreateSupplier,
    showPoModal,
    setShowPoModal,
    poSupplierId,
    setPoSupplierId,
    poWarehouseId,
    setPoWarehouseId,
    poExpectedDate,
    setPoExpectedDate,
    poNotes,
    setPoNotes,
    poLines,
    setPoLines,
    poSaving,
    handleCreatePo,
  } = state;

  return (
    <>
      <ModalDialog
        open={showSupplierModal}
        onClose={() => setShowSupplierModal(false)}
        title="New Supplier"
        subtitle="Register a procurement vendor."
      >
        <form onSubmit={handleCreateSupplier} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={supNameId} className={LABEL_CLASS}>
                Supplier Name *
              </label>
              <input
                id={supNameId}
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="e.g. Dangote Distributors Ltd"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={supContactId} className={LABEL_CLASS}>
                Contact Person
              </label>
              <input
                id={supContactId}
                type="text"
                value={supContact}
                onChange={(e) => setSupContact(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={supEmailId} className={LABEL_CLASS}>
                Email
              </label>
              <input
                id={supEmailId}
                type="email"
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={supPhoneId} className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id={supPhoneId}
                type="text"
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={supTinId} className={LABEL_CLASS}>
                TIN
              </label>
              <input
                id={supTinId}
                type="text"
                value={supTin}
                onChange={(e) => setSupTin(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={supTermsId} className={LABEL_CLASS}>
                Payment Terms (days)
              </label>
              <input
                id={supTermsId}
                type="number"
                min="0"
                max="365"
                value={supTerms}
                onChange={(e) => setSupTerms(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={supAddressId} className={LABEL_CLASS}>
              Address
            </label>
            <input
              id={supAddressId}
              type="text"
              value={supAddress}
              onChange={(e) => setSupAddress(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowSupplierModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={supSaving} className={BTN_PRIMARY}>
              {supSaving ? 'Saving...' : 'Add Supplier'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showPoModal}
        onClose={() => setShowPoModal(false)}
        title="New Purchase Order"
        subtitle="Order replenishment stock from a supplier."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreatePo} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={poSupId} className={LABEL_CLASS}>
                Supplier *
              </label>
              <select
                id={poSupId}
                required
                value={poSupplierId}
                onChange={(e) => setPoSupplierId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select supplier...</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={String(sup.id)}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={poWhId} className={LABEL_CLASS}>
                Destination Warehouse *
              </label>
              <select
                id={poWhId}
                required
                value={poWarehouseId}
                onChange={(e) => setPoWarehouseId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select warehouse...</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={String(wh.id)}>
                    {wh.name} ({wh.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={poExpectedId} className={LABEL_CLASS}>
                Expected Date
              </label>
              <input
                id={poExpectedId}
                type="date"
                value={poExpectedDate}
                onChange={(e) => setPoExpectedDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#101828]">Order Lines</span>
              <button
                type="button"
                onClick={() =>
                  setPoLines((prev) => [
                    ...prev,
                    {
                      key: (prev[prev.length - 1]?.key ?? 0) + 1,
                      inventory_item_id: items[0] ? String(items[0].id) : '',
                      quantity_ordered: '1',
                      unit_cost_naira: items[0] ? koboToNairaInput(items[0].unit_cost_kobo) : '0',
                    },
                  ])
                }
                className="text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                + Add Line
              </button>
            </div>

            {poLines.map((line, idx) => (
              <div key={line.key} className="grid items-end gap-2 sm:grid-cols-[1fr_100px_130px_36px]">
                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#667085]">
                    Item #{idx + 1}
                  </span>
                  <select
                    aria-label={`Purchase order item ${idx + 1}`}
                    value={line.inventory_item_id}
                    onChange={(e) => {
                      const val = e.target.value;
                      const found = items.find((i) => String(i.id) === val);
                      setPoLines((prev) =>
                        prev.map((l) =>
                          l.key === line.key
                            ? {
                                ...l,
                                inventory_item_id: val,
                                unit_cost_naira: found
                                  ? koboToNairaInput(found.unit_cost_kobo)
                                  : l.unit_cost_naira,
                              }
                            : l
                        )
                      );
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="">Select SKU...</option>
                    {items.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.name} ({item.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#667085]">Qty</span>
                  <input
                    aria-label={`Quantity for line ${idx + 1}`}
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={line.quantity_ordered}
                    onChange={(e) =>
                      setPoLines((prev) =>
                        prev.map((l) =>
                          l.key === line.key ? { ...l, quantity_ordered: e.target.value } : l
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <span className="mb-1 block text-[11px] font-medium text-[#667085]">
                    Unit Cost (₦)
                  </span>
                  <input
                    aria-label={`Unit cost for line ${idx + 1}`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.unit_cost_naira}
                    onChange={(e) =>
                      setPoLines((prev) =>
                        prev.map((l) =>
                          l.key === line.key ? { ...l, unit_cost_naira: e.target.value } : l
                        )
                      )
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <button
                  type="button"
                  disabled={poLines.length <= 1}
                  aria-label={`Remove line ${idx + 1}`}
                  title="Remove line"
                  onClick={() => setPoLines((prev) => prev.filter((l) => l.key !== line.key))}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D0D5DD] bg-white text-[#667085] hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor={poNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <input
              id={poNotesId}
              type="text"
              value={poNotes}
              onChange={(e) => setPoNotes(e.target.value)}
              placeholder="Delivery instructions or supplier ref..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPoModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={poSaving} className={BTN_PRIMARY}>
              {poSaving ? 'Creating PO...' : 'Create Purchase Order'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
