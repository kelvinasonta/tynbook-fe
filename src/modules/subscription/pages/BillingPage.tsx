import {
  AlertTriangle,
  Calendar,
  Check,
  ExternalLink,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_DARK,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, ApiError } from '@shared/api/api';
import { formatDate, formatNaira } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { BillingUsage, Business, SaasPlan, SubscriptionPayment } from '@shared/types';

type ExtendedPlan = SaasPlan & {
  interval?: string;
  recurring_invoices?: boolean;
  workspaces_limit?: number | null;
  features?: string[];
};

type ExtendedBillingUsage = Omit<BillingUsage, 'plan'> & {
  plan: ExtendedPlan;
  workspaces_count?: number;
  in_grace_period?: boolean;
  grace_ends_at?: string | null;
  plan_started_at?: string | null;
  plan_renews_at?: string | null;
  cancelled_at?: string | null;
  subscription_status?: 'active' | 'grace_period' | 'cancelled' | string;
  pending_downgrade_plan?: string | null;
  failed_payment_attempts?: number;
};

type ExtendedSubPayment = SubscriptionPayment & {
  billing_period?: 'monthly' | 'annual';
  invoice_code?: string | null;
  failure_reason?: string | null;
};

const PLAN_RANK: Record<SaasPlan['id'], number> = {
  starter: 0,
  growth: 1,
  business: 1,
  enterprise: 2,
};

type ConfirmAction = { kind: 'cancel' };

function statusBadgeMeta(status?: string, inGracePeriod?: boolean): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  if (inGracePeriod || status === 'grace_period') {
    return {
      label: 'Grace Period',
      badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      dotClass: 'bg-rose-500',
    };
  }
  if (status === 'cancelled') {
    return {
      label: 'Cancelling',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      dotClass: 'bg-amber-500',
    };
  }
  return {
    label: 'Active',
    badgeClass: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
    dotClass: 'bg-[#12B76A]',
  };
}

function UsageTile({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number | null | undefined;
}) {
  const pct = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB]/70 p-3.5">
      <div className="text-[11px] font-medium text-[#667085]">{label}</div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-base font-bold text-[#101828] tabular-nums">{used}</span>
        <span className="text-[11px] font-medium text-[#667085] tabular-nums">
          of {limit ?? 'Unlimited'}
        </span>
      </div>
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
        <div
          className={`h-full rounded-full transition-all ${
            limit && pct >= 90 ? 'bg-rose-600' : 'bg-[#0B5D38]'
          }`}
          style={{ width: limit ? `${Math.max(pct, used > 0 ? 4 : 0)}%` : '100%' }}
        />
      </div>
    </div>
  );
}

