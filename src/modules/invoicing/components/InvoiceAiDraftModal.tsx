import { AlertTriangle, CheckCircle2, FileUp, Loader2, MessageSquareText, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { apiFetch, ApiError } from '@shared/api/api';
import { getSiteBrand } from '@shared/utils/brand';
import { formatNaira } from '@shared/utils/format';
import type { DiscountType, DocumentType, TaxTreatment } from '@shared/types';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';

export interface AiDraftItem {
  catalog_item_id: string | null;
  description: string;
  quantity: number;
  unit_price_kobo: number;
  tax_treatment: TaxTreatment;
  discount_kobo: number;
}

export interface AiDraftResult {
  draft: {
    customer_id: string | null;
    matched_customer: {
      id: string;
      uuid: string;
      name: string;
      company_name: string | null;
    } | null;
    suggested_customer_name: string | null;
    document_type: DocumentType;
    issue_date: string;
    due_date: string;
    vat_rate: number;
    wht_rate: number;
    wht_category: string | null;
    discount_type: DiscountType;
    discount_value: number;
    lpo_number: string | null;
    notes: string | null;
    payment_instructions: string | null;
    chaser_paused: boolean;
    scheduled_send_at: string | null;
    items: AiDraftItem[];
  };
  warnings: string[];
  meta: {
    provider: string;
    model: string;
    latency_ms: number;
    external_ai_configured: boolean;
  };
}

const EXAMPLE_PROMPTS = [
  {
    label: 'Logistics + 7.5% VAT',
    text: 'Bill Dangote Cement for 3 haulage trucks Lagos to Abuja at ₦450k each + 7.5% VAT, LPO #DC-2026-44, due in 14 days.',
  },
  {
    label: 'Consulting + 10% WHT',
    text: 'Invoice Zenith Advisory for Q4 Financial Audit Consultancy at ₦1.2m with 7.5% VAT and 10% WHT consultancy, net 30, no reminders.',
  },
  {
    label: 'WhatsApp Order Paste',
    text: 'Proforma for Eko Events:\n25 units of Executive Catering Pack at ₦18k\n2 Sound System Rental at ₦150k\n10% discount, due in 7 days.',
  },
];

interface Props {
  open: boolean;
  onClose: () => void;
  defaultDocumentType: DocumentType;
  onApply: (result: AiDraftResult) => void;
  onQuickAddCustomer?: (suggestedName: string) => void;
}

export function InvoiceAiDraftModal({
  open,
  onClose,
  defaultDocumentType,
  onApply,
  onQuickAddCustomer,
}: Props) {
  const [prompt, setPrompt] = useState('');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiDraftResult | null>(null);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((prompt.trim().length < 2 && !documentFile) || loading) return;
    setLoading(true);
    setError(null);
    try {
      let res: AiDraftResult;
      if (documentFile) {
        const formData = new FormData();
        formData.append('document', documentFile);
        if (prompt.trim()) formData.append('prompt', prompt.trim());
        formData.append('document_type', defaultDocumentType);
        formData.append('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
        res = await apiFetch<AiDraftResult>('/invoices/ai/draft', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await apiFetch<AiDraftResult>('/invoices/ai/draft', {
          method: 'POST',
          body: JSON.stringify({
            prompt: prompt.trim(),
            document_type: defaultDocumentType,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        });
      }
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to generate invoice draft.');
    } finally {
      setLoading(false);
    }
  };

  const estimatedSubtotalKobo = (result?.draft.items ?? []).reduce(
    (sum, item) => sum + Math.round(item.quantity * item.unit_price_kobo) - (item.discount_kobo || 0),
    0
  );

  const providerLabel =
    result?.meta.provider === 'gemini'
      ? `Gemini (${result.meta.model})`
      : result?.meta.provider === 'openai'
        ? `OpenAI (${result.meta.model})`
        : `${getSiteBrand().site_name} Smart Parser`;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      title="Draft Invoice with AI"
      subtitle="Describe the invoice in plain English or paste a WhatsApp order — review before applying."
    >
      <div className="space-y-4">
        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-3">
          <div>
            <label className={LABEL_CLASS}>Describe the invoice or paste a client message</label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='e.g. "Bill Apex Logistics 3 haulage trips at ₦450k + 7.5% VAT, LPO #AX-102, due in 14 days"'
              className={`${INPUT_CLASS} resize-y`}
              maxLength={3000}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#344054] hover:text-[#0B5D38]">
              <FileUp className="h-4 w-4 text-[#0B5D38]" />
              <span>{documentFile ? documentFile.name : 'Snap / Upload LPO Photo or PDF (optional)'}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                className="hidden"
                onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {documentFile && (
              <button
                type="button"
                onClick={() => setDocumentFile(null)}
                className="text-[11px] font-semibold text-rose-600 hover:underline"
              >
                Remove
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#667085]">Try an example:</span>
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setPrompt(ex.text);
                  setError(null);
                }}
                className="rounded-full border border-[#D0D5DD] bg-[#F9FAFB] px-2.5 py-1 text-[11px] font-medium text-[#344054] transition hover:border-[#0B5D38] hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
              >
                {ex.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || prompt.trim().length < 4}
              className={BTN_PRIMARY}
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5" />
                  {result ? 'Regenerate Draft' : 'Generate Draft'}
                </>
              )}
            </button>
          </div>
        </form>

        {result && (
          <div className="space-y-3 rounded-xl border border-[#CDEFD2] bg-[#F4FBF7]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#062C1C]">
                <CheckCircle2 className="h-4 w-4 text-[#0B5D38]" />
                <span>Extracted Draft Preview</span>
              </div>
              <span className="rounded-full border border-[#CDEFD2] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#067647]">
                {providerLabel} · {result.meta.latency_ms}ms
              </span>
            </div>

            {/* Key metadata grid */}
            <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-[#E2F0E8] bg-white p-3 text-xs sm:grid-cols-4">
              <div>
                <div className="text-[11px] text-[#667085]">Customer</div>
                {result.draft.matched_customer ? (
                  <div className="mt-0.5 font-semibold text-[#101828]">
                    {result.draft.matched_customer.company_name || result.draft.matched_customer.name}
                  </div>
                ) : (
                  <div className="mt-0.5 flex items-center gap-1 font-medium text-amber-700">
                    <span>{result.draft.suggested_customer_name || 'Not matched'}</span>
                  </div>
                )}
              </div>
              <div>
                <div className="text-[11px] text-[#667085]">Document</div>
                <div className="mt-0.5 font-semibold capitalize text-[#101828]">
                  {result.draft.document_type}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#667085]">Due Date</div>
                <div className="mt-0.5 font-semibold tabular-nums text-[#101828]">
                  {result.draft.due_date}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#667085]">Tax</div>
                <div className="mt-0.5 font-semibold tabular-nums text-[#101828]">
                  VAT {result.draft.vat_rate}%{result.draft.wht_rate > 0 ? ` · WHT ${result.draft.wht_rate}%` : ''}
                </div>
              </div>
            </div>

            {/* Line Items Preview */}
            <div className="overflow-hidden rounded-lg border border-[#E2F0E8] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] uppercase text-[#667085]">
                  <tr>
                    <th className="px-3 py-2">Description</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit Price</th>
                    <th className="px-3 py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0]">
                  {result.draft.items.map((item, idx) => (
                    <tr key={`${item.description}-${idx}`}>
                      <td className="px-3 py-2 font-medium text-[#101828]">{item.description}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#4B5563]">{item.quantity}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#4B5563]">
                        {formatNaira(item.unit_price_kobo)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#101828]">
                        {formatNaira(Math.round(item.quantity * item.unit_price_kobo) - (item.discount_kobo || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs">
                <div className="flex flex-wrap gap-2 text-[11px] text-[#667085]">
                  {result.draft.lpo_number && <span>LPO: {result.draft.lpo_number}</span>}
                  {result.draft.discount_type !== 'none' && (
                    <span>
                      Discount:{' '}
                      {result.draft.discount_type === 'percent'
                        ? `${result.draft.discount_value}%`
                        : formatNaira(Math.round(result.draft.discount_value * 100))}
                    </span>
                  )}
                  {result.draft.chaser_paused && <span>Reminders: Off</span>}
                </div>
                <div className="font-bold tabular-nums text-[#101828]">
                  Est. Subtotal: {formatNaira(estimatedSubtotalKobo)}
                </div>
              </div>
            </div>

            {result.warnings.length > 0 && (
              <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {!result.draft.matched_customer && result.draft.suggested_customer_name && onQuickAddCustomer ? (
                <button
                  type="button"
                  onClick={() => {
                    onApply(result);
                    onClose();
                    onQuickAddCustomer(result.draft.suggested_customer_name!);
                  }}
                  className={BTN_SECONDARY}
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#0B5D38]" />
                  Apply &amp; Quick-Add &ldquo;{result.draft.suggested_customer_name}&rdquo;
                </button>
              ) : (
                <span className="text-[11px] text-[#667085]">
                  Nothing is saved or sent until you review and submit the form.
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  onApply(result);
                  onClose();
                }}
                className={BTN_PRIMARY}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Apply to Invoice Form
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
