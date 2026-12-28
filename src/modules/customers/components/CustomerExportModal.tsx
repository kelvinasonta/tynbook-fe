import { Download } from 'lucide-react';
import { useId, useState } from 'react';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';

interface CustomerExportModalProps {
  open: boolean;
  onClose: () => void;
  onExported?: (message: string) => void;
}

type ExportFormat = 'xlsx' | 'csv';
type ExportSegment = 'all' | 'active' | 'owing' | 'business' | 'individual' | 'portal';
type ExportSort = 'newest' | 'name_asc' | 'balance_desc';

const SEGMENT_OPTIONS: Array<{ value: ExportSegment; label: string; hint: string }> = [
  { value: 'all', label: 'All Contacts', hint: 'Every non-deleted contact in your directory' },
  { value: 'active', label: 'Active Contacts Only', hint: 'Contacts with at least one invoice or payment' },
  { value: 'owing', label: 'Contacts Who Owe You', hint: 'Only debtors with an unpaid invoice balance' },
  { value: 'business', label: 'Business Clients Only', hint: 'Corporate & B2B customer accounts' },
  { value: 'individual', label: 'Individual Clients Only', hint: 'Personal / B2C customer accounts' },
  { value: 'portal', label: 'Portal-Enabled Contacts', hint: 'Customers with self-service portal access' },
];

const COLUMN_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'name', label: 'Full Name' },
  { key: 'company_name', label: 'Company / Factory Name' },
  { key: 'phone', label: 'Mobile / WhatsApp' },
  { key: 'work_phone', label: 'Work Phone' },
  { key: 'email', label: 'Email' },
  { key: 'address', label: 'Delivery / Company Address' },
  { key: 'tin', label: 'TIN' },
  { key: 'customer_type', label: 'Customer Type' },
  { key: 'currency', label: 'Currency' },
  { key: 'outstanding_balance', label: 'Outstanding Balance' },
  { key: 'credit_limit', label: 'Credit Limit' },
  { key: 'payment_terms_days', label: 'Payment Terms (Days)' },
  { key: 'created_at', label: 'Created Date' },
];

export function CustomerExportModal({ open, onClose, onExported }: CustomerExportModalProps) {
  const { pushToast } = useToast();
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [segment, setSegment] = useState<ExportSegment>('all');
  const [limitPreset, setLimitPreset] = useState<string>('all');
  const [customLimit, setCustomLimit] = useState<string>('25');
  const [sort, setSort] = useState<ExportSort>('newest');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'name',
    'company_name',
    'phone',
    'email',
    'address',
    'outstanding_balance',
  ]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const segmentId = useId();
  const limitId = useId();
  const sortId = useId();

  const toggleColumn = (key: string) => {
    setSelectedColumns((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  const handleExport = async () => {
    setError(null);
    setExporting(true);
    try {
      const params = new URLSearchParams();
      params.set('format', format);
      params.set('segment', segment);
      params.set('sort', sort);

      const resolvedLimit =
        limitPreset === 'custom'
          ? Math.max(1, Number(customLimit) || 0)
          : limitPreset === 'all'
            ? 0
            : Number(limitPreset);
      if (resolvedLimit > 0) {
        params.set('limit', String(resolvedLimit));
      }

      for (const col of selectedColumns) {
        params.append('columns[]', col);
      }

      const ext = format === 'xlsx' ? 'xlsx' : 'csv';
      const filename = `${brandSlug()}-customers-${segment}-${new Date().toISOString().slice(0, 10)}.${ext}`;
      const result = await downloadAuthorizedExport(`/customers/export?${params.toString()}`, filename);
      if (result?.queued) {
        pushToast({
          title: 'Export queued',
          message: result.message,
          severity: 'info',
          actionUrl: '/data-ownership',
          actionLabel: 'View Exports',
        });
      } else {
        onExported?.(`Exported contacts (${ext.toUpperCase()}).`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export contacts.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      title="Export Contacts"
      subtitle="Choose your file format, contact list, limit, and columns to export."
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

        {/* Contact List / Segment */}
        <div>
          <label htmlFor={segmentId} className={LABEL_CLASS}>
            Which Contacts / List
          </label>
          <select
            id={segmentId}
            value={segment}
            onChange={(e) => setSegment(e.target.value as ExportSegment)}
            className={INPUT_CLASS}
          >
            {SEGMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} — {opt.hint}
              </option>
            ))}
          </select>
        </div>

        {/* Limit & Sort */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={limitId} className={LABEL_CLASS}>
              How Many Contacts
            </label>
            <select
              id={limitId}
              value={limitPreset}
              onChange={(e) => setLimitPreset(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="all">All matching contacts</option>
              <option value="10">First 10 contacts</option>
              <option value="25">First 25 contacts</option>
              <option value="50">First 50 contacts</option>
              <option value="100">First 100 contacts</option>
              <option value="500">First 500 contacts</option>
              <option value="custom">Custom amount...</option>
            </select>
            {limitPreset === 'custom' && (
              <input
                type="number"
                min={1}
                max={5000}
                value={customLimit}
                onChange={(e) => setCustomLimit(e.target.value)}
                placeholder="Enter number of contacts"
                className={`${INPUT_CLASS} mt-2`}
              />
            )}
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
              <option value="newest">Newest first</option>
              <option value="name_asc">Name (A → Z)</option>
              <option value="balance_desc">Highest balance owed</option>
            </select>
          </div>
        </div>

        {/* Columns to Include */}
        <div className={`${SUBTLE_PANEL_CLASS} space-y-2.5 p-3.5`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#344054]">
              Columns to Include ({selectedColumns.length}/{COLUMN_OPTIONS.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedColumns(
                  selectedColumns.length === COLUMN_OPTIONS.length
                    ? ['name', 'company_name', 'phone', 'email', 'address', 'outstanding_balance']
                    : COLUMN_OPTIONS.map((c) => c.key)
                )
              }
              className="text-xs font-semibold text-[#0B5D38] hover:underline"
            >
              {selectedColumns.length === COLUMN_OPTIONS.length ? 'Reset to essential' : 'Select all'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {COLUMN_OPTIONS.map((col) => {
              const checked = selectedColumns.includes(col.key);
              return (
                <label
                  key={col.key}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#344054]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleColumn(col.key)}
                    className="h-3.5 w-3.5 accent-[#0B5D38]"
                  />
                  <span className="truncate">{col.label}</span>
                </label>
              );
            })}
          </div>
        </div>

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
