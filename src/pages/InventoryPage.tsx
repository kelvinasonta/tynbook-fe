import {
  AlertTriangle,
  ArrowDownUp,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardList,
  Eye,
  PackageCheck,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Truck,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_DARK,
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { EnterpriseWmsPanels, type WmsExtraTab } from '../components/inventory/EnterpriseWmsPanels';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError } from '../lib/api';
import { formatDate, formatDateTime, formatNaira, koboToNairaInput, nairaToKobo } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';

type InventoryTab = 'stock' | 'warehouses' | 'suppliers' | 'purchase_orders' | WmsExtraTab;

interface Warehouse {
  id: number;
  name: string;
  code: string;
  location: string | null;
  manager_id: number | null;
  is_default: boolean;
  is_active: boolean;
  items_count?: number;
}

interface Supplier {
  id: number;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  tin: string | null;
  payment_terms_days: number;
  notes: string | null;
}

interface InventoryItem {
  id: number;
  warehouse_id: number;
  sku: string;
  name: string;
  unit: string;
  quantity_on_hand: number;
  reorder_level: number;
  unit_cost_kobo: number;
  selling_price_kobo: number;
  is_active: boolean;
  warehouse?: { id: number; name: string; code: string } | null;
}

interface StockMovement {
  id: number;
  inventory_item_id: number;
  movement_type: string;
  quantity_delta: number;
  balance_after: number;
  unit_cost_kobo: number;
  reason: string | null;
  created_at: string;
  item?: { id: number; sku: string; name: string; unit: string } | null;
}

interface PurchaseOrderItem {
  id: number;
  inventory_item_id: number;
  description: string | null;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost_kobo: number;
  line_total_kobo: number;
  inventory_item?: { id: number; sku: string; name: string; unit: string } | null;
}

interface PurchaseOrder {
  id: number;
  po_number: string;
  supplier_id: number;
  warehouse_id: number;
  order_date: string | null;
  expected_date: string | null;
  status: string;
  total_kobo: number;
  received_at: string | null;
  expense_id?: number | null;
  notes: string | null;
  supplier?: { id: number; name: string; contact_name?: string | null } | null;
  warehouse?: { id: number; name: string; code: string } | null;
  items?: PurchaseOrderItem[];
}

interface InventoryOverviewResponse {
  summary: {
    total_skus: number;
    all_skus_count: number;
    total_stock_units: number;
    total_cost_valuation_kobo: number;
    total_retail_valuation_kobo: number;
    low_stock_count: number;
    warehouses_count: number;
    suppliers_count: number;
    open_purchase_orders_count: number;
  };
  low_stock_items: InventoryItem[];
  recent_movements: StockMovement[];
}

interface PoDraftLine {
  key: number;
  inventory_item_id: string;
  quantity_ordered: string;
  unit_cost_naira: string;
}

