import {
  ArrowRight,
  Calculator,
  Check,
  Copy,
  FileText,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { formatCurrency, nairaToKobo } from '@shared/utils/format';
import { calculateVatWht } from './taxMath';

const WHT_PRESETS: readonly { label: string; rate: 0 | 2 | 5 | 10; note: string }[] = [
  { label: 'No WHT (0%)', rate: 0, note: 'Exempt or B2C sale' },
  { label: 'Goods / Supply (2%)', rate: 2, note: 'Resident corporate supply' },
  { label: 'Services / Contracts (5%)', rate: 5, note: 'Consultancy, agency & services' },
  { label: 'Rent / Dividend / Non-Res (10%)', rate: 10, note: 'Rent, director fees, non-resident' },
];

export function VatWhtCalculatorTool() {
  const brand = useSiteBrand();
  const [amountInput, setAmountInput] = useState('500000');
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [vatRate, setVatRate] = useState<0 | 7.5>(7.5);
  const [baseWhtRate, setBaseWhtRate] = useState<0 | 2 | 5 | 10>(5);
  const [hasClientTin, setHasClientTin] = useState(true);
  const [isSmallVendorExempt, setIsSmallVendorExempt] = useState(false);

  const amountKobo = nairaToKobo(amountInput || '0');
  const res = calculateVatWht({
    amountKobo,
    mode,
    vatRate,
    baseWhtRate,
    hasClientTin,
    isSmallVendorExempt,
  });

  const registerHref = `/auth?mode=register&demo_subtotal=${encodeURIComponent(
    String(Math.round(res.subtotalKobo / 100))
  )}&demo_vat=${vatRate}&demo_wht=${res.effectiveWhtRate}`;

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Calculator className="h-3.5 w-3.5" /> Nigerian 7.5% VAT &amp; 2024 WHT Engine
        </div>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          Know your exact net cash expected before quoting.
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Switch between VAT-exclusive and VAT-inclusive totals, apply sector WHT presets, and test the ₦2M small-business exemption or missing-TIN 2× WHT rule.
        </p>

        <div className="space-y-3 pt-1 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="vat-amount-input" className="mb-1 block font-semibold text-[#3B4E44]">
                {mode === 'exclusive' ? 'Invoice Subtotal (₦)' : 'VAT-Inclusive Total (₦)'}
              </label>
              <input
                id="vat-amount-input"
                type="number"
                min="0"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums focus:border-[#0B3B24] focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-1 block font-semibold text-[#3B4E44]">Tax Mode</span>
              <div className="flex gap-2">
                {(
                  [
                    { id: 'exclusive', label: 'Add VAT (+7.5%)' },
                    { id: 'inclusive', label: 'Extract VAT' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={mode === item.id}
                    onClick={() => setMode(item.id)}
                    className={`flex-1 rounded-full border py-2.5 font-bold transition ${
                      mode === item.id
                        ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                        : 'border-[#D8E2DC] text-[#0F1F17] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block font-semibold text-[#3B4E44]">VAT Rate</span>
              <div className="flex gap-2">
                {([0, 7.5] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    aria-pressed={vatRate === rate}
                    onClick={() => setVatRate(rate)}
                    className={`flex-1 rounded-full border py-2 font-bold transition ${
                      vatRate === rate
                        ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                        : 'border-[#D8E2DC] text-[#0F1F17] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    {rate === 0 ? 'Exempt (0%)' : 'Standard (7.5%)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="wht-preset-select" className="mb-1 block font-semibold text-[#3B4E44]">
                WHT Category (2024 Regs)
              </label>
              <select
                id="wht-preset-select"
                value={baseWhtRate}
                onChange={(e) => setBaseWhtRate(Number(e.target.value) as 0 | 2 | 5 | 10)}
                className="w-full rounded-xl border border-[#D8E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#0F1F17] focus:border-[#0B3B24] focus:outline-none"
              >
                {WHT_PRESETS.map((p) => (
                  <option key={p.rate} value={p.rate}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3B4E44]">
              <input
                type="checkbox"
                checked={hasClientTin}
                onChange={(e) => setHasClientTin(e.target.checked)}
                className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B3B24]"
              />
              Valid TIN provided (avoids 2× WHT penalty)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3B4E44]">
              <input
                type="checkbox"
                checked={isSmallVendorExempt}
                onChange={(e) => setIsSmallVendorExempt(e.target.checked)}
                className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B3B24]"
              />
              Small-vendor exemption (≤₦2M/month + valid TIN)
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <p className="font-bold uppercase tracking-wider text-[#A3E635]">
            Calculated Receivable Breakdown
          </p>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Taxable Subtotal</span>
            <span className="font-bold tabular-nums">{formatCurrency(res.subtotalKobo, 'NGN')}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Plus Output VAT ({vatRate}%)</span>
            <span className="font-bold tabular-nums">{formatCurrency(res.vatKobo, 'NGN')}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Gross Invoice Total</span>
            <span className="font-bold tabular-nums">{formatCurrency(res.grossTotalKobo, 'NGN')}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">
              Less WHT Credit Note ({res.effectiveWhtRate}%
              {!hasClientTin && baseWhtRate > 0 && !res.smallBizExemptEligible ? ' · 2× No-TIN' : ''}
              {res.smallBizExemptEligible ? ' · Exempt' : ''})
            </span>
            <span className="font-bold text-[#A3E635] tabular-nums">
              -{formatCurrency(res.whtKobo, 'NGN')}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Net Cash Expected</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatCurrency(res.netCashExpectedKobo, 'NGN')}
            </span>
          </div>
        </div>

        <AppLink
          to={registerHref}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
        >
          Generate This Invoice in {brand.site_name} <ArrowRight className="h-3.5 w-3.5" />
        </AppLink>
      </div>
    </div>
  );
}

interface InvoiceDraftLine {
  id: number;
  description: string;
  qty: string;
  unitPrice: string;
}

export function FreeInvoiceGeneratorTool() {
  const brand = useSiteBrand();
  const [businessName, setBusinessName] = useState('Zest & Co. Supply Ltd');
  const [businessTin, setBusinessTin] = useState('TIN-10492811-0001');
  const [bankDetails, setBankDetails] = useState('GTBank · 0123456789 · Zest & Co. Supply Ltd');
  const [clientName, setClientName] = useState('Adeyemi Foods Nigeria Ltd');
  const [invoiceNo, setInvoiceNo] = useState('INV-2026-0042');
  const [dueDate, setDueDate] = useState('2027-01-15');
  const [applyVat, setApplyVat] = useState(true);
  const [whtRate, setWhtRate] = useState<0 | 5 | 10>(0);
  const [copied, setCopied] = useState(false);
  const [lines, setLines] = useState<InvoiceDraftLine[]>([
    { id: 1, description: 'B2B Supply & Logistics Retainer', qty: '1', unitPrice: '350000' },
    { id: 2, description: 'Packaging Materials (100 units)', qty: '2', unitPrice: '45000' },
  ]);

  const subtotalKobo = lines.reduce((sum, item) => {
    const qty = Math.max(0, Number.parseFloat(item.qty) || 0);
    const priceKobo = nairaToKobo(item.unitPrice || '0');
    return sum + Math.round(qty * priceKobo);
  }, 0);

  const taxResult = calculateVatWht({
    amountKobo: subtotalKobo,
    mode: 'exclusive',
    vatRate: applyVat ? 7.5 : 0,
    baseWhtRate: whtRate,
    hasClientTin: true,
    isSmallVendorExempt: false,
  });

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      { id: Date.now(), description: 'Additional Item / Service', qty: '1', unitPrice: '25000' },
    ]);
  };

  const updateLine = (id: number, field: keyof Omit<InvoiceDraftLine, 'id'>, value: string) => {
    setLines((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const removeLine = (id: number) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  };

  const handleCopyWhatsApp = async () => {
    const itemLines = lines
      .map(
        (l) =>
          `• ${l.description} (${l.qty} × ${formatCurrency(nairaToKobo(l.unitPrice || '0'), 'NGN')})`
      )
      .join('\n');
    const summary = [
      `*INVOICE ${invoiceNo}*`,
      `From: ${businessName}${businessTin ? ` (${businessTin})` : ''}`,
      `To: ${clientName}`,
      `Due: ${dueDate}`,
      '',
      itemLines,
      '',
      `Subtotal: ${formatCurrency(taxResult.subtotalKobo, 'NGN')}`,
      applyVat ? `VAT (7.5%): ${formatCurrency(taxResult.vatKobo, 'NGN')}` : null,
      whtRate > 0 ? `Less WHT (${whtRate}%): -${formatCurrency(taxResult.whtKobo, 'NGN')}` : null,
      `*Amount Due: ${formatCurrency(taxResult.netCashExpectedKobo, 'NGN')}*`,
      bankDetails ? `Pay to: ${bankDetails}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      {/* Left Editor (hidden on print) */}
      <div className="space-y-4 lg:col-span-6 print:hidden">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <FileText className="h-3.5 w-3.5" /> Free Branded VAT Invoice Builder
        </div>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          Create &amp; print a Nigerian invoice PDF in seconds.
        </h2>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="inv-biz-name" className="mb-1 block font-semibold text-[#3B4E44]">
              Your Business Name
            </label>
            <input
              id="inv-biz-name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="inv-biz-tin" className="mb-1 block font-semibold text-[#3B4E44]">
              Business TIN (optional)
            </label>
            <input
              id="inv-biz-tin"
              value={businessTin}
              onChange={(e) => setBusinessTin(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="inv-client-name" className="mb-1 block font-semibold text-[#3B4E44]">
              Bill To (Client Name)
            </label>
            <input
              id="inv-client-name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="inv-number" className="mb-1 block font-semibold text-[#3B4E44]">
                Invoice #
              </label>
              <input
                id="inv-number"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inv-due" className="mb-1 block font-semibold text-[#3B4E44]">
                Due Date
              </label>
              <input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-2.5 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="text-xs">
          <label htmlFor="inv-bank" className="mb-1 block font-semibold text-[#3B4E44]">
            Settlement Bank Details (NUBAN)
          </label>
          <input
            id="inv-bank"
            value={bankDetails}
            onChange={(e) => setBankDetails(e.target.value)}
            className="w-full rounded-xl border border-[#D8E2DC] px-3 py-2 font-medium focus:border-[#0B3B24] focus:outline-none"
          />
        </div>

        {/* Line Items */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#3B4E44]">Line Items</span>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1 rounded-full border border-[#D8E2DC] px-3 py-1 text-[11px] font-bold text-[#0B5D38] hover:bg-[#F8FAF9]"
            >
              <Plus className="h-3 w-3" /> Add Item
            </button>
          </div>
          {lines.map((line) => (
            <div key={line.id} className="grid grid-cols-12 gap-2">
              <input
                aria-label="Line description"
                value={line.description}
                onChange={(e) => updateLine(line.id, 'description', e.target.value)}
                className="col-span-6 rounded-xl border border-[#D8E2DC] px-2.5 py-1.5 font-medium"
              />
              <input
                aria-label="Quantity"
                type="number"
                min="0"
                value={line.qty}
                onChange={(e) => updateLine(line.id, 'qty', e.target.value)}
                className="col-span-2 rounded-xl border border-[#D8E2DC] px-2 py-1.5 text-right tabular-nums"
              />
              <input
                aria-label="Unit price in Naira"
                type="number"
                min="0"
                value={line.unitPrice}
                onChange={(e) => updateLine(line.id, 'unitPrice', e.target.value)}
                className="col-span-3 rounded-xl border border-[#D8E2DC] px-2 py-1.5 text-right tabular-nums"
              />
              <button
                type="button"
                aria-label="Remove item"
                onClick={() => removeLine(line.id)}
                className="col-span-1 flex items-center justify-center rounded-xl border border-[#E5EAE7] text-[#667085] hover:bg-[#FEF2F2] hover:text-[#B42318]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#3B4E44]">
            <input
              type="checkbox"
              checked={applyVat}
              onChange={(e) => setApplyVat(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0B3B24]"
            />
            Add 7.5% Output VAT
          </label>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#3B4E44]">WHT Deduction:</span>
            {([0, 5, 10] as const).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setWhtRate(rate)}
                className={`rounded-full border px-2.5 py-1 font-bold ${
                  whtRate === rate
                    ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                    : 'border-[#D8E2DC] text-[#0F1F17]'
                }`}
              >
                {rate}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Printable A4 Invoice Preview */}
      <div className="flex flex-col justify-between lg:col-span-6">
        <div className="rounded-2xl border border-[#D8E2DC] bg-[#FCFEFD] p-6 text-xs text-[#0F1F17] print:fixed print:inset-0 print:z-50 print:rounded-none print:border-0 print:bg-white print:p-10">
          <div className="flex items-start justify-between border-b border-[#E5EAE7] pb-4">
            <div>
              <p className="text-base font-extrabold text-[#062C1C]">{businessName || 'Your Business'}</p>
              {businessTin && <p className="text-[11px] text-[#52635A]">{businessTin}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0B5D38]">INVOICE</p>
              <p className="font-bold tabular-nums">{invoiceNo}</p>
              <p className="text-[11px] text-[#667085]">Due: {dueDate}</p>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Bill To</p>
            <p className="mt-0.5 text-sm font-bold">{clientName || 'Client Company'}</p>
          </div>

          <table className="mt-4 w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5EAE7] text-[11px] text-[#667085]">
                <th className="py-1.5">Description</th>
                <th className="py-1.5 text-right">Qty</th>
                <th className="py-1.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((row) => {
                const amt = Math.round(
                  (Number.parseFloat(row.qty) || 0) * nairaToKobo(row.unitPrice || '0')
                );
                return (
                  <tr key={row.id} className="border-b border-[#F1F5F9]">
                    <td className="py-2 pr-2 font-medium">{row.description}</td>
                    <td className="py-2 text-right tabular-nums">{row.qty}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {formatCurrency(amt, 'NGN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-4 space-y-1.5 text-right">
            <p className="text-[#52635A]">
              Subtotal:{' '}
              <span className="font-bold text-[#0F1F17] tabular-nums">
                {formatCurrency(taxResult.subtotalKobo, 'NGN')}
              </span>
            </p>
            {applyVat && (
              <p className="text-[#52635A]">
                VAT (7.5%):{' '}
                <span className="font-bold text-[#0F1F17] tabular-nums">
                  {formatCurrency(taxResult.vatKobo, 'NGN')}
                </span>
              </p>
            )}
            {whtRate > 0 && (
              <p className="text-[#52635A]">
                Less WHT ({whtRate}%):{' '}
                <span className="font-bold text-[#0B5D38] tabular-nums">
                  -{formatCurrency(taxResult.whtKobo, 'NGN')}
                </span>
              </p>
            )}
            <p className="pt-1 text-base font-extrabold text-[#062C1C] tabular-nums">
              Net Payable: {formatCurrency(taxResult.netCashExpectedKobo, 'NGN')}
            </p>
          </div>

          {bankDetails && (
            <div className="mt-5 rounded-xl bg-[#F4FBF7] p-3 text-[11px] text-[#3B4E44]">
              <span className="font-bold text-[#062C1C]">Settlement Details: </span>
              {bankDetails}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#062C1C] bg-[#062C1C] px-4 py-2.5 text-xs font-bold text-[#A3E635] hover:bg-[#0B3B24]"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => void handleCopyWhatsApp()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D8E2DC] bg-white px-4 py-2.5 text-xs font-bold text-[#0F1F17] hover:bg-[#F8FAF9]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0B5D38]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied for WhatsApp' : 'Copy for WhatsApp'}
          </button>
          <AppLink
            to="/auth?mode=register"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ECFDF3] px-4 py-2 text-xs font-bold text-[#0B5D38] hover:bg-[#D1FAE5]"
          >
            Automate reminders &amp; online Paystack links in {brand.site_name} <ArrowRight className="h-3.5 w-3.5" />
          </AppLink>
        </div>
      </div>
    </div>
  );
}
