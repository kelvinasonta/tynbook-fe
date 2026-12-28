import { ArrowUpRight, CheckCircle2, FileText, Receipt, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira } from '@shared/utils/format';

interface PortalPayload {
  business: {
    name: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    logo_url?: string | null;
    brand_color?: string;
  };
  customer: {
    name: string;
    company_name?: string | null;
    email?: string | null;
    phone?: string | null;
  };
  summary: {
    total_billed_kobo: number;
    total_paid_kobo: number;
    balance_due_kobo: number;
    open_invoices_count: number;
  };
  invoices: Array<{
    uuid: string;
    invoice_number: string;
    public_token: string;
    issue_date?: string | null;
    due_date?: string | null;
    status: string;
    total_kobo: number;
    paid_kobo: number;
    balance_kobo: number;
    milestones?: Array<{
      uuid: string;
      title: string;
      amount_kobo: number;
      status: string;
      due_date?: string | null;
    }>;
  }>;
  payments: Array<{
    uuid: string;
    invoice_number?: string | null;
    amount_kobo: number;
    method: string;
    reference?: string | null;
    paid_at?: string | null;
    receipt_token?: string | null;
    receipt_number?: string | null;
  }>;
  credit_notes: Array<{
    uuid: string;
    credit_note_number: string;
    invoice_number?: string | null;
    reason: string;
    total_kobo: number;
    issued_at?: string | null;
  }>;
}

export function PublicCustomerPortalPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiFetch<PortalPayload>(`/public/portal/${token}`)
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to load client portal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] p-6">
        <div className="text-sm font-medium text-[#667085]">Loading statement portal...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] p-6">
        <div className="max-w-md rounded-2xl border border-[#EAECF0] bg-white p-6 text-center shadow-xs">
          <h1 className="text-base font-bold text-[#101828]">Portal Unavailable</h1>
          <p className="mt-2 text-sm text-[#667085]">{error || 'This client portal link is invalid or disabled.'}</p>
        </div>
      </div>
    );
  }

  const brandColor = data.business.brand_color || '#0B5D38';
  const clientName = data.customer.company_name || data.customer.name;

  return (
    <div className="min-h-screen bg-[#F9FAFB] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            {data.business.logo_url ? (
              <img
                src={data.business.logo_url}
                alt={data.business.name}
                className="h-11 w-11 rounded-xl border border-[#EAECF0] object-contain p-1"
              />
            ) : (
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: brandColor }}
              >
                {data.business.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold text-[#101828]">{data.business.name}</h1>
              <p className="text-xs text-[#667085]">Client Statement Portal · {clientName}</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF6EF] px-3 py-1 text-xs font-semibold text-[#0B5D38]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Statement
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs">
            <div className="text-xs font-medium text-[#667085]">Total Billed</div>
            <div className="mt-1.5 text-xl font-bold text-[#101828] tabular-nums">
              {formatNaira(data.summary.total_billed_kobo)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs">
            <div className="text-xs font-medium text-[#667085]">Total Paid</div>
            <div className="mt-1.5 text-xl font-bold text-[#0B5D38] tabular-nums">
              {formatNaira(data.summary.total_paid_kobo)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-xs">
            <div className="text-xs font-medium text-[#667085]">
              Balance Due ({data.summary.open_invoices_count} open)
            </div>
            <div className="mt-1.5 text-xl font-bold text-[#B42318] tabular-nums">
              {formatNaira(data.summary.balance_due_kobo)}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-[#EAECF0] px-6 py-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#0B5D38]" />
              <h2 className="text-sm font-bold text-[#101828]">Invoices</h2>
            </div>
          </div>
          <div className="divide-y divide-[#EAECF0]">
            {data.invoices.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-[#667085]">No invoices issued yet.</div>
            ) : (
              data.invoices.map((inv) => (
                <div key={inv.uuid} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#101828]">{inv.invoice_number}</span>
                      <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#344054]">
                        {inv.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#667085]">
                      Issued {formatDate(inv.issue_date)} · Due {formatDate(inv.due_date)}
                      {inv.milestones && inv.milestones.length > 0
                        ? ` · ${inv.milestones.filter((m) => m.status === 'paid').length}/${inv.milestones.length} milestones paid`
                        : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-sm font-bold text-[#101828] tabular-nums">
                        {formatNaira(inv.balance_kobo > 0 ? inv.balance_kobo : inv.total_kobo)}
                      </div>
                      <div className="text-[11px] text-[#667085] tabular-nums">
                        {inv.balance_kobo > 0 ? 'Balance due' : 'Settled'}
                      </div>
                    </div>
                    <Link
                      to={`/i/${inv.public_token}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:border-[#0B5D38] hover:text-[#0B5D38]"
                    >
                      {inv.balance_kobo > 0 ? 'Pay / View' : 'View'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {data.credit_notes.length > 0 && (
          <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-xs">
            <div className="border-b border-[#EAECF0] px-6 py-4">
              <h2 className="text-sm font-bold text-[#101828]">Credit Notes Applied</h2>
            </div>
            <div className="divide-y divide-[#EAECF0]">
              {data.credit_notes.map((cn) => (
                <div key={cn.uuid} className="flex items-center justify-between px-6 py-3.5 text-xs">
                  <div>
                    <span className="font-semibold text-[#101828]">{cn.credit_note_number}</span>
                    <span className="text-[#667085]">
                      {' '}
                      on {cn.invoice_number} — {cn.reason}
                    </span>
                  </div>
                  <span className="font-bold text-[#0B5D38] tabular-nums">-{formatNaira(cn.total_kobo)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.payments.length > 0 && (
          <section className="rounded-2xl border border-[#EAECF0] bg-white shadow-xs">
            <div className="flex items-center gap-2 border-b border-[#EAECF0] px-6 py-4">
              <Receipt className="h-4 w-4 text-[#0B5D38]" />
              <h2 className="text-sm font-bold text-[#101828]">Confirmed Payments & Receipts</h2>
            </div>
            <div className="divide-y divide-[#EAECF0]">
              {data.payments.map((p) => (
                <div key={p.uuid} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#0B5D38]" />
                    <span className="font-semibold text-[#101828]">{p.invoice_number || 'Payment'}</span>
                    <span className="text-[#667085]">
                      · {p.method} · {formatDate(p.paid_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#101828] tabular-nums">{formatNaira(p.amount_kobo)}</span>
                    {p.receipt_token && (
                      <Link
                        to={`/r/${p.receipt_token}`}
                        className="font-semibold text-[#0B5D38] hover:underline"
                      >
                        Receipt
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
