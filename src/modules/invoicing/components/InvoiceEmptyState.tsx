import {
  ArrowRight,
  CreditCard,
  FilePlus2,
  Mail,
  MessageCircle,
  Palette,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { orgPath } from '@shared/utils/workspaceRoute';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { BTN_PRIMARY, BTN_SECONDARY } from '@shared/components/uiStyles';

interface InvoiceEmptyStateProps {
  businessUuid?: string | null;
  onImportClick?: () => void;
}

export function InvoiceEmptyState({ businessUuid, onImportClick }: InvoiceEmptyStateProps) {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#EAECF0] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.09),0_4px_14px_-4px_rgba(16,24,40,0.05)] sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ECFDF3]/80 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1 text-[11px] font-semibold text-[#0B5D38]">
              <span>Invoices</span>
              <span className="text-[#0B5D38]/40">·</span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3" />
                <MessageCircle className="h-3 w-3" />
                <Smartphone className="h-3 w-3" />
              </span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
              Create and send your first invoice
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-[#667085]">
              Build tax-ready invoices in seconds, share instant payment links, and track every settlement and receipt in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={orgPath(businessUuid, '/invoices/new')} className={BTN_PRIMARY}>
                <FilePlus2 className="h-4 w-4" />
                Create Invoice
              </Link>
              <Link to={orgPath(businessUuid, '/templates')} className={BTN_SECONDARY}>
                <Palette className="h-4 w-4 text-[#667085]" />
                Browse Templates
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
                  <span>Import existing invoices from Excel or CSV</span>
                </button>
              </div>
            )}
          </div>

          {/* Crisp Layered Invoice Illustration */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 320 220"
              className="h-auto w-full max-w-[300px]"
              fill="none"
              aria-hidden="true"
            >
              <rect x="28" y="18" width="212" height="176" rx="18" fill="#F2F4F7" />
              <rect x="44" y="10" width="212" height="176" rx="18" fill="#FFFFFF" stroke="#E4E7EC" strokeWidth="1.5" />

              {/* Header bar */}
              <rect x="64" y="30" width="64" height="10" rx="5" fill="#101828" />
              <rect x="64" y="47" width="96" height="7" rx="3.5" fill="#D0D5DD" />
              <rect x="192" y="28" width="44" height="20" rx="10" fill="#ECFDF3" stroke="#ABEFC6" />
              <circle cx="203" cy="38" r="3" fill="#12B76A" />
              <rect x="210" y="35.5" width="18" height="5" rx="2.5" fill="#0B5D38" />

              {/* Line items */}
              <line x1="64" y1="72" x2="236" y2="72" stroke="#F2F4F7" strokeWidth="1.5" />
              <rect x="64" y="86" width="108" height="8" rx="4" fill="#344054" />
              <rect x="196" y="86" width="40" height="8" rx="4" fill="#98A2B3" />
              <rect x="64" y="106" width="84" height="7" rx="3.5" fill="#D0D5DD" />
              <rect x="202" y="106" width="34" height="7" rx="3.5" fill="#D0D5DD" />
              <rect x="64" y="125" width="96" height="7" rx="3.5" fill="#E4E7EC" />
              <rect x="202" y="125" width="34" height="7" rx="3.5" fill="#E4E7EC" />

              {/* Total bar */}
              <rect x="64" y="146" width="172" height="24" rx="8" fill="#F9FAFB" />
              <rect x="74" y="154.5" width="48" height="7" rx="3.5" fill="#667085" />
              <rect x="176" y="153.5" width="50" height="9" rx="4.5" fill="#0B5D38" />

              {/* Floating Verified Payment Badge */}
              <rect x="196" y="140" width="96" height="56" rx="14" fill="#101828" />
              <circle cx="220" cy="168" r="12" fill="#0B5D38" />
              <path
                d="M214.5 168l3.5 3.5 7.5-7.5"
                stroke="#6CE9A6"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="240" y="159" width="38" height="6" rx="3" fill="#FFFFFF" />
              <rect x="240" y="170" width="28" height="5" rx="2.5" fill="#98A2B3" />
            </svg>
          </div>
        </div>
      </div>

      {/* Minimalist 3-Column Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            to: '/templates',
            icon: Palette,
            title: 'Invoice Appearance',
            desc: 'Customize your logo, brand colors, and PDF layout.',
            cta: 'Customize templates',
          },
          {
            to: '/settings',
            icon: CreditCard,
            title: 'Payment Collection',
            desc: 'Add your bank details or Paystack link for faster payouts.',
            cta: 'Configure payouts',
          },
          {
            to: '/customers',
            icon: UserCheck,
            title: 'Client Directory',
            desc: 'Manage customer contacts, TINs, and credit limits.',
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
    </div>
  );
}
