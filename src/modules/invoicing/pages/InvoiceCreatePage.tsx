import { ArrowLeft, MessageSquareText, SlidersHorizontal } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { DocumentHeader } from '@shared/components/DocumentHeader';
import { CARD_CLASS } from '@shared/components/uiStyles';
import { InvoiceClientSidebarCard } from '../create/components/InvoiceClientSidebarCard';
import { InvoiceCreateModals } from '../create/components/InvoiceCreateModals';
import { InvoiceExtrasCard } from '../create/components/InvoiceExtrasCard';
import { InvoiceLineItemsCard } from '../create/components/InvoiceLineItemsCard';
import { InvoiceSettingsSidebarCard } from '../create/components/InvoiceSettingsSidebarCard';
import { AI_INVOICE_DRAFT_ENABLED } from '../create/types';
import { useInvoiceCreateState } from '../create/useInvoiceCreateState';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { DocumentType } from '@shared/types';

export function InvoiceCreatePage({ forcedMode }: { forcedMode?: DocumentType } = {}) {
  const customerSelectId = useId();
  const state = useInvoiceCreateState(forcedMode);
  const {
    business,
    documentType,
    isQuoteOrProforma,
    draftCode,
    docLabel,
    setShowAiModal,
    setShowCustomizeModal,
  } = state;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={orgPath(business?.uuid, isQuoteOrProforma ? '/quotes' : '/invoices')}
            aria-label="Back"
            className="shrink-0 rounded-lg border border-[#EAECF0] bg-white p-2 text-[#101828] transition hover:bg-[#F9FAFB]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-[#101828] sm:text-2xl">
              {documentType === 'quotation'
                ? 'New Quotation'
                : documentType === 'proforma'
                  ? 'New Proforma Invoice'
                  : 'New Invoice'}
              : <span className="font-mono">{draftCode}</span>
            </h1>
            <p className="text-xs text-[#667085]">
              {documentType === 'quotation'
                ? 'Prepare a price estimate or proposal. Does not post to receivables or tax ledgers.'
                : documentType === 'proforma'
                  ? 'Issue a pre-invoice for PO or advance transfer approval. Converts to a tax invoice when confirmed.'
                  : 'Issue a formal VAT/WHT tax invoice that posts to Receivables & Tax Reports.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {AI_INVOICE_DRAFT_ENABLED && (
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CDEFD2] bg-[#F4FBF7] px-3 py-2 text-xs font-semibold text-[#062C1C] shadow-xs transition hover:border-[#0B5D38] hover:bg-[#E8F5EE]"
            >
              <MessageSquareText className="h-3.5 w-3.5 text-[#0B5D38]" />
              Draft with AI
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCustomizeModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAECF0] bg-white px-3 py-2 text-xs font-semibold text-[#101828] shadow-xs transition hover:bg-[#F9FAFB]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0B5D38]" />
            Customize
          </button>
        </div>
      </div>

      {documentType === 'proforma' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
          <span>
            <strong>Proforma — Not a Tax Invoice.</strong> Use this for customer PO or advance payment approval. It will not affect your Debtor Ledger or VAT/WHT reports until converted.
          </span>
          {business?.bank_name && business?.account_number && (
            <span className="font-mono text-[11px] font-medium text-amber-950">
              Payout: {business.bank_name} · {business.account_number}
            </span>
          )}
        </div>
      )}

      {documentType === 'quotation' && (
        <div className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-2.5 text-xs text-[#475467]">
          <strong>Quotation / Proposal:</strong> Lightweight estimate with validity date. Credit limits and WHT deductions are deferred until converted to an invoice.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className={`${CARD_CLASS} min-w-0 space-y-6 p-4 sm:p-7`}>
          <DocumentHeader
            business={business}
            documentLabel={docLabel}
            documentNumber={draftCode}
          />
          <InvoiceLineItemsCard state={state} customerSelectId={customerSelectId} />
          <InvoiceExtrasCard state={state} />
        </div>

        <aside className="min-w-0 space-y-5">
          <InvoiceClientSidebarCard state={state} customerSelectId={customerSelectId} />
          <InvoiceSettingsSidebarCard state={state} />
        </aside>
      </div>

      <InvoiceCreateModals state={state} />
    </div>
  );
}
