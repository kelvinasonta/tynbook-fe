import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { PageLoader } from '@shared/components/PageLoader';
import { BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { InvoiceActionsAndMilestonesCards } from '../detail/components/InvoiceActionsAndMilestonesCards';
import { InvoiceApprovalAndCreditCards } from '../detail/components/InvoiceApprovalAndCreditCards';
import { InvoiceComplianceAndAttachmentsCards } from '../detail/components/InvoiceComplianceAndAttachmentsCards';
import { InvoiceDetailHeader } from '../detail/components/InvoiceDetailHeader';
import { InvoiceDetailModals } from '../detail/components/InvoiceDetailModals';
import { useInvoiceDetailState } from '../detail/useInvoiceDetailState';
import { orgPath } from '@shared/utils/workspaceRoute';

export function InvoiceDetailPage() {
  const state = useInvoiceDetailState();
  const { business, issuer, invoice, templates, loading, loadError } = state;

  if (loading) {
    return <PageLoader label="Loading invoice preview..." />;
  }

  if (loadError || !invoice) {
    return (
      <div className={`${CARD_CLASS} mx-auto max-w-lg space-y-4 p-6 text-center`}>
        <p className="text-sm font-medium text-rose-700">
          {loadError || 'Unable to load invoice details.'}
        </p>
        <Link to={orgPath(business?.uuid, '/invoices')} className={BTN_SECONDARY}>
          <ArrowLeft className="h-4 w-4" /> Back to Invoices
        </Link>
      </div>
    );
  }

  const sheetMode =
    invoice.document_type === 'proforma'
      ? 'proforma'
      : invoice.document_type === 'quotation'
        ? 'quotation'
        : 'invoice';

  return (
    <div className="space-y-6">
      <InvoiceDetailHeader state={state} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div
          className={`${CARD_CLASS} min-w-0 overflow-x-auto p-4 sm:p-8 print:border-0 print:p-0 print:shadow-none`}
        >
          <DocumentTemplateSheet
            template={
              invoice.template ??
              templates.find((t) => t.type === sheetMode && t.is_default) ??
              templates.find((t) => t.type === 'invoice')
            }
            business={issuer}
            mode={sheetMode}
            invoice={invoice}
          />
        </div>

        <aside className="no-print min-w-0 space-y-5">
          <InvoiceApprovalAndCreditCards state={state} />
          <InvoiceActionsAndMilestonesCards state={state} />
          <InvoiceComplianceAndAttachmentsCards state={state} />
        </aside>
      </div>

      <InvoiceDetailModals state={state} />
    </div>
  );
}
