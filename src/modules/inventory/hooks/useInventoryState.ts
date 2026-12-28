import { useEffect, useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { koboToNairaInput, nairaToKobo } from '@shared/utils/format';
import type {
  InventoryItem,
  InventoryOverviewResponse,
  InventoryTab,
  PoDraftLine,
  PurchaseOrder,
  Supplier,
  Warehouse,
} from '../types';

export function useInventoryState(initialTab: InventoryTab = 'stock') {
  const { business } = useAuth();
  const { pushToast } = useToast();

  const [activeTab, setActiveTab] = useState<InventoryTab>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  const [selectedPo, setSelectedPo] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [moduleDisabled, setModuleDisabled] = useState(false);
  const [enablingModule, setEnablingModule] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [overview, setOverview] = useState<InventoryOverviewResponse | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);

  // Filters
  const [itemSearch, setItemSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('');

  // Adjust Stock modal
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('1');
  const [adjustType, setAdjustType] = useState<
    'adjustment' | 'restock' | 'sale_deduction' | 'return_in' | 'damage'
  >('adjustment');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustAllowNegative, setAdjustAllowNegative] = useState(false);
  const [adjustSaving, setAdjustSaving] = useState(false);

  // Create Item modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [newItemWarehouseId, setNewItemWarehouseId] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemSku, setNewItemSku] = useState('');
  const [newItemUnit, setNewItemUnit] = useState('unit');
  const [newItemQty, setNewItemQty] = useState('0');
  const [newItemReorder, setNewItemReorder] = useState('5');
  const [newItemCost, setNewItemCost] = useState('0');
  const [newItemPrice, setNewItemPrice] = useState('0');
  const [itemSaving, setItemSaving] = useState(false);

  // Create Warehouse modal
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whDefault, setWhDefault] = useState(false);
  const [whSaving, setWhSaving] = useState(false);

  // Create Supplier modal
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supTin, setSupTin] = useState('');
  const [supTerms, setSupTerms] = useState('14');
  const [supAddress, setSupAddress] = useState('');
  const [supSaving, setSupSaving] = useState(false);

  // Create PO modal
  const [showPoModal, setShowPoModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poWarehouseId, setPoWarehouseId] = useState('');
  const [poExpectedDate, setPoExpectedDate] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poLines, setPoLines] = useState<PoDraftLine[]>([
    { key: 1, inventory_item_id: '', quantity_ordered: '10', unit_cost_naira: '0' },
  ]);
  const [poSaving, setPoSaving] = useState(false);

  // Receive PO modal
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [receiveRecordExpense, setReceiveRecordExpense] = useState(true);
  const [receivePaymentMethod, setReceivePaymentMethod] = useState<
    'bank_transfer' | 'cash' | 'card' | 'pos'
  >('bank_transfer');
  const [receiveNotes, setReceiveNotes] = useState('');
  const [receiveLandedCost, setReceiveLandedCost] = useState('');
  const [receiveLandedMethod, setReceiveLandedMethod] = useState<'value' | 'quantity' | 'weight'>('value');
  const [receiveSaving, setReceiveSaving] = useState(false);

  useEffect(() => {
    let active = true;

    const itemParams = new URLSearchParams();
    if (itemSearch.trim()) itemParams.set('search', itemSearch.trim());
    if (warehouseFilter) itemParams.set('warehouse_id', warehouseFilter);
    if (lowStockOnly) itemParams.set('low_stock', '1');

    const supplierParams = new URLSearchParams();
    if (supplierSearch.trim()) supplierParams.set('search', supplierSearch.trim());

    const poParams = new URLSearchParams();
    if (poStatusFilter) poParams.set('status', poStatusFilter);

    Promise.all([
      apiFetch<InventoryOverviewResponse>('/inventory/overview'),
      apiFetch<{ items: InventoryItem[] }>(`/inventory/items?${itemParams.toString()}`),
      apiFetch<{ warehouses: Warehouse[] }>('/inventory/warehouses'),
      apiFetch<{ suppliers: Supplier[] }>(`/inventory/suppliers?${supplierParams.toString()}`),
      apiFetch<{ purchase_orders: PurchaseOrder[] }>(
        `/inventory/purchase-orders?${poParams.toString()}`
      ),
    ])
      .then(([ov, it, wh, sup, po]) => {
        if (!active) return;
        setModuleDisabled(false);
        setOverview(ov);
        setItems(it.items);
        setWarehouses(wh.warehouses);
        setSuppliers(sup.suppliers);
        setPurchaseOrders(po.purchase_orders);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 403) {
          const msg = err.message.toLowerCase();
          if (msg.includes('disabled') || msg.includes('inventory')) {
            setModuleDisabled(true);
            return;
          }
        }
        pushToast({
          title: err instanceof Error ? err.message : 'Unable to load inventory data.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, itemSearch, warehouseFilter, lowStockOnly, supplierSearch, poStatusFilter, pushToast]);

  const refreshAll = () => setReloadTick((t) => t + 1);

  const handleEnableInventoryModule = async () => {
    setEnablingModule(true);
    try {
      const current = await apiFetch<{ enabled_modules: string[] }>('/modules');
      const nextModules = Array.from(new Set([...(current.enabled_modules ?? []), 'inventory']));
      await apiFetch('/modules', {
        method: 'PUT',
        body: JSON.stringify({ enabled_modules: nextModules }),
      });
      setModuleDisabled(false);
      setLoading(true);
      pushToast({
        title: 'Inventory & Procurement module enabled for your workspace.',
        severity: 'success',
      });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title:
          err instanceof Error
            ? err.message
            : 'Failed to enable Inventory module. Ask a workspace owner or visit Settings.',
        severity: 'error',
      });
    } finally {
      setEnablingModule(false);
    }
  };

  const openAdjustModal = (item: InventoryItem) => {
    setAdjustItem(item);
    setAdjustDelta('1');
    setAdjustType('adjustment');
    setAdjustReason('');
    setAdjustAllowNegative(false);
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const delta = parseFloat(adjustDelta);
    if (Number.isNaN(delta) || delta === 0) {
      pushToast({
        title: 'Quantity change must be a non-zero number (use negative values to deduct).',
        severity: 'error',
      });
      return;
    }

    setAdjustSaving(true);
    try {
      const res = await apiFetch<{ item: InventoryItem; low_stock_triggered: boolean }>(
        `/inventory/items/${adjustItem.id}/adjust`,
        {
          method: 'POST',
          body: JSON.stringify({
            quantity_delta: delta,
            movement_type: adjustType,
            reason: adjustReason.trim() || undefined,
            allow_negative: adjustAllowNegative,
          }),
        }
      );
      setAdjustItem(null);
      pushToast({
        title: res.low_stock_triggered
          ? `Stock updated for ${res.item.name}. Low-stock threshold alert triggered.`
          : `Stock updated for ${res.item.name} (${res.item.quantity_on_hand} ${res.item.unit}).`,
        severity: 'success',
      });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Stock adjustment failed.',
        severity: 'error',
      });
    } finally {
      setAdjustSaving(false);
    }
  };

  const openNewItemModal = () => {
    const defaultWh = warehouses.find((w) => w.is_default) ?? warehouses[0];
    setNewItemWarehouseId(defaultWh ? String(defaultWh.id) : '');
    setNewItemName('');
    setNewItemSku('');
    setNewItemUnit('unit');
    setNewItemQty('0');
    setNewItemReorder('5');
    setNewItemCost('0');
    setNewItemPrice('0');
    setShowItemModal(true);
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemWarehouseId || !newItemName.trim()) {
      pushToast({ title: 'Warehouse and item name are required.', severity: 'error' });
      return;
    }
    setItemSaving(true);
    try {
      await apiFetch('/inventory/items', {
        method: 'POST',
        body: JSON.stringify({
          warehouse_id: Number(newItemWarehouseId),
          name: newItemName.trim(),
          sku: newItemSku.trim() || undefined,
          unit: newItemUnit.trim() || 'unit',
          quantity_on_hand: Number(newItemQty || 0),
          reorder_level: Number(newItemReorder || 5),
          unit_cost_kobo: nairaToKobo(newItemCost || '0'),
          selling_price_kobo: nairaToKobo(newItemPrice || '0'),
        }),
      });
      setShowItemModal(false);
      pushToast({ title: `Added SKU "${newItemName.trim()}" to inventory.`, severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create inventory item.',
        severity: 'error',
      });
    } finally {
      setItemSaving(false);
    }
  };

  const handleCreateWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName.trim()) {
      pushToast({ title: 'Warehouse name is required.', severity: 'error' });
      return;
    }
    setWhSaving(true);
    try {
      await apiFetch('/inventory/warehouses', {
        method: 'POST',
        body: JSON.stringify({
          name: whName.trim(),
          code: whCode.trim() || undefined,
          location: whLocation.trim() || undefined,
          is_default: whDefault,
        }),
      });
      setShowWarehouseModal(false);
      setWhName('');
      setWhCode('');
      setWhLocation('');
      setWhDefault(false);
      pushToast({ title: 'Warehouse created.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create warehouse.',
        severity: 'error',
      });
    } finally {
      setWhSaving(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) {
      pushToast({ title: 'Supplier name is required.', severity: 'error' });
      return;
    }
    setSupSaving(true);
    try {
      await apiFetch('/inventory/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          name: supName.trim(),
          contact_name: supContact.trim() || undefined,
          email: supEmail.trim() || undefined,
          phone: supPhone.trim() || undefined,
          tin: supTin.trim() || undefined,
          payment_terms_days: Number(supTerms || 14),
          address: supAddress.trim() || undefined,
        }),
      });
      setShowSupplierModal(false);
      setSupName('');
      setSupContact('');
      setSupEmail('');
      setSupPhone('');
      setSupTin('');
      setSupTerms('14');
      setSupAddress('');
      pushToast({ title: 'Supplier added to directory.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create supplier.',
        severity: 'error',
      });
    } finally {
      setSupSaving(false);
    }
  };

  const openNewPoModal = () => {
    const defaultWh = warehouses.find((w) => w.is_default) ?? warehouses[0];
    const defaultSup = suppliers[0];
    const defaultItem = items[0];
    setPoSupplierId(defaultSup ? String(defaultSup.id) : '');
    setPoWarehouseId(defaultWh ? String(defaultWh.id) : '');
    setPoExpectedDate('');
    setPoNotes('');
    setPoLines([
      {
        key: 1,
        inventory_item_id: defaultItem ? String(defaultItem.id) : '',
        quantity_ordered: '10',
        unit_cost_naira: defaultItem ? koboToNairaInput(defaultItem.unit_cost_kobo) : '0',
      },
    ]);
    setShowPoModal(true);
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poSupplierId || !poWarehouseId) {
      pushToast({
        title: 'Please select both a supplier and a destination warehouse.',
        severity: 'error',
      });
      return;
    }
    const validLines = poLines.filter(
      (line) => line.inventory_item_id && parseFloat(line.quantity_ordered) > 0
    );
    if (validLines.length === 0) {
      pushToast({
        title: 'Add at least one valid inventory item line to the purchase order.',
        severity: 'error',
      });
      return;
    }

    setPoSaving(true);
    try {
      await apiFetch('/inventory/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: Number(poSupplierId),
          warehouse_id: Number(poWarehouseId),
          expected_date: poExpectedDate || undefined,
          status: 'ordered',
          notes: poNotes.trim() || undefined,
          items: validLines.map((line) => ({
            inventory_item_id: Number(line.inventory_item_id),
            quantity_ordered: Number(line.quantity_ordered),
            unit_cost_kobo: nairaToKobo(line.unit_cost_naira || '0'),
          })),
        }),
      });
      setShowPoModal(false);
      pushToast({ title: 'Purchase order created.', severity: 'success' });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to create purchase order.',
        severity: 'error',
      });
    } finally {
      setPoSaving(false);
    }
  };

  const handleReceivePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    setReceiveSaving(true);
    try {
      const res = await apiFetch<{ purchase_order: PurchaseOrder; expense: unknown }>(
        `/inventory/purchase-orders/${receivePo.id}/receive`,
        {
          method: 'POST',
          body: JSON.stringify({
            record_expense: receiveRecordExpense,
            payment_method: receivePaymentMethod,
            landed_cost_kobo: receiveLandedCost.trim() ? nairaToKobo(receiveLandedCost) : 0,
            landed_cost_method: receiveLandedMethod,
            notes: receiveNotes.trim() || undefined,
          }),
        }
      );
      setReceivePo(null);
      setReceiveNotes('');
      setReceiveLandedCost('');
      pushToast({
        title: res.expense
          ? `Received ${res.purchase_order.po_number}, incremented warehouse stock, and recorded procurement expense.`
          : `Received ${res.purchase_order.po_number} and updated warehouse stock.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to receive purchase order.',
        severity: 'error',
      });
    } finally {
      setReceiveSaving(false);
    }
  };

  const handleConvertPoToBill = async (po: PurchaseOrder) => {
    try {
      const res = await apiFetch<{ expense: { expense_number: string } }>(
        `/finance/bills/from-po/${po.id}`,
        { method: 'POST' }
      );
      pushToast({
        title: `Converted ${po.po_number} to Vendor Bill ${res.expense.expense_number}.`,
        severity: 'success',
      });
      refreshAll();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to convert purchase order to bill.',
        severity: 'error',
      });
    }
  };

  return {
    business,
    pushToast,
    activeTab,
    setActiveTab,
    selectedPo,
    setSelectedPo,
    loading,
    moduleDisabled,
    enablingModule,
    overview,
    items,
    warehouses,
    suppliers,
    purchaseOrders,
    itemSearch,
    setItemSearch,
    warehouseFilter,
    setWarehouseFilter,
    lowStockOnly,
    setLowStockOnly,
    supplierSearch,
    setSupplierSearch,
    poStatusFilter,
    setPoStatusFilter,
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
    refreshAll,
    handleEnableInventoryModule,
    openAdjustModal,
    handleAdjustStock,
    openNewItemModal,
    handleCreateItem,
    handleCreateWarehouse,
    handleCreateSupplier,
    openNewPoModal,
    handleCreatePo,
    handleReceivePo,
    handleConvertPoToBill,
  };
}

export type InventoryState = ReturnType<typeof useInventoryState>;
