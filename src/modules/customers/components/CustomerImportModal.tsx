import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { apiFetch, ApiError } from '@shared/api/api';
import { brandSlug, useSiteBrand } from '@shared/utils/brand';

interface CustomerImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (summaryMessage: string) => void;
}

type WizardStep = 1 | 2 | 3;
type DuplicateMode = 'skip' | 'overwrite' | 'create_new';
type EncodingOption = 'auto' | 'UTF-8' | 'Windows-1252' | 'ISO-8859-1' | 'UTF-16LE';

const TARGET_FIELDS: Array<{ value: string; label: string; required?: boolean }> = [
  { value: 'name', label: 'Full Name / Contact Name', required: true },
  { value: 'first_name', label: 'First Name (Optional if Full Name set)' },
  { value: 'last_name', label: 'Last Name (Optional)' },
  { value: 'phone', label: 'Mobile / WhatsApp Number', required: true },
  { value: 'company_name', label: 'Company / Factory Name' },
  { value: 'address', label: 'Delivery / Company Address' },
  { value: 'email', label: 'Email Address' },
  { value: 'work_phone', label: 'Work Phone' },
  { value: 'tin', label: 'TIN' },
  { value: 'customer_type', label: 'Customer Type (business / individual)' },
  { value: 'currency', label: 'Currency (NGN, USD, etc.)' },
  { value: 'department', label: 'Department' },
  { value: 'designation', label: 'Designation / Job Title' },
  { value: 'website', label: 'Website URL' },
  { value: 'credit_limit_ngn', label: 'Credit Limit (NGN)' },
  { value: 'payment_terms_days', label: 'Payment Terms (Days)' },
];

const DUPLICATE_OPTIONS: Array<{
  value: DuplicateMode;
  title: string;
  description: string;
}> = [
  {
    value: 'skip',
    title: 'Skip Duplicates',
    description: 'Retains existing customers in your workspace and skips matching duplicates from the file.',
  },
  {
    value: 'overwrite',
    title: 'Overwrite Customers',
    description: 'Updates existing matching customers in your workspace with values from the import file.',
  },
  {
    value: 'create_new',
    title: 'Add Duplicates as New Customers',
    description: 'Imports all rows from the file and creates new customer records.',
  },
];

