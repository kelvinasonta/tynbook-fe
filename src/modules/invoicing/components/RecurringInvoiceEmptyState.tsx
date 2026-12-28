import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  Palette,
  Plus,
  Repeat,
  UserCheck,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteBrand } from '@shared/utils/brand';
import { orgPath } from '@shared/utils/workspaceRoute';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { BTN_PRIMARY, BTN_SECONDARY } from '@shared/components/uiStyles';

interface RecurringInvoiceEmptyStateProps {
  businessUuid?: string | null;
  onCreateClick: () => void;
  onImportClick?: () => void;
}

export function RecurringInvoiceEmptyState({
  businessUuid,
  onCreateClick,
  onImportClick,
}: RecurringInvoiceEmptyStateProps) {
  const brand = useSiteBrand();

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#EAECF0] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.09),0_4px_14px_-4px_rgba(16,24,40,0.05)] sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ECFDF3]/80 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1 text-[11px] font-semibold text-[#0B5D38]">
              <Zap className="h-3 w-3" />
              <span>Autopilot Retainers</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
              Automate your first recurring invoice
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-[#667085]">
              Set your billing cadence once and let {brand.site_name} automatically generate, number, and email invoices to your retainer clients on schedule.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button type="button" onClick={onCreateClick} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" />
                Create Recurring Invoice
              </button>
              <Link to={orgPath(businessUuid, '/invoices')} className={BTN_SECONDARY}>
                <Repeat className="h-4 w-4 text-[#667085]" />
                View One-Off Invoices
              </Link>
            </div>

            {onImportClick && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onImportClick}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#344054] transition hover:border-[#D0D5DD] hover:bg-white"
                >
                  <span className="inline-flex items-center gap-1">
                    <ExcelLogoIcon className="h-4 w-4" />
                    <CsvLogoIcon className="h-4 w-4" />
                  </span>
                  <span>Import existing recurring invoices from Excel or CSV</span>
                </button>
              </div>
            )}
          </div>

          {/* Crisp Recurring Autopilot Illustration */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 320 220"
              className="h-auto w-full max-w-[300px]"
              fill="none"
              aria-hidden="true"
            >
              <rect x="36" y="18" width="224" height="170" rx="18" fill="#FFFFFF" stroke="#E4E7EC" strokeWidth="1.5" />

              {/* Top Calendar Header */}
              <rect x="56" y="36" width="84" height="9" rx="4.5" fill="#101828" />
              <rect x="56" y="51" width="112" height="6" rx="3" fill="#D0D5DD" />
              <rect x="196" y="34" width="44" height="20" rx="10" fill="#ECFDF3" stroke="#ABEFC6" />
              <circle cx="207" cy="44" r="3" fill="#12B76A" />
              <rect x="214" y="41.5" width="18" height="5" rx="2.5" fill="#0B5D38" />

              {/* Timeline rows */}
              {[0, 1, 2].map((idx) => {
                const y = 78 + idx * 34;
                return (
                  <g key={idx}>
                    <rect x="56" y={y} width="184" height="26" rx="8" fill="#F9FAFB" />
                    <circle cx="72" cy={y + 13} r="6" fill={idx === 0 ? '#0B5D38' : '#E4E7EC'} />
                    {idx === 0 && (
                      <path
                        d={`M69.5 ${y + 13}l2 2 4-4`}
                        stroke="#FFFFFF"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    <rect x="86" y={y + 9.5} width="72" height="7" rx="3.5" fill={idx === 0 ? '#101828' : '#667085'} />
                    <rect x="192" y={y + 9.5} width="36" height="7" rx="3.5" fill={idx === 0 ? '#0B5D38' : '#D0D5DD'} />
                  </g>
                );
              })}

              {/* Floating Repeat Badge */}
              <circle cx="256" cy="166" r="28" fill="#101828" />
              <path
                d="M245 161a12 12 0 0 1 20-4.5M267 171a12 12 0 0 1-20 4.5"
                stroke="#6CE9A6"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M266 151v6h-6M246 181v-6h6"
                stroke="#6CE9A6"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            to: '/templates',
            icon: Palette,
            title: 'Invoice Appearance',
            desc: 'Customize your logo, colors, and layout for every generated cycle.',
            cta: 'Customize templates',
          },
          {
            to: '/settings',
            icon: CreditCard,
            title: 'Payment Collection',
            desc: 'Configure bank transfer details or Paystack links for retainers.',
            cta: 'Configure payouts',
          },
          {
            to: '/customers',
            icon: UserCheck,
            title: 'Client Directory',
            desc: 'Add client emails before attaching them to a billing schedule.',
            cta: 'View customers',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={orgPath(businessUuid, card.to)}
              className="group flex flex-col justify-between rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(16,24,40,0.07),0_2px_8px_-2px_rgba(16,24,40,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_14px_32px_-8px_rgba(16,24,40,0.11),0_4px_12px_-2px_rgba(16,24,40,0.06)]"
            >
              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F9FAFB] text-[#0B5D38] ring-1 ring-[#EAECF0]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-3.5 text-sm font-semibold text-[#101828]">{card.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#667085]">{card.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] group-hover:underline">
                {card.cta} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="sr-only">
        <CalendarClock className="h-4 w-4" />
      </div>
    </div>
  );
}
