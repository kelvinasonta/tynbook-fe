import { QRCodeSVG } from 'qrcode.react';
import { formatDate, formatNaira, getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import type { Business, DocumentTemplate, Invoice, InvoiceItem, Payment, Receipt } from '@shared/types';
import { InvoiceStatusBadge, PaymentStatusBadge } from '@shared/components/StatusBadge';

interface PaymentTermsFields {
  early_discount_enabled?: boolean;
  early_discount_rate?: number;
  early_discount_days?: number;
  early_discount_deadline?: string | null;
  early_discount_kobo?: number;
  early_discount_potential_kobo?: number;
  late_fee_enabled?: boolean;
  late_fee_type?: 'percent' | 'fixed' | string;
  late_fee_value?: number;
  late_fee_fixed_kobo?: number;
  late_fee_grace_days?: number;
  late_fee_max_kobo?: number | null;
  late_fee_kobo?: number;
  effective_payable_kobo?: number;
}

function formatRatePercent(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function addDaysToIsoDate(dateStr: string, days: number): string {
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateStr;
  }
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return d.toISOString().slice(0, 10);
}

interface DocumentTemplateSheetProps {
  template?: Partial<DocumentTemplate> | null;
  business?: Partial<Business> | null;
  mode?: 'invoice' | 'receipt' | 'quotation' | 'proforma';
  invoice?: Partial<Invoice> | null;
  payment?: Partial<Payment> | null;
  receipt?: Partial<Receipt> | null;
}

const SAMPLE_ISSUE_DATE = '2026-12-01';
const SAMPLE_DUE_DATE = '2026-12-15';

const SAMPLE_ITEMS: InvoiceItem[] = [
  { id: 1, description: 'Premium Cooking Oil (25L Jerrycans)', quantity: 20, unit_price_kobo: 42_000_00, line_total_kobo: 840_000_00 },
  { id: 2, description: 'Parboiled Rice (50kg Bags)', quantity: 10, unit_price_kobo: 78_000_00, line_total_kobo: 780_000_00 },
];

export function DocumentTemplateSheet({
  template,
  business,
  mode = 'invoice',
  invoice,
  payment,
  receipt,
}: DocumentTemplateSheetProps) {
  const style = template?.style ?? 'modern';
  const primary = template?.primary_color || business?.brand_color || '#1B212D';
  const accent = template?.accent_color || business?.accent_color || '#C8EE44';
  const showLogo = template?.show_logo ?? true;
  const showDetails = template?.show_business_details ?? true;
  const showTax = template?.show_tax_breakdown ?? true;
  const showPayInstr = template?.show_payment_instructions ?? true;
  const showSig = template?.show_signature ?? false;

  const displayBizName = template?.custom_business_name || business?.name || 'Your Business Name';
  const displayAddress = template?.custom_address || business?.address || '';
  const displayContact =
    template?.custom_contact ||
    [business?.email, business?.phone].filter(Boolean).join(' · ');

  const docTitle =
    template?.header_text ||
    (mode === 'receipt'
      ? 'OFFICIAL PAYMENT RECEIPT'
      : mode === 'quotation'
        ? 'QUOTATION'
        : mode === 'proforma'
          ? 'PROFORMA INVOICE'
          : 'INVOICE');

  const resolvedReceipt = receipt ?? payment?.receipt;
  const docNumber =
    mode === 'receipt' && (resolvedReceipt || payment)
      ? resolvedReceipt?.receipt_number || `RCT-${String(payment?.id ?? 1).padStart(5, '0')}`
      : invoice?.invoice_number || `${business?.invoice_prefix || 'INV'}-2026-0001`;

  const isDarkHeader = style === 'modern' || style === 'professional';
  const initials = displayBizName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  const items = invoice?.items && invoice.items.length > 0 ? invoice.items : SAMPLE_ITEMS;
  const subtotalKobo = invoice?.subtotal_kobo ?? 1_620_000_00;
  const discountKobo = invoice?.discount_kobo ?? 0;
  const nonTaxableSubtotalKobo = invoice?.non_taxable_subtotal_kobo ?? 0;
  const taxableSubtotalKobo =
    invoice?.taxable_subtotal_kobo ?? Math.max(0, subtotalKobo - discountKobo - nonTaxableSubtotalKobo);
  const vatRate = invoice?.vat_rate ?? 7.5;
  const vatKobo = invoice?.vat_kobo ?? 121_500_00;
  const whtRate = invoice?.wht_rate ?? 5.0;
  const whtKobo = invoice?.wht_kobo ?? 81_000_00;
  const termInvoice = (invoice ?? null) as (Partial<Invoice> & PaymentTermsFields) | null;
  const termBusiness = (business ?? null) as (Partial<Business> & PaymentTermsFields) | null;
  const isQuoteLike = mode === 'quotation' || mode === 'proforma';

  const netPayableKobo = invoice?.net_payable_kobo ?? 1_660_500_00;
  const earlyDiscountAppliedKobo = termInvoice?.early_discount_kobo ?? 0;
  const lateFeeAppliedKobo = termInvoice?.late_fee_kobo ?? 0;
  const effectivePayableKobo =
    termInvoice?.effective_payable_kobo ??
    Math.max(0, netPayableKobo - earlyDiscountAppliedKobo + lateFeeAppliedKobo);
  const paidKobo = invoice?.paid_kobo ?? 0;
  const balanceKobo = Math.max(0, effectivePayableKobo - paidKobo);

  const termSource = termInvoice ?? termBusiness;
  const earlyDiscountEnabled = Boolean(termSource?.early_discount_enabled);
  const earlyDiscountRate = Number(termSource?.early_discount_rate ?? 0);
  const earlyDiscountDays = Number(termSource?.early_discount_days ?? 0);
  const earlyDiscountPotentialKobo =
    termInvoice?.early_discount_potential_kobo ??
    (earlyDiscountEnabled && earlyDiscountRate > 0
      ? Math.round((netPayableKobo * earlyDiscountRate) / 100)
      : 0);
  const earlyDiscountPayKobo = Math.max(0, netPayableKobo - earlyDiscountPotentialKobo);
  const earlyDiscountDeadlineRaw =
    termInvoice?.early_discount_deadline ??
    (earlyDiscountEnabled
      ? addDaysToIsoDate(invoice?.issue_date ?? SAMPLE_ISSUE_DATE, earlyDiscountDays)
      : null);
  const isClosedStatus = invoice?.status === 'paid' || invoice?.status === 'void';
  const isPaidInFull =
    mode !== 'receipt' &&
    !isQuoteLike &&
    (invoice?.status === 'paid' || (paidKobo > 0 && balanceKobo === 0));
  const showEarlyDiscountNote =
    !isQuoteLike &&
    !isClosedStatus &&
    earlyDiscountAppliedKobo === 0 &&
    lateFeeAppliedKobo === 0 &&
    earlyDiscountEnabled &&
    earlyDiscountPotentialKobo > 0;

  const lateFeeEnabled = Boolean(termSource?.late_fee_enabled);
  const lateFeeType = String(termSource?.late_fee_type ?? 'percent');
  const lateFeeValue = Number(termSource?.late_fee_value ?? 0);
  const lateFeeFixedKobo = Number(termSource?.late_fee_fixed_kobo ?? 0);
  const lateFeeGraceDays = Number(termSource?.late_fee_grace_days ?? 0);
  const lateFeeMaxKobo = termSource?.late_fee_max_kobo ?? null;
  const lateFeeLabel =
    lateFeeType === 'fixed'
      ? lateFeeFixedKobo > 0
        ? formatNaira(lateFeeFixedKobo)
        : ''
      : lateFeeValue > 0
        ? `${formatRatePercent(lateFeeValue)}%`
        : '';
  const showLateFeeNote =
    !isQuoteLike &&
    !isClosedStatus &&
    lateFeeAppliedKobo === 0 &&
    lateFeeEnabled &&
    lateFeeLabel !== '';
  const effectiveInstructions = invoice?.payment_instructions || template?.payment_instructions;
  const qrVerifyUrl =
    mode === 'receipt' && (resolvedReceipt?.public_token || payment?.receipt?.public_token)
      ? `${window.location.origin}/r/${resolvedReceipt?.public_token ?? payment?.receipt?.public_token}`
      : invoice?.public_token
        ? `${window.location.origin}/i/${invoice.public_token}`
        : null;

  const headerWrapperClass =
    style === 'corporate'
      ? 'border-b border-[#E5E7EB] pt-3 pb-4'
      : style === 'minimal'
        ? 'border-b border-[#EBECEE] pb-4'
        : style === 'elegant'
          ? 'rounded-lg bg-[#F8F9FA] px-5 py-4'
          : style === 'classic'
            ? 'border-2 px-5 py-4'
            : 'rounded-xl px-6 py-5 text-white';

  const headerInlineStyle: React.CSSProperties = isDarkHeader
    ? { backgroundColor: primary }
    : style === 'corporate'
      ? { borderTop: `6px solid ${primary}` }
      : style === 'elegant'
        ? { borderLeft: `5px solid ${primary}` }
        : style === 'classic'
          ? { borderColor: primary }
          : {};

  return (
    <div className="space-y-6 bg-white text-[#1B212D]">
      {/* Style-Adaptive Header */}
      <div className={headerWrapperClass} style={headerInlineStyle}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            {showLogo &&
              (business?.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={displayBizName}
                  className="h-11 w-11 shrink-0 rounded-lg border border-black/10 bg-white object-cover"
                />
              ) : (
                <div
                  style={{
                    backgroundColor: isDarkHeader ? '#ffffff' : primary,
                    color: isDarkHeader ? primary : '#ffffff',
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold"
                >
                  {initials || '₦'}
                </div>
              ))}
            <div className="min-w-0">
              <div
                style={{ color: isDarkHeader ? '#ffffff' : primary }}
                className="truncate text-base font-bold tracking-tight"
              >
                {displayBizName}
              </div>
              {showDetails && displayContact && (
                <div
                  className={`truncate text-xs ${
                    isDarkHeader ? 'text-[#D1D5DB]' : 'text-[#6B7280]'
                  }`}
                >
                  {displayContact}
                </div>
              )}
              {showDetails && displayAddress && (
                <div
                  className={`truncate text-xs ${
                    isDarkHeader ? 'text-[#B3B9C4]' : 'text-[#787D86]'
                  }`}
                >
                  {displayAddress}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-0.5 text-left sm:text-right">
            <div
              style={{ color: isDarkHeader ? accent : primary }}
              className="text-[11px] font-bold uppercase tracking-wider"
            >
              {docTitle}
            </div>
            <div
              className={`font-mono text-base font-bold ${
                isDarkHeader ? 'text-white' : 'text-[#1B212D]'
              }`}
            >
              {docNumber}
            </div>
            {isPaidInFull && (
              <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#6CE9A6] bg-[#ECFDF3] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-[#0B5D38]">
                Paid in Full
              </div>
            )}
            {showDetails && (business?.rc_number || business?.tin) && (
              <div
                className={`font-mono text-[11px] ${
                  isDarkHeader ? 'text-[#B3B9C4]' : 'text-[#787D86]'
                }`}
              >
                {business.rc_number ? `RC: ${business.rc_number}` : ''}
                {business.rc_number && business.tin ? ' · ' : ''}
                {business.tin ? `TIN: ${business.tin}` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      {mode === 'receipt' && (payment || receipt) ? (
        (() => {
          const rCustomer = receipt?.customer ?? payment?.customer;
          const rInvoice = receipt?.invoice ?? payment?.invoice;
          const rTermInvoice = (rInvoice ?? null) as (Partial<Invoice> & PaymentTermsFields) | null;
          const amountPaid = receipt?.amount_paid_kobo ?? payment?.amount_kobo ?? 500_000_00;
          const invTotal =
            receipt?.invoice_total_kobo ??
            rTermInvoice?.effective_payable_kobo ??
            rInvoice?.net_payable_kobo ??
            amountPaid;
          const paidToDate = receipt?.invoice_paid_to_date_kobo ?? rInvoice?.paid_kobo ?? amountPaid;
          const outstanding = receipt?.outstanding_balance_kobo ?? Math.max(0, invTotal - paidToDate);
          const method = receipt?.payment_method ?? payment?.method ?? 'bank_transfer';
          const ref = receipt?.payment_reference ?? payment?.reference;
          const paidAt = receipt?.paid_at ?? payment?.paid_at ?? SAMPLE_ISSUE_DATE;

          return (
            <>
              <div className="grid gap-4 rounded-xl border border-[#EBECEE] bg-[#F8F9FA] p-5 text-xs sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="font-bold text-[#1B212D]">Received From</div>
                  {(() => {
                    const receiptPrimaryName = getCustomerDisplayName(
                      rCustomer,
                      receipt?.payer_name || payment?.payer_name || 'EkoPrime Supermarket Ltd'
                    );
                    const receiptCompanyName = getValidCompanyName(rCustomer?.company_name);
                    return (
                      <>
                        <div className="font-semibold text-[#1B212D]">
                          {receiptPrimaryName}
                        </div>
                        {receiptCompanyName && receiptCompanyName !== rCustomer?.name?.trim() && (
                          <div className="text-[#4B5563]">{receiptCompanyName}</div>
                        )}
                      </>
                    );
                  })()}
                  {'address' in (rCustomer ?? {}) && (rCustomer as { address?: string | null })?.address && (
                    <div className="text-[#787D86]">
                      {(rCustomer as { address?: string | null }).address}
                    </div>
                  )}
                  {'tin' in (rCustomer ?? {}) && (rCustomer as { tin?: string | null })?.tin && (
                    <div className="font-mono text-[11px] text-[#787D86]">
                      TIN: {(rCustomer as { tin?: string | null }).tin}
                    </div>
                  )}
                  {rInvoice && (
                    <div className="pt-0.5 text-[#787D86]">
                      Linked Invoice:{' '}
                      <span className="font-mono font-semibold text-[#1B212D]">
                        {rInvoice.invoice_number}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-1 sm:text-right">
                  <div className="sm:flex sm:justify-end">
                    <PaymentStatusBadge status={payment?.status ?? 'confirmed'} />
                  </div>
                  <div className="text-[#4B5563] tabular-nums">
                    Paid On: {formatDate(paidAt)}
                  </div>
                  <div className="text-[#4B5563] uppercase">
                    Method: {method.replace('_', ' ')}
                  </div>
                  {ref && <div className="font-mono text-[#787D86]">Ref: {ref}</div>}
                </div>
              </div>

              <div className="rounded-xl border border-[#CDEFD2] bg-[#F1FBEF] p-5 text-center">
                <div className="text-xs font-bold uppercase tracking-wide text-[#1E7E45]">
                  Confirmed Amount Received
                </div>
                <div className="mt-1 text-2xl font-extrabold text-[#1B212D] tabular-nums">
                  {formatNaira(amountPaid)}
                </div>
                <div className="mt-1 text-xs font-medium text-[#1E7E45]">
                  {outstanding === 0
                    ? 'Invoice Settled in Full — Thank You!'
                    : `Partial Payment Applied — Remaining Balance: ${formatNaira(outstanding)}`}
                </div>
              </div>

              {rInvoice && (
                <div className="ml-auto max-w-xs space-y-1.5 border-t border-[#EBECEE] pt-3 text-xs">
                  <div className="flex justify-between text-[#787D86]">
                    <span>Invoice Total ({rInvoice.invoice_number})</span>
                    <span className="tabular-nums">{formatNaira(invTotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>This Payment</span>
                    <span className="font-semibold text-[#1B212D] tabular-nums">
                      {formatNaira(amountPaid)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#1E7E45]">
                    <span>Cumulative Paid to Date</span>
                    <span className="tabular-nums">{formatNaira(paidToDate)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#EBECEE] pt-1.5 text-sm font-bold text-[#1B212D]">
                    <span>Outstanding Balance</span>
                    <span className="tabular-nums">{formatNaira(outstanding)}</span>
                  </div>
                </div>
              )}
            </>
          );
        })()
      ) : (
        <>
          {/* Bill To & Dates */}
          <div className="grid gap-4 rounded-xl border border-[#EBECEE] bg-[#F8F9FA] p-5 text-xs sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <div className="font-bold text-[#1B212D]">Billed To</div>
              {(() => {
                const billedCompanyName = getValidCompanyName(invoice?.customer?.company_name);
                return (
                  <>
                    <div className="font-semibold text-[#1B212D]">
                      {getCustomerDisplayName(invoice?.customer, 'EkoPrime Supermarket Ltd')}
                    </div>
                    {billedCompanyName && billedCompanyName !== invoice?.customer?.name?.trim() && (
                      <div className="text-[#4B5563]">{billedCompanyName}</div>
                    )}
                  </>
                );
              })()}
              {invoice?.customer?.address && (
                <div className="text-[#787D86]">{invoice.customer.address}</div>
              )}
              {invoice?.customer?.tin && (
                <div className="font-mono text-[11px] text-[#787D86]">
                  TIN: {invoice.customer.tin}
                </div>
              )}
            </div>
            <div className="min-w-0 space-y-1 sm:text-right">
              <div className="font-bold text-[#1B212D]">Document Details</div>
              <div className="text-[#4B5563] tabular-nums">
                Issued: {formatDate(invoice?.issue_date ?? SAMPLE_ISSUE_DATE)}
              </div>
              <div className="text-[#4B5563] tabular-nums">
                {mode === 'quotation' || mode === 'proforma' ? 'Valid Until' : 'Due'}:{' '}
                {formatDate(invoice?.due_date ?? SAMPLE_DUE_DATE)}
              </div>
              {invoice?.lpo_number && (
                <div className="font-mono text-[11px] text-[#4B5563]">
                  LPO: {invoice.lpo_number}
                </div>
              )}
              {invoice?.internal_approval_ref && (
                <div className="font-mono text-[11px] text-[#787D86]">
                  Approval Ref: {invoice.internal_approval_ref}
                </div>
              )}
              {invoice?.status && (
                <div className="pt-1 sm:flex sm:justify-end">
                  <InvoiceStatusBadge status={invoice.status} />
                </div>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="divide-y divide-[#F1F2F4] border-y border-[#EBECEE] sm:hidden">
            {items.map((item, idx) => {
              const lineTotal =
                item.line_total_kobo ??
                Math.max(0, Math.round(item.quantity * item.unit_price_kobo) - (item.discount_kobo ?? 0));
              return (
                <div key={item.id ?? idx} className="space-y-1.5 py-3 text-sm">
                  <div className="font-medium text-[#1B212D]">{item.description}</div>
                  {(item.tax_treatment === 'zero_rated' ||
                    item.tax_treatment === 'exempt' ||
                    item.hsn_sac_code ||
                    (item.discount_kobo ?? 0) > 0) && (
                    <div className="text-xs text-[#787D86]">
                      {item.tax_treatment === 'zero_rated' && 'Zero-rated (0% VAT)'}
                      {item.tax_treatment === 'exempt' && 'VAT Exempt'}
                      {item.hsn_sac_code && (
                        <span>
                          {(item.tax_treatment === 'zero_rated' || item.tax_treatment === 'exempt') && ' · '}
                          HSN/SAC: {item.hsn_sac_code}
                        </span>
                      )}
                      {(item.discount_kobo ?? 0) > 0 && (
                        <span>
                          {(item.tax_treatment === 'zero_rated' ||
                            item.tax_treatment === 'exempt' ||
                            item.hsn_sac_code) &&
                            ' · '}
                          Line discount: -{formatNaira(item.discount_kobo ?? 0)}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 pt-0.5 text-xs tabular-nums">
                    <span className="text-[#4B5563]">
                      {item.quantity} × {formatNaira(item.unit_price_kobo)}
                    </span>
                    <span className="text-sm font-semibold text-[#1B212D]">
                      {formatNaira(lineTotal)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div tabIndex={0} role="region" aria-label="Document line items" className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#EBECEE] text-xs font-semibold uppercase tracking-wide text-[#787D86]">
                <tr>
                  <th className="pb-2.5 pr-4">Description</th>
                  <th className="whitespace-nowrap px-3 pb-2.5 text-right">Qty</th>
                  <th className="whitespace-nowrap px-3 pb-2.5 text-right">Unit Price</th>
                  <th className="whitespace-nowrap pl-3 pb-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F2F4]">
                {items.map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td className="py-3 pr-4 font-medium text-[#1B212D]">
                      <div>{item.description}</div>
                      {(item.tax_treatment === 'zero_rated' ||
                        item.tax_treatment === 'exempt' ||
                        item.hsn_sac_code ||
                        (item.discount_kobo ?? 0) > 0) && (
                        <div className="text-xs font-normal text-[#787D86]">
                          {item.tax_treatment === 'zero_rated' && 'Zero-rated (0% VAT)'}
                          {item.tax_treatment === 'exempt' && 'VAT Exempt'}
                          {item.hsn_sac_code && (
                            <span>
                              {(item.tax_treatment === 'zero_rated' || item.tax_treatment === 'exempt') && ' · '}
                              HSN/SAC: {item.hsn_sac_code}
                            </span>
                          )}
                          {(item.discount_kobo ?? 0) > 0 && (
                            <span>
                              {(item.tax_treatment === 'zero_rated' ||
                                item.tax_treatment === 'exempt' ||
                                item.hsn_sac_code) &&
                                ' · '}
                              Line discount: -{formatNaira(item.discount_kobo ?? 0)}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-[#4B5563] tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-[#4B5563] tabular-nums">
                      {formatNaira(item.unit_price_kobo)}
                    </td>
                    <td className="whitespace-nowrap pl-3 py-3 text-right font-semibold text-[#1B212D] tabular-nums">
                      {formatNaira(
                        item.line_total_kobo ??
                          Math.max(0, Math.round(item.quantity * item.unit_price_kobo) - (item.discount_kobo ?? 0))
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="ml-auto max-w-xs space-y-1.5 border-t border-[#EBECEE] pt-4 text-sm">
            <div className="flex justify-between text-[#787D86]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatNaira(subtotalKobo)}</span>
            </div>
            {discountKobo > 0 && (
              <div className="flex justify-between text-[#787D86]">
                <span>
                  Discount
                  {invoice?.discount_type === 'percent' && invoice?.discount_value
                    ? ` (${invoice.discount_value}%)`
                    : ''}
                </span>
                <span className="tabular-nums">-{formatNaira(discountKobo)}</span>
              </div>
            )}
            {(discountKobo > 0 || nonTaxableSubtotalKobo > 0) && (
              <div className="flex justify-between text-[#4B5563]">
                <span>Taxable Amount</span>
                <span className="tabular-nums">{formatNaira(taxableSubtotalKobo)}</span>
              </div>
            )}
            {nonTaxableSubtotalKobo > 0 && (
              <div className="flex justify-between text-[#787D86]">
                <span>Non-Taxable / Exempt</span>
                <span className="tabular-nums">{formatNaira(nonTaxableSubtotalKobo)}</span>
              </div>
            )}
            {showTax && vatKobo > 0 && (
              <div className="flex justify-between text-[#787D86]">
                <span>VAT ({vatRate}%)</span>
                <span className="tabular-nums">+{formatNaira(vatKobo)}</span>
              </div>
            )}
            {showTax && whtKobo > 0 && (
              <div className="flex justify-between text-[#787D86]">
                <span>
                  WHT ({whtRate}%{invoice?.wht_category ? ` · ${invoice.wht_category}` : ''})
                </span>
                <span className="tabular-nums">-{formatNaira(whtKobo)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold text-[#1B212D]">
              <span>Net Payable</span>
              <span className="tabular-nums">{formatNaira(netPayableKobo)}</span>
            </div>
            {earlyDiscountAppliedKobo > 0 && (
              <div className="flex justify-between text-[#1E7E45]">
                <span>Early Payment Discount Applied</span>
                <span className="tabular-nums">-{formatNaira(earlyDiscountAppliedKobo)}</span>
              </div>
            )}
            {lateFeeAppliedKobo > 0 && (
              <div className="flex justify-between text-[#B91C1C]">
                <span>Overdue Late Fee</span>
                <span className="tabular-nums">+{formatNaira(lateFeeAppliedKobo)}</span>
              </div>
            )}
            {(earlyDiscountAppliedKobo > 0 || lateFeeAppliedKobo > 0) && (
              <div className="flex justify-between font-semibold text-[#1B212D]">
                <span>Effective Payable</span>
                <span className="tabular-nums">{formatNaira(effectivePayableKobo)}</span>
              </div>
            )}
            {paidKobo > 0 && (
              <div className="flex justify-between text-[#1E7E45]">
                <span>Paid to Date</span>
                <span className="tabular-nums">-{formatNaira(paidKobo)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#EBECEE] pt-2 text-base font-bold text-[#1B212D]">
              <span>{isQuoteLike ? 'Quoted Total' : 'Balance Due'}</span>
              <span className={`tabular-nums ${isPaidInFull ? 'text-[#0B5D38]' : ''}`}>
                {formatNaira(balanceKobo)}
              </span>
            </div>
            {isPaidInFull && (
              <div className="flex items-center justify-between rounded-lg border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1.5 text-xs font-semibold text-[#0B5D38]">
                <span>Payment Status</span>
                <span className="uppercase tracking-wider">Paid in Full</span>
              </div>
            )}
          </div>

          {(showEarlyDiscountNote || showLateFeeNote) && (
            <div className="space-y-1 rounded-xl border border-[#EBECEE] bg-[#F8F9FA] px-4 py-3 text-xs">
              {showEarlyDiscountNote && (
                <div className="text-[#1E7E45]">
                  Pay by{' '}
                  <strong>
                    {earlyDiscountDeadlineRaw ? formatDate(earlyDiscountDeadlineRaw) : 'discount deadline'}
                  </strong>{' '}
                  for {formatRatePercent(earlyDiscountRate)}% early payment discount (Save{' '}
                  {formatNaira(earlyDiscountPotentialKobo)}, Pay {formatNaira(earlyDiscountPayKobo)}).
                </div>
              )}
              {showLateFeeNote && (
                <div className="text-[#787D86]">
                  Late fee of {lateFeeLabel} applies after {lateFeeGraceDays} grace{' '}
                  {lateFeeGraceDays === 1 ? 'day' : 'days'}
                  {lateFeeMaxKobo !== null && lateFeeMaxKobo > 0
                    ? ` (capped at ${formatNaira(lateFeeMaxKobo)})`
                    : ''}
                  .
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Payment Instructions */}
      {showPayInstr && (
        <div className="rounded-xl border border-[#EBECEE] bg-[#F8F9FA] p-4 text-xs">
          <div className="font-bold text-[#1B212D]">Payment Instructions</div>
          {(business?.bank_name || business?.account_number) && (
            <div className="mt-1 text-[#4B5563]">
              Bank: <strong className="text-[#1B212D]">{business?.bank_name || '—'}</strong> · Account:{' '}
              <span className="font-mono font-bold text-[#1B212D]">
                {business?.account_number || '—'}
              </span>{' '}
              · {business?.account_name || displayBizName}
            </div>
          )}
          {effectiveInstructions && (
            <p className="mt-1.5 whitespace-pre-line text-[#787D86]">{effectiveInstructions}</p>
          )}
          {invoice?.notes && <p className="mt-1.5 text-[#787D86]">Note: {invoice.notes}</p>}
        </div>
      )}

      {/* Signature */}
      {showSig && (template?.signature_name || template?.signature_title) && (
        <div className="w-56 border-t border-dashed border-[#D1D5DB] pt-2.5 text-xs">
          <div className="font-bold text-[#1B212D]">{template.signature_name}</div>
          {template.signature_title && (
            <div className="text-[#787D86]">{template.signature_title}</div>
          )}
        </div>
      )}

      {/* QR Authenticity Verification */}
      {qrVerifyUrl && (
        <div className="flex items-center gap-4 rounded-xl border border-[#EBECEE] bg-white p-3.5 text-xs">
          <div className="shrink-0 rounded-lg border border-[#EBECEE] bg-white p-1.5">
            <QRCodeSVG value={qrVerifyUrl} size={58} level="M" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="font-bold text-[#1B212D]">Document Authenticity Verification</div>
            <p className="text-[11px] text-[#787D86]">
              Scan QR code to verify document status, supplier TIN, and tax totals online.
            </p>
            <div className="truncate font-mono text-[10px] text-[#4B5563]">{qrVerifyUrl}</div>
            {invoice?.einvoice_irn && (
              <div className="font-mono text-[10px] font-semibold text-[#1E7E45]">
                IRN: {invoice.einvoice_irn}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      {template?.footer_text && (
        <div className="border-t border-[#EBECEE] pt-3 text-center text-xs text-[#787D86]">
          {template.footer_text}
        </div>
      )}
    </div>
  );
}