function guessTargetField(header: string): string {
  const norm = header.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, string> = {
    name: 'name',
    full_name: 'name',
    fullname: 'name',
    contact_name: 'name',
    display_name: 'name',
    first_name: 'first_name',
    given_name: 'first_name',
    last_name: 'last_name',
    family_name: 'last_name',
    company_name: 'company_name',
    company: 'company_name',
    factory_name: 'company_name',
    factory: 'company_name',
    organization_name: 'company_name',
    organization_1___name: 'company_name',
    phone: 'phone',
    phone_number: 'phone',
    mobile: 'phone',
    mobile_phone: 'phone',
    mobile_number: 'phone',
    whatsapp_phone_number: 'phone',
    whatsapp_number: 'phone',
    whatsapp_phone: 'phone',
    whatsapp: 'phone',
    primary_phone: 'phone',
    phone_1___value: 'phone',
    work_phone: 'work_phone',
    business_phone: 'work_phone',
    phone_2___value: 'work_phone',
    email: 'email',
    email_address: 'email',
    e_mail_address: 'email',
    e_mail_1___value: 'email',
    customer_type: 'customer_type',
    type: 'customer_type',
    currency: 'currency',
    tin: 'tin',
    department: 'department',
    designation: 'designation',
    job_title: 'designation',
    title: 'designation',
    website: 'website',
    website_url: 'website',
    web_page: 'website',
    address: 'address',
    delivery_address: 'address',
    company_address: 'address',
    shipping_address: 'address',
    business_street: 'address',
    street: 'address',
    credit_limit_ngn: 'credit_limit_ngn',
    credit_limit: 'credit_limit_ngn',
    payment_terms_days: 'payment_terms_days',
    payment_terms: 'payment_terms_days',
  };
  return aliases[norm] ?? 'ignore';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CustomerImportModal({
  open,
  onClose,
  onImported,
}: CustomerImportModalProps) {
  const brand = useSiteBrand();
  const [step, setStep] = useState<WizardStep>(1);
  const [file, setFile] = useState<File | null>(null);
  const [encoding, setEncoding] = useState<EncodingOption>('auto');
  const [duplicateMode, setDuplicateMode] = useState<DuplicateMode>('skip');
  const [dragActive, setDragActive] = useState(false);

  const [headers, setHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [sheets, setSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  // Maps backend field key (e.g. 'name', 'phone') -> uploaded file column header
  const [targetToHeader, setTargetToHeader] = useState<Record<string, string>>({});
  const [saveUnmappedAsCustom, setSaveUnmappedAsCustom] = useState(false);

  const [inspecting, setInspecting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    imported_count: number;
    updated_count: number;
    skipped_count: number;
    errors: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInputId = useId();
  const encodingId = useId();

  const resetState = () => {
    setStep(1);
    setFile(null);
    setEncoding('auto');
    setDuplicateMode('skip');
    setDragActive(false);
    setHeaders([]);
    setPreviewRows([]);
    setTotalRows(0);
    setSheets([]);
    setSelectedSheet('');
    setTargetToHeader({});
    setSaveUnmappedAsCustom(false);
    setError(null);
    setResult(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileSelect = (selected: File | null) => {
    setError(null);
    setResult(null);
    setHeaders([]);
    setPreviewRows([]);
    setTotalRows(0);
    setTargetToHeader({});
    setSaveUnmappedAsCustom(false);

    if (!selected) {
      setFile(null);
      return;
    }

    const ext = selected.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['csv', 'tsv', 'txt', 'xlsx'].includes(ext)) {
      setError('Unsupported file format. Please upload a .xlsx, .csv, or .tsv file.');
      setFile(null);
      return;
    }

    setFile(selected);
  };

  const downloadSampleCsv = () => {
    const sample = [
      'name,company_name,phone,email,tin,address,credit_limit_ngn,payment_terms_days',
      'Ada Obi,Obi Ventures Ltd,08012345678,ada@obiventures.ng,10293847-0001,"14 Broad Street, Lagos",500000,14',
      'Chinedu Okafor,Okafor Logistics,08098765432,chinedu@okafor.ng,,"Plot 8 Wuse II, Abuja",1000000,30',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${brandSlug(brand.site_name)}-customers-sample.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const inspectFileSheet = async (targetFile: File, sheetName?: string) => {
    setError(null);
    setInspecting(true);
    try {
      const formData = new FormData();
      formData.append('file', targetFile);
      formData.append('encoding', encoding);
      if (sheetName) {
        formData.append('sheet', sheetName);
      }

      const res = await apiFetch<{
        headers: string[];
        preview_rows: string[][];
        total_rows: number;
        sheets?: string[];
        active_sheet?: string | null;
      }>('/customers/import/inspect', {
        method: 'POST',
        body: formData,
      });

      if (!res.headers || res.headers.length === 0 || res.total_rows === 0) {
        setError('No header columns or data rows were found in the selected table/file.');
        return;
      }

      const initialTargetMap: Record<string, string> = {};
      for (const h of res.headers) {
        const guessed = guessTargetField(h);
        if (guessed !== 'ignore' && !initialTargetMap[guessed]) {
          initialTargetMap[guessed] = h;
        }
      }

      setHeaders(res.headers);
      setPreviewRows(res.preview_rows ?? []);
      setTotalRows(res.total_rows);
      setSheets(res.sheets ?? []);
      setSelectedSheet(res.active_sheet ?? sheetName ?? '');
      setTargetToHeader(initialTargetMap);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to inspect uploaded file.');
    } finally {
      setInspecting(false);
    }
  };

  const handleInspectNext = async () => {
    if (!file) {
      setError('Please select or drop a file to continue.');
      return;
    }
    await inspectFileSheet(file);
  };

  const buildFieldMapForBackend = (): Record<string, string> => {
    const map: Record<string, string> = {};
    for (const [targetField, sourceHeader] of Object.entries(targetToHeader)) {
      if (sourceHeader) {
        map[sourceHeader] = targetField;
      }
    }
    if (saveUnmappedAsCustom) {
      for (const h of headers) {
        if (!map[h]) {
          map[h] = 'custom_field';
        }
      }
    }
    return map;
  };

  const handleProceedToPreview = () => {
    const hasName = Boolean(targetToHeader.name || targetToHeader.first_name);
    const hasPhone = Boolean(targetToHeader.phone);
    if (!hasName || !hasPhone) {
      setError('Please select a file column for Full Name (or First Name) and Mobile / WhatsApp Number before continuing.');
      return;
    }
    setError(null);
    setStep(3);
  };

  const handleImportSubmit = async () => {
    if (!file) return;

    setError(null);
    setResult(null);
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('encoding', encoding);
      if (selectedSheet) {
        formData.append('sheet', selectedSheet);
      }
      formData.append('duplicate_mode', duplicateMode);
      formData.append('field_map', JSON.stringify(buildFieldMapForBackend()));

      const res = await apiFetch<{
        message: string;
        imported_count: number;
        updated_count: number;
        skipped_count: number;
        errors: string[];
      }>('/customers/import', {
        method: 'POST',
        body: formData,
      });

      const summary = {
        imported_count: res.imported_count ?? 0,
        updated_count: res.updated_count ?? 0,
        skipped_count: res.skipped_count ?? 0,
        errors: res.errors ?? [],
      };
      setResult(summary);

      const parts: string[] = [];
      if (summary.imported_count > 0) parts.push(`${summary.imported_count} imported`);
      if (summary.updated_count > 0) parts.push(`${summary.updated_count} updated`);
      if (summary.skipped_count > 0) parts.push(`${summary.skipped_count} skipped`);

      if (summary.imported_count > 0 || summary.updated_count > 0) {
        onImported(`Customers import complete: ${parts.join(', ')}.`);
      }

      if (summary.errors.length === 0) {
        resetState();
        onClose();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to import customers.');
    } finally {
      setImporting(false);
    }
  };

  const fileExt = file?.name.split('.').pop()?.toUpperCase() ?? '';
  const activeFieldMap = buildFieldMapForBackend();
  const activeMappedColumns = headers
    .map((h, idx) => ({ header: h, idx, target: activeFieldMap[h] ?? 'ignore' }))
    .filter((c) => c.target !== 'ignore');

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      maxWidthClass="max-w-2xl lg:max-w-5xl"
      title="Customers - Select File"
      subtitle="Import customers from Excel (.xlsx), CSV, or TSV in three quick steps."
    >
      <div className="space-y-6">
        {/* 3-Step Stepper */}
        <div className="flex items-center justify-center gap-3 border-b border-[#EAECF0] pb-4 text-xs">
          {(
            [
              { num: 1, label: 'Configure' },
              { num: 2, label: 'Map Fields' },
              { num: 3, label: 'Preview' },
            ] as const
          ).map((s, idx) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <div key={s.num} className="flex items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                      isDone
                        ? 'bg-[#F4FBF7] text-[#0B5D38]'
                        : isActive
                          ? 'bg-[#0B5D38] text-white'
                          : 'bg-[#EAECF0] text-[#667085]'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <span className={isActive || isDone ? 'font-semibold text-[#101828]' : 'text-[#9CA3AF]'}>
                    {s.label}
                  </span>
                </div>
                {idx < 2 && <div className="h-px w-8 bg-[#EAECF0] sm:w-12" />}
              </div>
            );
          })}
        </div>

        {/* STEP 1: CONFIGURE */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <input
                ref={fileInputRef}
                id={fileInputId}
                type="file"
                accept=".csv,.xlsx,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
                className="sr-only"
              />

              {!file ? (
                <label
                  htmlFor={fileInputId}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    handleFileSelect(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
                    dragActive
                      ? 'border-[#0B5D38] bg-[#F4FBF7]'
                      : 'border-[#D0D5DD] bg-[#F9FAFB] hover:border-[#0B5D38]'
                  }`}
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#EAECF0] bg-white shadow-xs">
                    <UploadCloud className="h-5 w-5 text-[#101828]" />
                  </div>
                  <div className="text-sm font-semibold text-[#101828]">
                    Drag and drop file to import
                  </div>
                  <span className={`${BTN_PRIMARY} mt-3`}>Choose File</span>
                  <div className="mt-3 text-[11px] text-[#667085]">
                    Maximum File Size: 5 MB · File Format: CSV, TSV, or XLSX
                  </div>
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-white text-[#0B5D38]">
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#101828]">{file.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#667085] tabular-nums">
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#101828]">
                          {fileExt}
                        </span>
                        <span>{formatBytes(file.size)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFileSelect(null)}
                    aria-label="Remove selected file"
                    className="rounded-lg p-1.5 text-[#667085] transition hover:bg-white hover:text-[#101828]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <p className="mt-2.5 text-xs text-[#667085]">
                Download a{' '}
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="inline-flex items-center gap-1 font-semibold text-[#0B5D38] hover:underline"
                >
                  <Download className="h-3 w-3" /> sample csv file
                </button>{' '}
                to compare columns before importing.
              </p>
            </div>

            {/* Duplicate Handling */}
            <div className="grid gap-3 border-t border-[#EAECF0] pt-4 sm:grid-cols-[160px_1fr]">
              <div className="text-xs font-semibold text-[#101828]">
                Duplicate Handling <span className="text-rose-600">*</span>
              </div>
              <div className="space-y-3">
                {DUPLICATE_OPTIONS.map((opt) => (
                  <label key={opt.value} className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="radio"
                      name="duplicate_mode"
                      value={opt.value}
                      checked={duplicateMode === opt.value}
                      onChange={() => setDuplicateMode(opt.value)}
                      className="mt-0.5 h-4 w-4 accent-[#0B5D38]"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-[#101828]">{opt.title}</div>
                      <div className="mt-0.5 text-[#667085]">{opt.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Character Encoding */}
            <div className="grid items-center gap-3 border-t border-[#EAECF0] pt-4 sm:grid-cols-[160px_1fr]">
              <label htmlFor={encodingId} className={LABEL_CLASS}>
                Character Encoding
              </label>
              <select
                id={encodingId}
                value={encoding}
                onChange={(e) => setEncoding(e.target.value as EncodingOption)}
                className={INPUT_CLASS}
              >
                <option value="auto">Auto-detect (Recommended)</option>
                <option value="UTF-8">UTF-8 (Unicode)</option>
                <option value="Windows-1252">Windows-1252 (Excel ANSI)</option>
                <option value="ISO-8859-1">ISO-8859-1 (Latin-1)</option>
                <option value="UTF-16LE">UTF-16LE (Unicode Text)</option>
              </select>
            </div>
          </div>
        )}

        {/* STEP 2: MAP FIELDS */}
        {step === 2 && (
          <div className="space-y-4">
            {sheets.length > 1 && (
              <div className="grid items-center gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-3 sm:grid-cols-[180px_1fr]">
                <label className="text-xs font-semibold text-[#344054]">
                  Table / Sheet to Import
                </label>
                <select
                  value={selectedSheet}
                  disabled={inspecting}
                  onChange={(e) => {
                    if (file) void inspectFileSheet(file, e.target.value);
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

            <div className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs text-[#4B5563]`}>
              <div>
                Detected <strong className="font-semibold text-[#101828]">{headers.length}</strong> column(s) across{' '}
                <strong className="font-semibold text-[#101828]">{totalRows}</strong> row(s).
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#344054]">
                <input
                  type="checkbox"
                  checked={saveUnmappedAsCustom}
                  onChange={(e) => setSaveUnmappedAsCustom(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#0B5D38]"
                />
                Save unmapped file columns as Custom Fields
              </label>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#EAECF0]">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                  <tr>
                    <th className="px-4 py-2.5">{brand.site_name} Field</th>
                    <th className="px-4 py-2.5">Select File Column</th>
                    <th className="px-4 py-2.5">Sample Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] bg-white">
                  {TARGET_FIELDS.map((tf) => {
                    const selectedHeader = targetToHeader[tf.value] ?? '';
                    const headerIdx = selectedHeader ? headers.indexOf(selectedHeader) : -1;
                    const sampleVal = headerIdx >= 0 ? previewRows[0]?.[headerIdx] || '—' : '—';
                    return (
                      <tr key={tf.value}>
                        <td className="px-4 py-2.5 font-semibold text-[#101828]">
                          {tf.label}
                          {tf.required && <span className="ml-1 text-rose-600">*</span>}
                        </td>
                        <td className="px-4 py-2">
                          <select
                            aria-label={`Select column for ${tf.label}`}
                            value={selectedHeader}
                            onChange={(e) =>
                              setTargetToHeader((prev) => ({
                                ...prev,
                                [tf.value]: e.target.value,
                              }))
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="">— Not mapped —</option>
                            {headers.map((header, idx) => (
                              <option key={`${header}-${idx}`} value={header}>
                                {header}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="max-w-[180px] truncate px-4 py-2.5 text-[#667085]">
                          {sampleVal}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STEP 3: PREVIEW */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-xs">
              <div>
                Ready to import <strong className="font-bold text-[#101828] tabular-nums">{totalRows}</strong> customer row(s)
              </div>
              <div className="text-[#667085]">
                Duplicates:{' '}
                <strong className="font-semibold text-[#101828]">
                  {DUPLICATE_OPTIONS.find((d) => d.value === duplicateMode)?.title}
                </strong>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#EAECF0]">
              <div className="border-b border-[#EAECF0] bg-[#F9FAFB] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                Mapped Preview (first {previewRows.length} row(s))
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                    <tr>
                      {activeMappedColumns.map((col) => (
                        <th key={`${col.header}-${col.idx}`} className="px-3 py-2 whitespace-nowrap">
                          {col.target === 'custom_field'
                            ? `${col.header} (Custom)`
                            : (TARGET_FIELDS.find((f) => f.value === col.target)?.label ?? col.target)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0] bg-white text-[#4B5563]">
                    {previewRows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {activeMappedColumns.map((col) => (
                          <td key={`${col.header}-${col.idx}`} className="max-w-[160px] truncate px-3 py-2">
                            {row[col.idx] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {importing && (
          <div className="flex items-center gap-3 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3]/70 px-4 py-3 text-xs text-[#067647]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0B5D38]" />
            <div>
              <p className="font-semibold text-[#0B5D38]">
                Importing {totalRows.toLocaleString()} contact(s)...
              </p>
              <p className="text-[11px] text-[#067647]/90">
                Please wait while we validate and save your records.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-semibold text-[#101828]">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Imported {result.imported_count}</span>
              <span className="text-[#9CA3AF]">·</span>
              <span>Updated {result.updated_count}</span>
              <span className="text-[#9CA3AF]">·</span>
              <span className="text-[#667085]">Skipped {result.skipped_count}</span>
            </div>
            {result.errors.length > 0 && (
              <ul className="max-h-28 list-disc space-y-1 overflow-y-auto pl-4 text-rose-700">
                {result.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Wizard Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#EAECF0] pt-4">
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

          <div className="flex items-center gap-2.5">
            <button type="button" disabled={importing} onClick={handleClose} className={BTN_SECONDARY}>
              Cancel
            </button>
            {step === 1 && (
              <button
                type="button"
                disabled={inspecting || !file}
                onClick={() => void handleInspectNext()}
                className={BTN_PRIMARY}
              >
                {inspecting ? 'Reading file...' : 'Next'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {step === 2 && (
              <button type="button" onClick={handleProceedToPreview} className={BTN_PRIMARY}>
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
                {importing ? 'Importing...' : 'Import Customers'}
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
