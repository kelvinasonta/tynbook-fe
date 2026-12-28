import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Compass,
  MessageCircle,
  Receipt,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserAvatar } from '@shared/components/BrandMark';
import { PageHeader } from '@shared/components/PageHeader';
import { InvoiceStatusBadge } from '@shared/components/StatusBadge';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch } from '@shared/api/api';
import { useFeatureFlags } from '@shared/utils/features';
import { formatDate, formatNaira, getCustomerDisplayName } from '@shared/utils/format';
import { subscribeToBusinessChannel } from '@shared/api/reverb';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { DashboardSummary } from '@shared/types';

export function DashboardPage() {
  const { business, user, setBusiness, hasPermission } = useAuth();
  const featureFlags = useFeatureFlags();
  const { pushToast } = useToast();
  const canApprovePayments = hasPermission('payments.approve');

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [chasingUuid, setChasingUuid] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [dismissingSetup, setDismissingSetup] = useState(false);

  const [greeting] = useState(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  });

  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString('en-NG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
  );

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
        body: JSON.stringify({ approve, frontend_url: window.location.origin }),
      });
      pushToast({
        title: approve ? 'Payment proof confirmed & receipt issued.' : 'Payment proof rejected.',
        severity: approve ? 'success' : 'info',
      });
      setReloadTick((t) => t + 1);
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to verify payment proof.',
        severity: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleWhatsappChase = async (invoiceRef: string, invoiceNumber: string) => {
    setChasingUuid(invoiceRef);
    setError(null);
    try {
      const res = await apiFetch<{ whatsapp_url: string }>(`/invoices/${invoiceRef}/whatsapp`, {
        method: 'POST',
        body: JSON.stringify({ frontend_url: window.location.origin }),
      });
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
      pushToast({
        title: `WhatsApp reminder opened for ${invoiceNumber}.`,
        severity: 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to launch WhatsApp chaser.',
        severity: 'error',
      });
    } finally {
      setChasingUuid(null);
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
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to dismiss setup banner.',
        severity: 'error',
      });
    } finally {
      setDismissingSetup(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-56 animate-pulse rounded-lg bg-[#EAECF0]" />
            <div className="h-4 w-80 animate-pulse rounded bg-[#F2F4F7]" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-24 animate-pulse rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-32 animate-pulse rounded-lg bg-[#EAECF0]" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${CARD_CLASS} space-y-3 p-5`}>
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
                <div className="h-8 w-8 animate-pulse rounded-lg bg-[#F2F4F7]" />
              </div>
              <div className="h-7 w-36 animate-pulse rounded bg-[#EAECF0]" />
              <div className="h-3 w-24 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className={`${CARD_CLASS} h-44 animate-pulse bg-[#F9FAFB]`} />
            <div className={`${CARD_CLASS} h-72 animate-pulse bg-[#F9FAFB]`} />
          </div>
          <div className="space-y-6">
            <div className={`${CARD_CLASS} h-56 animate-pulse bg-[#F9FAFB]`} />
            <div className={`${CARD_CLASS} h-44 animate-pulse bg-[#F9FAFB]`} />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${CARD_CLASS} mx-auto max-w-lg space-y-4 p-8 text-center`}>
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
  const rawAgingTotal =
    aging.current_kobo + aging.days_1_30_kobo + aging.days_31_60_kobo + aging.days_60_plus_kobo;
  const agingTotal = Math.max(1, rawAgingTotal);
  const overdueSharePct =
    metrics.total_receivables_kobo > 0
      ? Math.min(100, Math.round((metrics.overdue_kobo / metrics.total_receivables_kobo) * 100))
      : 0;
  const collectionPct = Math.min(100, Math.max(0, Math.round(metrics.collection_rate_percent)));

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const agingBuckets = [
    {
      label: 'Current',
      sublabel: 'Within terms',
      value: aging.current_kobo,
      bar: 'bg-[#0B5D38]',
      dot: 'bg-[#0B5D38]',
      text: 'text-[#101828]',
    },
    {
      label: '1–30 Days',
      sublabel: 'Early overdue',
      value: aging.days_1_30_kobo,
      bar: 'bg-amber-500',
      dot: 'bg-amber-500',
      text: 'text-amber-700',
    },
    {
      label: '31–60 Days',
      sublabel: 'Escalation',
      value: aging.days_31_60_kobo,
      bar: 'bg-orange-500',
      dot: 'bg-orange-500',
      text: 'text-orange-700',
    },
    {
      label: '60+ Days',
      sublabel: 'Critical',
      value: aging.days_60_plus_kobo,
      bar: 'bg-rose-600',
      dot: 'bg-rose-600',
      text: 'text-rose-700',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}${firstName ? `, ${firstName}` : ''}`}
        subtitle={`${todayLabel} · Financial overview for ${business?.name || 'your workspace'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {featureFlags.finance && (
              <Link to={orgPath(business?.uuid, '/reports')} className={BTN_SECONDARY}>
                <BarChart3 className="h-4 w-4 text-[#52635A]" /> Reports
              </Link>
            )}
            <Link to={orgPath(business?.uuid, '/invoices/new')} className={BTN_PRIMARY}>
              <FilePlus2 className="h-4 w-4" /> New Invoice
            </Link>
          </div>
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

      {/* Onboarding Banner */}
      {business && !business.onboarding_completed && !business.onboarding_dismissed_at && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#CDE7D8] bg-[#F4FBF7] px-5 py-4 text-[#101828]">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B5D38] text-white">
              <Compass className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#101828]">Finish setting up {business.name}</p>
              <p className="text-xs text-[#475467]">
                Add your logo, tax defaults, payout bank account, and send your first invoice in under 5 minutes.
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
              Resume Setup
            </Link>
          </div>
        </div>
      )}

      {/* Full-Width 4-Card Executive KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Hero Card: Collected This Month */}
        <div className={`${CARD_CLASS} group motion-lift flex flex-col justify-between p-5 hover:border-[#CDE7D8]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52635A]">Collected This Month</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
              <CheckCircle2 className="motion-wiggle h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#0F1F17] tabular-nums">
            {formatNaira(metrics.collected_this_month_kobo)}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
              Confirmed inflows
            </span>
            <Link
              to={orgPath(business?.uuid, '/payments?status=confirmed')}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#0B5D38] hover:underline"
            >
              Ledger <ArrowUpRight className="motion-nudge-ne h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Total Receivables */}
        <div className={`${CARD_CLASS} group motion-lift flex flex-col justify-between p-5 hover:border-[#CDE7D8]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Total Receivables</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Wallet className="motion-wiggle h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
            {formatNaira(metrics.total_receivables_kobo)}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#667085]">
            <span className="tabular-nums">
              <strong className="font-semibold text-[#344054]">{metrics.open_invoices_count}</strong> open invoice(s)
            </span>
            <Link
              to={orgPath(business?.uuid, '/invoices')}
              className="inline-flex items-center gap-0.5 font-medium text-[#0B5D38] hover:underline"
            >
              View <ArrowUpRight className="motion-nudge-ne h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Overdue Balance */}
        <div className={`${CARD_CLASS} group motion-lift flex flex-col justify-between p-5 hover:border-[#CDE7D8]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Overdue Balance</span>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                metrics.overdue_kobo > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-[#F4FBF7] text-[#0B5D38]'
              }`}
            >
              <AlertTriangle className="motion-wiggle h-4 w-4" />
            </div>
          </div>
          <div
            className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${
              metrics.overdue_kobo > 0 ? 'text-[#B42318]' : 'text-[#101828]'
            }`}
          >
            {formatNaira(metrics.overdue_kobo)}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#667085]">
            {metrics.overdue_kobo > 0 ? (
              <span className="tabular-nums text-rose-700 font-medium">
                {overdueSharePct}% of receivables
              </span>
            ) : (
              <span className="font-medium text-[#0B5D38]">All accounts current</span>
            )}
            <Link
              to={orgPath(business?.uuid, '/debtors')}
              className="inline-flex items-center gap-0.5 font-medium text-[#344054] hover:text-[#101828] hover:underline"
            >
              Aging <ArrowUpRight className="motion-nudge-ne h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Collection Rate */}
        <div className={`${CARD_CLASS} group motion-lift flex flex-col justify-between p-5 hover:border-[#CDE7D8]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Collection Rate</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <TrendingUp className="motion-wiggle h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
              {collectionPct}%
            </span>
            <span className="text-xs text-[#667085]">billed vs collected</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
            <div
              className="h-full rounded-full bg-[#0B5D38] transition-all duration-500"
              style={{ width: `${collectionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Two-Column Content Grid */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left Primary Column */}
        <div className="min-w-0 space-y-6">
          {/* Receivables Aging Overview */}
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#101828]">Receivables Aging</h2>
                <p className="text-xs text-[#667085]">
                  Open balances grouped by days past due date
                </p>
              </div>
              <Link
                to={orgPath(business?.uuid, '/debtors')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                Debtor Ledger <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Unified Proportional Segmented Bar */}
            <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
              {rawAgingTotal > 0 ? (
                agingBuckets.map((b) => {
                  const widthPct = (b.value / agingTotal) * 100;
                  if (widthPct <= 0) return null;
                  return (
                    <div
                      key={b.label}
                      title={`${b.label}: ${formatNaira(b.value)}`}
                      className={`${b.bar} h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full`}
                      style={{ width: `${widthPct}%` }}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full rounded-full bg-[#EAECF0]" />
              )}
            </div>

            {/* 4 Aging Bucket Tiles */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {agingBuckets.map((bucket) => {
                const pct = rawAgingTotal > 0 ? Math.round((bucket.value / agingTotal) * 100) : 0;
                return (
                  <Link
                    key={bucket.label}
                    to={orgPath(business?.uuid, '/debtors')}
                    className="group rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3 transition hover:border-[#CDE7D8] hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-1.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#475467]">
                        <span className={`h-2 w-2 rounded-full ${bucket.dot}`} />
                        {bucket.label}
                      </span>
                      <span className="text-[11px] font-semibold text-[#667085] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className={`mt-1.5 text-sm font-bold tabular-nums ${bucket.text}`}>
                      {formatNaira(bucket.value)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#667085]">{bucket.sublabel}</div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Priority Open Invoices */}
          <div className={`${CARD_CLASS} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAE7] px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0B5D38]" />
                <div>
                  <h2 className="text-sm font-semibold text-[#0F1F17]">Priority Open Invoices</h2>
                  <p className="text-xs text-[#52635A]">
                    Unpaid &amp; overdue invoices sorted by urgency
                  </p>
                </div>
              </div>
              <Link
                to={orgPath(business?.uuid, '/invoices')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
              >
                All invoices <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {priority_invoices.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="motion-float mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#ECFDF3] text-[#0B5D38]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#0F1F17]">All caught up</p>
                <p className="mt-1 text-xs text-[#52635A]">
                  Smooth sailing — no open invoices require immediate follow-up right now.
                </p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Priority open invoices"
                className="overflow-x-auto"
              >
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-3.5 py-3">Invoice</th>
                      <th className="whitespace-nowrap px-3 py-3">Customer</th>
                      <th className="whitespace-nowrap px-3 py-3">Due Date</th>
                      <th className="whitespace-nowrap px-3 py-3">Status</th>
                      <th className="whitespace-nowrap px-3 py-3 text-right">Balance</th>
                      <th className="whitespace-nowrap px-3.5 py-3 text-right">Follow-up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE7]">
                    {priority_invoices.map((inv) => {
                      const displayName = getCustomerDisplayName(inv.customer);
                      return (
                        <tr key={inv.id} className="transition hover:bg-[#F8FAF9]">
                          <td className="whitespace-nowrap px-3.5 py-3 font-mono text-xs font-semibold text-[#0B5D38]">
                            <Link
                              to={orgPath(business?.uuid, `/invoices/${inv.uuid}`)}
                              className="hover:underline"
                            >
                              {inv.invoice_number}
                            </Link>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <UserAvatar name={displayName} size="sm" />
                              <span className="max-w-[160px] truncate font-medium text-[#101828]">
                                {displayName}
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-xs text-[#667085] tabular-nums">
                            <div>{formatDate(inv.due_date)}</div>
                            {inv.days_overdue > 0 && (
                              <div className="font-semibold text-[#B42318]">
                                {inv.days_overdue}d overdue
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <InvoiceStatusBadge status={inv.status} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-[#101828] tabular-nums">
                            {formatNaira(inv.balance_kobo)}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-right">
                            <button
                              type="button"
                              disabled={chasingUuid === inv.uuid}
                              title="Send WhatsApp reminder"
                              aria-label={`Chase ${inv.invoice_number} via WhatsApp`}
                              onClick={() => void handleWhatsappChase(inv.uuid, inv.invoice_number)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B5D38] transition hover:border-[#CDE7D8] hover:bg-[#F4FBF7] disabled:opacity-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Chase
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Contextual Sidebar */}
        <aside className="min-w-0 space-y-6">
          {/* Pending Bank Transfer Proofs */}
          <div className={`${CARD_CLASS} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B5D38]" />
                <h2 className="text-sm font-semibold text-[#101828]">Transfer Proofs</h2>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  pending_verifications.length > 0
                    ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200'
                    : 'bg-[#F4FBF7] text-[#0B5D38]'
                }`}
              >
                {pending_verifications.length} pending
              </span>
            </div>

            {pending_verifications.length === 0 ? (
              <div className={`${SUBTLE_PANEL_CLASS} mt-4 p-4 text-center`}>
                <p className="text-xs font-medium text-[#344054]">Inbox clear</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  No unverified bank transfer proofs waiting for approval.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {pending_verifications.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="text-sm font-bold text-[#101828] tabular-nums">
                        {formatNaira(p.amount_kobo)}
                      </div>
                      <Link
                        to={orgPath(business?.uuid, `/invoices/${p.invoice?.uuid ?? p.invoice_id}`)}
                        className="font-mono text-xs font-semibold text-[#0B5D38] hover:underline"
                      >
                        {p.invoice?.invoice_number}
                      </Link>
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium text-[#344054]">
                      {p.payer_name || getCustomerDisplayName(p.customer)}
                    </div>
                    <div className="mt-1 break-all font-mono text-[11px] text-[#667085]">
                      Ref: {p.reference || 'N/A'}
                    </div>
                    {canApprovePayments && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busyId === (p.uuid ?? p.id)}
                          onClick={() => void handleVerify(p.uuid ?? p.id, true)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B5D38] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#08472A] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                        </button>
                        <button
                          type="button"
                          disabled={busyId === (p.uuid ?? p.id)}
                          onClick={() => void handleVerify(p.uuid ?? p.id, false)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#FECDCA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B42318] transition hover:bg-[#FEF3F2] disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <Link
              to={orgPath(business?.uuid, '/payments')}
              className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] py-2 text-xs font-medium text-[#344054] transition hover:bg-[#F2F4F7] hover:text-[#101828]"
            >
              Open Payment Reconciliation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Quick Actions 2x2 Tile Grid */}
          <div className={`${CARD_CLASS} p-5`}>
            <h2 className="text-sm font-semibold text-[#0F1F17]">Quick Actions</h2>
            <p className="mt-0.5 text-xs text-[#52635A]">
              Jump to frequent billing &amp; collection tasks.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                to={orgPath(business?.uuid, '/customers/new')}
                className="group motion-lift flex flex-col gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5 hover:border-[#CDE7D8] hover:bg-[#ECFDF3]/50"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#0B5D38]">
                  <UserPlus className="motion-wiggle h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0F1F17]">Add Customer</div>
                  <div className="text-[11px] text-[#52635A]">New client profile</div>
                </div>
              </Link>

              <Link
                to={orgPath(business?.uuid, '/quotes')}
                className="group motion-lift flex flex-col gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5 hover:border-[#CDE7D8] hover:bg-[#ECFDF3]/50"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#0B5D38]">
                  <FileText className="motion-wiggle h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0F1F17]">Quotes</div>
                  <div className="text-[11px] text-[#52635A]">Estimates &amp; proformas</div>
                </div>
              </Link>

              <Link
                to={orgPath(business?.uuid, '/receipts')}
                className="group motion-lift flex flex-col gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5 hover:border-[#CDE7D8] hover:bg-[#ECFDF3]/50"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#0B5D38]">
                  <Receipt className="motion-wiggle h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0F1F17]">Receipts</div>
                  <div className="text-[11px] text-[#52635A]">Verified PDFs</div>
                </div>
              </Link>

              <Link
                to={orgPath(business?.uuid, '/chasers')}
                className="group motion-lift flex flex-col gap-2 rounded-xl border border-[#E5EAE7] bg-[#F8FAF9] p-3.5 hover:border-[#CDE7D8] hover:bg-[#ECFDF3]/50"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAE7] bg-white text-[#0B5D38]">
                  <Bell className="motion-wiggle h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#0F1F17]">Chasers</div>
                  <div className="text-[11px] text-[#52635A]">Auto reminders</div>
                </div>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
