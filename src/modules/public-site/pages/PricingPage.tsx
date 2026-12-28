import { ArrowRight, Building2, Check, CheckCircle2, Minus, RefreshCw, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@app/layouts/PublicLayout';
import { useAuth } from '@app/providers/useAuth';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags, type FeatureFlags } from '@shared/utils/features';
import type { PublicPlanItem } from '../pricing/types';
import { usePublicPlans } from '../pricing/usePublicPlans';

type ComparisonValue = boolean | string;

interface ComparisonRowDef {
  feature: string;
  flag?: keyof FeatureFlags;
  resolve: (plan: PublicPlanItem) => ComparisonValue;
}

function formatVaultStorage(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return 'Unlimited';
  const gb = bytes / 1_073_741_824;
  if (gb >= 1) {
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${Math.round(bytes / 1_048_576)} MB`;
}

function formatNairaWhole(kobo: number): string {
  const naira = Math.round(kobo / 100);
  return `₦${naira.toLocaleString('en-NG')}`;
}

function hasFeatureFlag(plan: PublicPlanItem, key: string): boolean {
  if (plan.features_map && key in plan.features_map) {
    return Boolean(plan.features_map[key]);
  }
  const direct = (plan as unknown as Record<string, unknown>)[key];
  return Boolean(direct);
}

const COMPARISON_ROW_DEFS: ComparisonRowDef[] = [
  {
    feature: 'Monthly Invoices & Quotes',
    resolve: (p) =>
      p.monthly_invoices_limit ? `Up to ${p.monthly_invoices_limit.toLocaleString()} / mo` : 'Unlimited',
  },
  {
    feature: 'Customers Limit',
    resolve: (p) =>
      p.customers_limit ? `Up to ${p.customers_limit.toLocaleString()}` : 'Unlimited',
  },
  {
    feature: 'Document Vault Storage',
    resolve: (p) => formatVaultStorage(p.vault_storage_limit_bytes),
  },
  {
    feature: 'Team Seats & Roles',
    resolve: (p) => {
      if (!p.team_members_limit) return 'Unlimited + Custom RBAC';
      if (p.team_members_limit === 1) return '1 Owner seat';
      return `Up to ${p.team_members_limit.toLocaleString()} members`;
    },
  },
  {
    feature: 'Excel / CSV Import',
    resolve: (p) => Boolean(p.csv_import ?? true),
  },
  {
    feature: 'Excel / CSV Export',
    resolve: (p) => {
      if (p.queued_exports) return 'Instant + Queued (>1,000)';
      return Boolean(p.csv_export);
    },
  },
  {
    feature: 'Recurring Invoices & WhatsApp/SMS Chasers',
    resolve: (p) => Boolean(p.recurring_invoices || p.whatsapp_sms_chasers),
  },
  {
    feature: 'Bills, Expenses & Bank Reconciliation',
    flag: 'finance',
    resolve: (p) => hasFeatureFlag(p, 'expenses'),
  },
  {
    feature: 'CRM Pipeline & Sales Orders',
    flag: 'crm',
    resolve: (p) => hasFeatureFlag(p, 'crm') || hasFeatureFlag(p, 'sales_orders'),
  },
  {
    feature: 'Inventory & Warehouse Management',
    flag: 'inventory',
    resolve: (p) => hasFeatureFlag(p, 'inventory'),
  },
  {
    feature: 'HR, Nigerian PAYE Payroll & Payslips',
    flag: 'payroll',
    resolve: (p) => hasFeatureFlag(p, 'payroll'),
  },
  {
    feature: 'Projects, Milestones & Time Logs',
    flag: 'projects',
    resolve: (p) => hasFeatureFlag(p, 'projects'),
  },
  {
    feature: 'Business Intelligence & Live P&L',
    flag: 'bi',
    resolve: (p) => hasFeatureFlag(p, 'bi'),
  },
  {
    feature: 'Automated Event Workflows',
    flag: 'workflows',
    resolve: (p) => hasFeatureFlag(p, 'workflows'),
  },
  {
    feature: 'Multi-Stage Approval Workflows',
    resolve: (p) => hasFeatureFlag(p, 'approvals') || Boolean(p.approvals),
  },
  {
    feature: 'Multi-Org Workspaces & E-Invoicing',
    resolve: (p) => {
      if (p.multi_org && p.workspaces_limit && p.workspaces_limit > 1) {
        return `Up to ${p.workspaces_limit} workspaces`;
      }
      return Boolean(p.multi_org || hasFeatureFlag(p, 'einvoice'));
    },
  },
  {
    feature: '7-Year Audit Logs & Full Workspace ZIP',
    resolve: (p) => hasFeatureFlag(p, 'audit_logs') || Boolean(p.queued_exports),
  },
];

function resolvePlanDescription(plan: PublicPlanItem): string {
  if (plan.description && plan.description.trim() !== '') {
    return plan.description;
  }
  if (plan.price_kobo === 0) {
    return 'Ideal for solo founders and freelancers sending their first branded invoices.';
  }
  if (plan.multi_org) {
    return 'Complete suite for multi-branch teams, approvals, and multi-entity groups.';
  }
  return 'For growing SMEs automating collections, expenses, and recurring clients.';
}

function resolvePlanFeatures(plan: PublicPlanItem): string[] {
  if (Array.isArray(plan.features) && plan.features.length > 0) {
    return plan.features;
  }
  const items: string[] = [];
  items.push(
    plan.monthly_invoices_limit
      ? `Up to ${plan.monthly_invoices_limit.toLocaleString()} invoices / month`
      : 'Unlimited monthly invoices & quotes',
  );
  items.push(
    plan.team_members_limit === 1
      ? '1 owner seat'
      : plan.team_members_limit
        ? `Up to ${plan.team_members_limit.toLocaleString()} team members`
        : 'Unlimited team seats & custom RBAC',
  );
  if (plan.vault_storage_limit_bytes) {
    items.push(`${formatVaultStorage(plan.vault_storage_limit_bytes)} Document Vault storage`);
  }
  if (plan.recurring_invoices) {
    items.push('Recurring invoices & WhatsApp/SMS chasers');
  }
  if (hasFeatureFlag(plan, 'approvals') || plan.approvals) {
    items.push('Multi-Stage Approval Workflows & Maker-Checker Controls');
  }
  return items;
}

export function PricingPage() {
  const { user } = useAuth();
  const brand = useSiteBrand();
  const featureFlags = useFeatureFlags();
  const { plans, annualFreeMonths, loading, error, reload } = usePublicPlans();
  const [annual, setAnnual] = useState(false);

  const visibleComparisonRows = COMPARISON_ROW_DEFS.filter(
    (row) => !row.flag || featureFlags[row.flag],
  );

  const savePercent = Math.round((annualFreeMonths / 12) * 100);
  const gridColsClass =
    plans.length === 1
      ? 'max-w-md mx-auto grid-cols-1'
      : plans.length === 2
        ? 'max-w-4xl mx-auto md:grid-cols-2'
        : plans.length >= 4
          ? 'md:grid-cols-2 lg:grid-cols-4'
          : 'md:grid-cols-3';

  return (
    <PublicLayout pageTitle={`Transparent Naira Pricing — ${brand.site_name}`}>
      <section className="border-b border-[#E5EAE7] bg-white">
        <div className="mx-auto max-w-6xl border-x border-[#E5EAE7] px-4 pt-14 pb-12 text-center sm:px-8 sm:pt-18 sm:pb-14">
          <span className="inline-flex items-center rounded-full border border-[#D8E2DC] bg-[#F8FAF9] px-3.5 py-1 text-xs font-semibold text-[#0B5D38]">
            Transparent Flat Naira Billing
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#0F1F17] sm:text-5xl">
            Predictable NGN pricing with zero FX shocks.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#52635A] sm:text-base">
            Pay in Naira via Paystack without dollar card volatility. Downgrade, export everything, or cancel anytime.
          </p>

          <div
            className="mt-7 inline-flex items-center rounded-full border border-[#D8E2DC] bg-[#F8FAF9] p-1 text-xs font-semibold"
            role="group"
            aria-label="Billing interval"
          >
            <button
              type="button"
              aria-pressed={!annual}
              onClick={() => setAnnual(false)}
              className={`rounded-full px-4 py-1.5 transition ${
                !annual ? 'bg-[#0B5D38] text-white' : 'text-[#52635A] hover:text-[#0F1F17]'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              aria-pressed={annual}
              onClick={() => setAnnual(true)}
              className={`rounded-full px-4 py-1.5 transition ${
                annual ? 'bg-[#0B5D38] text-white' : 'text-[#52635A] hover:text-[#0F1F17]'
              }`}
            >
              Annual ({annualFreeMonths} Months Free · Save {savePercent}%)
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        {loading && plans.length === 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="flex flex-col rounded-2xl border border-[#E5EAE7] bg-white p-4"
              >
                <div className="h-44 animate-pulse rounded-xl bg-[#F4F6F8]" />
                <div className="mt-5 space-y-3 px-2 pb-2">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-[#F2F4F7]" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#F2F4F7]" />
                </div>
              </div>
            ))}
          </div>
        ) : error && plans.length === 0 ? (
          <div className="rounded-2xl border border-[#E5EAE7] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#0F1F17]">Unable to load live pricing plans</p>
            <p className="mt-1 text-xs text-[#52635A]">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#084A2C]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <div className={`grid gap-6 md:items-start ${gridColsClass}`}>
            {plans.map((plan) => {
              const monthlyKobo = plan.price_kobo ?? 0;
              const annualTotalKobo =
                typeof plan.annual_price_kobo === 'number'
                  ? plan.annual_price_kobo
                  : monthlyKobo * Math.max(1, 12 - annualFreeMonths);
              const equivMonthlyKobo =
                annual && monthlyKobo > 0 ? Math.round(annualTotalKobo / 12) : null;
              const highlight = Boolean(plan.is_popular);
              const features = resolvePlanFeatures(plan);
              const ctaLabel =
                monthlyKobo === 0
                  ? `Start Free`
                  : highlight
                    ? `Upgrade to ${plan.name}`
                    : `Choose ${plan.name}`;

              return (
                <div
                  key={plan.plan_key || plan.id}
                  className={`flex flex-col rounded-2xl border bg-white p-4 transition ${
                    highlight
                      ? 'border-[#0B5D38]/50 shadow-lg ring-1 ring-[#0B5D38]/15'
                      : 'border-[#E5EAE7]'
                  }`}
                >
                  {highlight && (
                    <div className="mb-2.5 flex items-center justify-center gap-1.5 py-0.5 text-xs font-semibold text-[#0B5D38]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>Most Popular</span>
                    </div>
                  )}

                  <div className={`rounded-xl p-5 ${highlight ? 'bg-[#ECFDF3]' : 'bg-[#F4F6F8]'}`}>
                    <h2 className="text-base font-bold text-[#0F1F17]">{plan.name}</h2>
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold tracking-tight text-[#0F1F17] tabular-nums">
                        {annual && monthlyKobo > 0
                          ? formatNairaWhole(annualTotalKobo)
                          : formatNairaWhole(monthlyKobo)}
                      </span>
                      <span className="text-xs font-medium text-[#52635A]">
                        {monthlyKobo === 0 ? '/month' : annual ? '/year' : '/month'}
                      </span>
                    </div>
                    {equivMonthlyKobo !== null && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#0B5D38]">
                        Equivalent to {formatNairaWhole(equivMonthlyKobo)} per month
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-[#52635A]">
                      {resolvePlanDescription(plan)}
                    </p>
                    <AppLink
                      to={user ? '/billing' : `/auth?mode=register&plan=${encodeURIComponent(plan.plan_key || plan.id)}`}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                        highlight
                          ? 'bg-[#0B5D38] text-white hover:bg-[#084A2C]'
                          : 'bg-[#101828] text-white hover:bg-[#1D2939]'
                      }`}
                    >
                      {ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </AppLink>
                  </div>

                  <ul className="mt-5 space-y-3 px-2 pb-2 text-xs text-[#344054]">
                    {features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            highlight ? 'text-[#0B5D38]' : 'text-[#667085]'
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
        )}

        {/* Enterprise & Multi-Entity Onboarding */}
        <div className="mt-8 flex min-w-0 flex-col justify-between gap-6 rounded-3xl border border-[#D8E2DC] bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-8">
          <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#0B5D38]">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#F8FAF9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B5D38]">
                Enterprise &amp; Multi-Entity Onboarding
              </span>
              <h2 className="mt-1.5 text-lg font-extrabold text-[#0F1F17]">
                Running a corporate group, distributor with 5+ warehouses, or legacy migration?
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#52635A]">
                Get structured multi-company workspace provisioning, assisted opening-balance and customer migration, and tailored approval design with our Lagos onboarding team.
              </p>
            </div>
          </div>
          <Link
            to="/contact?subject=Enterprise%20%26%20Multi-Entity%20Onboarding"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0B3B24] px-6 py-3 text-xs font-bold text-[#A3E635] transition hover:bg-[#072A19]"
          >
            Talk to Onboarding Team <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Dynamic Side-by-Side Comparison Matrix */}
        {plans.length > 0 && (
          <div className="mt-12 w-full min-w-0 overflow-hidden rounded-3xl border border-[#E5EAE7] bg-white">
            <div className="border-b border-[#E5EAE7] bg-[#F8FAF9] px-4 py-4 sm:px-6">
              <h2 id="pricing-comparison-heading" className="text-base font-bold text-[#0F1F17]">
                Detailed Plan Comparison
              </h2>
            </div>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="pricing-comparison-heading"
              className="w-full max-w-full overflow-x-auto"
            >
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="border-b border-[#E5EAE7] bg-[#F8FAF9] text-[11px] font-bold uppercase tracking-wider text-[#52635A]">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 sm:px-6">Capability</th>
                    {plans.map((plan) => (
                      <th key={plan.plan_key || plan.id} scope="col" className="px-4 py-3.5 sm:px-6">
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4F1]">
                  {visibleComparisonRows.map((row) => (
                    <tr key={row.feature} className="hover:bg-[#F8FAF9]">
                      <th scope="row" className="px-4 py-3.5 font-semibold text-[#0F1F17] sm:px-6">
                        {row.feature}
                      </th>
                      {plans.map((plan) => {
                        const val = row.resolve(plan);
                        return (
                          <td key={`${row.feature}-${plan.plan_key || plan.id}`} className="px-4 py-3.5 text-[#52635A] sm:px-6">
                            {val === true ? (
                              <span className="inline-flex items-center">
                                <Check className="h-4 w-4 text-[#0B5D38]" aria-hidden="true" />
                                <span className="sr-only">Included</span>
                              </span>
                            ) : val === false ? (
                              <span className="inline-flex items-center">
                                <Minus className="h-4 w-4 text-[#C4DBD0]" aria-hidden="true" />
                                <span className="sr-only">Not included</span>
                              </span>
                            ) : (
                              <span className="font-medium text-[#0F1F17]">{val}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
