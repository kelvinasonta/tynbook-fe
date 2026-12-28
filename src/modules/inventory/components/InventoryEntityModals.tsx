import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import type { InventoryState } from '../hooks/useInventoryState';

export function InventoryEntityModals({ state }: { state: InventoryState }) {
  const adjustDeltaId = useId();
  const adjustTypeId = useId();
  const adjustReasonId = useId();
  const adjustNegId = useId();

  const itemWhId = useId();
  const itemNameId = useId();
  const itemSkuId = useId();
  const itemUnitId = useId();
  const itemQtyId = useId();
  const itemReorderId = useId();
  const itemCostId = useId();
  const itemPriceId = useId();

  const whNameId = useId();
  const whCodeId = useId();
  const whLocationId = useId();
  const whDefaultId = useId();

  const {
    warehouses,
    adjustItem,
    setAdjustItem,
    adjustDelta,
    setAdjustDelta,
    adjustType,
    setAdjustType,
    adjustReason,
    setAdjustReason,
    adjustAllowNegative,
    setAdjustAllowNegative,
    adjustSaving,
    handleAdjustStock,
    showItemModal,
    setShowItemModal,
    newItemWarehouseId,
    setNewItemWarehouseId,
    newItemName,
    setNewItemName,
    newItemSku,
    setNewItemSku,
    newItemUnit,
    setNewItemUnit,
    newItemQty,
    setNewItemQty,
    newItemReorder,
    setNewItemReorder,
    newItemCost,
    setNewItemCost,
    newItemPrice,
    setNewItemPrice,
    itemSaving,
    handleCreateItem,
    showWarehouseModal,
    setShowWarehouseModal,
    whName,
    setWhName,
    whCode,
    setWhCode,
    whLocation,
    setWhLocation,
    whDefault,
    setWhDefault,
    whSaving,
    handleCreateWarehouse,
  } = state;

  return (
    <>
      <ModalDialog
        open={adjustItem !== null}
        onClose={() => setAdjustItem(null)}
        title={adjustItem ? `Adjust Stock — ${adjustItem.name}` : 'Adjust Stock'}
        subtitle={
          adjustItem
            ? `SKU ${adjustItem.sku} · Current balance: ${adjustItem.quantity_on_hand} ${adjustItem.unit}`
            : undefined
        }
      >
        <form onSubmit={handleAdjustStock} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={adjustDeltaId} className={LABEL_CLASS}>
                Quantity Delta (+ to add, - to deduct)
              </label>
              <input
                id={adjustDeltaId}
                type="number"
                step="0.01"
                required
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={adjustTypeId} className={LABEL_CLASS}>
                Movement Type
              </label>
              <select
                id={adjustTypeId}
                value={adjustType}
                onChange={(e) =>
                  setAdjustType(e.target.value as typeof adjustType)
                }
                className={INPUT_CLASS}
              >
                <option value="adjustment">Manual Adjustment</option>
                <option value="restock">Restock</option>
                <option value="sale">Sale / Dispatch</option>
                <option value="damage">Damage / Spoilage</option>
                <option value="return">Customer Return</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={adjustReasonId} className={LABEL_CLASS}>
              Reason / Audit Note
            </label>
            <input
              id={adjustReasonId}
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g. Cycle count reconciliation"
              className={INPUT_CLASS}
            />
          </div>

          <label htmlFor={adjustNegId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={adjustNegId}
              type="checkbox"
              checked={adjustAllowNegative}
              onChange={(e) => setAdjustAllowNegative(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Allow negative stock balance if deduction exceeds on-hand quantity
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAdjustItem(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={adjustSaving} className={BTN_PRIMARY}>
              {adjustSaving ? 'Saving...' : 'Save Adjustment'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showItemModal}
        onClose={() => setShowItemModal(false)}
        title="Add Inventory SKU"
        subtitle="Register a tracked product or material in a warehouse."
      >
        <form onSubmit={handleCreateItem} className="space-y-4">
          <div>
            <label htmlFor={itemWhId} className={LABEL_CLASS}>
              Warehouse *
            </label>
            <select
              id={itemWhId}
              required
              value={newItemWarehouseId}
              onChange={(e) => setNewItemWarehouseId(e.target.value)}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={itemNameId} className={LABEL_CLASS}>
                Item Name *
              </label>
              <input
                id={itemNameId}
                type="text"
                required
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="e.g. A4 Thermal Paper Roll"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={itemSkuId} className={LABEL_CLASS}>
                SKU (optional)
              </label>
              <input
                id={itemSkuId}
                type="text"
                value={newItemSku}
                onChange={(e) => setNewItemSku(e.target.value)}
                placeholder="Auto-generated if blank"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={itemUnitId} className={LABEL_CLASS}>
                Unit
              </label>
              <input
                id={itemUnitId}
                type="text"
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value)}
                placeholder="unit, box, kg"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={itemQtyId} className={LABEL_CLASS}>
                Opening Qty
              </label>
              <input
                id={itemQtyId}
                type="number"
                min="0"
                step="0.01"
                value={newItemQty}
                onChange={(e) => setNewItemQty(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={itemReorderId} className={LABEL_CLASS}>
                Reorder Level
              </label>
              <input
                id={itemReorderId}
                type="number"
                min="0"
                step="0.01"
                value={newItemReorder}
                onChange={(e) => setNewItemReorder(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={itemCostId} className={LABEL_CLASS}>
                Unit Cost (₦)
              </label>
              <input
                id={itemCostId}
                type="number"
                min="0"
                step="0.01"
                value={newItemCost}
                onChange={(e) => setNewItemCost(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={itemPriceId} className={LABEL_CLASS}>
                Selling Price (₦)
              </label>
              <input
                id={itemPriceId}
                type="number"
                min="0"
                step="0.01"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowItemModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={itemSaving} className={BTN_PRIMARY}>
              {itemSaving ? 'Saving...' : 'Create SKU'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showWarehouseModal}
        onClose={() => setShowWarehouseModal(false)}
        title="New Warehouse"
        subtitle="Add a storage branch or fulfilment depot."
      >
        <form onSubmit={handleCreateWarehouse} className="space-y-4">
          <div>
            <label htmlFor={whNameId} className={LABEL_CLASS}>
              Warehouse Name *
            </label>
            <input
              id={whNameId}
              type="text"
              required
              value={whName}
              onChange={(e) => setWhName(e.target.value)}
              placeholder="e.g. Ikeja Main Depot"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={whCodeId} className={LABEL_CLASS}>
                Code (optional)
              </label>
              <input
                id={whCodeId}
                type="text"
                value={whCode}
                onChange={(e) => setWhCode(e.target.value)}
                placeholder="e.g. IKJ-01"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={whLocationId} className={LABEL_CLASS}>
                Location
              </label>
              <input
                id={whLocationId}
                type="text"
                value={whLocation}
                onChange={(e) => setWhLocation(e.target.value)}
                placeholder="Lagos, Nigeria"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label htmlFor={whDefaultId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={whDefaultId}
              type="checkbox"
              checked={whDefault}
              onChange={(e) => setWhDefault(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Set as default warehouse
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowWarehouseModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={whSaving} className={BTN_PRIMARY}>
              {whSaving ? 'Creating...' : 'Create Warehouse'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
