import { Download } from 'lucide-react';
import { useId, useState } from 'react';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';

interface InvoiceExportModalProps {
  open: boolean;
  onClose: () => void;
  defaultStatus?: string;
  defaultSearch?: string;
  onExported?: (message: string) => void;
}

type ExportFormat = 'xlsx' | 'csv';
type ExportStatus = 'all' | 'overdue' | 'partial' | 'sent' | 'draft' | 'paid' | 'void';
type ExportSort = 'newest' | 'due_asc' | 'balance_desc' | 'invoice_asc';

const STATUS_OPTIONS: Array<{ value: ExportStatus; label: string }> = [
  { value: 'all', label: 'All Invoices' },
  { value: 'overdue', label: 'Overdue Only' },
  { value: 'partial', label: 'Partially Paid Only' },
  { value: 'sent', label: 'Sent / Unpaid Only' },
  { value: 'draft', label: 'Drafts Only' },
  { value: 'paid', label: 'Paid Only' },
  { value: 'void', label: 'Void Only' },
];

export function InvoiceExportModal({
  open,
  onClose,
  defaultStatus = 'all',
  defaultSearch = '',
  onExported,
}: InvoiceExportModalProps) {
  const { pushToast } = useToast();
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [status, setStatus] = useState<ExportStatus>(
    STATUS_OPTIONS.some((o) => o.value === defaultStatus) ? (defaultStatus as ExportStatus) : 'all'
  );
  const [sort, setSort] = useState<ExportSort>('newest');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [applyCurrentSearch, setApplyCurrentSearch] = useState(Boolean(defaultSearch.trim()));
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statusId = useId();
  const sortId = useId();
  const dateFromId = useId();
  const dateToId = useId();

  const handleExport = async () => {
    setError(null);
    setExporting(true);
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      params.set('status', status);
      params.set('sort', sort);
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      if (applyCurrentSearch && defaultSearch.trim()) {
        params.set('search', defaultSearch.trim());
      }

      const date = new Date().toISOString().slice(0, 10);
      const suffix = status !== 'all' ? `-${status}` : '';
      const filename = `${brandSlug()}-invoices${suffix}-${date}.${format}`;

      const result = await downloadAuthorizedExport(`/invoices/export?${params.toString()}`, filename);
      if (result?.queued) {
        pushToast({
          title: 'Export queued',
          message: result.message,
          severity: 'info',
          actionUrl: '/data-ownership',
          actionLabel: 'View Exports',
        });
      } else {
        onExported?.(`Exported invoices (${format.toUpperCase()}) successfully.`);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to export invoices.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      title="Export Invoices"
      subtitle="Exports all invoice columns and matching rows from your workspace."
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Format Selector */}
        <div>
          <span className={LABEL_CLASS}>Where to Export (File Format)</span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFormat('xlsx')}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                format === 'xlsx'
                  ? 'border-[#0B5D38] bg-[#ECFDF3]/70 ring-1 ring-[#0B5D38]'
                  : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3]">
                <ExcelLogoIcon className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#101828]">Excel (.xlsx)</p>
                <p className="text-[11px] text-[#667085]">Microsoft Excel workbook</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                format === 'csv'
                  ? 'border-[#0B5D38] bg-[#ECFDF3]/70 ring-1 ring-[#0B5D38]'
                  : 'border-[#EAECF0] bg-white hover:bg-[#F9FAFB]'
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2F4F7]">
                <CsvLogoIcon className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#101828]">CSV (.csv)</p>
                <p className="text-[11px] text-[#667085]">Comma-separated values</p>
              </div>
            </button>
          </div>
        </div>

        {/* Status & Sort */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={statusId} className={LABEL_CLASS}>
              Invoice Status
            </label>
            <select
              id={statusId}
              value={status}
              onChange={(e) => setStatus(e.target.value as ExportStatus)}
              className={INPUT_CLASS}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={sortId} className={LABEL_CLASS}>
              Sort Order
            </label>
            <select
              id={sortId}
              value={sort}
              onChange={(e) => setSort(e.target.value as ExportSort)}
              className={INPUT_CLASS}
            >
              <option value="newest">Newest Issue Date</option>
              <option value="due_asc">Due Date (Earliest First)</option>
              <option value="balance_desc">Highest Balance Due</option>
              <option value="invoice_asc">Invoice Number (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Optional Issue Date Range */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={dateFromId} className={LABEL_CLASS}>
              Issued From (Optional)
            </label>
            <input
              id={dateFromId}
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={dateToId} className={LABEL_CLASS}>
              Issued To (Optional)
            </label>
            <input
              id={dateToId}
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {defaultSearch.trim() !== '' && (
          <label className={`${SUBTLE_PANEL_CLASS} flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-xs text-[#344054]`}>
            <input
              type="checkbox"
              checked={applyCurrentSearch}
              onChange={(e) => setApplyCurrentSearch(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0B5D38]"
            />
            <span>
              Apply current search filter (<strong className="font-semibold text-[#101828]">{defaultSearch.trim()}</strong>)
            </span>
          </label>
        )}

        <p className="text-[11px] text-[#667085]">
          Includes all invoice columns (invoice #, customer details, TIN, dates, status, dispute &amp; credit status, LPO #, subtotal, discount, VAT, WHT, late fee, net payable, paid, balance due, and days overdue) and all matching rows.
        </p>

        <div className="flex items-center justify-end gap-2 border-t border-[#EAECF0] pt-4">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className={BTN_PRIMARY}
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : `Export ${format === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}`}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
