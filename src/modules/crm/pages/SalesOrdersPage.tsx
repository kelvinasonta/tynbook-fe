import {
  AlertTriangle,
  ArrowRightCircle,
  CheckCircle2,
  Eye,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { Pagination } from '@shared/components/Pagination';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira, getCustomerDisplayName, nairaToKobo } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { CreditCheckResult, Customer, Invoice, PaginationMeta } from '@shared/types';

interface InventoryItemOption {
  id: number;
  sku: string | null;
  name: string;
  unit: string | null;
  quantity_on_hand: number;
  selling_price_kobo: number;
  is_active: boolean;
}

interface SalesOrderItemRecord {
  id: number;
  catalog_item_id: number | null;
  inventory_item_id: number | null;
  description: string;
  quantity: number;
  unit_price_kobo: number;
  line_total_kobo: number;
}

interface SalesOrderRecord {
  id: number;
  order_number: string;
  customer_id: number;
  quote_id: number | null;
  invoice_id: number | null;
  invoice_uuid?: string | null;
  invoice?: { id: number; uuid: string; invoice_number?: string } | null;
  order_date: string;
  expected_delivery_date: string | null;
  status: 'draft' | 'confirmed' | 'processing' | 'fulfilled' | 'cancelled' | string;
  subtotal_kobo: number;
  discount_kobo: number;
  vat_rate: number;
  vat_kobo: number;
  total_kobo: number;
  stock_deducted: boolean;
  notes: string | null;
  items?: SalesOrderItemRecord[];
  customer?: Pick<Customer, 'id' | 'uuid' | 'name' | 'company_name' | 'email' | 'phone'> | null;
}

interface LowStockAlertItem {
  id: number;
  sku: string;
  name: string;
  quantity_on_hand: number;
  reorder_level: number;
}

interface OrderDraftLine {
  key: string;
  inventory_item_id: string;
  description: string;
  quantity: string;
  unit_price_naira: string;
}

const ORDER_STATUS_TABS = ['all', 'draft', 'confirmed', 'fulfilled', 'cancelled'] as const;

const ORDER_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]',
  confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  fulfilled: 'bg-[#F4FBF7] text-[#067647] border-[#CDEFD2]',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyDraftLine(index: number): OrderDraftLine {
  return {
    key: `line-${index}`,
    inventory_item_id: '',
    description: '',
    quantity: '1',
    unit_price_naira: '',
  };
}

