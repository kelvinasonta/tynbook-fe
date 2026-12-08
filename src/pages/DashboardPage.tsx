import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  FilePlus2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { InvoiceStatusBadge } from '../components/StatusBadge';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, SUBTLE_PANEL_CLASS } from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { ApiError, apiFetch } from '../lib/api';
import { formatDate, formatNaira, getCustomerDisplayName } from '../lib/format';
import { subscribeToBusinessChannel } from '../lib/reverb';
import { orgPath } from '../lib/workspaceRoute';
import type { DashboardSummary } from '../types';

export function DashboardPage() {
  const { business, user, setBusiness } = useAuth();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [dismissingSetup, setDismissingSetup] = useState(false);
  const [greeting] = useState(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  });

  useEffect(() => {
    let active = true;
    apiFetch<DashboardSummary>('/dashboard')
      .then((res) => {
        if (!active) return;
        setError(null);
        setData(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load receivables overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    if (!business?.id || !user?.id) return;
    return subscribeToBusinessChannel(
      business.id,
      user.id,
      () => setReloadTick((t) => t + 1),
      () => setReloadTick((t) => t + 1)
    );
  }, [business?.id, user?.id]);

  const handleVerify = async (paymentRef: string | number, approve: boolean) => {
    setBusyId(paymentRef);
    setError(null);
    try {
      await apiFetch(`/payments/${paymentRef}/verify`, {
        method: 'POST',
        body: JSON.stringify({ approve }),
      });
      setReloadTick((t) => t + 1);
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Unable to verify payment proof.');
    } finally {
      setBusyId(null);
    }
  };

  const handleWhatsappChase = async (invoiceRef: string) => {
    setError(null);
    try {
      const res = await apiFetch<{ whatsapp_url: string }>(`/invoices/${invoiceRef}/whatsapp`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Unable to launch WhatsApp chaser.');
    }
  };

  const handleDismissSetup = async () => {
    setDismissingSetup(true);
    setError(null);
    try {
      const res = await apiFetch<{ business: NonNullable<typeof business> }>('/onboarding/dismiss', {
        method: 'POST',
      });
      if (res.business) {
        setBusiness(res.business);
      }
    } catch (err: unknown) {
      setError(err instanceof ApiError ? err.message : 'Unable to dismiss setup banner.');
    } finally {
      setDismissingSetup(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-[#787D86]">
        Loading receivables overview...
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${CARD_CLASS} mx-auto max-w-lg space-y-4 p-6 text-center`}>
        <p role="alert" className="text-sm font-medium text-rose-700">
          {error || 'Unable to load receivables overview.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setReloadTick((t) => t + 1);
          }}
          className={BTN_SECONDARY}
        >
          Retry
        </button>
      </div>
    );
  }

  const { metrics, aging, pending_verifications, priority_invoices } = data;
  const agingTotal = Math.max(
    1,
    aging.current_kobo + aging.days_1_30_kobo + aging.days_31_60_kobo + aging.days_60_plus_kobo
  );

  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}${firstName ? `, ${firstName}` : ''}`}
        subtitle={`Receivables overview for ${business?.name || 'your workspace'} — track unpaid invoices, confirm bank transfer proofs, and follow up on overdue balances.`}
        actions={
          <>
            <Link to={orgPath(business?.uuid, '/reports')} className={BTN_SECONDARY}>
              <BarChart3 className="h-4 w-4 text-[#787D86]" /> Reports
            </Link>
            <Link to={orgPath(business?.uuid, '/invoices/new')} className={BTN_PRIMARY}>
              <FilePlus2 className="h-4 w-4" /> New Invoice
            </Link>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {business && !business.onboarding_completed && !business.onboarding_dismissed_at && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3.5 text-[#101828] sm:px-5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF6EF] text-[#0B5D38]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#101828]">Finish setting up {business.name}</p>
              <p className="text-xs text-[#667085]">
                Add your logo, currency/tax settings, bank account, templates, and first invoice in under 5 minutes.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={dismissingSetup}
              onClick={() => void handleDismissSetup()}
              className={BTN_SECONDARY}
            >
              Dismiss
            </button>
            <Link to={orgPath(business?.uuid, '/onboarding')} className={BTN_PRIMARY}>
              Resume Setup Wizard
            </Link>
          </div>
        </div>
      )}

      {/* Two-Column Workspace + Contextual Right Panel */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        {/* Left Main Area */}
        <div className="min-w-0 space-y-6">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className={`${CARD_CLASS} p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#667085]">
                <span>Total Receivables</span>
                <Wallet className="h-4 w-4 shrink-0 text-[#98A2B3]" />
              </div>
              <div className="mt-2.5 text-xl font-semibold text-[#101828] tabular-nums">
                {formatNaira(metrics.total_receivables_kobo)}
              </div>
              <div className="mt-1 text-xs text-[#667085] tabular-nums">
                {metrics.open_invoices_count} open invoice(s)
              </div>
            </div>

            <div className={`${CARD_CLASS} p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#667085]">
                <span>Overdue Balance</span>
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D92D20]" />
              </div>
              <div className="mt-2.5 text-xl font-semibold text-[#B42318] tabular-nums">
                {formatNaira(metrics.overdue_kobo)}
              </div>
              <div className="mt-1 text-xs text-[#667085]">Requires follow-up</div>
            </div>

            <div className={`${CARD_CLASS} p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#667085]">
                <span>Collected This Month</span>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B5D38]" />
              </div>
              <div className="mt-2.5 text-xl font-semibold text-[#101828] tabular-nums">
                {formatNaira(metrics.collected_this_month_kobo)}
              </div>
              <div className="mt-1 text-xs text-[#067647]">Confirmed inflows</div>
            </div>

            <div className={`${CARD_CLASS} p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#667085]">
                <span>Collection Rate</span>
                <TrendingUp className="h-4 w-4 shrink-0 text-[#98A2B3]" />
              </div>
              <div className="mt-2.5 text-xl font-semibold text-[#101828] tabular-nums">
                {metrics.collection_rate_percent}%
              </div>
              <div className="mt-1 text-xs text-[#667085]">All-time billed vs collected</div>
            </div>
          </div>

          {/* Debtor Aging Buckets */}
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101828]">Debtor Aging Buckets</h2>
              <Link to={orgPath(business?.uuid, '/debtors')} className="text-xs font-medium text-[#0B5D38] hover:underline">
                Open Debtor Ledger
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Current (Not Due)', value: aging.current_kobo, bar: 'bg-[#344054]' },
                { label: '1–30 Days Late', value: aging.days_1_30_kobo, bar: 'bg-[#D97706]' },
                { label: '31–60 Days Late', value: aging.days_31_60_kobo, bar: 'bg-[#EA580C]' },
                { label: '60+ Days Late', value: aging.days_60_plus_kobo, bar: 'bg-[#B42318]' },
              ].map((bucket) => {
                const pct = Math.round((bucket.value / agingTotal) * 100);
                return (
                  <div key={bucket.label} className={`${SUBTLE_PANEL_CLASS} p-3.5`}>
                    <div className="text-xs text-[#667085]">{bucket.label}</div>
                    <div className="mt-1 text-base font-semibold text-[#101828] tabular-nums">
                      {formatNaira(bucket.value)}
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
                      <div className={`h-full rounded-full ${bucket.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Priority Open Invoices */}
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#667085]" />
                <h2 className="text-sm font-semibold text-[#101828]">Priority Open Invoices</h2>
              </div>
              <Link to={orgPath(business?.uuid, '/invoices')} className="text-xs font-medium text-[#0B5D38] hover:underline">
                View all invoices
              </Link>
            </div>

            {priority_invoices.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#667085]">
                All caught up! No open invoices require action right now.
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Priority open invoices"
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                    <tr>
                      <th className="px-5 py-2.5">Invoice</th>
                      <th className="px-4 py-2.5">Client</th>
                      <th className="px-4 py-2.5">Due</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Balance</th>
                      <th className="px-5 py-2.5 text-right">Chase</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0]">
                    {priority_invoices.map((inv) => (
                      <tr key={inv.id} className="transition hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3 font-mono text-xs font-medium text-[#0B5D38]">
                          <Link to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)} className="hover:underline">
                            {inv.invoice_number}
                          </Link>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#101828]">
                          {getCustomerDisplayName(inv.customer)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                          {formatDate(inv.due_date)}
                          {inv.days_overdue > 0 && (
                            <span className="ml-1.5 font-medium text-[#B42318]">
                              ({inv.days_overdue}d)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <InvoiceStatusBadge status={inv.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#101828] tabular-nums">
                          {formatNaira(inv.balance_kobo)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            title="Chase via WhatsApp"
                            aria-label={`Chase ${inv.invoice_number} via WhatsApp`}
                            onClick={() => void handleWhatsappChase(inv.uuid)}
                            className="inline-flex items-center justify-center rounded-lg border border-[#D0D5DD] bg-white p-1.5 text-[#0B5D38] transition hover:bg-[#F4FBF7]"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Contextual Right-Side Panel */}
        <aside className="min-w-0 space-y-5">
          {/* Pending Bank Transfer Proofs */}
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#667085]" />
                <h2 className="text-sm font-semibold text-[#101828]">Transfer Proofs</h2>
              </div>
              <span className="shrink-0 rounded-md border border-[#FEDF89] bg-[#FFFAEB] px-2 py-0.5 text-[11px] font-medium text-[#B54708] tabular-nums">
                {pending_verifications.length} pending
              </span>
            </div>

            {pending_verifications.length === 0 ? (
              <div className={`${SUBTLE_PANEL_CLASS} mt-4 p-4 text-xs text-[#667085]`}>
                No unverified bank transfer proofs waiting for approval.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {pending_verifications.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-[#101828] tabular-nums">
                        {formatNaira(p.amount_kobo)}
                      </div>
                      <Link
                        to={orgPath(business?.uuid, `/invoices/${p.invoice?.uuid ?? p.invoice_id}`)}
                        className="font-mono text-xs font-medium text-[#0B5D38] hover:underline"
                      >
                        {p.invoice?.invoice_number}
                      </Link>
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium text-[#344054]">
                      {p.payer_name || p.customer?.name}
                    </div>
                    <div className="mt-1 break-all font-mono text-[11px] text-[#667085]">
                      Ref: {p.reference || 'N/A'}
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                      <button
                        type="button"
                        disabled={busyId === (p.uuid ?? p.id)}
                        onClick={() => void handleVerify(p.uuid ?? p.id, true)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B5D38] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#08472A] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                      </button>
                      <button
                        type="button"
                        disabled={busyId === (p.uuid ?? p.id)}
                        onClick={() => void handleVerify(p.uuid ?? p.id, false)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#FECDCA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2] disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Link
              to={orgPath(business?.uuid, '/payments')}
              className="mt-4 block text-center text-xs font-medium text-[#667085] hover:text-[#101828]"
            >
              Open payment reconciliation →
            </Link>
          </div>

          {/* Quick Workflows */}
          <div className={`${CARD_CLASS} p-5`}>
            <h2 className="text-sm font-semibold text-[#101828]">Quick Actions</h2>
            <p className="mt-1 text-xs text-[#667085]">
              Jump directly to common billing and collections workflows.
            </p>
            <div className="mt-4 space-y-2">
              <Link to={orgPath(business?.uuid, '/invoices/new')} className={`${BTN_PRIMARY} w-full`}>
                Create New Invoice
              </Link>
              <Link to={orgPath(business?.uuid, '/quotes')} className={`${BTN_MINT} w-full`}>
                Review Draft Quotes
              </Link>
              <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                <Link to={orgPath(business?.uuid, '/receipts')} className={BTN_SECONDARY}>
                  Receipts
                </Link>
                <Link to={orgPath(business?.uuid, '/chasers')} className={BTN_SECONDARY}>
                  Chasers
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