const PO_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  ordered: 'bg-sky-50 text-sky-700 border-sky-200',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  approved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  received: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function InventoryPage({
  initialTab = 'stock',
  standalonePurchaseOrders = false,
}: {
  initialTab?: InventoryTab;
  standalonePurchaseOrders?: boolean;
} = {}) {
  const { business } = useAuth();
  const [activeTab, setActiveTab] = useState<InventoryTab>(
    standalonePurchaseOrders ? 'purchase_orders' : initialTab
  );
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(standalonePurchaseOrders ? 'purchase_orders' : initialTab);
  }
  const { pushToast } = useToast();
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

  // Adjust Stock Modal
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('1');
  const [adjustType, setAdjustType] = useState<
    'adjustment' | 'restock' | 'sale' | 'damage' | 'return' | 'transfer'
  >('adjustment');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustAllowNegative, setAdjustAllowNegative] = useState(false);
  const [adjustSaving, setAdjustSaving] = useState(false);

  // New Item Modal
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

  // New Warehouse Modal
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whDefault, setWhDefault] = useState(false);
  const [whSaving, setWhSaving] = useState(false);

  // New Supplier Modal
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supTin, setSupTin] = useState('');
  const [supTerms, setSupTerms] = useState('14');
  const [supAddress, setSupAddress] = useState('');
  const [supSaving, setSupSaving] = useState(false);

  // New PO Modal
  const [showPoModal, setShowPoModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poWarehouseId, setPoWarehouseId] = useState('');
  const [poExpectedDate, setPoExpectedDate] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poLines, setPoLines] = useState<PoDraftLine[]>([
    { key: 1, inventory_item_id: '', quantity_ordered: '1', unit_cost_naira: '0' },
  ]);
  const [poSaving, setPoSaving] = useState(false);

  // Receive PO Modal
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [receiveRecordExpense, setReceiveRecordExpense] = useState(true);
  const [receivePaymentMethod, setReceivePaymentMethod] = useState<
    'bank_transfer' | 'cash' | 'card' | 'cheque' | 'other'
  >('bank_transfer');
  const [receiveNotes, setReceiveNotes] = useState('');
  const [receiveLandedCost, setReceiveLandedCost] = useState('');
  const [receiveLandedMethod, setReceiveLandedMethod] = useState<'value' | 'quantity' | 'weight'>('value');
  const [receiveSaving, setReceiveSaving] = useState(false);

  // Unique IDs for accessible form labels
  const itemSearchId = useId();
  const warehouseFilterId = useId();
  const supplierSearchId = useId();
  const poStatusFilterId = useId();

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

  const recExpenseId = useId();
  const recMethodId = useId();
  const recNotesId = useId();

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

  const refreshAll = () => {
    setReloadTick((t) => t + 1);
  };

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
      const res = await apiFetch<{
        item: InventoryItem;
        low_stock_triggered: boolean;
      }>(`/inventory/items/${adjustItem.id}/adjust`, {
        method: 'POST',
        body: JSON.stringify({
          quantity_delta: delta,
          movement_type: adjustType,
          reason: adjustReason.trim() || undefined,
          allow_negative: adjustAllowNegative,
        }),
      });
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

  if (loading) {
    const kpiCount = standalonePurchaseOrders ? 3 : 4;
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading inventory workspace">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-56 rounded-lg bg-[#EAECF0]" />
            <div className="h-4 w-80 max-w-full rounded bg-[#F2F4F7]" />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="h-9 w-28 rounded-lg bg-[#EAECF0]" />
            <div className="h-9 w-32 rounded-lg bg-[#EAECF0]" />
          </div>
        </div>

        <div className={`grid gap-4 ${standalonePurchaseOrders ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
          {Array.from({ length: kpiCount }).map((_, idx) => (
            <div key={idx} className={`${CARD_CLASS} p-5 space-y-3`}>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-28 rounded bg-[#EAECF0]" />
                <div className="h-4 w-4 rounded bg-[#F2F4F7]" />
              </div>
              <div className="h-7 w-24 rounded-md bg-[#EAECF0]" />
              <div className="h-3 w-36 rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>

        {!standalonePurchaseOrders && (
          <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-8 w-28 rounded-lg bg-[#F2F4F7]" />
            ))}
          </div>
        )}

        <div className={`${CARD_CLASS} p-4`}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="h-10 rounded-lg bg-[#F2F4F7]" />
            <div className="h-10 rounded-lg bg-[#F2F4F7]" />
            <div className="h-10 rounded-lg bg-[#F2F4F7]" />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
          <div className="border-b border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
            <div className="h-3.5 w-48 rounded bg-[#EAECF0]" />
          </div>
          <div className="divide-y divide-[#EAECF0]">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
                <div className="space-y-1.5">
                  <div className="h-4 w-44 rounded bg-[#EAECF0]" />
                  <div className="h-3 w-24 rounded bg-[#F2F4F7]" />
                </div>
                <div className="hidden h-4 w-28 rounded bg-[#F2F4F7] sm:block" />
                <div className="h-4 w-20 rounded bg-[#EAECF0]" />
                <div className="h-6 w-20 rounded-full bg-[#F2F4F7]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleDisabled) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Inventory & Procurement"
          subtitle="Manage warehouses, stock levels, suppliers, and purchase order receipts."
        />

        <div className={`${CARD_CLASS} mx-auto max-w-2xl p-8`}>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F9FAFB] text-[#101828] border border-[#EAECF0]">
              <Boxes className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <ShieldAlert className="h-3.5 w-3.5" /> Module Disabled
              </div>
              <h2 className="text-lg font-bold text-[#101828]">
                Inventory &amp; Procurement is turned off for this organization
              </h2>
              <p className="text-sm text-[#667085]">
                Enable the optional Inventory &amp; Procurement module to track multi-warehouse SKU
                quantities, low-stock reorder alerts, supplier directories, and purchase order
                receipts linked directly to your expenses ledger.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={enablingModule}
                  onClick={handleEnableInventoryModule}
                  className={BTN_PRIMARY}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {enablingModule ? 'Enabling Module...' : 'Enable Inventory & Procurement Module'}
                </button>
                <Link to={orgPath(business?.uuid, '/settings')} className={BTN_SECONDARY}>
                  <Settings className="h-4 w-4 text-[#667085]" /> Configure in Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const summary = overview?.summary;
  const lowStockItems = overview?.low_stock_items ?? [];
  const recentMovements = overview?.recent_movements ?? [];
  const totalPoValueKobo = purchaseOrders.reduce((sum, po) => sum + (po.total_kobo || 0), 0);
  const unbilledPoCount = purchaseOrders.filter(
    (po) => !po.expense_id && po.total_kobo > 0 && po.status !== 'cancelled'
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={standalonePurchaseOrders ? 'Purchase Orders' : 'Inventory & Procurement'}
        subtitle={
          standalonePurchaseOrders
            ? 'Create supplier purchase orders, receive stock into warehouses, and convert to vendor bills.'
            : 'Track warehouse stock balances, low-stock reorder alerts, suppliers, and purchase orders.'
        }
        actions={
          standalonePurchaseOrders ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowSupplierModal(true);
                }}
                className={BTN_SECONDARY}
              >
                <Building2 className="h-4 w-4 text-[#667085]" /> New Supplier
              </button>
              <button type="button" onClick={openNewPoModal} className={BTN_PRIMARY}>
                <ClipboardList className="h-4 w-4" /> New Purchase Order
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowWarehouseModal(true);
                }}
                className={BTN_SECONDARY}
              >
                <WarehouseIcon className="h-4 w-4 text-[#667085]" /> New Warehouse
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSupplierModal(true);
                }}
                className={BTN_SECONDARY}
              >
                <Building2 className="h-4 w-4 text-[#667085]" /> New Supplier
              </button>
              <button type="button" onClick={openNewPoModal} className={BTN_MINT}>
                <ClipboardList className="h-4 w-4" /> New Purchase Order
              </button>
              <button type="button" onClick={openNewItemModal} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" /> Add SKU
              </button>
            </>
          )
        }
      />

      {/* KPI Summary Row */}
      {standalonePurchaseOrders ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
              <span>Open Purchase Orders</span>
              <Truck className="h-4 w-4 text-[#667085]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
              {summary?.open_purchase_orders_count ?? 0}
            </div>
            <div className="mt-1 text-xs text-[#667085] tabular-nums">
              {summary?.suppliers_count ?? 0} active supplier(s)
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
              <span>Total PO Value</span>
              <PackageCheck className="h-4 w-4 text-[#667085]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
              {formatNaira(totalPoValueKobo)}
            </div>
            <div className="mt-1 text-xs text-[#667085] tabular-nums">
              Across {purchaseOrders.length} purchase order(s)
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-amber-700">
              <span>Unbilled POs</span>
              <ClipboardList className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
              {unbilledPoCount}
            </div>
            <div className="mt-1 text-xs text-[#667085]">
              Ready to convert into vendor bills
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
              <span>Active SKUs &amp; Units</span>
              <Boxes className="h-4 w-4 text-[#667085]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
              {summary?.total_skus ?? 0}
            </div>
            <div className="mt-1 text-xs text-[#667085] tabular-nums">
              {summary?.total_stock_units ?? 0} total units across {summary?.warehouses_count ?? 0}{' '}
              warehouse(s)
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
              <span>Cost Valuation</span>
              <PackageCheck className="h-4 w-4 text-[#667085]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
              {formatNaira(summary?.total_cost_valuation_kobo ?? 0)}
            </div>
            <div className="mt-1 text-xs text-[#667085] tabular-nums">
              Retail value: {formatNaira(summary?.total_retail_valuation_kobo ?? 0)}
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-amber-700">
              <span>Low-Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
              {summary?.low_stock_count ?? 0}
            </div>
            <div className="mt-1 text-xs text-[#667085]">
              SKUs at or below reorder threshold
            </div>
          </div>

          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
              <span>Open Purchase Orders</span>
              <Truck className="h-4 w-4 text-[#667085]" />
            </div>
            <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
              {summary?.open_purchase_orders_count ?? 0}
            </div>
            <div className="mt-1 text-xs text-[#667085] tabular-nums">
              {summary?.suppliers_count ?? 0} active supplier(s)
            </div>
          </div>
        </div>
      )}

      {/* Tab Bar */}
      {!standalonePurchaseOrders && (
        <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
          {(
            [
              { id: 'stock', label: 'Stock & Low-Stock Alerts' },
              { id: 'warehouses', label: `Warehouses (${warehouses.length})` },
              { id: 'suppliers', label: `Suppliers (${suppliers.length})` },
              { id: 'purchase_orders', label: `Purchase Orders (${purchaseOrders.length})` },
              { id: 'transfers', label: 'Transfers' },
              { id: 'counts', label: 'Cycle Counts' },
              { id: 'lots', label: 'Lots & Serials' },
              { id: 'fulfillment', label: 'Fulfillment & RMA' },
              { id: 'analytics', label: 'Replenishment & Analytics' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold tabular-nums transition ${
                activeTab === tab.id
                  ? 'bg-[#0B5D38] text-white'
                  : 'bg-[#F9FAFB] text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Tab 1: Stock & Low-Stock Alerts */}
      {activeTab === 'stock' && (
        <div className="space-y-6">
          {lowStockItems.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 tabular-nums">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>
                    {lowStockItems.length} item(s) at or below reorder threshold
                  </span>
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
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-3">SKU &amp; Item</th>
                    <th className="px-4 py-3">Warehouse</th>
                    <th className="px-4 py-3 text-right">On Hand</th>
                    <th className="px-4 py-3 text-right">Reorder At</th>
                    <th className="px-4 py-3 text-right">Unit Cost</th>
                    <th className="px-4 py-3 text-right">Selling Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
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
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-right">Delta</th>
                    <th className="px-4 py-2.5 text-right">Balance</th>
                    <th className="px-4 py-2.5">Reason</th>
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
      )}

      {/* Tab 2: Warehouses */}
      {activeTab === 'warehouses' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {warehouses.length === 0 ? (
            <div className={`${CARD_CLASS} col-span-full p-2`}>
              <EmptyState
                icon={WarehouseIcon}
                title="No warehouses configured yet"
                description="Create your first storage branch or fulfillment depot to begin tracking multi-location stock."
                action={
                  <button
                    type="button"
                    onClick={() => setShowWarehouseModal(true)}
                    className={BTN_PRIMARY}
                  >
                    <Plus className="h-4 w-4" /> New Warehouse
                  </button>
                }
              />
            </div>
          ) : (
            warehouses.map((wh) => (
              <div key={wh.id} className={`${CARD_CLASS} p-5`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#101828]">{wh.name}</h3>
                      {wh.is_default && (
                        <span className="rounded-full bg-[#F4FBF7] px-2 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-[#667085]">{wh.code}</div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      wh.is_active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
                    }`}
                  >
                    {wh.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-3 text-xs text-[#667085]">
                  {wh.location || 'No street location recorded'}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#EAECF0] pt-3 text-xs">
                  <span className="text-[#667085]">Assigned SKUs</span>
                  <span className="font-bold text-[#101828] tabular-nums">
                    {wh.items_count ?? 0}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Suppliers */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          <div className={`${CARD_CLASS} p-4`}>
            <label htmlFor={supplierSearchId} className={LABEL_CLASS}>
              Search Suppliers
            </label>
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={supplierSearchId}
                type="text"
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                placeholder="Search vendor name, contact, email, or phone..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
            <div tabIndex={0} role="region" aria-label="Suppliers directory" className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Contact Person</th>
                    <th className="px-4 py-3">Email &amp; Phone</th>
                    <th className="px-4 py-3">TIN</th>
                    <th className="px-4 py-3 text-right">Payment Terms</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {suppliers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-0">
                        <EmptyState
                          icon={Building2}
                          title={supplierSearch ? 'No matching suppliers found' : 'No suppliers in your directory'}
                          description={
                            supplierSearch
                              ? 'No vendors matched your search query. Try a different name, email, or phone number.'
                              : 'Add your procurement vendors to issue purchase orders and track payment terms.'
                          }
                          action={
                            <button
                              type="button"
                              onClick={() => setShowSupplierModal(true)}
                              className={BTN_PRIMARY}
                            >
                              <Plus className="h-4 w-4" /> New Supplier
                            </button>
                          }
                          secondaryAction={
                            supplierSearch ? (
                              <button
                                type="button"
                                onClick={() => setSupplierSearch('')}
                                className={BTN_SECONDARY}
                              >
                                Clear Search
                              </button>
                            ) : undefined
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    suppliers.map((sup) => (
                      <tr key={sup.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#101828]">{sup.name}</div>
                          {sup.address && (
                            <div className="text-xs text-[#667085]">{sup.address}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#4B5563]">{sup.contact_name || '—'}</td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">
                          <div>{sup.email || '—'}</div>
                          <div className="text-[#667085]">{sup.phone || ''}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                          {sup.tin || '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-[#101828] tabular-nums">
                          Net {sup.payment_terms_days} days
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Purchase Orders */}
      {activeTab === 'purchase_orders' && (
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
                            onClick={() => {
                              setReceivePo(po);
                            }}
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
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-3">PO Number</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Warehouse</th>
                    <th className="px-4 py-3">Order Date</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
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
                                  onClick={() => {
                                    setReceivePo(po);
                                  }}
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
      )}

      {(activeTab === 'transfers' ||
        activeTab === 'counts' ||
        activeTab === 'lots' ||
        activeTab === 'fulfillment' ||
        activeTab === 'analytics') && (
        <EnterpriseWmsPanels
          activeTab={activeTab}
          warehouses={warehouses}
          items={items}
          onChanged={refreshAll}
          onSuccess={(msg) => pushToast({ title: msg, severity: 'success' })}
          onError={(msg) => pushToast({ title: msg, severity: 'error' })}
        />
      )}

      {/* Adjust Stock Modal */}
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
                  setAdjustType(
                    e.target.value as
                      | 'adjustment'
                      | 'restock'
                      | 'sale'
                      | 'damage'
                      | 'return'
                      | 'transfer'
                  )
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

      {/* Add SKU Modal */}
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

      {/* New Warehouse Modal */}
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

      {/* New Supplier Modal */}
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

      {/* New Purchase Order Modal */}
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

      {/* Receive PO Modal */}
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
                  setReceivePaymentMethod(
                    e.target.value as 'bank_transfer' | 'cash' | 'card' | 'cheque' | 'other'
                  )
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

      {/* Purchase Order Details Modal */}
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
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit Cost</th>
                    <th className="px-3 py-2 text-right">Line Total</th>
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
    </div>
  );
}
