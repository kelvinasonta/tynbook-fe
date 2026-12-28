import { useState } from 'react';
import { CsvLogoIcon, ExcelLogoIcon } from '@shared/components/ExportFormatIcons';
import { ModalDialog } from '@shared/components/ModalDialog';

export type SpreadsheetExportFormat = 'xlsx' | 'csv';

interface ExportFormatModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  onExport: (format: SpreadsheetExportFormat) => Promise<void> | void;
}

export function ExportFormatModal({
  open,
  onClose,
  title = 'Choose Export Format',
  subtitle = 'Do you want to export in Excel (.xlsx) or CSV (.csv)?',
  onExport,
}: ExportFormatModalProps) {
  const [format, setFormat] = useState<SpreadsheetExportFormat>('xlsx');
  const [exporting, setExporting] = useState(false);

  const handleConfirm = async () => {
    setExporting(true);
    try {
      await onExport(format);
      onClose();
    } finally {
      setExporting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title={title}
      subtitle={subtitle}
    >
      <div className="space-y-4">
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

        <div className="flex items-center justify-end gap-2 border-t border-[#EAECF0] pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#344054] transition hover:bg-[#F9FAFB] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={exporting}
            className="rounded-lg bg-[#0B5D38] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#094A2D] disabled:opacity-50"
          >
            {exporting ? 'Exporting...' : `Export ${format === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)'}`}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
