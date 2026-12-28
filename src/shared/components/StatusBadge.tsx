import type { InvoiceStatus } from '@shared/types';

const INVOICE_STYLES: Record<InvoiceStatus, string> = {
  draft: 'bg-[#F9FAFB] text-[#475467] border-[#EAECF0]',
  sent: 'bg-[#F0F9FF] text-[#026AA2] border-[#B9E6FE]',
  partial: 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]',
  paid: 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]',
  overdue: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
  void: 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]',
};

export function InvoiceStatusBadge({
  status,
  scheduledSendAt,
  wasDigitallySent,
}: {
  status: InvoiceStatus;
  scheduledSendAt?: string | null;
  wasDigitallySent?: boolean;
}) {
  if (status === 'draft' && scheduledSendAt) {
    return (
      <span
        title={`Scheduled for ${new Date(scheduledSendAt).toLocaleString()}`}
        className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700"
      >
        Scheduled
      </span>
    );
  }

  if (status === 'sent' && wasDigitallySent === false) {
    return (
      <span
        title="Issued for manual delivery (not emailed)"
        className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#CDE7D8] bg-[#F4FBF7] px-2 py-0.5 text-[11px] font-medium text-[#0B5D38]"
      >
        Issued
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${INVOICE_STYLES[status] ?? INVOICE_STYLES.draft}`}
    >
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const styles =
    status === 'confirmed'
      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
      : status === 'pending_verification'
        ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]'
        : 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]';

  const label = status === 'pending_verification' ? 'Pending Verification' : status;

  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${styles}`}>
      {label}
    </span>
  );
}

export function ChaserStatusBadge({ status }: { status: string }) {
  const styles =
    status === 'sent'
      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
      : status === 'failed'
        ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
        : status === 'queued'
          ? 'bg-[#F0F9FF] text-[#026AA2] border-[#B9E6FE]'
          : 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';

  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${styles}`}>
      {status}
    </span>
  );
}
