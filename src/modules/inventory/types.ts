import type { WmsExtraTab } from './components/EnterpriseWmsPanels';

export type InventoryTab = 'stock' | 'warehouses' | 'suppliers' | 'purchase_orders' | WmsExtraTab;

export interface Warehouse {
  id: number;
  name: string;
  code: string;
  location: string | null;
  manager_id: number | null;
  is_default: boolean;
  is_active: boolean;
  items_count?: number;
}

export interface Supplier {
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

export interface InventoryItem {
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

export interface StockMovement {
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

export interface PurchaseOrderItem {
  id: number;
  inventory_item_id: number;
  description: string | null;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost_kobo: number;
  line_total_kobo: number;
  inventory_item?: { id: number; sku: string; name: string; unit: string } | null;
}

export interface PurchaseOrder {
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

export interface InventoryOverviewResponse {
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

export interface PoDraftLine {
  key: number;
  inventory_item_id: string;
  quantity_ordered: string;
  unit_cost_naira: string;
}

export const PO_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  ordered: 'bg-sky-50 text-sky-700 border-sky-200',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  approved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  received: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};
