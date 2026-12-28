import {
  ArrowLeft,
  ArrowRightCircle,
  CalendarClock,
  Download,
  ExternalLink,
  Eye,
  Mail,
  PlusCircle,
  Printer,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { InvoiceStatusBadge } from '@shared/components/StatusBadge';
import { BTN_PRIMARY, BTN_SECONDARY } from '@shared/components/uiStyles';
import { formatDate, getCustomerDisplayName } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { InvoiceDetailState } from '../useInvoiceDetailState';

export function InvoiceDetailHeader({ state }: { state: InvoiceDetailState }) {
  const {
    business,
    issuer,
    invoice,
    isFormalInvoice,
    convertingQuote,
    setEmailTo,
    setEmailSubject,
    setShowEmailModal,
    handleDownloadPdf,
    setShowPayModal,
    handleConvertQuote,
  } = state;

  if (!invoice) return null;

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to={orgPath(business?.uuid, isFormalInvoice ? '/invoices' : '/quotes')}
          aria-label="Back"
          className="shrink-0 rounded-lg border border-[#EAECF0] bg-white p-2 text-[#101828] transition hover:bg-[#F9FAFB]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-xl font-bold text-[#101828] sm:text-2xl">
              {invoice.invoice_number}
            </h1>
            <InvoiceStatusBadge
              status={invoice.status}
              scheduledSendAt={invoice.scheduled_send_at}
              wasDigitallySent={invoice.was_digitally_sent}
            />
            {(invoice.view_count ?? 0) > 0 && (
              <span
                title={
                  invoice.last_viewed_at
                    ? `Last viewed ${new Date(invoice.last_viewed_at).toLocaleString()}`
                    : undefined
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-semibold text-[#0B5D38]"
              >
                <Eye className="h-3.5 w-3.5" />
                Viewed {invoice.view_count}×
              </span>
            )}
            {invoice.status === 'draft' && invoice.scheduled_send_at && (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                <CalendarClock className="h-3.5 w-3.5" />
                Scheduled ·{' '}
                {new Date(invoice.scheduled_send_at).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            {invoice.lpo_number && (
              <span className="rounded-full border border-[#EAECF0] bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4B5563]">
                LPO: {invoice.lpo_number}
              </span>
            )}
            {invoice.source_quote && (
              <Link
                to={orgPath(business?.uuid, '/quotes')}
                className="rounded-full border border-[#CDEFD2] bg-[#F4FBF7] px-2.5 py-0.5 text-xs font-semibold text-[#067647] hover:underline"
              >
                From {invoice.source_quote.invoice_number}
              </Link>
            )}
            {invoice.converted_invoice && (
              <Link
                to={orgPath(
                  business?.uuid,
                  `/invoices/${invoice.converted_invoice.uuid ?? invoice.converted_invoice.id}`
                )}
                className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800 hover:underline"
              >
                Converted → {invoice.converted_invoice.invoice_number}
              </Link>
            )}
            {invoice.is_disputed && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                Disputed · Chasers Paused
              </span>
            )}
          </div>
          <p className="text-xs text-[#667085]">
            {getCustomerDisplayName(invoice.customer)} · Issued {formatDate(invoice.issue_date)} ·{' '}
            {isFormalInvoice ? 'Due' : 'Valid Until'} {formatDate(invoice.due_date)}
            {invoice.internal_approval_ref ? ` · Approval Ref: ${invoice.internal_approval_ref}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setEmailTo(invoice.customer?.email ?? '');
            setEmailSubject(`${invoice.invoice_number} from ${issuer?.name ?? ''}`);
            setShowEmailModal(true);
          }}
          className={BTN_SECONDARY}
        >
          <Mail className="h-4 w-4 text-[#0B5D38]" /> Email PDF
        </button>
        <button type="button" onClick={() => void handleDownloadPdf()} className={BTN_SECONDARY}>
          <Download className="h-4 w-4 text-[#667085]" /> Download PDF
        </button>
        <button type="button" onClick={() => window.print()} className={BTN_SECONDARY}>
          <Printer className="h-4 w-4 text-[#667085]" /> Print
        </button>
        <Link
          to={`/i/${invoice.public_token}`}
          target="_blank"
          rel="noopener noreferrer"
          className={BTN_SECONDARY}
        >
          <ExternalLink className="h-4 w-4 text-[#667085]" /> Client Portal
        </Link>
        {isFormalInvoice && invoice.balance_kobo > 0 && invoice.status !== 'void' && (
          <button type="button" onClick={() => setShowPayModal(true)} className={BTN_PRIMARY}>
            <PlusCircle className="h-4 w-4" /> Record Payment
          </button>
        )}
        {!isFormalInvoice &&
          invoice.approval_status !== 'converted' &&
          invoice.approval_status !== 'rejected' && (
            <button
              type="button"
              disabled={convertingQuote}
              onClick={() => void handleConvertQuote()}
              className={BTN_PRIMARY}
            >
              <ArrowRightCircle className="h-4 w-4" />
              {convertingQuote ? 'Converting...' : 'Convert to Invoice'}
            </button>
          )}
      </div>
    </div>
  );
}
