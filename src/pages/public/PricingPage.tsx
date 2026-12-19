import { ArrowRight, Building2, Check, CheckCircle2, Minus, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/useAuth';

const COMPARISON_ROWS = [
  { feature: 'Monthly Invoices & Quotes', starter: 'Up to 100 / mo', growth: 'Up to 500 / mo', business: 'Unlimited' },
  { feature: 'Customers Limit', starter: 'Up to 50', growth: 'Unlimited', business: 'Unlimited' },
  { feature: 'Document Vault Storage', starter: '1 GB', growth: '10 GB', business: '50 GB' },
  { feature: 'Team Seats & Roles', starter: '1 Owner seat', growth: 'Up to 5 members', business: 'Unlimited + Custom RBAC' },
  { feature: 'Excel / CSV Import', starter: true, growth: true, business: true },
  { feature: 'Excel / CSV Export', starter: false, growth: true, business: 'Instant + Queued (>1,000)' },
  { feature: 'Recurring Invoices & WhatsApp/SMS Chasers', starter: false, growth: true, business: true },
  { feature: 'Bills, Expenses, CRM, Sales Orders & Projects', starter: false, growth: true, business: true },
  { feature: 'Inventory/WMS, Payroll & Approval Workflows', starter: false, growth: false, business: true },
  { feature: 'Multi-Org Workspaces, BI & E-Invoicing', starter: false, growth: false, business: true },
  { feature: '7-Year Audit Logs & Full Workspace ZIP', starter: false, growth: false, business: true },
];

export function PricingPage() {
  const { user } = useAuth();
  const [annual, setAnnual] = useState(false);

  const plans = [
    {
      name: 'Starter',
      monthly: 0,
      desc: 'Ideal for solo founders and freelancers sending their first branded invoices.',
      features: [
        'Up to 100 invoices / month',
        'Up to 50 customers',
        '1 owner seat · 1 GB Document Vault',
        'Excel & CSV customer/invoice import',
        'Branded PDFs & manual transfer verification',
      ],
      highlight: false,
      cta: 'Start Free',
    },
    {
      name: 'Business',
      monthly: 15000,
      desc: 'For growing SMEs with a finance desk, CRM, projects, and recurring clients.',
      features: [
        'Up to 500 invoices / month, unlimited quotes & customers',
        'Up to 5 team members · 10 GB Document Vault',
        'Excel & CSV Import + Export',
        'Recurring invoices & WhatsApp/SMS chasers',
        'Bills, Expenses, CRM, Sales Orders, Projects & Reports',
      ],
      highlight: true,
      cta: 'Upgrade to Business',
    },
    {
      name: 'Enterprise',
      monthly: 45000,
      desc: 'Complete Business OS for distributors, multi-branch teams & multi-entity groups.',
      features: [
        'Everything in Business + up to 5 Multi-Org workspaces',
        'Unlimited invoices, team seats & 50 GB Document Vault',
        'Inventory/WMS, Payroll & Approval Workflows',
        'Automation Workflows, BI & FIRS E-Invoicing',
        'Background Queued Exports & 7-year Audit Logs',
      ],
      highlight: false,
      cta: 'Choose Enterprise',
    },
  ];

  const formatPrice = (monthlyNaira: number) => {
    if (monthlyNaira === 0) return '₦0';
    const val = annual ? Math.round((monthlyNaira * 10) / 12) : monthlyNaira;
    return `₦${val.toLocaleString('en-NG')}`;
  };

  return (
    <PublicLayout pageTitle="Transparent Naira Pricing — TynBook">
      <section className="bg-gradient-to-b from-[#072A19] to-[#0B3B24] py-14 text-center text-white sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <span className="inline-flex items-center rounded-full bg-[#A3E635]/15 px-3.5 py-1 text-xs font-bold text-[#A3E635]">
            Transparent Flat Naira Billing
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Predictable NGN pricing with zero FX shocks.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#C4DBD0]">
            Pay in Naira via Paystack without dollar card volatility. Downgrade, export everything, or cancel anytime.
          </p>

          <div
            className="mt-7 inline-flex items-center rounded-full border border-white/15 bg-white/5 p-1 text-xs font-bold"
            role="group"
            aria-label="Billing interval"
          >
            <button
              type="button"
              aria-pressed={!annual}
              onClick={() => setAnnual(false)}
              className={`rounded-full px-4 py-1.5 transition ${
                !annual ? 'bg-[#A3E635] text-[#072A19]' : 'text-[#C4DBD0]'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              aria-pressed={annual}
              onClick={() => setAnnual(true)}
              className={`rounded-full px-4 py-1.5 transition ${
                annual ? 'bg-[#A3E635] text-[#072A19]' : 'text-[#C4DBD0]'
              }`}
            >
              Annual (Save 15%)
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3 md:items-start">
          {plans.map((plan) => {
            const annualTotal = plan.monthly * 10;
            const equivMonthly = annual && plan.monthly > 0 ? Math.round(annualTotal / 12) : null;
            return (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border bg-white p-4 transition ${
                  plan.highlight
                    ? 'border-[#0B5D38]/50 shadow-lg ring-1 ring-[#0B5D38]/15'
                    : 'border-[#E5EAE7]'
                }`}
              >
                {plan.highlight && (
                  <div className="mb-2.5 flex items-center justify-center gap-1.5 py-0.5 text-xs font-semibold text-[#0B5D38]">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>Most Popular</span>
                  </div>
                )}

                <div className={`rounded-xl p-5 ${plan.highlight ? 'bg-[#ECFDF3]' : 'bg-[#F4F6F8]'}`}>
                  <h2 className="text-base font-bold text-[#0F1F17]">{plan.name}</h2>
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tracking-tight text-[#0F1F17] tabular-nums">
                      {annual && plan.monthly > 0
                        ? `₦${annualTotal.toLocaleString('en-NG')}`
                        : formatPrice(plan.monthly)}
                    </span>
                    <span className="text-xs font-medium text-[#52635A]">
                      {plan.monthly === 0 ? '/month' : annual ? '/year' : '/month'}
                    </span>
                  </div>
                  {equivMonthly !== null && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#0B5D38]">
                      Equivalent to ₦{equivMonthly.toLocaleString('en-NG')} per month
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-[#52635A]">{plan.desc}</p>
                  <Link
                    to={user ? '/billing' : '/auth?mode=register'}
                    className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                      plan.highlight
                        ? 'bg-[#0B5D38] text-white hover:bg-[#084A2C]'
                        : 'bg-[#101828] text-white hover:bg-[#1D2939]'
                    }`}
                  >
                    {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <ul className="mt-5 space-y-3 px-2 pb-2 text-xs text-[#344054]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          plan.highlight ? 'text-[#0B5D38]' : 'text-[#667085]'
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

        {/* Side-by-Side Comparison Matrix */}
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
                  <th scope="col" className="px-4 py-3.5 sm:px-6">Starter</th>
                  <th scope="col" className="px-4 py-3.5 sm:px-6">Business</th>
                  <th scope="col" className="px-4 py-3.5 sm:px-6">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F4F1]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-[#F8FAF9]">
                    <th scope="row" className="px-4 py-3.5 font-semibold text-[#0F1F17] sm:px-6">
                      {row.feature}
                    </th>
                    {(['starter', 'growth', 'business'] as const).map((tier) => {
                      const val = row[tier];
                      return (
                        <td key={tier} className="px-4 py-3.5 text-[#52635A] sm:px-6">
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
      </section>
    </PublicLayout>
  );
}
