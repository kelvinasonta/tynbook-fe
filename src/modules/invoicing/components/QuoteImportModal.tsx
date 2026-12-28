import { ArrowLeft, ArrowRight, Check, Loader2, UploadCloud } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { apiFetch, ApiError } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';

interface QuoteImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (message: string) => void;
}

type WizardStep = 1 | 2 | 3;

const TARGET_FIELDS: Array<{ value: string; label: string; required?: boolean }> = [
  { value: 'customer_name', label: 'Customer / Client Name', required: true },
  { value: 'quote_number', label: 'Quote / Proforma Number' },
  { value: 'document_type', label: 'Document Type (quotation, proforma)' },
  { value: 'customer_email', label: 'Customer Email' },
  { value: 'customer_phone', label: 'Customer Phone' },
  { value: 'issue_date', label: 'Issue Date' },
  { value: 'due_date', label: 'Valid Until / Due Date' },
  { value: 'approval_status', label: 'Stage (pending, sent, approved, rejected)' },
  { value: 'description', label: 'Item / Service Description' },
  { value: 'quantity', label: 'Quantity' },
  { value: 'unit_price_ngn', label: 'Unit Price / Amount' },
  { value: 'vat_rate', label: 'VAT Rate (%)' },
  { value: 'lpo_number', label: 'LPO / Reference Number' },
  { value: 'notes', label: 'Notes' },
];

function guessQuoteField(header: string): string {
  const norm = header.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const aliases: Record<string, string> = {
    quote_number: 'quote_number',
    quote_no: 'quote_number',
    quotation_number: 'quote_number',
    proforma_number: 'quote_number',
    invoice_number: 'quote_number',
    document_type: 'document_type',
    type: 'document_type',
    customer_name: 'customer_name',
    customer: 'customer_name',
    client_name: 'customer_name',
    client: 'customer_name',
    customer_email: 'customer_email',
    email: 'customer_email',
    customer_phone: 'customer_phone',
    phone: 'customer_phone',
    issue_date: 'issue_date',
    quote_date: 'issue_date',
    date: 'issue_date',
    due_date: 'due_date',
    valid_until: 'due_date',
    expiry_date: 'due_date',
    approval_status: 'approval_status',
    status: 'approval_status',
    stage: 'approval_status',
    description: 'description',
    item: 'description',
    quantity: 'quantity',
    qty: 'quantity',
    unit_price_ngn: 'unit_price_ngn',
    unit_price: 'unit_price_ngn',
    amount: 'unit_price_ngn',
    amount_ngn: 'unit_price_ngn',
    total: 'unit_price_ngn',
    vat_rate: 'vat_rate',
    lpo_number: 'lpo_number',
    notes: 'notes',
  };
  return aliases[norm] ?? '';
}

