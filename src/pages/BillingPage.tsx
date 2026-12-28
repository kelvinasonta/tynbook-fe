import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import {
  BTN_DARK,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '../components/uiStyles';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { apiFetch, ApiError } from '../lib/api';
import { formatDate, formatNaira } from '../lib/format';
import { orgPath } from '../lib/workspaceRoute';
import type { BillingUsage, Business, SaasPlan, SubscriptionPayment } from '../types';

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
  pending_downgrade_plan?: string | null;
  failed_payment_attempts?: number;
  has_paystack_subscription?: boolean;
  paystack_subscription_code?: string | null;
};

type ExtendedSubPayment = SubscriptionPayment & {
  billing_period?: string;
  failure_reason?: string | null;
  invoice_code?: string | null;
};

type ConfirmAction =
  | { kind: 'cancel' }
  | { kind: 'downgrade'; targetPlan: ExtendedPlan };

const PLAN_RANK: Record<SaasPlan['id'], number> = {
  starter: 0,
  growth: 1,
  business: 1,
  enterprise: 2,
};

function statusBadgeMeta(status: string, inGracePeriod?: boolean): {
  label: string;
  badgeClass: string;
  textClass: string;
} {
  if (inGracePeriod || status === 'grace_period') {
    return {
      label: 'Grace Period',
      badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      textClass: 'text-rose-700',
    };
  }
  if (status === 'cancelled') {
    return {
      label: 'Cancelled',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      textClass: 'text-amber-700',
    };
  }
  return {
    label: 'Active',
    badgeClass: 'border-[#ABEFC6] bg-[#F4FBF7] text-[#067647]',
    textClass: 'text-[#067647]',
  };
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
  const [paymentProviders, setPaymentProviders] = useState<
    Array<{ key: 'paystack' | 'bachs' | 'flutterwave'; label: string; configured: boolean; active: boolean }>
  >([]);
  const [subPayments, setSubPayments] = useState<ExtendedSubPayment[]>([]);
  const [busyPlan, setBusyPlan] = useState<SaasPlan['id'] | null>(null);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [immediateChange, setImmediateChange] = useState(false);
  const [changeReason, setChangeReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const verifiedCallbackRef = useRef<string | null>(null);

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
        setPaymentProviders(providers);
        const activeKey = billingRes.active_payment_provider ?? 'paystack';
        setActiveProvider(activeKey);
        const activeInfo = providers.find((p) => p.key === activeKey);
        setPaystackConfigured(activeInfo ? activeInfo.configured : Boolean(billingRes.paystack_configured));
        setSubPayments(billingRes.subscription_payments ?? []);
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
            title: err instanceof ApiError ? err.message : 'Unable to verify Paystack subscription payment.',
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

  const handleCheckout = async (planId: SaasPlan['id']) => {
    setBusyPlan(planId);
    try {
      const res = await apiFetch<{
        mode: 'paystack' | 'bachs' | 'flutterwave' | 'sandbox' | 'immediate' | 'scheduled';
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
            res.mode === 'sandbox'
              ? `Switched workspace to ${res.usage.plan.name} (sandbox mode — set PAYSTACK_SECRET_KEY for live checkout).`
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
    setImmediateChange(!paystackConfigured);
    setChangeReason('');
    setConfirmAction(action);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      const endpoint = confirmAction.kind === 'cancel' ? '/billing/cancel' : '/billing/downgrade';
      const payload =
        confirmAction.kind === 'cancel'
          ? {
              immediate: immediateChange,
              reason: changeReason.trim() || undefined,
            }
          : {
              plan: confirmAction.targetPlan.id,
              immediate: immediateChange,
              reason: changeReason.trim() || undefined,
            };

      const res = await apiFetch<{
        status: string;
        business: Business;
        usage: ExtendedBillingUsage;
      }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setBusiness(res.business);
      setUsage(res.usage);
      await refreshMe();

      if (confirmAction.kind === 'cancel') {
        pushToast({
          title: immediateChange
            ? 'Subscription cancelled immediately. Workspace moved to the Starter plan.'
            : `Subscription cancelled. Paid features remain active until ${formatDate(res.usage.plan_renews_at)}.`,
          severity: 'success',
        });
      } else {
        pushToast({
          title: immediateChange
            ? `Workspace downgraded to the ${confirmAction.targetPlan.name} plan.`
            : `Downgrade to ${confirmAction.targetPlan.name} scheduled for ${formatDate(res.usage.plan_renews_at)}.`,
          severity: 'success',
        });
      }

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Subscription"
        subtitle="Track monthly invoice quotas, team seats, renewal schedules, and Paystack subscription settlements."
        actions={
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              paystackConfigured
                ? 'border-[#ABEFC6] bg-[#F4FBF7] text-[#067647]'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            {paystackConfigured
              ? `${paymentProviders.find((p) => p.key === activeProvider)?.label ?? 'Paystack'} Live Checkout Ready`
              : `Sandbox Billing Mode (${paymentProviders.find((p) => p.key === activeProvider)?.label ?? 'Paystack'})`}
          </span>
        }
      />

      {verifyingRef && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-800">
          Verifying payment reference <span className="font-mono">{verifyingRef}</span>...
        </div>
      )}
      {/* Grace Period Alert Banner */}
      {usage?.in_grace_period && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-sm font-bold text-rose-900">
                Payment Renewal Failed — Grace Period Active
              </h2>
              <p className="mt-0.5 text-xs text-rose-800">
                We recorded {failedAttempts} failed renewal attempt{failedAttempts === 1 ? '' : 's'}. Complete payment
                before <span className="font-semibold">{formatDate(usage.grace_ends_at)}</span> to keep your{' '}
                {usage.plan.name} features and avoid automatic downgrade to Starter.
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
              {busyPlan === usage.plan.id ? 'Processing...' : 'Retry Payment Now'}
            </button>
          )}
        </div>
      )}

      {/* Cancelled / Pending Downgrade Notice */}
      {usage && (usage.subscription_status === 'cancelled' || usage.pending_downgrade_plan) && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-amber-900">
                {usage.subscription_status === 'cancelled'
                  ? 'Subscription Cancellation Scheduled'
                  : 'Scheduled Plan Downgrade'}
              </h2>
              <p className="mt-0.5 text-xs text-amber-800">
                {usage.cancelled_at ? `Cancelled on ${formatDate(usage.cancelled_at)}. ` : ''}
                Your workspace will switch to{' '}
                <span className="font-semibold capitalize">
                  {usage.pending_downgrade_plan ?? 'starter'}
                </span>{' '}
                on <span className="font-semibold">{formatDate(usage.plan_renews_at)}</span>. Until then, your{' '}
                {usage.plan.name} entitlements remain active.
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
              {busyPlan === usage.plan.id ? 'Processing...' : `Reactivate ${usage.plan.name}`}
            </button>
          )}
        </div>
      )}

      {usage && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            {/* Usage Summary */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={`${CARD_CLASS} p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#667085]">Current Plan</span>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}>
                    {statusMeta.label}
                  </span>
                </div>
                <div className="mt-1.5 text-lg font-bold text-[#101828]">{usage.plan.name}</div>
                <div className="mt-1 text-xs text-[#667085]">
                  {usage.plan.id === 'starter'
                    ? 'Free forever tier'
                    : usage.plan_renews_at
                      ? `${usage.subscription_status === 'cancelled' ? 'Ends' : 'Renews'} ${formatDate(usage.plan_renews_at)}`
                      : 'Monthly billing'}
                </div>
              </div>
              <div className={`${CARD_CLASS} p-5`}>
                <div className="text-xs text-[#667085]">Invoices This Month</div>
                <div className="mt-1.5 text-lg font-bold text-[#101828] tabular-nums">
                  {usage.invoices_this_month} / {usage.plan.monthly_invoices_limit ?? 'Unlimited'}
                </div>
              </div>
              <div className={`${CARD_CLASS} p-5`}>
                <div className="text-xs text-[#667085]">Team Seats Used</div>
                <div className="mt-1.5 text-lg font-bold text-[#101828] tabular-nums">
                  {usage.team_members_count} / {usage.plan.team_members_limit ?? 'Unlimited'}
                </div>
              </div>
              <div className={`${CARD_CLASS} p-5`}>
                <div className="text-xs text-[#667085]">Workspaces</div>
                <div className="mt-1.5 text-lg font-bold text-[#101828] tabular-nums">
                  {usage.workspaces_count ?? 1} / {usage.plan.workspaces_limit ?? 'Unlimited'}
                </div>
              </div>
            </div>

            {/* Billing Cycle Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#344054]">Choose a plan</div>
              <div className="inline-flex items-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-md px-3 py-1 transition ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`rounded-md px-3 py-1 transition ${
                    billingCycle === 'annual'
                      ? 'bg-white text-[#101828] shadow-2xs'
                      : 'text-[#667085] hover:text-[#101828]'
                  }`}
                >
                  Annual (2 months free)
                </button>
              </div>
            </div>

            {/* Plan Tiers */}
            <div className="grid gap-4 lg:grid-cols-3">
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
                const showPaystackBadge =
                  paystackConfigured && p.price_kobo > 0 && (!isCurrent || canRenewCurrent) && !isDowngrade;

                const bulletPoints =
                  p.features && p.features.length > 0
                    ? p.features
                    : [
                        p.monthly_invoices_limit
                          ? `${p.monthly_invoices_limit} invoices/mo`
                          : 'Unlimited invoices',
                        p.team_members_limit
                          ? `Up to ${p.team_members_limit} team member(s)`
                          : 'Unlimited team members',
                        p.csv_export ? 'Accountant CSV export' : 'Standard ledger view',
                        p.paystack_webhook ? 'Paystack auto-reconciliation' : 'Manual transfer verification',
                      ];

                const isPopular = p.id === 'business' || p.id === 'growth';
                const equivMonthlyKobo =
                  billingCycle === 'annual' && displayPriceKobo > 0
                    ? Math.round(displayPriceKobo / 12)
                    : null;

                return (
                  <div
                    key={p.id}
                    className={`flex flex-col rounded-2xl border bg-white p-3.5 transition ${
                      isPopular
                        ? 'border-[#0B5D38]/50 shadow-sm ring-1 ring-[#0B5D38]/15'
                        : isCurrent
                          ? 'border-[#101828]'
                          : 'border-[#EAECF0]'
                    }`}
                  >
                    {isPopular && (
                      <div className="mb-2 flex items-center justify-center gap-1.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>Most Popular</span>
                      </div>
                    )}

                    {/* Tinted Header Block with Price + CTA */}
                    <div
                      className={`rounded-xl p-4 ${
                        isPopular ? 'bg-[#F4FBF7]' : 'bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-bold text-[#101828]">{p.name}</h2>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B5D38] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            <Check className="h-3 w-3" /> Current
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-baseline gap-1 text-2xl font-extrabold tracking-tight text-[#101828] tabular-nums">
                        {displayPriceKobo === 0 ? (
                          <>
                            <span>₦0</span>
                            <span className="text-xs font-medium text-[#667085]">/month</span>
                          </>
                        ) : (
                          <>
                            <span>{formatNaira(displayPriceKobo)}</span>
                            <span className="text-xs font-medium text-[#667085]">
                              {billingCycle === 'annual' ? '/year' : '/month'}
                            </span>
                          </>
                        )}
                      </div>

                      {equivMonthlyKobo !== null && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#067647]">
                          Equivalent to {formatNaira(equivMonthlyKobo)} per month
                        </p>
                      )}

                      {p.description && (
                        <p className="mt-2 text-xs leading-relaxed text-[#475467]">{p.description}</p>
                      )}

                      <div className="mt-4">
                        {isDowngrade ? (
                          <button
                            type="button"
                            disabled={busyPlan !== null || actionBusy}
                            onClick={() => openConfirmModal({ kind: 'downgrade', targetPlan: p })}
                            className={`w-full ${BTN_SECONDARY}`}
                          >
                            Downgrade to {p.name}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={(isCurrent && !canRenewCurrent) || busyPlan !== null}
                            onClick={() => void handleCheckout(p.id)}
                            className={`w-full ${
                              isCurrent && !canRenewCurrent
                                ? 'cursor-default rounded-lg bg-white/80 py-2.5 text-xs font-semibold text-[#667085] ring-1 ring-[#D0D5DD]'
                                : isPopular
                                  ? BTN_PRIMARY
                                  : BTN_DARK
                            }`}
                          >
                            {isCurrent && !canRenewCurrent ? (
                              'Current Plan'
                            ) : isBusy ? (
                              'Processing...'
                            ) : showPaystackBadge ? (
                              <>
                                {canRenewCurrent
                                  ? `Renew ${p.name}`
                                  : `Pay ${formatNaira(displayPriceKobo)} via Paystack`}{' '}
                                <ExternalLink className="h-3.5 w-3.5" />
                              </>
                            ) : canRenewCurrent ? (
                              `Reactivate ${p.name}`
                            ) : (
                              `Upgrade to ${p.name}`
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Feature List */}
                    <ul className="mt-4 space-y-2.5 px-2 pb-2 text-xs text-[#344054]">
                      {bulletPoints.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isPopular ? 'text-[#0B5D38]' : 'text-[#667085]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Subscription Billing History */}
            {subPayments.length > 0 && (
              <div className={`${CARD_CLASS} overflow-hidden`}>
                <div className="border-b border-[#EAECF0] px-5 py-4">
                  <h2 className="text-sm font-bold text-[#101828]">Subscription Billing History</h2>
                </div>
                <div tabIndex={0} role="region" aria-label="Subscription billing history" className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                      <tr>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Provider</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAECF0]">
                      {subPayments.map((sp) => (
                        <tr key={sp.id}>
                          <td className="px-5 py-3 text-[#4B5563] tabular-nums">{formatDate(sp.created_at)}</td>
                          <td className="px-4 py-3">
                            <div className="font-mono text-[#101828]">{sp.reference}</div>
                            {sp.invoice_code && (
                              <div className="text-[11px] text-[#667085]">Invoice: {sp.invoice_code}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-semibold capitalize text-[#101828]">{sp.plan}</td>
                          <td className="px-4 py-3 capitalize text-[#4B5563]">{sp.provider}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                                sp.status === 'confirmed'
                                  ? 'bg-[#F4FBF7] text-[#067647]'
                                  : sp.status === 'failed'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {sp.status}
                            </span>
                            {sp.status === 'failed' && sp.failure_reason && (
                              <div className="mt-1 max-w-[220px] truncate text-[11px] text-rose-600" title={sp.failure_reason}>
                                {sp.failure_reason}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-[#101828] tabular-nums">
                            {formatNaira(sp.amount_kobo)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Contextual Entitlements & Subscription Lifecycle Panel */}
          <aside className="space-y-4">
            <div className={`${CARD_CLASS} space-y-4 p-5`}>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0B5D38]" />
                <h2 className="text-sm font-bold text-[#101828]">Subscription & Entitlements</h2>
              </div>

              <div className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-4 text-xs`}>
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">Billing Status</span>
                  <span className={`font-semibold ${statusMeta.textClass}`}>{statusMeta.label}</span>
                </div>
                {usage.plan_started_at && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">Plan Started</span>
                    <span className="font-semibold text-[#101828]">{formatDate(usage.plan_started_at)}</span>
                  </div>
                )}
                {usage.plan_renews_at && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">
                      {usage.subscription_status === 'cancelled' ? 'Access Ends' : 'Next Renewal'}
                    </span>
                    <span className="font-semibold text-[#101828]">{formatDate(usage.plan_renews_at)}</span>
                  </div>
                )}
                {usage.in_grace_period && usage.grace_ends_at && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">Grace Period Ends</span>
                    <span className="font-semibold text-rose-700">{formatDate(usage.grace_ends_at)}</span>
                  </div>
                )}
                {failedAttempts > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">Failed Renewal Attempts</span>
                    <span className="font-semibold text-rose-700">{failedAttempts}</span>
                  </div>
                )}
                {usage.pending_downgrade_plan && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">Pending Downgrade</span>
                    <span className="font-semibold capitalize text-amber-700">
                      {usage.pending_downgrade_plan}
                    </span>
                  </div>
                )}
                {usage.paystack_subscription_code && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#667085]">Paystack Sub ID</span>
                    <span className="font-mono font-semibold text-[#101828]">
                      {usage.paystack_subscription_code}
                    </span>
                  </div>
                )}
              </div>

              <div className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-4 text-xs`}>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Automated Chasers</span>
                  <span className="font-semibold text-[#101828]">
                    {usage.plan.auto_chasers ? 'Enabled' : 'Upgrade needed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Recurring Invoices</span>
                  <span className="font-semibold text-[#101828]">
                    {usage.plan.recurring_invoices ? 'Enabled' : 'Upgrade needed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">CSV Export</span>
                  <span className="font-semibold text-[#101828]">
                    {usage.plan.csv_export ? 'Enabled' : 'Upgrade needed'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Paystack Webhook</span>
                  <span className="font-semibold text-[#101828]">
                    {usage.plan.paystack_webhook ? 'Enabled' : 'Manual only'}
                  </span>
                </div>
              </div>

              {usage.plan.id !== 'starter' && usage.subscription_status !== 'cancelled' && (
                <button
                  type="button"
                  disabled={actionBusy || busyPlan !== null}
                  onClick={() => openConfirmModal({ kind: 'cancel' })}
                  className="w-full rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel Subscription
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Confirmation Modal for Cancel / Downgrade */}
      {confirmAction && usage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="billing-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EAECF0] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="billing-confirm-title" className="text-base font-bold text-[#101828]">
                  {confirmAction.kind === 'cancel'
                    ? `Cancel ${usage.plan.name} Subscription`
                    : `Downgrade to ${confirmAction.targetPlan.name}`}
                </h3>
                <p className="mt-1 text-xs text-[#667085]">
                  {confirmAction.kind === 'cancel'
                    ? 'Your workspace will return to the free Starter tier (15 invoices/mo, 1 team seat).'
                    : `Your workspace will transition from ${usage.plan.name} to ${confirmAction.targetPlan.name}.`}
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
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
                <input
                  type="checkbox"
                  checked={immediateChange}
                  onChange={(e) => setImmediateChange(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
                />
                <span className="text-[#4B5563]">
                  <strong className="block text-[#101828]">Apply immediately</strong>
                  {immediateChange
                    ? 'Paid entitlements will be adjusted right away.'
                    : `Keep ${usage.plan.name} access until ${formatDate(usage.plan_renews_at ?? undefined)} before switching.`}
                </span>
              </label>

              <div>
                <label htmlFor="billing-change-reason" className={LABEL_CLASS}>
                  Reason (optional)
                </label>
                <input
                  id="billing-change-reason"
                  type="text"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="e.g. Seasonal volume pause"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmAction(null)}
                className={BTN_SECONDARY}
              >
                Keep {usage.plan.name}
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleConfirmAction()}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionBusy
                  ? 'Updating...'
                  : confirmAction.kind === 'cancel'
                    ? 'Confirm Cancellation'
                    : `Confirm Downgrade`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
