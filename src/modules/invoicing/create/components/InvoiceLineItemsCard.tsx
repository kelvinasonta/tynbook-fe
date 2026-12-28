import { Package, Plus, Trash2, UserPlus } from 'lucide-react';
import { InfoTooltip } from '@shared/components/InfoTooltip';
import { INPUT_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import type { TaxTreatment } from '@shared/types';
import type { InvoiceCreateState } from '../useInvoiceCreateState';

export function InvoiceLineItemsCard({
  state,
  customerSelectId,
}: {
  state: InvoiceCreateState;
  customerSelectId: string;
}) {
  const {
    isQuoteOrProforma,
    draftCode,
    issueDate,
    dueDate,
    lpoNumber,
    internalApprovalRef,
    selectedCustomer,
    setCustomerDropdownOpen,
    setShowCatalogModal,
    catalogItems,
    computedItems,
    items,
    setItems,
    handleSelectCatalogItem,
    invoicePrefs,
    vatRate,
    whtRate,
    documentType,
    subtotalKobo,
    discountType,
    parsedDiscVal,
    discountKobo,
    vatKobo,
    whtKobo,
    netPayableKobo,
  } = state;

  const taxableSubtotalKobo = Math.max(0, netPayableKobo + whtKobo - vatKobo);
  const nonTaxableSubtotalKobo = 0;

  return (
    <>
      <div className={`${SUBTLE_PANEL_CLASS} grid gap-5 p-5 sm:grid-cols-2`}>
        <div className="space-y-1 text-xs">
          <div className="text-sm font-bold text-[#101828]">
            {isQuoteOrProforma ? 'Proposal Reference' : 'Invoice Number'}
          </div>
          <div className="font-mono font-semibold text-[#101828]">{draftCode}</div>
          <div className="text-[#667085] tabular-nums">Issued Date: {formatDate(issueDate)}</div>
          <div className="text-[#667085] tabular-nums">
            {isQuoteOrProforma ? 'Valid Until' : 'Due Date'}: {formatDate(dueDate)}
          </div>
          {lpoNumber.trim() && (
            <div className="font-mono text-[#101828]">LPO: {lpoNumber.trim()}</div>
          )}
          {internalApprovalRef.trim() && (
            <div className="font-mono text-[#667085]">
              Approval Ref: {internalApprovalRef.trim()}
            </div>
          )}
        </div>

        <div className="space-y-1 text-xs sm:text-right">
          <div className="text-sm font-bold text-[#101828]">Billed to</div>
          {selectedCustomer ? (
            <>
              <div className="font-semibold text-[#101828]">
                {getCustomerDisplayName(selectedCustomer)}
              </div>
              {getValidCompanyName(selectedCustomer.company_name) &&
                getValidCompanyName(selectedCustomer.company_name) !== selectedCustomer.name?.trim() && (
                  <div className="text-[#667085]">
                    {getValidCompanyName(selectedCustomer.company_name)}
                  </div>
                )}
              <div className="text-[#667085]">
                {selectedCustomer.address || selectedCustomer.phone}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById(customerSelectId);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el?.focus();
                setCustomerDropdownOpen(true);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#0B5D38] underline-offset-4 hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" /> Select or add customer
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#101828]">Products, Services &amp; Line Items</h2>
            <p className="text-xs text-[#667085]">
              Select from your catalog or type custom line items with optional per-line discount.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCatalogModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAECF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB]"
          >
            <Package className="h-3.5 w-3.5 text-[#0B5D38]" />
            Manage Catalog ({catalogItems.length})
          </button>
        </div>

        <div className="mb-2 hidden px-3 text-[11px] font-semibold uppercase tracking-wider text-[#667085] sm:grid sm:grid-cols-12 sm:gap-2.5">
          <div className="sm:col-span-5">Description</div>
          <div className="sm:col-span-2">Qty</div>
          <div className="sm:col-span-2">Unit Price (₦)</div>
          <div className="sm:col-span-2">Discount (₦)</div>
          <div className="sm:col-span-1 text-center"></div>
        </div>

        <div className="space-y-3">
          {computedItems.map((it, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB]/60 p-3"
            >
              {catalogItems.length > 0 && (
                <div className="flex min-w-0 items-center gap-2">
                  <select
                    aria-label={`Item ${idx + 1} catalog selection`}
                    value={it.catalog_item_id}
                    onChange={(e) => handleSelectCatalogItem(idx, e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs text-[#4B5563] focus:border-[#0B5D38] focus:outline-none"
                  >
                    <option value="">Pick from product/service catalog…</option>
                    {catalogItems.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.type === 'service' ? 'Service' : 'Product'}] {c.name} —{' '}
                        {formatNaira(c.unit_price_kobo)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12 sm:items-end">
                <div className="col-span-2 sm:col-span-5">
                  <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                    Description
                  </label>
                  <input
                    required
                    aria-label={`Item ${idx + 1} description`}
                    placeholder="Product or service description"
                    value={it.description}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setItems(next);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                    Qty
                  </label>
                  <input
                    required
                    aria-label={`Item ${idx + 1} quantity`}
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Qty"
                    value={it.quantity}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], quantity: e.target.value };
                      setItems(next);
                    }}
                    className={`${INPUT_CLASS} tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                    Unit Price (₦)
                  </label>
                  <input
                    required
                    aria-label={`Item ${idx + 1} unit price`}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Rate (₦)"
                    value={it.unit_price_naira}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], unit_price_naira: e.target.value };
                      setItems(next);
                    }}
                    className={`${INPUT_CLASS} tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-medium text-[#667085] sm:hidden">
                    Discount (₦)
                  </label>
                  <input
                    aria-label={`Item ${idx + 1} discount`}
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Disc (₦)"
                    title="Line discount in Naira"
                    value={it.discount_naira}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], discount_naira: e.target.value };
                      setItems(next);
                    }}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div className="col-span-1 flex items-end justify-end sm:col-span-1 sm:justify-center">
                  <button
                    type="button"
                    disabled={items.length === 1}
                    aria-label={`Remove line item ${idx + 1}`}
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="inline-flex h-10 items-center justify-center rounded-lg p-2 text-[#9CA3AF] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 sm:h-9"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <select
                    aria-label={`Item ${idx + 1} tax treatment`}
                    value={it.tax_treatment}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], tax_treatment: e.target.value as TaxTreatment };
                      setItems(next);
                    }}
                    className="max-w-full min-w-0 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 text-xs font-medium text-[#4B5563]"
                  >
                    <option value="taxable">Standard VAT (Taxable)</option>
                    <option value="zero_rated">Zero-Rated (0% VAT)</option>
                    <option value="exempt">VAT Exempt (Non-Taxable)</option>
                  </select>
                  {invoicePrefs.enable_per_item_vat && it.tax_treatment === 'taxable' && (
                    <input
                      aria-label={`Item ${idx + 1} VAT percentage`}
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      placeholder={`VAT ${vatRate || '7.5'}%`}
                      value={it.vat_rate}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], vat_rate: e.target.value };
                        setItems(next);
                      }}
                      className="w-24 rounded-lg border border-[#EAECF0] bg-white px-2 py-1 font-mono text-xs text-[#101828] tabular-nums"
                    />
                  )}
                  <div className="flex items-center gap-1">
                    <input
                      aria-label={`Item ${idx + 1} HSN or SAC code`}
                      placeholder="HSN / SAC code (opt.)"
                      value={it.hsn_sac_code}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], hsn_sac_code: e.target.value };
                        setItems(next);
                      }}
                      className="w-full max-w-[9rem] rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1 font-mono text-xs text-[#101828]"
                    />
                    <InfoTooltip
                      label="About HSN / SAC code"
                      text="Standardized tax classification code: HSN (Harmonized System) for physical goods, or SAC (Service Accounting Code) for services, used for VAT and e-invoicing compliance."
                    />
                  </div>
                </div>
                <span className="font-semibold text-[#101828] tabular-nums">
                  Line Amount: {formatNaira(it.line_total_kobo)}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-6 border-t border-[#EAECF0] pt-4">
          <button
            type="button"
            onClick={() =>
              setItems([
                ...items,
                {
                  catalog_item_id: '',
                  description: '',
                  quantity: '1',
                  unit_price_naira: '',
                  discount_naira: '0',
                  tax_treatment: 'taxable',
                  vat_rate: '',
                  hsn_sac_code: '',
                },
              ])
            }
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B5D38] transition hover:text-[#08472A]"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>

          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-[#667085]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#101828] tabular-nums">
                {formatNaira(subtotalKobo)}
              </span>
            </div>
            {discountKobo > 0 && (
              <div className="flex justify-between text-[#667085]">
                <span>
                  Discount
                  {discountType === 'percent' ? ` (${parsedDiscVal}%)` : ''}
                </span>
                <span className="font-medium text-rose-600 tabular-nums">
                  -{formatNaira(discountKobo)}
                </span>
              </div>
            )}
            {(discountKobo > 0 || nonTaxableSubtotalKobo > 0) && (
              <div className="flex justify-between text-[#4B5563]">
                <span>Taxable Subtotal</span>
                <span className="font-medium text-[#101828] tabular-nums">
                  {formatNaira(taxableSubtotalKobo)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#667085]">
              <span>{invoicePrefs.enable_per_item_vat ? 'VAT (Per-Item)' : `VAT (${vatRate || 0}%)`}</span>
              <span className="font-medium text-[#101828] tabular-nums">
                +{formatNaira(vatKobo)}
              </span>
            </div>
            {documentType !== 'quotation' && invoicePrefs.enable_wht && (
              <div className="flex justify-between text-[#667085]">
                <span>Withholding Tax ({whtRate || 0}%)</span>
                <span className="font-medium text-[#101828] tabular-nums">
                  -{formatNaira(whtKobo)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#EAECF0] pt-2.5 text-base font-bold text-[#101828]">
              <span>Total Net Payable</span>
              <span className="tabular-nums">{formatNaira(netPayableKobo)}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