export function QuoteImportModal({ open, onClose, onImported }: QuoteImportModalProps) {
  const brand = useSiteBrand();
  const [step, setStep] = useState<WizardStep>(1);
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [sheets, setSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [targetToHeader, setTargetToHeader] = useState<Record<string, string>>({});
  const [inspecting, setInspecting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInputId = useId();

  const resetAll = () => {
    setStep(1);
    setFile(null);
    setHeaders([]);
    setPreviewRows([]);
    setTotalRows(0);
    setSheets([]);
    setSelectedSheet('');
    setTargetToHeader({});
    setInspecting(false);
    setImporting(false);
    setError(null);
  };

  const handleClose = () => {
    if (importing) return;
    resetAll();
    onClose();
  };

  const inspectFile = async (targetFile: File, sheetName?: string) => {
    setError(null);
    setInspecting(true);
    try {
      const formData = new FormData();
      formData.append('file', targetFile);
      if (sheetName) formData.append('sheet', sheetName);

      const res = await apiFetch<{
        headers: string[];
        preview_rows: string[][];
        total_rows: number;
        sheets?: string[];
        active_sheet?: string | null;
      }>('/quotes/import/inspect', {
        method: 'POST',
        body: formData,
      });

      if (!res.headers || res.headers.length === 0 || res.total_rows === 0) {
        setError('No header columns or data rows were found in this file.');
        return;
      }

      const initialMap: Record<string, string> = {};
      for (const h of res.headers) {
        const guessed = guessQuoteField(h);
        if (guessed && !initialMap[guessed]) {
          initialMap[guessed] = h;
        }
      }

      setHeaders(res.headers);
      setPreviewRows(res.preview_rows ?? []);
      setTotalRows(res.total_rows);
      setSheets(res.sheets ?? []);
      setSelectedSheet(res.active_sheet ?? sheetName ?? '');
      setTargetToHeader(initialMap);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to read uploaded file.');
    } finally {
      setInspecting(false);
    }
  };

  const handleImportSubmit = async () => {
    if (!file) return;
    setError(null);
    setImporting(true);
    try {
      const fieldMap: Record<string, string> = {};
      for (const [target, source] of Object.entries(targetToHeader)) {
        if (source) fieldMap[source] = target;
      }

      const formData = new FormData();
      formData.append('file', file);
      if (selectedSheet) formData.append('sheet', selectedSheet);
      formData.append('field_map', JSON.stringify(fieldMap));

      const res = await apiFetch<{
        imported_count: number;
        skipped_count: number;
        errors: string[];
      }>('/quotes/import', {
        method: 'POST',
        body: formData,
      });

      if (res.errors?.length && res.imported_count === 0) {
        setError(res.errors[0]);
        return;
      }

      const skippedPart = res.skipped_count > 0 ? ` (${res.skipped_count} duplicate skipped)` : '';
      onImported(`Imported ${res.imported_count} quotation(s)${skippedPart}.`);
      resetAll();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to import quotations.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      maxWidthClass="max-w-2xl lg:max-w-5xl"
      title="Import Quotations"
      subtitle={`Upload an Excel (.xlsx) or CSV (.csv) spreadsheet to bring existing quotations or proformas into ${brand.site_name}.`}
    >
      <div className="space-y-4">
        {/* Stepper */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          {(['1. Upload', '2. Map Fields', '3. Confirm'] as const).map((label, idx) => {
            const num = (idx + 1) as WizardStep;
            const active = step === num;
            const done = step > num;
            return (
              <div
                key={label}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${
                  active
                    ? 'bg-[#ECFDF3] text-[#0B5D38]'
                    : done
                      ? 'bg-[#F2F4F7] text-[#344054]'
                      : 'text-[#98A2B3]'
                }`}
              >
                {done && <Check className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <label
              htmlFor={fileInputId}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D0D5DD] bg-[#F9FAFB] px-6 py-8 text-center transition hover:border-[#0B5D38]/60 hover:bg-[#ECFDF3]/30"
            >
              <div className="flex items-center gap-3">
                <ExcelLogoIcon className="h-9 w-9" />
                <CsvLogoIcon className="h-9 w-9" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#101828]">
                {file ? file.name : 'Choose an Excel (.xlsx) or CSV (.csv) file'}
              </p>
              <p className="mt-1 text-xs text-[#667085]">
                Supports .xlsx, .csv, and .tsv spreadsheets up to 5 MB
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#344054]">
                <UploadCloud className="h-3.5 w-3.5" />
                {file ? 'Change File' : 'Select File'}
              </span>
              <input
                id={fileInputId}
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.xlsx"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  setError(null);
                }}
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            {sheets.length > 1 && (
              <div className="grid items-center gap-2 sm:grid-cols-[160px_1fr]">
                <span className="text-xs font-semibold text-[#344054]">Sheet / Table</span>
                <select
                  value={selectedSheet}
                  onChange={(e) => {
                    if (file) void inspectFile(file, e.target.value);
                  }}
                  className={INPUT_CLASS}
                >
                  {sheets.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={`${SUBTLE_PANEL_CLASS} px-3.5 py-2.5 text-xs text-[#475467]`}>
              Detected <strong className="font-semibold text-[#101828]">{headers.length}</strong> column(s) across{' '}
              <strong className="font-semibold text-[#101828]">{totalRows}</strong> row(s).
            </div>

            <div className="max-h-72 overflow-x-auto overflow-y-auto rounded-xl border border-[#EAECF0]">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="px-3.5 py-2.5">{brand.site_name} Field</th>
                    <th className="px-3.5 py-2.5">File Column</th>
                    <th className="px-3.5 py-2.5">Sample</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] bg-white">
                  {TARGET_FIELDS.map((tf) => {
                    const selected = targetToHeader[tf.value] ?? '';
                    const idx = selected ? headers.indexOf(selected) : -1;
                    const sample = idx >= 0 ? previewRows[0]?.[idx] || '—' : '—';
                    return (
                      <tr key={tf.value}>
                        <td className="px-3.5 py-2 font-medium text-[#101828]">
                          {tf.label}
                          {tf.required && <span className="ml-1 text-rose-600">*</span>}
                        </td>
                        <td className="px-3.5 py-2">
                          <select
                            value={selected}
                            onChange={(e) =>
                              setTargetToHeader((prev) => ({ ...prev, [tf.value]: e.target.value }))
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="">— Skip —</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="max-w-[140px] truncate px-3.5 py-2 text-[#667085]">{sample}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className={`${SUBTLE_PANEL_CLASS} space-y-1 p-4 text-xs text-[#475467]`}>
              <p className="font-semibold text-[#101828]">
                Ready to import {totalRows.toLocaleString()} quotation row(s)
              </p>
              <p>
                Duplicate quote numbers will be skipped automatically, and missing customers will be created in your directory.
              </p>
            </div>

            {importing && (
              <div className="flex items-center gap-3 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3]/70 px-4 py-3 text-xs text-[#067647]">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0B5D38]" />
                <span>Importing quotations... Please keep this dialog open.</span>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#EAECF0] pt-4">
          <div>
            {step > 1 && (
              <button
                type="button"
                disabled={importing}
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
                className={BTN_SECONDARY}
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" disabled={importing} onClick={handleClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            {step === 1 && (
              <button
                type="button"
                disabled={!file || inspecting}
                onClick={() => file && void inspectFile(file)}
                className={BTN_PRIMARY}
              >
                {inspecting ? 'Reading...' : 'Next'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={() => {
                  if (!targetToHeader.customer_name) {
                    setError('Please select a column for Customer / Client Name.');
                    return;
                  }
                  setError(null);
                  setStep(3);
                }}
                className={BTN_PRIMARY}
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleImportSubmit()}
                className={BTN_PRIMARY}
              >
                {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {importing ? 'Importing...' : 'Import Quotations'}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