export function SalesOrdersPage() {
  const { business, hasPermission } = useAuth();
  const canCreate = hasPermission('orders.create');
  const canApprove = hasPermission('orders.approve');
  const canEdit = hasPermission('orders.edit');
  const canCreateInvoice = hasPermission('invoices.create');
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<SalesOrderRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItemOption[]>([]);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SalesOrderRecord | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlertItem[]>([]);

  // Detail modal
  const [detailOrder, setDetailOrder] = useState<SalesOrderRecord | null>(null);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [orderDate, setOrderDate] = useState(() => todayDateString());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [discountNaira, setDiscountNaira] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<OrderDraftLine[]>(() => [emptyDraftLine(1)]);
  const [lineCounter, setLineCounter] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [creditModal, setCreditModal] = useState<{
    order: SalesOrderRecord;
    message: string;
    credit_check: CreditCheckResult;
    can_override: boolean;
    requires_owner_approval: boolean;
  } | null>(null);
  const [creditReason, setCreditReason] = useState('');

  const searchId = useId();
  const formBaseId = useId();
  const customerFieldId = useId();
  const orderDateFieldId = useId();
  const deliveryDateFieldId = useId();
  const discountFieldId = useId();
  const notesFieldId = useId();
  const creditReasonId = useId();

  // Fetch customers & optional inventory items once
  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ customers: Customer[] }>('/customers?per_page=100').catch(() => ({
        customers: [] as Customer[],
      })),
      apiFetch<{ items: InventoryItemOption[] }>('/inventory/items?per_page=100').catch(() => ({
        items: [] as InventoryItemOption[],
      })),
    ]).then(([custRes, invRes]) => {
      if (!active) return;
      setCustomers(custRes.customers);
      setInventoryItems(invRes.items.filter((item) => item.is_active !== false));
    });

    return () => {
      active = false;
    };
  }, []);

  // Fetch sales orders
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', '10');
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search) params.set('search', search);

      apiFetch<{ sales_orders: SalesOrderRecord[]; meta?: PaginationMeta }>(
        `/sales-orders?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setOrders(res.sales_orders);
          setMeta(res.meta ?? null);
        })
        .catch((err) => {
          if (!active) return;
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load sales orders.',
            severity: 'error',
          });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, statusFilter, search, reloadTick, pushToast]);

  const refreshOrders = () => setReloadTick((t) => t + 1);

  const updateLine = (key: string, patch: Partial<OrderDraftLine>) => {
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  };

  const handleSelectInventoryItem = (key: string, invIdStr: string) => {
    const found = inventoryItems.find((item) => String(item.id) === invIdStr);
    if (!found) {
      updateLine(key, { inventory_item_id: invIdStr });
      return;
    }
    updateLine(key, {
      inventory_item_id: invIdStr,
      description: found.sku ? `${found.name} (${found.sku})` : found.name,
      unit_price_naira: (found.selling_price_kobo / 100).toFixed(2),
    });
  };

  const addDraftLine = () => {
    setLines((prev) => [...prev, emptyDraftLine(lineCounter)]);
    setLineCounter((n) => n + 1);
  };

  const removeDraftLine = (key: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
  };

  const draftSubtotalKobo = lines.reduce((sum, l) => {
    const qty = parseFloat(l.quantity) || 0;
    const priceKobo = nairaToKobo(l.unit_price_naira);
    return sum + Math.round(qty * priceKobo);
  }, 0);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!customerId) {
      setModalError('Select a customer for this sales order.');
      return;
    }

    const validLines = lines.filter((l) => l.description.trim() !== '');
    if (validLines.length === 0) {
      setModalError('Add at least one line item with a description.');
      return;
    }

    for (const l of validLines) {
      const qty = parseFloat(l.quantity);
      if (Number.isNaN(qty) || qty <= 0) {
        setModalError('Each line item quantity must be greater than zero.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ sales_order: SalesOrderRecord }>('/sales-orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: customerId || null,
          order_date: orderDate || undefined,
          expected_delivery_date: expectedDeliveryDate || null,
          discount_kobo: discountNaira ? nairaToKobo(discountNaira) : 0,
          notes: notes.trim() || null,
          items: validLines.map((l) => ({
            inventory_item_id: l.inventory_item_id ? Number(l.inventory_item_id) : null,
            description: l.description.trim(),
            quantity: parseFloat(l.quantity),
            unit_price_kobo: nairaToKobo(l.unit_price_naira),
          })),
        }),
      });

      setShowCreateModal(false);
      setCustomerId('');
      setOrderDate(todayDateString());
      setExpectedDeliveryDate('');
      setDiscountNaira('');
      setNotes('');
      setLines([emptyDraftLine(lineCounter)]);
      setLineCounter((n) => n + 1);
      pushToast({ title: `Sales order ${res.sales_order.order_number} created.`, severity: 'success' });
      refreshOrders();
    } catch (err) {
      setModalError(err instanceof ApiError ? err.message : 'Unable to create sales order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (order: SalesOrderRecord) => {
    setBusyId(order.id);
    setLowStockAlerts([]);
    try {
      const res = await apiFetch<{ sales_order: SalesOrderRecord }>(
        `/sales-orders/${order.id}/confirm`,
        { method: 'POST' }
      );
      pushToast({ title: `Confirmed order ${res.sales_order.order_number}.`, severity: 'success' });
      refreshOrders();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to confirm sales order.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setBusyId(cancelTarget.id);
    try {
      const res = await apiFetch<{ sales_order: SalesOrderRecord }>(
        `/sales-orders/${cancelTarget.id}/cancel`,
        { method: 'POST' }
      );
      pushToast({
        title: `Cancelled sales order ${res.sales_order.order_number}.`,
        severity: 'success',
      });
      setCancelTarget(null);
      refreshOrders();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to cancel sales order.',
        severity: 'error',
      });
    } finally {
      setCancelling(false);
      setBusyId(null);
    }
  };

  const handleFulfil = async (order: SalesOrderRecord) => {
    setBusyId(order.id);
    setLowStockAlerts([]);
    try {
      const res = await apiFetch<{
        sales_order: SalesOrderRecord;
        low_stock_alerts?: LowStockAlertItem[];
      }>(`/sales-orders/${order.id}/fulfil`, { method: 'POST' });

      const stockNote = res.sales_order.stock_deducted
        ? ' Inventory stock was automatically deducted.'
        : '';
      pushToast({
        title: `Fulfilled order ${res.sales_order.order_number}.${stockNote}`,
        severity: 'success',
      });
      if (res.low_stock_alerts && res.low_stock_alerts.length > 0) {
        setLowStockAlerts(res.low_stock_alerts);
      }
      refreshOrders();
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to fulfil sales order.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConvertToInvoice = async (
    order: SalesOrderRecord,
    options?: {
      credit_override?: boolean;
      request_owner_approval?: boolean;
      credit_override_reason?: string;
    }
  ) => {
    setBusyId(order.id);
    try {
      const res = await apiFetch<{ sales_order: SalesOrderRecord; invoice: Invoice }>(
        `/sales-orders/${order.id}/convert-to-invoice`,
        {
          method: 'POST',
          body: JSON.stringify(options ?? {}),
        }
      );
      setCreditModal(null);
      setCreditReason('');
      navigate(orgPath(business?.uuid, `/invoices/${res.invoice.uuid}`));
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.data?.code === 'CREDIT_LIMIT_EXCEEDED' &&
        err.data?.credit_check
      ) {
        setCreditModal({
          order,
          message: err.message,
          credit_check: err.data.credit_check as CreditCheckResult,
          can_override: Boolean(err.data.can_override),
          requires_owner_approval: Boolean(err.data.requires_owner_approval),
        });
      } else {
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to convert sales order to invoice.',
          severity: 'error',
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Orders"
        subtitle="Manage customer purchase orders, confirm fulfillment, auto-deduct stock, and convert directly into VAT-compliant invoices."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setShowCreateModal(true);
              }}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" /> New Sales Order
            </button>
          ) : undefined
        }
      />

      {lowStockAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4" /> Low Stock Alert Triggered on Fulfilment
          </div>
          <ul className="mt-1 list-disc pl-5 tabular-nums">
            {lowStockAlerts.map((item) => (
              <li key={item.id}>
                {item.name} ({item.sku}): {item.quantity_on_hand} remaining (reorder at{' '}
                {item.reorder_level})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sales order status">
          {ORDER_STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-[#0B5D38] text-white'
                  : 'border border-[#EAECF0] bg-white text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <search className="relative w-full sm:w-72">
          <label htmlFor={searchId} className="sr-only">
            Search sales orders
          </label>
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order #, customer, notes..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </search>
      </div>

      {/* Orders Table */}
      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div tabIndex={0} role="region" aria-label="Sales orders table" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Order #</th>
                <th className="whitespace-nowrap px-4 py-3">Customer</th>
                <th className="whitespace-nowrap px-4 py-3">Order Date</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Items</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Total</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#667085]">
                    Loading sales orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={ShoppingBag}
                      title="No sales orders found"
                      description="Create a sales order to confirm client purchases, fulfill items, and convert to invoices."
                    />
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const statusCls =
                    ORDER_STATUS_STYLES[order.status] ??
                    'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]';

                  return (
                    <tr key={order.id} className="hover:bg-[#F9FAFB]">
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-[#101828]">
                        <div className="flex items-center gap-1.5">
                          <ShoppingBag className="h-3.5 w-3.5 text-[#667085]" />
                          <span>{order.order_number}</span>
                        </div>
                        {order.stock_deducted && (
                          <span className="mt-0.5 inline-block text-[10px] font-sans font-semibold text-[#0B5D38]">
                            Stock deducted
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#101828]">
                        {order.customer?.uuid ? (
                          <Link
                            to={orgPath(business?.uuid, `/customers/${order.customer.uuid}`)}
                            className="text-[#0B5D38] hover:underline"
                          >
                            {getCustomerDisplayName(order.customer, `Customer #${order.customer_id}`)}
                          </Link>
                        ) : (
                          getCustomerDisplayName(order.customer, `Customer #${order.customer_id}`)
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#667085] tabular-nums">
                        <div>{formatDate(order.order_date)}</div>
                        {order.expected_delivery_date && (
                          <div className="text-[11px]">
                            ETA {formatDate(order.expected_delivery_date)}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusCls}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-[#4B5563] tabular-nums">
                        {order.items?.length ?? 0}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                        {formatNaira(order.total_kobo)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            aria-label={`Inspect ${order.order_number}`}
                            className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {order.status === 'draft' && canApprove && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => void handleConfirm(order)}
                              className={BTN_SECONDARY}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#0B5D38]" /> Confirm
                            </button>
                          )}

                          {(order.status === 'confirmed' || order.status === 'processing') &&
                            canEdit && (
                              <button
                                type="button"
                                disabled={busyId === order.id}
                                onClick={() => void handleFulfil(order)}
                                className={BTN_MINT}
                              >
                                <PackageCheck className="h-3.5 w-3.5" /> Fulfil
                              </button>
                            )}

                          {order.invoice_id ? (
                            <Link
                              to={orgPath(
                                business?.uuid,
                                `/invoices/${order.invoice_uuid ?? order.invoice?.uuid ?? order.invoice_id}`
                              )}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B5D38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08472A]"
                            >
                              View Invoice <ArrowRightCircle className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            order.status !== 'cancelled' &&
                            canApprove &&
                            canCreateInvoice && (
                              <button
                                type="button"
                                disabled={busyId === order.id}
                                onClick={() => void handleConvertToInvoice(order)}
                                className={BTN_PRIMARY}
                              >
                                <ArrowRightCircle className="h-3.5 w-3.5" /> Convert to Invoice
                              </button>
                            )
                          )}

                          {!order.invoice_id &&
                            (order.status === 'draft' || order.status === 'confirmed') &&
                            canEdit && (
                              <button
                                type="button"
                                disabled={busyId === order.id}
                                onClick={() => setCancelTarget(order)}
                                aria-label={`Cancel ${order.order_number}`}
                                className="inline-flex items-center rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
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
        <Pagination meta={meta} onPageChange={setPage} />
      </div>

      {/* Modal: Order Details */}
      <ModalDialog
        open={detailOrder !== null}
        onClose={() => setDetailOrder(null)}
        title={detailOrder ? `Sales Order ${detailOrder.order_number}` : 'Sales Order'}
        subtitle={
          detailOrder
            ? `${getCustomerDisplayName(detailOrder.customer, '')} · ${formatDate(detailOrder.order_date)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {detailOrder && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-[#EAECF0]">
              <div tabIndex={0} role="region" aria-label="Sales order line items" className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3">Description</th>
                      <th className="whitespace-nowrap px-3 py-3 text-right">Qty</th>
                      <th className="whitespace-nowrap px-3 py-3 text-right">Unit Price</th>
                      <th className="whitespace-nowrap px-4 py-3 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {(detailOrder.items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2.5 font-medium text-[#101828]">
                          {item.description}
                          {item.inventory_item_id && (
                            <span className="ml-2 text-[10px] text-[#0B5D38]">
                              SKU #{item.inventory_item_id}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{item.quantity}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatNaira(item.unit_price_kobo)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {formatNaira(item.line_total_kobo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={`${SUBTLE_PANEL_CLASS} space-y-1.5 p-4 text-xs`}>
              <div className="flex justify-between text-[#4B5563]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatNaira(detailOrder.subtotal_kobo)}</span>
              </div>
              {detailOrder.discount_kobo > 0 && (
                <div className="flex justify-between text-[#4B5563]">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatNaira(detailOrder.discount_kobo)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4B5563]">
                <span>VAT ({detailOrder.vat_rate}%)</span>
                <span className="tabular-nums">{formatNaira(detailOrder.vat_kobo)}</span>
              </div>
              <div className="flex justify-between border-t border-[#EAECF0] pt-2 text-sm font-bold text-[#101828]">
                <span>Order Total</span>
                <span className="tabular-nums">{formatNaira(detailOrder.total_kobo)}</span>
              </div>
            </div>

            {detailOrder.notes && (
              <div className="text-xs text-[#4B5563]">
                <span className="font-semibold text-[#101828]">Notes: </span>
                {detailOrder.notes}
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      {/* Modal: Create Sales Order */}
      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Sales Order"
        subtitle="Select a customer and add order line items. Link inventory SKUs to enable automatic stock deduction on fulfilment."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={(e) => void handleCreateOrder(e)} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor={customerFieldId} className={LABEL_CLASS}>
                Customer
              </label>
              <select
                id={customerFieldId}
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name ? `${c.company_name} (${c.name})` : c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={orderDateFieldId} className={LABEL_CLASS}>
                Order Date
              </label>
              <input
                id={orderDateFieldId}
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={deliveryDateFieldId} className={LABEL_CLASS}>
                Expected Delivery (optional)
              </label>
              <input
                id={deliveryDateFieldId}
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Dynamic Line Items */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={LABEL_CLASS}>Order Line Items</span>
              <button type="button" onClick={addDraftLine} className={BTN_SECONDARY}>
                <Plus className="h-3.5 w-3.5" /> Add Line
              </button>
            </div>

            <div className="space-y-2.5">
              {lines.map((line) => {
                const invInputId = `${formBaseId}-${line.key}-inv`;
                const descInputId = `${formBaseId}-${line.key}-desc`;
                const qtyInputId = `${formBaseId}-${line.key}-qty`;
                const priceInputId = `${formBaseId}-${line.key}-price`;

                return (
                  <div
                    key={line.key}
                    className={`${SUBTLE_PANEL_CLASS} grid gap-2.5 p-3 sm:grid-cols-[1fr_1.4fr_84px_120px_auto] sm:items-end`}
                  >
                    <div className="min-w-0">
                      <label htmlFor={invInputId} className={LABEL_CLASS}>
                        Inventory SKU (optional)
                      </label>
                      <select
                        id={invInputId}
                        value={line.inventory_item_id}
                        onChange={(e) => handleSelectInventoryItem(line.key, e.target.value)}
                        className={INPUT_CLASS}
                      >
                        <option value="">Custom item</option>
                        {inventoryItems.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.name} ({inv.quantity_on_hand} {inv.unit ?? 'pcs'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0">
                      <label htmlFor={descInputId} className={LABEL_CLASS}>
                        Description
                      </label>
                      <input
                        id={descInputId}
                        required
                        value={line.description}
                        onChange={(e) => updateLine(line.key, { description: e.target.value })}
                        placeholder="Item or service description"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label htmlFor={qtyInputId} className={LABEL_CLASS}>
                        Qty
                      </label>
                      <input
                        id={qtyInputId}
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={line.quantity}
                        onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>

                    <div>
                      <label htmlFor={priceInputId} className={LABEL_CLASS}>
                        Unit Price (₦)
                      </label>
                      <input
                        id={priceInputId}
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={line.unit_price_naira}
                        onChange={(e) =>
                          updateLine(line.key, { unit_price_naira: e.target.value })
                        }
                        placeholder="0.00"
                        className={`${INPUT_CLASS} tabular-nums`}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={lines.length === 1}
                      onClick={() => removeDraftLine(line.key)}
                      aria-label="Remove line item"
                      className="inline-flex h-10 items-center justify-center rounded-lg border border-[#EAECF0] bg-white px-2.5 text-[#667085] hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={discountFieldId} className={LABEL_CLASS}>
                Order Discount (₦, optional)
              </label>
              <input
                id={discountFieldId}
                type="number"
                step="0.01"
                min="0"
                value={discountNaira}
                onChange={(e) => setDiscountNaira(e.target.value)}
                placeholder="0.00"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor={notesFieldId} className={LABEL_CLASS}>
                Notes
              </label>
              <input
                id={notesFieldId}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions or LPO ref"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-3">
            <div className="text-xs text-[#667085]">
              Estimated Subtotal:{' '}
              <span className="font-bold text-[#101828] tabular-nums">
                {formatNaira(draftSubtotalKobo)}
              </span>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
                {submitting ? 'Creating...' : 'Create Sales Order'}
              </button>
            </div>
          </div>
        </form>
      </ModalDialog>

      {/* Credit Limit Exceeded on Conversion Modal */}
      <ModalDialog
        open={creditModal !== null}
        onClose={() => setCreditModal(null)}
        title="Credit Limit Exceeded on Conversion"
        subtitle={creditModal?.message}
        maxWidthClass="max-w-md"
      >
        {creditModal && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-950 tabular-nums">
              <div className="flex justify-between">
                <span>Current Exposure</span>
                <span className="font-semibold">
                  {formatNaira(creditModal.credit_check.outstanding_exposure_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Projected Total</span>
                <span className="font-bold">
                  {formatNaira(creditModal.credit_check.projected_exposure_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Customer Limit</span>
                <span>{formatNaira(creditModal.credit_check.credit_limit_kobo)}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-700">
                <span>Excess</span>
                <span>+{formatNaira(creditModal.credit_check.excess_kobo)}</span>
              </div>
            </div>

            <div>
              <label htmlFor={creditReasonId} className={LABEL_CLASS}>
                Override / Owner Approval Reason *
              </label>
              <textarea
                id={creditReasonId}
                rows={3}
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                placeholder="Provide justification for overriding credit limit or requesting owner sign-off..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreditModal(null)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === creditModal.order.id || !creditReason.trim()}
                onClick={() =>
                  void handleConvertToInvoice(creditModal.order, {
                    request_owner_approval: true,
                    credit_override_reason: creditReason.trim(),
                  })
                }
                className={BTN_SECONDARY}
              >
                Submit for Owner Approval
              </button>
              {creditModal.can_override && (
                <button
                  type="button"
                  disabled={busyId === creditModal.order.id || !creditReason.trim()}
                  onClick={() =>
                    void handleConvertToInvoice(creditModal.order, {
                      credit_override: true,
                      credit_override_reason: creditReason.trim(),
                    })
                  }
                  className={BTN_PRIMARY}
                >
                  Authorize Override &amp; Convert
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
        loading={cancelling}
        title="Cancel Sales Order"
        description={
          cancelTarget
            ? `Are you sure you want to cancel sales order ${cancelTarget.order_number}? Any reserved stock will be released.`
            : ''
        }
        confirmLabel="Cancel Sales Order"
      />
    </div>
  );
}
