import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileX2,
  Landmark,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { DocumentTemplateSheet } from '../components/DocumentTemplateSheet';
import { PaymentStatusBadge } from '../components/StatusBadge';
import {
  BTN_DARK,
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { apiFetch, ApiError } from '../lib/api';
import { formatNaira, getCustomerDisplayName, koboToNairaInput, nairaToKobo } from '../lib/format';
import { sanitizeExternalUrl } from '../lib/urlSafety';
import type { Invoice, PublicAuthenticityMeta } from '../types';

export function PublicInvoicePage() {
  const { token } = useParams<{ token: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [authenticity, setAuthenticity] = useState<PublicAuthenticityMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedAcct, setCopiedAcct] = useState(false);

  const [amountNaira, setAmountNaira] = useState('');
  const [payerName, setPayerName] = useState('');
  const [reference, setReference] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const amtId = useId();
  const payerId = useId();
  const refId = useId();

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiFetch<{ invoice: Invoice; authenticity?: PublicAuthenticityMeta }>(`/public/invoices/${token}`)
      .then((res) => {
        if (!active) return;
        setInvoice(res.invoice);
        setAuthenticity(res.authenticity ?? null);
        setAmountNaira(koboToNairaInput(res.invoice.balance_kobo));
        setPayerName(getCustomerDisplayName(res.invoice.customer, ''));
      })
      .catch(() => {
        if (!active) return;
        setInvoice(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, reloadTick]);

  const copyAccount = () => {
    if (!invoice?.business?.account_number) return;
    void navigator.clipboard.writeText(invoice.business.account_number);
    setCopiedAcct(true);
    setTimeout(() => setCopiedAcct(false), 2000);
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSubmittedMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>(`/public/invoices/${token}/transfer-proof`, {
        method: 'POST',
        body: JSON.stringify({
          amount_kobo: nairaToKobo(amountNaira),
          payer_name: payerName,
          reference,
        }),
      });
      setSubmittedMsg(res.message);
      setReference('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit proof.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-12">
        <div className="w-full max-w-3xl space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl border border-[#EBECEE] bg-white" />
          <div className="h-[420px] rounded-2xl border border-[#EBECEE] bg-white" />
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#FAFAFA] px-4 py-6 sm:px-6 sm:py-8">
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between">
          <Link to="/welcome" className="inline-flex items-center gap-2 text-[#1B212D]">
            <BrandMark size="sm" tone="dark" />
            <span className="text-sm font-extrabold tracking-tight">TynBook</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EBECEE] bg-white px-3 py-1 text-[11px] font-medium text-[#787D86]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#29A073]" />
            Secure Invoice Portal
          </span>
        </header>

        <main className="mx-auto my-auto w-full max-w-md py-12">
          <div className="rounded-2xl border border-[#EBECEE] bg-white p-6 shadow-2xs sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EBECEE] bg-[#F8F9FA] text-[#1B212D]">
              <FileX2 className="h-5 w-5" />
            </div>

            <h1 className="mt-5 text-xl font-bold tracking-tight text-[#1B212D]">
              This invoice is unavailable
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#787D86] sm:text-[13px]">
              The link you followed may have expired, been withdrawn by the issuing business, or contain a typo.
            </p>

            <div className="mt-6 divide-y divide-[#F0F1F3] rounded-xl border border-[#EBECEE] bg-[#F8F9FA] px-4 text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#787D86]">Status</span>
                <span className="font-medium text-[#1B212D] tabular-nums">404 · Not found</span>
              </div>
              {token && (
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="shrink-0 text-[#787D86]">Reference</span>
                  <span className="truncate font-mono text-[11px] text-[#4B5563]">{token}</span>
                </div>
              )}
            </div>

            <p className="mt-5 text-[11px] leading-relaxed text-[#929EAE]">
              If you expected to pay an invoice here, ask the sender to share an updated payment link.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#F0F1F3] pt-5">
              <Link to="/welcome" className={`${BTN_PRIMARY} flex-1 justify-center`}>
                Go to TynBook
              </Link>
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EBECEE] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B212D] transition hover:bg-[#F8F9FA]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>
          </div>
        </main>

        <footer className="mx-auto flex w-full max-w-3xl items-center justify-center text-[11px] text-[#929EAE]">
          Powered by TynBook · Verified Business Invoicing
        </footer>
      </div>
    );
  }

  const safePaystackUrl = sanitizeExternalUrl(invoice.business?.paystack_payment_link);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAFAFA] px-3 py-6 sm:px-4 sm:py-12">
      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5 sm:space-y-6">
        {authenticity?.verified_record && (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#CDEFD2] bg-[#F1FBEF] p-4 text-xs text-[#1E7E45] sm:px-5 sm:py-4">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 space-y-1">
                <div className="break-words font-bold text-[#1B212D]">
                  Verified TynBook Document · {invoice.invoice_number}
                </div>
                <div className="break-words text-[#1E7E45]">
                  Issuer: <strong>{authenticity.issuer_name}</strong>
                  {authenticity.issuer_tin && ` · TIN: ${authenticity.issuer_tin}`}
                  {authenticity.issuer_rc_number && ` · RC: ${authenticity.issuer_rc_number}`}
                </div>
                <div className="break-all font-mono text-[10px] text-[#4B5563]">
                  SHA-256 Digest: {authenticity.document_hash.slice(0, 24)}…
                </div>
                <div className="break-words text-[11px] text-[#4B5563]">
                  {authenticity.verification_note}
                </div>
              </div>
            </div>
            <span
              className={`max-w-full break-all rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                authenticity.official_government_clearance
                  ? 'border-[#CDEFD2] bg-white text-[#1E7E45]'
                  : 'border-[#EBECEE] bg-white text-[#4B5563]'
              }`}
            >
              {authenticity.official_government_clearance
                ? `MBS IRN: ${authenticity.einvoice_irn}`
                : 'Readiness / Local QR'}
            </span>
          </div>
        )}

        <div className="min-w-0 overflow-x-auto rounded-2xl border border-[#EBECEE] bg-white p-4 shadow-xs sm:p-8">
          <DocumentTemplateSheet
            template={invoice.template}
            business={invoice.business}
            mode={invoice.status === 'draft' ? 'quotation' : 'invoice'}
            invoice={invoice}
          />
        </div>

        {invoice.early_discount_eligible &&
          (invoice.early_discount_potential_kobo ?? 0) > 0 &&
          invoice.balance_kobo > 0 && (
            <div className="rounded-2xl border border-[#CDEFD2] bg-[#F1FBEF] p-4 text-xs text-[#1E7E45]">
              <strong>Early Payment Discount Available:</strong> Pay by{' '}
              <span className="font-semibold">{invoice.early_discount_deadline}</span> to save{' '}
              <span className="font-semibold tabular-nums">
                {formatNaira(invoice.early_discount_potential_kobo ?? 0)}
              </span>{' '}
              ({invoice.early_discount_rate}% off — settle{' '}
              <span className="font-bold tabular-nums">
                {formatNaira(
                  Math.max(
                    0,
                    invoice.balance_kobo - (invoice.early_discount_potential_kobo ?? 0)
                  )
                )}
              </span>
              ).
            </div>
          )}

        {(invoice.late_fee_kobo ?? 0) > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <strong>Overdue Late Fee Included:</strong>{' '}
            <span className="font-semibold tabular-nums">
              {formatNaira(invoice.late_fee_kobo ?? 0)}
            </span>{' '}
            has been applied under the invoice late-payment policy.
          </div>
        )}

        {/* Payment Options */}
        {invoice.balance_kobo > 0 && invoice.status !== 'void' && (
          <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2">
            <div className={`${CARD_CLASS} min-w-0 space-y-4 rounded-2xl p-4 sm:p-6`}>
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 shrink-0 text-[#29A073]" />
                <h2 className="text-sm font-bold text-[#1B212D]">Option 1: Nigerian Bank Transfer</h2>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} min-w-0 space-y-2.5 p-3.5 text-sm sm:p-4`}>
                <div className="min-w-0">
                  <div className="text-xs text-[#787D86]">Bank</div>
                  <div className="break-words font-semibold text-[#1B212D]">
                    {invoice.business?.bank_name || 'Not configured'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-[#787D86]">Account Number</div>
                    <div className="break-all font-mono text-lg font-bold text-[#1B212D]">
                      {invoice.business?.account_number || '—'}
                    </div>
                  </div>
                  {invoice.business?.account_number && (
                    <button
                      type="button"
                      onClick={copyAccount}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B212D] hover:bg-[#F8F9FA]"
                    >
                      {copiedAcct ? <Check className="h-3.5 w-3.5 text-[#29A073]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedAcct ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-[#787D86]">Account Name</div>
                  <div className="break-words font-medium text-[#1B212D]">{invoice.business?.account_name}</div>
                </div>
              </div>

              {safePaystackUrl && (
                <a
                  href={safePaystackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${BTN_DARK} w-full text-center`}
                >
                  <CreditCard className="h-4 w-4 shrink-0" /> Pay Online via Paystack <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
            </div>

            <div className={`${CARD_CLASS} min-w-0 rounded-2xl p-4 sm:p-6`}>
              <h2 className="text-sm font-bold text-[#1B212D]">Option 2: Submit Transfer Proof</h2>
              <p className="mt-1 text-xs text-[#787D86]">
                Already transferred? Enter your bank reference so the finance team can confirm quickly.
              </p>

              {submittedMsg && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#CDEFD2] bg-[#F1FBEF] p-3 text-xs font-medium text-[#1E7E45]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{submittedMsg}</span>
                </div>
              )}
              {error && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmitProof} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor={amtId} className={LABEL_CLASS}>
                    Amount Paid (₦) *
                  </label>
                  <input
                    id={amtId}
                    type="number"
                    step="0.01"
                    required
                    value={amountNaira}
                    onChange={(e) => setAmountNaira(e.target.value)}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor={payerId} className={LABEL_CLASS}>
                    Sender / Account Name *
                  </label>
                  <input
                    id={payerId}
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor={refId} className={LABEL_CLASS}>
                    Bank Session / Reference ID *
                  </label>
                  <input
                    id={refId}
                    required
                    placeholder="e.g. OPAY-20261124-9912"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <button type="submit" disabled={submitting} className={`${BTN_PRIMARY} w-full py-3`}>
                  {submitting ? 'Submitting...' : 'I Have Paid — Notify Business'}
                </button>
              </form>
            </div>
          </div>
        )}

        {invoice.payments && invoice.payments.length > 0 && (
          <div className={`${CARD_CLASS} min-w-0 rounded-2xl p-4 sm:p-6`}>
            <h2 className="text-sm font-bold text-[#1B212D]">Recorded Payments</h2>
            <div className="mt-3 space-y-2.5">
              {invoice.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F2F4] pb-2.5 text-xs last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0 break-words">
                    <span className="font-semibold text-[#1B212D] tabular-nums">
                      {formatNaira(p.amount_kobo)}
                    </span>{' '}
                    · <span className="break-all font-mono text-[#787D86]">{p.reference || p.method}</span>
                    {p.status === 'confirmed' && p.receipt && (
                      <>
                        {' '}
                        ·{' '}
                        <a
                          href={`/r/${p.receipt.public_token}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all font-mono font-semibold text-[#29A073] hover:underline"
                        >
                          {p.receipt.receipt_number}
                        </a>
                      </>
                    )}
                  </div>
                  <PaymentStatusBadge status={p.status} />
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-[#9CA3AF]">Powered by TynBook</p>
      </div>
    </div>
  );
}
