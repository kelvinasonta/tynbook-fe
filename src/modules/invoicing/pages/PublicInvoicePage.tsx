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
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { PaymentStatusBadge } from '@shared/components/StatusBadge';
import {
  BTN_DARK,
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { apiFetch, ApiError } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { formatCurrency, formatDate, getCustomerDisplayName, koboToNairaInput, nairaToKobo } from '@shared/utils/format';
import { sanitizeExternalUrl } from '@shared/utils/urlSafety';
import type { Invoice, PublicAuthenticityMeta } from '@shared/types';

export function PublicInvoicePage() {
  const brand = useSiteBrand();
  const { token } = useParams<{ token: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [authenticity, setAuthenticity] = useState<PublicAuthenticityMeta | null>(null);
  const [onlinePayment, setOnlinePayment] = useState<{
    enabled: boolean;
    provider: 'paystack' | 'bachs' | null;
    available_providers: Array<'paystack' | 'bachs'>;
  } | null>(null);
  const [startingCheckout, setStartingCheckout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedAcct, setCopiedAcct] = useState(false);

  const [amountNaira, setAmountNaira] = useState('');
  const [payerName, setPayerName] = useState('');
  const [reference, setReference] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [quoteSigName, setQuoteSigName] = useState('');
  const [quoteSigTitle, setQuoteSigTitle] = useState('');
  const [quoteLpo, setQuoteLpo] = useState('');
  const [quoteCounterNotes, setQuoteCounterNotes] = useState('');
  const [quoteShowCounter, setQuoteShowCounter] = useState(false);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteFeedback, setQuoteFeedback] = useState<string | null>(null);
  const [convertedToken, setConvertedToken] = useState<string | null>(null);
  const amtId = useId();
  const payerId = useId();
  const refId = useId();

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiFetch<{
      invoice: Invoice;
      authenticity?: PublicAuthenticityMeta;
      online_payment?: {
        enabled: boolean;
        provider: 'paystack' | 'bachs' | null;
        available_providers: Array<'paystack' | 'bachs'>;
      };
    }>(`/public/invoices/${token}`)
      .then((res) => {
        if (!active) return;
        setInvoice(res.invoice);
        setAuthenticity(res.authenticity ?? null);
        setOnlinePayment(res.online_payment ?? null);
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

  const handleOnlineCheckout = async (provider?: 'paystack' | 'bachs') => {
    if (!token || startingCheckout) return;
    setError(null);
    setStartingCheckout(true);
    try {
      const res = await apiFetch<{ authorization_url: string }>(`/public/invoices/${token}/checkout`, {
        method: 'POST',
        body: JSON.stringify(provider ? { provider } : {}),
      });
      if (res.authorization_url) {
        window.location.assign(res.authorization_url);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to start online checkout.');
    } finally {
      setStartingCheckout(false);
    }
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
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] px-4 py-12">
        <div className="w-full max-w-3xl space-y-5 animate-pulse">
          <div className="h-24 rounded-2xl border border-[#EAECF0] bg-white" />
          <div className="h-[420px] rounded-2xl border border-[#EAECF0] bg-white" />
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#F9FAFB] px-4 py-6 sm:px-6 sm:py-8">
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between">
          <Link to="/" className="inline-flex items-center">
            <img
              src={brand.logo_url}
              alt={brand.site_name}
              className="h-7 w-auto object-contain"
            />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAECF0] bg-white px-3 py-1 text-[11px] font-medium text-[#667085]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D38]" />
            Secure Invoice Portal
          </span>
        </header>

        <main className="mx-auto my-auto w-full max-w-md py-12">
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-2xs sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#EAECF0] bg-[#F9FAFB] text-[#101828]">
              <FileX2 className="h-5 w-5" />
            </div>

            <h1 className="mt-5 text-xl font-bold tracking-tight text-[#101828]">
              This invoice is unavailable
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#667085] sm:text-[13px]">
              The link you followed may have expired, been withdrawn by the issuing business, or contain a typo.
            </p>

            <div className="mt-6 divide-y divide-[#F0F1F3] rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-[#667085]">Status</span>
                <span className="font-medium text-[#101828] tabular-nums">404 · Not found</span>
              </div>
              {token && (
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span className="shrink-0 text-[#667085]">Reference</span>
                  <span className="truncate font-mono text-[11px] text-[#4B5563]">{token}</span>
                </div>
              )}
            </div>

            <p className="mt-5 text-[11px] leading-relaxed text-[#667085]">
              If you expected to pay an invoice here, ask the sender to share an updated payment link.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#F0F1F3] pt-5">
              <Link to="/" className={`${BTN_PRIMARY} flex-1 justify-center`}>
                Go to {brand.site_name}
              </Link>
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-4 py-2.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>
          </div>
        </main>

        <footer className="mx-auto flex w-full max-w-3xl items-center justify-center text-[11px] text-[#667085]">
          Powered by {brand.site_name} · Verified Business Invoicing
        </footer>
      </div>
    );
  }

  const safePaystackUrl = sanitizeExternalUrl(invoice.business?.paystack_payment_link);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F9FAFB] px-3 py-6 sm:px-4 sm:py-12">
      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5 sm:space-y-6">
        {authenticity?.verified_record && (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#CDEFD2] bg-[#F4FBF7] p-4 text-xs text-[#067647] sm:px-5 sm:py-4">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 space-y-1">
                <div className="break-words font-bold text-[#101828]">
                  Verified {brand.site_name} Document · {invoice.invoice_number}
                </div>
                <div className="break-words text-[#0B5D38]">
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
                  ? 'border-[#CDEFD2] bg-white text-[#067647]'
                  : 'border-[#EAECF0] bg-white text-[#4B5563]'
              }`}
            >
              {authenticity.official_government_clearance
                ? `MBS IRN: ${authenticity.einvoice_irn}`
                : 'Readiness / Local QR'}
            </span>
          </div>
        )}

        <div className="min-w-0 overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white p-4 shadow-xs sm:p-8">
          <DocumentTemplateSheet
            template={invoice.template}
            business={invoice.business}
            mode={invoice.status === 'draft' ? 'quotation' : 'invoice'}
            invoice={invoice}
          />
        </div>

        {/* Interactive Quote Add-Ons, E-Signature Acceptance & Counter-Offer */}
        {invoice.document_type && invoice.document_type !== 'invoice' && invoice.status !== 'void' && (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs space-y-5">
            {invoice.items && invoice.items.some((it) => it.is_optional) && (
              <div className="space-y-2.5">
                <h2 className="text-sm font-bold text-[#101828]">Optional Add-Ons</h2>
                <p className="text-xs text-[#667085]">
                  Select any optional items you would like included in this quote. Totals update automatically.
                </p>
                <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0]">
                  {invoice.items
                    .filter((it) => it.is_optional)
                    .map((it) => {
                      const checked = it.is_selected !== false;
                      return (
                        <label
                          key={it.id ?? it.description}
                          className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#F9FAFB]"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={quoteBusy || invoice.approval_status === 'converted'}
                              onChange={(e) => {
                                if (!token || !invoice.items) return;
                                const currentSelected = invoice.items
                                  .filter((x) => x.is_optional && (x.id === it.id ? e.target.checked : x.is_selected !== false))
                                  .map((x) => x.id)
                                  .filter((id): id is number => typeof id === 'number');
                                setQuoteBusy(true);
                                setQuoteFeedback(null);
                                void apiFetch<{ invoice: Invoice }>(`/public/invoices/${token}/quote-options`, {
                                  method: 'POST',
                                  body: JSON.stringify({ selected_item_ids: currentSelected }),
                                })
                                  .then((res) => setInvoice(res.invoice))
                                  .catch((err) =>
                                    setQuoteFeedback(err instanceof ApiError ? err.message : 'Unable to update options.'),
                                  )
                                  .finally(() => setQuoteBusy(false));
                              }}
                              className="h-4 w-4 accent-[#0B5D38]"
                            />
                            <div>
                              <div className="font-semibold text-[#101828]">{it.description}</div>
                              <div className="text-[11px] text-[#667085]">Qty {it.quantity}</div>
                            </div>
                          </div>
                          <span className="font-bold text-[#101828] tabular-nums">
                            {formatCurrency(it.line_total_kobo ?? it.unit_price_kobo, invoice.currency ?? 'NGN')}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            )}

            {quoteFeedback && (
              <div className="rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] px-3.5 py-2.5 text-xs font-medium text-[#0B5D38]">
                {quoteFeedback}
              </div>
            )}

            {convertedToken && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CDE7D8] bg-[#EAF6EF] p-4 text-xs">
                <span className="font-semibold text-[#0B5D38]">
                  Quote signed &amp; converted to an invoice! Proceed to payment:
                </span>
                <Link to={`/i/${convertedToken}`} className={`${BTN_DARK} shrink-0`}>
                  Open &amp; Pay Invoice
                </Link>
              </div>
            )}

            {invoice.accepted_signature_name ? (
              <div className="rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] p-4 text-xs text-[#101828]">
                <div className="font-bold text-[#0B5D38]">Signed &amp; Accepted</div>
                <div className="mt-1">
                  Signed by <strong>{invoice.accepted_signature_name}</strong>
                  {invoice.accepted_signature_title ? ` (${invoice.accepted_signature_title})` : ''}
                </div>
              </div>
            ) : (
              invoice.approval_status !== 'converted' && (
                <div className="space-y-4 border-t border-[#EAECF0] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#101828]">Accept &amp; E-Sign Quote</h3>
                      <p className="text-xs text-[#667085]">
                        Type your full name to digitally sign this quote and generate your payable invoice.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuoteShowCounter((v) => !v)}
                      className="text-xs font-semibold text-[#0B5D38] hover:underline"
                    >
                      {quoteShowCounter ? 'Hide Adjustment Form' : 'Request Adjustment / Counter-Offer'}
                    </button>
                  </div>

                  {quoteShowCounter ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!token || quoteCounterNotes.trim().length < 4) return;
                        setQuoteBusy(true);
                        setQuoteFeedback(null);
                        void apiFetch<{ invoice: Invoice }>(`/public/invoices/${token}/quote-counter`, {
                          method: 'POST',
                          body: JSON.stringify({ notes: quoteCounterNotes.trim() }),
                        })
                          .then((res) => {
                            setInvoice(res.invoice);
                            setQuoteCounterNotes('');
                            setQuoteShowCounter(false);
                            setQuoteFeedback('Your adjustment request has been sent to the supplier.');
                          })
                          .catch((err) =>
                            setQuoteFeedback(err instanceof ApiError ? err.message : 'Unable to send counter-offer.'),
                          )
                          .finally(() => setQuoteBusy(false));
                      }}
                      className="space-y-3"
                    >
                      <textarea
                        rows={3}
                        value={quoteCounterNotes}
                        onChange={(e) => setQuoteCounterNotes(e.target.value)}
                        placeholder="Describe your requested change (e.g. 'Can we adjust quantity to 15 units?')"
                        className="w-full rounded-xl border border-[#D0D5DD] px-3 py-2 text-xs text-[#101828] outline-none focus:border-[#0B5D38]"
                      />
                      <button
                        type="submit"
                        disabled={quoteBusy || quoteCounterNotes.trim().length < 4}
                        className={BTN_DARK}
                      >
                        {quoteBusy ? 'Sending...' : 'Send Adjustment Request'}
                      </button>
                    </form>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!token || quoteSigName.trim().length < 2) return;
                        setQuoteBusy(true);
                        setQuoteFeedback(null);
                        void apiFetch<{ invoice: Invoice; converted_invoice?: { public_token?: string } | null }>(
                          `/public/invoices/${token}/quote-accept`,
                          {
                            method: 'POST',
                            body: JSON.stringify({
                              signature_name: quoteSigName.trim(),
                              signature_title: quoteSigTitle.trim() || null,
                              lpo_number: quoteLpo.trim() || null,
                              auto_convert: true,
                            }),
                          },
                        )
                          .then((res) => {
                            setInvoice(res.invoice);
                            if (res.converted_invoice?.public_token) {
                              setConvertedToken(res.converted_invoice.public_token);
                            }
                            setQuoteFeedback('Quote signed and accepted!');
                          })
                          .catch((err) =>
                            setQuoteFeedback(err instanceof ApiError ? err.message : 'Unable to accept quote.'),
                          )
                          .finally(() => setQuoteBusy(false));
                      }}
                      className="grid gap-3 sm:grid-cols-3"
                    >
                      <input
                        value={quoteSigName}
                        onChange={(e) => setQuoteSigName(e.target.value)}
                        placeholder="Full Name (E-Signature) *"
                        className="rounded-xl border border-[#D0D5DD] px-3 py-2 text-xs text-[#101828] outline-none focus:border-[#0B5D38]"
                      />
                      <input
                        value={quoteSigTitle}
                        onChange={(e) => setQuoteSigTitle(e.target.value)}
                        placeholder="Role / Title (optional)"
                        className="rounded-xl border border-[#D0D5DD] px-3 py-2 text-xs text-[#101828] outline-none focus:border-[#0B5D38]"
                      />
                      <input
                        value={quoteLpo}
                        onChange={(e) => setQuoteLpo(e.target.value)}
                        placeholder="LPO / PO # (optional)"
                        className="rounded-xl border border-[#D0D5DD] px-3 py-2 text-xs text-[#101828] outline-none focus:border-[#0B5D38]"
                      />
                      <div className="sm:col-span-3">
                        <button
                          type="submit"
                          disabled={quoteBusy || quoteSigName.trim().length < 2}
                          className={BTN_DARK}
                        >
                          {quoteBusy ? 'Signing...' : 'Sign & Accept Quote'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )
            )}
          </div>
        )}

        {invoice.early_discount_eligible &&
          (invoice.early_discount_potential_kobo ?? 0) > 0 &&
          invoice.balance_kobo > 0 && (
            <div className="rounded-2xl border border-[#CDEFD2] bg-[#F4FBF7] p-4 text-xs text-[#067647]">
              <strong>Early Payment Discount Available:</strong> Pay by{' '}
              <span className="font-semibold">{invoice.early_discount_deadline}</span> to save{' '}
              <span className="font-semibold tabular-nums">
                {formatCurrency(invoice.early_discount_potential_kobo ?? 0, invoice.currency ?? 'NGN')}
              </span>{' '}
              ({invoice.early_discount_rate}% off — settle{' '}
              <span className="font-bold tabular-nums">
                {formatCurrency(
                  Math.max(
                    0,
                    invoice.balance_kobo - (invoice.early_discount_potential_kobo ?? 0)
                  ),
                  invoice.currency ?? 'NGN'
                )}
              </span>
              ).
            </div>
          )}

        {(invoice.late_fee_kobo ?? 0) > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
            <strong>Overdue Late Fee Included:</strong>{' '}
            <span className="font-semibold tabular-nums">
              {formatCurrency(invoice.late_fee_kobo ?? 0, invoice.currency ?? 'NGN')}
            </span>{' '}
            has been applied under the invoice late-payment policy.
          </div>
        )}

        {/* Payment Options */}
        {invoice.balance_kobo > 0 && invoice.status !== 'void' && (
          <div className="grid min-w-0 gap-4 sm:gap-6 md:grid-cols-2">
            <div className={`${CARD_CLASS} min-w-0 space-y-4 rounded-2xl p-4 sm:p-6`}>
              <div className="flex items-center gap-2">
                <Landmark className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                <h2 className="text-sm font-bold text-[#101828]">Option 1: Nigerian Bank Transfer</h2>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} min-w-0 space-y-2.5 p-3.5 text-sm sm:p-4`}>
                <div className="min-w-0">
                  <div className="text-xs text-[#667085]">Bank</div>
                  <div className="break-words font-semibold text-[#101828]">
                    {invoice.business?.bank_name || 'Not configured'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-[#667085]">Account Number</div>
                    <div className="break-all font-mono text-lg font-bold text-[#101828]">
                      {invoice.business?.account_number || '—'}
                    </div>
                  </div>
                  {invoice.business?.account_number && (
                    <button
                      type="button"
                      onClick={copyAccount}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB]"
                    >
                      {copiedAcct ? <Check className="h-3.5 w-3.5 text-[#0B5D38]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedAcct ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-[#667085]">Account Name</div>
                  <div className="break-words font-medium text-[#101828]">{invoice.business?.account_name}</div>
                </div>
              </div>

              {onlinePayment?.enabled && onlinePayment.provider ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={startingCheckout}
                    onClick={() => void handleOnlineCheckout(onlinePayment.provider ?? undefined)}
                    className={`${BTN_DARK} w-full justify-center`}
                  >
                    <CreditCard className="h-4 w-4 shrink-0" />
                    {startingCheckout
                      ? 'Redirecting to checkout...'
                      : `Pay Online via ${onlinePayment.provider === 'bachs' ? 'Bachs' : 'Paystack'}`}
                  </button>
                  {onlinePayment.available_providers.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {onlinePayment.available_providers
                        .filter((p) => p !== onlinePayment.provider)
                        .map((alt) => (
                          <button
                            key={alt}
                            type="button"
                            disabled={startingCheckout}
                            onClick={() => void handleOnlineCheckout(alt)}
                            className="w-full rounded-lg border border-[#EAECF0] bg-white px-3 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB]"
                          >
                            Or pay with {alt === 'bachs' ? 'Bachs' : 'Paystack'}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                safePaystackUrl && (
                  <a
                    href={safePaystackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${BTN_DARK} w-full text-center`}
                  >
                    <CreditCard className="h-4 w-4 shrink-0" /> Pay Online via Paystack <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )
              )}
            </div>

            <div className={`${CARD_CLASS} min-w-0 rounded-2xl p-4 sm:p-6`}>
              <h2 className="text-sm font-bold text-[#101828]">Option 2: Submit Transfer Proof</h2>
              <p className="mt-1 text-xs text-[#667085]">
                Already transferred? Enter your bank reference so the finance team can confirm quickly.
              </p>

              {submittedMsg && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#CDEFD2] bg-[#F4FBF7] p-3 text-xs font-medium text-[#067647]">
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

        {invoice.milestones && invoice.milestones.length > 0 && (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-[#101828]">Payment Milestones</h2>
            <div className="mt-3 divide-y divide-[#EAECF0]">
              {invoice.milestones.map((m) => (
                <div key={m.uuid} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-[#101828]">{m.title}</div>
                    <div className="text-[11px] text-[#667085]">
                      {m.percentage ? `${m.percentage}% · ` : ''}
                      Due {formatDate(m.due_date)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#101828] tabular-nums">
                      {formatCurrency(m.amount_kobo, invoice.currency ?? 'NGN')}
                    </div>
                    <span className="text-[10px] font-semibold uppercase text-[#667085]">{m.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {invoice.credit_notes && invoice.credit_notes.length > 0 && (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-[#101828]">Credit Notes Applied</h2>
            <div className="mt-3 divide-y divide-[#EAECF0]">
              {invoice.credit_notes.map((cn) => (
                <div key={cn.uuid} className="flex items-center justify-between py-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-[#101828]">{cn.credit_note_number}</span>
                    <span className="text-[#667085]"> — {cn.reason}</span>
                  </div>
                  <span className="font-bold text-[#0B5D38] tabular-nums">
                    -{formatCurrency(cn.total_kobo, invoice.currency ?? 'NGN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {invoice.payments && invoice.payments.length > 0 && (
          <div className={`${CARD_CLASS} min-w-0 rounded-2xl p-4 sm:p-6`}>
            <h2 className="text-sm font-bold text-[#101828]">Recorded Payments</h2>
            <div className="mt-3 space-y-2.5">
              {invoice.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] pb-2.5 text-xs last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0 break-words">
                    <span className="font-semibold text-[#101828] tabular-nums">
                      {formatCurrency(p.amount_kobo, invoice.currency ?? 'NGN')}
                    </span>{' '}
                    · <span className="break-all font-mono text-[#667085]">{p.reference || p.method}</span>
                    {p.status === 'confirmed' && p.receipt && (
                      <>
                        {' '}
                        ·{' '}
                        <a
                          href={`/r/${p.receipt.public_token}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all font-mono font-semibold text-[#0B5D38] hover:underline"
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

        <p className="text-center text-xs text-[#9CA3AF]">Powered by {brand.site_name}</p>
      </div>
    </div>
  );
}
