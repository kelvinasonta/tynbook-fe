import {
  ArrowRight,
  ArrowRightCircle,
  CreditCard,
  FilePlus2,
  FileText,
  Palette,
  Upload,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { orgPath } from '@shared/utils/workspaceRoute';
import { BTN_PRIMARY, BTN_SECONDARY } from '@shared/components/uiStyles';

interface QuoteEmptyStateProps {
  businessUuid?: string | null;
  onImportClick?: () => void;
}

export function QuoteEmptyState({ businessUuid, onImportClick }: QuoteEmptyStateProps) {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#EAECF0] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.09),0_4px_14px_-4px_rgba(16,24,40,0.05)] sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ECFDF3]/80 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1 text-[11px] font-semibold text-[#0B5D38]">
              <FileText className="h-3 w-3" />
              <span>Proposals &amp; Proformas</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
              Send your first quotation or proforma
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-[#667085]">
              Share clear price estimates and proforma invoices for purchase-order approval, then convert approved quotes into formal invoices in one click.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={orgPath(businessUuid, '/quotes/new')} className={BTN_PRIMARY}>
                <FilePlus2 className="h-4 w-4" />
                Create Quotation
              </Link>
              <Link to={orgPath(businessUuid, '/proformas/new')} className={BTN_SECONDARY}>
                <ArrowRightCircle className="h-4 w-4 text-[#667085]" />
                Create Proforma
              </Link>
              {onImportClick && (
                <button type="button" onClick={onImportClick} className={BTN_SECONDARY}>
                  <Upload className="h-4 w-4 text-[#667085]" />
                  Import
                </button>
              )}
            </div>
          </div>

          {/* Crisp Quote-to-Invoice Conversion Illustration */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 320 220"
              className="h-auto w-full max-w-[300px]"
              fill="none"
              aria-hidden="true"
            >
              {/* Left Quote Card */}
              <rect x="16" y="26" width="128" height="156" rx="14" fill="#FFFFFF" stroke="#D0D5DD" strokeWidth="1.5" />
              <rect x="32" y="44" width="46" height="8" rx="4" fill="#475467" />
              <rect x="32" y="60" width="76" height="6" rx="3" fill="#D0D5DD" />
              <line x1="32" y1="78" x2="128" y2="78" stroke="#F2F4F7" strokeWidth="1.5" />
              <rect x="32" y="90" width="90" height="7" rx="3.5" fill="#98A2B3" />
              <rect x="32" y="106" width="70" height="7" rx="3.5" fill="#D0D5DD" />
              <rect x="32" y="122" width="80" height="7" rx="3.5" fill="#E4E7EC" />
              <rect x="32" y="144" width="96" height="22" rx="7" fill="#F9FAFB" />
              <rect x="42" y="152" width="44" height="6" rx="3" fill="#475467" />

              {/* Right Invoice Card */}
              <rect x="176" y="38" width="128" height="156" rx="14" fill="#ECFDF3" stroke="#ABEFC6" strokeWidth="1.5" />
              <rect x="192" y="56" width="52" height="8" rx="4" fill="#0B5D38" />
              <rect x="192" y="72" width="80" height="6" rx="3" fill="#A6F4C5" />
              <line x1="192" y1="90" x2="288" y2="90" stroke="#D1FADF" strokeWidth="1.5" />
              <rect x="192" y="102" width="90" height="7" rx="3.5" fill="#067647" />
              <rect x="192" y="118" width="70" height="7" rx="3.5" fill="#6CE9A6" />
              <rect x="192" y="134" width="80" height="7" rx="3.5" fill="#A6F4C5" />
              <rect x="192" y="156" width="96" height="22" rx="7" fill="#0B5D38" />
              <rect x="204" y="164" width="52" height="6" rx="3" fill="#FFFFFF" />

              {/* Center Convert Arrow Badge */}
              <circle cx="160" cy="110" r="20" fill="#101828" />
              <path
                d="M152 110h16M162 104l6 6-6 6"
                stroke="#6CE9A6"
                strokeWidth="2.4"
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
            title: 'Quote Appearance',
            desc: 'Customize your logo, brand colors, and quotation PDF layout.',
            cta: 'Customize templates',
          },
          {
            to: '/customers',
            icon: UserCheck,
            title: 'Client Directory',
            desc: 'Add client contacts and emails before sending proposals.',
            cta: 'View customers',
          },
          {
            to: '/invoices',
            icon: CreditCard,
            title: 'Formal Invoices',
            desc: 'Converted quotes appear in your Invoices ledger for payment.',
            cta: 'View invoices',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={orgPath(businessUuid, card.to)}
              className="group flex flex-col justify-between rounded-2xl border border-[#EAECF0] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(16,24,40,0.07),0_2px_8px_-2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-[0_14px_32px_-8px_rgba(16,24,40,0.11),0_4px_12px_-2px_rgba(16,24,40,0.06)]"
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
