import { CheckCircle2, Download, ExternalLink, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { PageLoader } from '@shared/components/PageLoader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { formatNaira } from '@shared/utils/format';
import type { Receipt } from '@shared/types';

export function PublicReceiptPage() {
  const brand = useSiteBrand();
  const { token } = useParams<{ token: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiFetch<{ receipt: Receipt }>(`/public/receipts/${token}`)
      .then((res) => {
        if (active) setReceipt(res.receipt);
      })
      .catch(() => {
        if (active) setReceipt(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return <PageLoader label="Loading official receipt..." />;
  }

  if (!receipt) {
    return (
      <div className="py-20 text-center text-sm text-rose-600">
        Receipt not found or share link is no longer active.
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F9FAFB] px-3 py-6 sm:px-4 sm:py-12">
      <div className="mx-auto w-full min-w-0 max-w-3xl space-y-5 sm:space-y-6">
        <div className="no-print flex flex-col gap-3 rounded-2xl border border-[#CDEFD2] bg-[#F4FBF7] p-4 text-xs text-[#067647] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
            <div className="min-w-0">
              <div className="break-words font-bold">
                Verified Payment Receipt · <span className="break-all font-mono">{receipt.receipt_number}</span>
              </div>
              <div className="break-words text-[#0B5D38]">
                Thank you for settling {formatNaira(receipt.amount_paid_kobo)} with{' '}
                {receipt.business?.name}.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/public/receipts/${receipt.public_token}/pdf`}
              className={`${BTN_SECONDARY} flex-1 sm:flex-initial`}
            >
              <Download className="h-4 w-4 text-[#667085]" /> Download PDF
            </a>
            <button type="button" onClick={() => window.print()} className={`${BTN_PRIMARY} flex-1 sm:flex-initial`}>
              <Printer className="h-4 w-4" /> Print
            </button>
          </div>
        </div>

        <div className={`${CARD_CLASS} min-w-0 overflow-x-auto rounded-2xl p-4 sm:p-8 print:overflow-visible print:border-0 print:p-0 print:shadow-none`}>
          <DocumentTemplateSheet
            template={receipt.template}
            business={receipt.business}
            mode="receipt"
            invoice={receipt.invoice}
            payment={receipt.payment}
            receipt={receipt}
          />
        </div>

        {receipt.invoice?.public_token && (
          <div className="no-print flex justify-center">
            <Link
              to={`/i/${receipt.invoice.public_token}`}
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 break-all text-center text-xs font-semibold text-[#0B5D38] hover:underline"
            >
              View Linked Invoice ({receipt.invoice.invoice_number}) <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        )}

        <p className="no-print text-center text-xs text-[#9CA3AF]">Powered by {brand.site_name}</p>
      </div>
    </div>
  );
}
