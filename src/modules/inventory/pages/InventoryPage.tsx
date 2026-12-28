import {
  AlertTriangle,
  Boxes,
  Building2,
  ClipboardList,
  PackageCheck,
  Plus,
  Truck,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
} from '@shared/components/uiStyles';
import { EnterpriseWmsPanels } from '../components/EnterpriseWmsPanels';
import { InventoryEntityModals } from '../components/InventoryEntityModals';
import {
  InventoryDisabledBanner,
  InventoryLoadingSkeleton,
} from '../components/InventoryPageStates';
import { InventoryPoModals } from '../components/InventoryPoModals';
import { InventoryProcurementModals } from '../components/InventoryProcurementModals';
import { PurchaseOrdersTab } from '../components/PurchaseOrdersTab';
import { StockTab } from '../components/StockTab';
import {
  SuppliersTab,
  WarehousesTab,
} from '../components/WarehousesAndSuppliersTabs';
import type { InventoryTab } from '../types';
import { useInventoryState } from '../hooks/useInventoryState';
import { formatNaira } from '@shared/utils/format';

export function InventoryPage({
  initialTab = 'stock',
  standalonePurchaseOrders = false,
}: {
  initialTab?: InventoryTab;
  standalonePurchaseOrders?: boolean;
}) {
  const state = useInventoryState(initialTab);
  const {
    business,
    pushToast,
    activeTab,
    setActiveTab,
    loading,
    moduleDisabled,
    enablingModule,
    overview,
    items,
    warehouses,
    suppliers,
    purchaseOrders,
    refreshAll,
    handleEnableInventoryModule,
    openNewItemModal,
    openNewPoModal,
    setShowWarehouseModal,
    setShowSupplierModal,
  } = state;

  if (loading) {
    return <InventoryLoadingSkeleton standalonePurchaseOrders={standalonePurchaseOrders} />;
  }

  if (moduleDisabled) {
    return (
      <InventoryDisabledBanner
        businessUuid={business?.uuid}
        enablingModule={enablingModule}
        onEnable={handleEnableInventoryModule}
      />
    );
  }

  const summary = overview?.summary;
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
                onClick={() => setShowSupplierModal(true)}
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
                onClick={() => setShowWarehouseModal(true)}
                className={BTN_SECONDARY}
              >
                <WarehouseIcon className="h-4 w-4 text-[#667085]" /> New Warehouse
              </button>
              <button
                type="button"
                onClick={() => setShowSupplierModal(true)}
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

      {activeTab === 'stock' && <StockTab state={state} />}
      {activeTab === 'warehouses' && <WarehousesTab state={state} />}
      {activeTab === 'suppliers' && <SuppliersTab state={state} />}
      {activeTab === 'purchase_orders' && <PurchaseOrdersTab state={state} />}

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

      <InventoryEntityModals state={state} />
      <InventoryProcurementModals state={state} />
      <InventoryPoModals state={state} />
    </div>
  );
}