export function BillingPage() {
  const { business, setBusiness, refreshMe } = useAuth();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [plans, setPlans] = useState<ExtendedPlan[]>([]);
  const [usage, setUsage] = useState<ExtendedBillingUsage | null>(null);
  const [paystackConfigured, setPaystackConfigured] = useState(false);
  const [activeProvider, setActiveProvider] = useState<'paystack' | 'bachs' | 'flutterwave'>('paystack');
  const [subPayments, setSubPayments] = useState<ExtendedSubPayment[]>([]);
  const [busyPlan, setBusyPlan] = useState<SaasPlan['id'] | null>(null);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [changeReason, setChangeReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const verifiedCallbackRef = useRef<string | null>(null);
  const initializedCycleRef = useRef(false);

  useEffect(() => {
    let active = true;
    apiFetch<{
      plans: ExtendedPlan[];
      usage: ExtendedBillingUsage;
      paystack_configured?: boolean;
      active_payment_provider?: 'paystack' | 'bachs' | 'flutterwave';
      payment_providers?: Array<{ key: 'paystack' | 'bachs' | 'flutterwave'; label: string; configured: boolean; active: boolean }>;
      subscription_payments?: ExtendedSubPayment[];
    }>('/billing')
      .then((billingRes) => {
        if (!active) return;
        setPlans(billingRes.plans);
        setUsage(billingRes.usage);
        const providers = billingRes.payment_providers ?? [];
        const activeKey = billingRes.active_payment_provider ?? 'paystack';
        setActiveProvider(activeKey);
        const activeInfo = providers.find((p) => p.key === activeKey);
        setPaystackConfigured(activeInfo ? activeInfo.configured : Boolean(billingRes.paystack_configured));
        const payments = billingRes.subscription_payments ?? [];
        setSubPayments(payments);
        if (!initializedCycleRef.current && billingRes.usage.plan.id !== 'starter') {
          const confirmedPeriod = payments.find((sp) => sp.status === 'confirmed')?.billing_period;
          if (confirmedPeriod === 'annual' || confirmedPeriod === 'monthly') {
            setBillingCycle(confirmedPeriod);
          }
          initializedCycleRef.current = true;
        }
      })
      .catch((err) => {
        if (active) {
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to load billing details.',
            severity: 'error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  useEffect(() => {
    const ref = searchParams.get('reference') || searchParams.get('tx_ref') || searchParams.get('trxref');
    if (!ref || verifiedCallbackRef.current === ref) return;
    verifiedCallbackRef.current = ref;

    let active = true;
    Promise.resolve().then(async () => {
      if (!active) return;
      setVerifyingRef(ref);
      try {
        const res = await apiFetch<{ business: Business; usage: ExtendedBillingUsage }>('/billing/verify', {
          method: 'POST',
          body: JSON.stringify({ reference: ref }),
        });
        if (!active) return;
        setBusiness(res.business);
        setUsage(res.usage);
        await refreshMe();
        pushToast({
          title: `Payment verified! Workspace is now active on the ${res.usage.plan.name} plan.`,
          severity: 'success',
        });
        setSearchParams({}, { replace: true });
        setReloadTick((t) => t + 1);
      } catch (err) {
        if (active) {
          pushToast({
            title: err instanceof ApiError ? err.message : 'Unable to verify subscription payment.',
            severity: 'error',
          });
        }
      } finally {
        if (active) setVerifyingRef(null);
      }
    });

    return () => {
      active = false;
    };
  }, [searchParams, setBusiness, refreshMe, setSearchParams, pushToast]);

  const handleVerifyPending = async (reference: string) => {
    setVerifyingRef(reference);
    try {
      const res = await apiFetch<{ business: Business; usage: ExtendedBillingUsage }>('/billing/verify', {
        method: 'POST',
        body: JSON.stringify({ reference }),
      });
      setBusiness(res.business);
      setUsage(res.usage);
      await refreshMe();
      pushToast({
        title: `Payment verified! Workspace is now active on the ${res.usage.plan.name} plan.`,
        severity: 'success',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to verify subscription payment.',
        severity: 'error',
      });
    } finally {
      setVerifyingRef(null);
    }
  };

  const handleCheckout = async (planId: SaasPlan['id']) => {
    setBusyPlan(planId);
    try {
      const res = await apiFetch<{
        mode: 'paystack' | 'bachs' | 'flutterwave' | 'immediate' | 'scheduled' | 'reactivated';
        provider?: string;
        authorization_url?: string;
        business?: Business;
        usage?: ExtendedBillingUsage;
      }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: planId,
          billing_cycle: billingCycle,
          provider: activeProvider,
          callback_url: `${window.location.origin}${orgPath(business?.uuid, '/billing')}`,
        }),
      });

      if (res.authorization_url && ['paystack', 'bachs', 'flutterwave'].includes(res.mode)) {
        window.location.assign(res.authorization_url);
        return;
      }

      if (res.business && res.usage) {
        setBusiness(res.business);
        setUsage(res.usage);
        await refreshMe();
        pushToast({
          title:
            res.mode === 'reactivated'
              ? `Subscription reactivated! No extra charge — your ${res.usage.plan.name} plan remains active until ${formatDate(res.usage.plan_renews_at)}.`
              : `Updated workspace to the ${res.usage.plan.name} plan.`,
          severity: 'success',
        });
      }
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to initialize plan checkout.',
        severity: 'error',
      });
    } finally {
      setBusyPlan(null);
    }
  };

  const openConfirmModal = (action: ConfirmAction) => {
    setChangeReason('');
    setConfirmAction(action);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      const res = await apiFetch<{
        business: Business;
        usage: ExtendedBillingUsage;
      }>('/billing/cancel', {
        method: 'POST',
        body: JSON.stringify({
          immediate: false,
          reason: changeReason.trim() || undefined,
        }),
      });

      setBusiness(res.business);
      setUsage(res.usage);
      await refreshMe();

      pushToast({
        title: `Subscription cancelled. Paid features remain active until ${formatDate(res.usage.plan_renews_at)}.`,
        severity: 'success',
      });

      setConfirmAction(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to update subscription.',
        severity: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const statusMeta = usage
    ? statusBadgeMeta(usage.subscription_status, usage.in_grace_period)
    : statusBadgeMeta('active');

  const failedAttempts = usage?.failed_payment_attempts ?? 0;
  const currentBillingPeriod =
    subPayments.find((sp) => sp.status === 'confirmed')?.billing_period ?? 'monthly';

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-8">
      <PageHeader
        title="Billing & Subscription"
        subtitle="Manage your workspace plan, monthly usage, and payment history."
      />

      {verifyingRef && (
        <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-800">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>
            Verifying payment reference <span className="font-mono font-semibold">{verifyingRef}</span>...
          </span>
        </div>
      )}

      {/* Grace Period Alert Banner */}
      {usage?.in_grace_period && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-sm font-bold text-rose-900">
                Payment Renewal Required — Grace Period Active
              </h2>
              <p className="mt-0.5 text-xs text-rose-800">
                {failedAttempts > 0
                  ? `${failedAttempts} failed renewal attempt${failedAttempts === 1 ? '' : 's'}. `
                  : ''}
                Renew before <span className="font-semibold">{formatDate(usage.grace_ends_at)}</span> to keep your{' '}
                {usage.plan.name} plan and avoid moving to Starter.
              </p>
            </div>
          </div>
          {usage.plan.id !== 'starter' && (
            <button
              type="button"
              disabled={busyPlan !== null}
              onClick={() => void handleCheckout(usage.plan.id)}
              className={`${BTN_DARK} shrink-0 text-xs`}
            >
              {busyPlan === usage.plan.id ? 'Processing...' : 'Retry Payment'}
            </button>
          )}
        </div>
      )}

      {/* Cancelled / Scheduled Switch Banner */}
      {usage && (usage.subscription_status === 'cancelled' || usage.pending_downgrade_plan) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                {usage.subscription_status === 'cancelled'
                  ? 'Cancellation Scheduled'
                  : 'Scheduled Plan Change'}
              </h2>
              <p className="mt-0.5 text-xs text-amber-800">
                Your workspace will switch to{' '}
                <span className="font-semibold capitalize">
                  {usage.pending_downgrade_plan ?? 'starter'}
                </span>{' '}
                on <span className="font-semibold">{formatDate(usage.plan_renews_at)}</span>. Until then,{' '}
                {usage.plan.name} remains active.
              </p>
            </div>
          </div>
          {usage.plan.id !== 'starter' && (
            <button
              type="button"
              disabled={busyPlan !== null}
              onClick={() => void handleCheckout(usage.plan.id)}
              className={`${BTN_SECONDARY} shrink-0 text-xs`}
            >
              {busyPlan === usage.plan.id ? 'Reactivating...' : `Reactivate ${usage.plan.name}`}
            </button>
          )}
        </div>
      )}

      {usage && (
        <>
          {/* Current Subscription Overview */}
          <section className={`${CARD_CLASS} overflow-hidden`}>
            <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.4fr] lg:items-center">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                    Current Plan
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                    {statusMeta.label}
                  </span>
                  {usage.plan.id !== 'starter' && (
                    <span className="inline-flex items-center rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#344054]">
                      {currentBillingPeriod === 'annual' ? 'Annual Billing' : 'Monthly Billing'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-2xl font-bold tracking-tight text-[#101828]">
                    {usage.plan.name}
                  </h2>
                  <span className="text-sm font-semibold text-[#667085] tabular-nums">
                    {usage.plan.price_kobo === 0
                      ? 'Free forever'
                      : currentBillingPeriod === 'annual'
                        ? `${formatNaira(usage.plan.annual_price_kobo ?? usage.plan.price_kobo * 10)} / year`
                        : `${formatNaira(usage.plan.price_kobo)} / month`}
                  </span>
                </div>

                <p className="text-xs text-[#667085]">
                  {usage.plan.id === 'starter'
                    ? 'Upgrade anytime as your invoicing volume and team grow.'
                    : usage.plan_renews_at
                      ? `${usage.subscription_status === 'cancelled' ? 'Access ends on' : 'Next billing date:'} ${formatDate(usage.plan_renews_at)}`
                      : 'Active workspace subscription'}
                </p>

                {usage.plan.id !== 'starter' && usage.subscription_status !== 'cancelled' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={actionBusy || busyPlan !== null}
                      onClick={() => openConfirmModal({ kind: 'cancel' })}
                      className="text-xs font-semibold text-rose-700 underline-offset-4 hover:underline disabled:opacity-50"
                    >
                      Cancel subscription
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <UsageTile
                  label="Invoices this month"
                  used={usage.invoices_this_month}
                  limit={usage.plan.monthly_invoices_limit}
                />
                <UsageTile
                  label="Team seats"
                  used={usage.team_members_count}
                  limit={usage.plan.team_members_limit}
                />
                <UsageTile
                  label="Workspaces"
                  used={usage.workspaces_count ?? 1}
                  limit={usage.plan.workspaces_limit}
                />
              </div>
            </div>
          </section>

          {/* Plans Grid */}
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-[#101828]">Plans</h2>
                <p className="text-xs text-[#667085]">
                  Simple, predictable pricing for Nigerian businesses.
                </p>
              </div>

              <div className="inline-flex self-start rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-lg px-3.5 py-1.5 transition ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-[#101828] shadow-xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition ${
                    billingCycle === 'annual'
                      ? 'bg-white text-[#101828] shadow-xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  <span>Annual</span>
                  <span className="rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#067647]">
                    2 months free
                  </span>
                </button>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {plans.map((p) => {
                const isCurrent = p.id === usage.plan.id;
                const isBusy = busyPlan === p.id;
                const isDowngrade = PLAN_RANK[p.id] < PLAN_RANK[usage.plan.id];
                const displayPriceKobo =
                  billingCycle === 'annual' && p.annual_price_kobo
                    ? p.annual_price_kobo
                    : p.price_kobo;
                const canRenewCurrent =
                  isCurrent &&
                  p.id !== 'starter' &&
                  (usage.in_grace_period || usage.subscription_status === 'cancelled');
                const canSwitchToAnnual =
                  isCurrent &&
                  p.id !== 'starter' &&
                  !canRenewCurrent &&
                  billingCycle === 'annual' &&
                  currentBillingPeriod !== 'annual';
                const canActOnCurrent = canRenewCurrent || canSwitchToAnnual;
                const showGatewayIcon =
                  paystackConfigured && p.price_kobo > 0 && (!isCurrent || canActOnCurrent) && !isDowngrade;

                const bulletPoints =
                  p.features && p.features.length > 0
                    ? p.features
                    : [
                        p.monthly_invoices_limit
                          ? `${p.monthly_invoices_limit} invoices per month`
                          : 'Unlimited monthly invoices',
                        p.team_members_limit
                          ? `Up to ${p.team_members_limit} team member(s)`
                          : 'Unlimited team members',
                        p.csv_export ? 'Accountant CSV export' : 'Standard ledger view',
                        p.auto_chasers ? 'Automated payment reminders' : 'Manual reminders',
                      ];

                const isPopular = p.id === 'business' || p.id === 'growth';
                const equivMonthlyKobo =
                  billingCycle === 'annual' && displayPriceKobo > 0
                    ? Math.round(displayPriceKobo / 12)
                    : null;

                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 transition ${
                      isCurrent
                        ? 'border-[#0B5D38] shadow-sm ring-1 ring-[#0B5D38]/20'
                        : isPopular
                          ? 'border-[#D0D5DD] shadow-xs'
                          : 'border-[#EAECF0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#101828]">{p.name}</h3>
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B5D38] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            <Check className="h-3 w-3" />{' '}
                            {p.id === 'starter'
                              ? 'Current'
                              : `Current · ${currentBillingPeriod === 'annual' ? 'Annual' : 'Monthly'}`}
                          </span>
                        ) : isPopular ? (
                          <span className="rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#067647]">
                            Recommended
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-3xl font-bold tracking-tight text-[#101828] tabular-nums">
                          {displayPriceKobo === 0 ? 'Free' : formatNaira(displayPriceKobo)}
                        </span>
                        {displayPriceKobo > 0 && (
                          <span className="text-xs font-medium text-[#667085]">
                            / {billingCycle === 'annual' ? 'year' : 'month'}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 min-h-[16px] text-[11px] font-medium text-[#067647]">
                        {equivMonthlyKobo !== null
                          ? `${formatNaira(equivMonthlyKobo)} / month billed annually`
                          : ''}
                      </div>

                      {p.description && (
                        <p className="mt-3 text-xs leading-relaxed text-[#667085]">{p.description}</p>
                      )}

                      <ul className="mt-5 space-y-2.5 border-t border-[#EAECF0] pt-5 text-xs text-[#344054]">
                        {bulletPoints.map((feature) => (
                          <li key={feature} className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ECFDF3] text-[#067647]">
                              <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                            </span>
                            <span className="leading-relaxed">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-2">
                      {isDowngrade ? (
                        <div className="w-full rounded-xl bg-[#F9FAFB] py-2.5 text-center text-xs font-semibold text-[#667085] ring-1 ring-[#EAECF0]">
                          {p.id === 'starter' ? 'Included (Free Tier)' : 'Included in Your Plan'}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={(isCurrent && !canActOnCurrent) || busyPlan !== null}
                          onClick={() => void handleCheckout(p.id)}
                          className={`w-full ${
                            isCurrent && !canActOnCurrent
                              ? 'cursor-default rounded-xl bg-[#F9FAFB] py-2.5 text-xs font-semibold text-[#667085] ring-1 ring-[#EAECF0]'
                              : isPopular
                                ? BTN_PRIMARY
                                : BTN_DARK
                          }`}
                        >
                          {isCurrent && !canActOnCurrent ? (
                            'Current Plan'
                          ) : isBusy ? (
                            'Processing...'
                          ) : showGatewayIcon ? (
                            <>
                              {canSwitchToAnnual
                                ? 'Switch to Annual'
                                : canRenewCurrent
                                  ? usage.subscription_status === 'cancelled'
                                    ? `Reactivate ${p.name}`
                                    : `Renew ${p.name}`
                                  : `Upgrade to ${p.name}`}{' '}
                              <ExternalLink className="h-3.5 w-3.5" />
                            </>
                          ) : canSwitchToAnnual ? (
                            'Switch to Annual'
                          ) : canRenewCurrent ? (
                            `Reactivate ${p.name}`
                          ) : (
                            `Upgrade to ${p.name}`
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[#667085]">
              Subscriptions renew automatically unless cancelled. Payments are non-refundable once activated.
            </p>
          </section>

          {/* Payment History */}
          {subPayments.length > 0 && (
            <section className={`${CARD_CLASS} overflow-hidden`}>
              <div className="flex items-center justify-between border-b border-[#EAECF0] px-6 py-4">
                <h2 className="text-sm font-bold text-[#101828]">Payment History</h2>
                <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#667085] ring-1 ring-[#EAECF0] tabular-nums">
                  {subPayments.length} {subPayments.length === 1 ? 'record' : 'records'}
                </span>
              </div>
              <div tabIndex={0} role="region" aria-label="Payment history" className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-6 py-3">Date</th>
                      <th className="whitespace-nowrap px-4 py-3">Reference</th>
                      <th className="whitespace-nowrap px-4 py-3">Plan</th>
                      <th className="whitespace-nowrap px-4 py-3">Status</th>
                      <th className="whitespace-nowrap px-6 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE7]/70">
                    {subPayments.map((sp) => (
                      <tr key={sp.id} className="hover:bg-[#F9FAFB]/70">
                        <td className="px-6 py-3.5 text-[#4B5563] tabular-nums">{formatDate(sp.created_at)}</td>
                        <td className="px-4 py-3.5 font-mono text-[#101828]">{sp.reference}</td>
                        <td className="px-4 py-3.5 font-semibold capitalize text-[#101828]">
                          {sp.plan}
                          {sp.billing_period && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#667085]">
                              ({sp.billing_period})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                                sp.status === 'confirmed'
                                  ? 'bg-[#ECFDF3] text-[#067647]'
                                  : sp.status === 'failed'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  sp.status === 'confirmed'
                                    ? 'bg-[#12B76A]'
                                    : sp.status === 'failed'
                                      ? 'bg-rose-500'
                                      : 'bg-amber-500'
                                }`}
                              />
                              {sp.status}
                            </span>
                            {sp.status === 'pending' && (
                              <button
                                type="button"
                                disabled={verifyingRef === sp.reference}
                                onClick={() => handleVerifyPending(sp.reference)}
                                className="rounded-md border border-[#D0D5DD] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-50"
                              >
                                {verifyingRef === sp.reference ? 'Checking...' : 'Verify'}
                              </button>
                            )}
                          </div>
                          {sp.status === 'failed' && sp.failure_reason && (
                            <div
                              className="mt-1 max-w-[260px] truncate text-[11px] text-rose-600"
                              title={sp.failure_reason}
                            >
                              {sp.failure_reason}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right font-bold text-[#101828] tabular-nums">
                          {formatNaira(sp.amount_kobo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* Confirmation Modal for Cancel */}
      {confirmAction && usage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="billing-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="billing-confirm-title" className="text-base font-bold text-[#101828]">
                  Cancel {usage.plan.name} Subscription
                </h3>
                <p className="mt-1 text-xs text-[#667085]">
                  Your workspace will move to the free Starter tier when your current period ends.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setConfirmAction(null)}
                className="rounded-lg p-1 text-[#667085] hover:bg-[#F9FAFB] hover:text-[#101828]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3.5 text-xs leading-relaxed text-[#4B5563]">
                <strong className="block text-[#101828]">Takes effect at end of billing period</strong>
                Your workspace keeps <strong>{usage.plan.name}</strong> access until{' '}
                <strong>{formatDate(usage.plan_renews_at ?? undefined)}</strong>. You can reactivate
                anytime before then without paying again. Subscriptions are non-refundable once activated.
              </div>

              <div>
                <label htmlFor="billing-change-reason" className={LABEL_CLASS}>
                  Reason (optional)
                </label>
                <input
                  id="billing-change-reason"
                  type="text"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="Optional feedback..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmAction(null)}
                className={BTN_SECONDARY}
              >
                Keep Plan
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleConfirmAction()}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {actionBusy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
