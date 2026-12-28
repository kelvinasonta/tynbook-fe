import {
  ArrowRight,
  CreditCard,
  FileCheck2,
  Palette,
  Receipt,
  Scale,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { orgPath } from '@shared/utils/workspaceRoute';
import { BTN_PRIMARY, BTN_SECONDARY } from '@shared/components/uiStyles';

interface ReceiptEmptyStateProps {
  businessUuid?: string | null;
}

export function ReceiptEmptyState({ businessUuid }: ReceiptEmptyStateProps) {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#EAECF0] bg-white p-7 shadow-[0_14px_36px_-10px_rgba(16,24,40,0.09),0_4px_14px_-4px_rgba(16,24,40,0.05)] sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#ECFDF3]/80 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-1 text-[11px] font-semibold text-[#0B5D38]">
              <FileCheck2 className="h-3 w-3" />
              <span>Verified Payment Receipts</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
              Issue official receipts automatically
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-[#667085]">
              Every verified bank transfer or Paystack settlement automatically generates a branded receipt with a printable PDF, public share link, and thank-you notification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={orgPath(businessUuid, '/payments')} className={BTN_PRIMARY}>
                <CreditCard className="h-4 w-4" />
                Go to Payments
              </Link>
              <Link to={orgPath(businessUuid, '/invoices')} className={BTN_SECONDARY}>
                <Receipt className="h-4 w-4 text-[#667085]" />
                View Invoices
              </Link>
            </div>
          </div>

          {/* Crisp Official Receipt Illustration */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 320 220"
              className="h-auto w-full max-w-[300px]"
              fill="none"
              aria-hidden="true"
            >
              {/* Soft Shadow Card */}
              <rect x="74" y="28" width="184" height="176" rx="16" fill="#F2F4F7" />

              {/* Main Receipt Paper */}
              <path
                d="M66 26C66 19.3726 71.3726 14 78 14H238C244.627 14 250 19.3726 250 26V190L236 181L222 190L208 181L194 190L180 181L166 190L152 181L138 190L124 181L110 190L96 181L82 190L66 181V26Z"
                fill="#FFFFFF"
                stroke="#D0D5DD"
                strokeWidth="1.5"
              />

              {/* Dark Brand Header */}
              <rect x="82" y="30" width="152" height="32" rx="8" fill="#101828" />
              <rect x="94" y="42" width="56" height="7" rx="3.5" fill="#FFFFFF" />
              <rect x="184" y="40" width="38" height="12" rx="6" fill="#0B5D38" />

              {/* Receipt Rows */}
              <rect x="84" y="76" width="84" height="7" rx="3.5" fill="#475467" />
              <rect x="190" y="76" width="42" height="7" rx="3.5" fill="#101828" />
              <line x1="84" y1="94" x2="232" y2="94" stroke="#F2F4F7" strokeWidth="1.5" />

              <rect x="84" y="106" width="72" height="6" rx="3" fill="#98A2B3" />
              <rect x="186" y="106" width="46" height="6" rx="3" fill="#475467" />
              <rect x="84" y="122" width="90" height="6" rx="3" fill="#D0D5DD" />
              <rect x="194" y="122" width="38" height="6" rx="3" fill="#98A2B3" />

              {/* Paid Total Strip */}
              <rect x="84" y="142" width="148" height="26" rx="8" fill="#ECFDF3" stroke="#ABEFC6" strokeWidth="1.2" />
              <rect x="96" y="152" width="48" height="6" rx="3" fill="#067647" />
              <rect x="176" y="151" width="44" height="8" rx="4" fill="#0B5D38" />

              {/* Floating Verified Stamp */}
              <circle cx="244" cy="146" r="24" fill="#0B5D38" />
              <circle cx="244" cy="146" r="20" stroke="#6CE9A6" strokeWidth="1.5" strokeDasharray="3 3" />
              <path
                d="M235 146.5L241 152.5L254 139.5"
                stroke="#FFFFFF"
                strokeWidth="2.8"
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
            title: 'Receipt Appearance',
            desc: 'Customize your logo, brand colors, and official receipt PDF layout.',
            cta: 'Customize templates',
          },
          {
            to: '/payments',
            icon: CreditCard,
            title: 'Payment Verification',
            desc: 'Verify transfer proofs or accept Paystack payments to issue receipts.',
            cta: 'View payments',
          },
          {
            to: '/debtors',
            icon: Scale,
            title: 'Debtor Ledger',
            desc: 'Track settled invoice balances and customer payment history.',
            cta: 'View ledger',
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
