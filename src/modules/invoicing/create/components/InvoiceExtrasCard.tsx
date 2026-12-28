import { ChevronDown, FileText, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { VaultDocumentPickerModal } from '@modules/documents/components/VaultDocumentPickerModal';
import { INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import type { InvoiceCreateState } from '../useInvoiceCreateState';

function FilePreviewThumb({ file }: { file: File }) {
  const isImage = file.type.startsWith('image/');
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isImage) return;
    const objectUrl = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setUrl(objectUrl));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, isImage]);

  if (isImage && url) {
    return (
      <img
        src={url}
        alt={file.name}
        className="h-9 w-9 shrink-0 rounded-md border border-[#EAECF0] object-cover"
      />
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#EAECF0] bg-[#F9FAFB] text-[#667085]">
      <FileText className="h-4 w-4" />
    </div>
  );
}

export function InvoiceExtrasCard({ state }: { state: InvoiceCreateState }) {
  const payInstrId = useId();
  const notesId = useId();

  const {
    isQuoteOrProforma,
    showPaymentInstructions,
    setShowPaymentInstructions,
    paymentInstructions,
    setPaymentInstructions,
    showNotes,
    setShowNotes,
    notes,
    setNotes,
    pendingAttachments,
    setPendingAttachments,
    pendingVaultDocs,
    setPendingVaultDocs,
    showVaultPicker,
    setShowVaultPicker,
    attachMenuOpen,
    setAttachMenuOpen,
    dragActive,
    setDragActive,
    desktopFileInputRef,
  } = state;

  return (
    <div className="space-y-3 border-t border-[#EAECF0] pt-4">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#4B5563]">
          <input
            type="checkbox"
            checked={showPaymentInstructions}
            onChange={(e) => {
              const checked = e.target.checked;
              setShowPaymentInstructions(checked);
              if (!checked) setPaymentInstructions('');
            }}
            className="h-4 w-4 rounded accent-[#0B5D38]"
          />
          Add Payment Instructions (Optional Override)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#4B5563]">
          <input
            type="checkbox"
            checked={showNotes}
            onChange={(e) => {
              const checked = e.target.checked;
              setShowNotes(checked);
              if (!checked) setNotes('');
            }}
            className="h-4 w-4 rounded accent-[#0B5D38]"
          />
          Add Notes &amp; Commercial Terms (Optional)
        </label>
      </div>

      {(showPaymentInstructions || showNotes) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {showPaymentInstructions && (
            <div>
              <label htmlFor={payInstrId} className={LABEL_CLASS}>
                Payment Instructions (Optional Override)
              </label>
              <textarea
                id={payInstrId}
                rows={2}
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                placeholder="Bank transfer instructions, account reference, or settlement terms..."
                className={INPUT_CLASS}
              />
            </div>
          )}
          {showNotes && (
            <div>
              <label htmlFor={notesId} className={LABEL_CLASS}>
                Notes &amp; Commercial Terms (Optional)
              </label>
              <textarea
                id={notesId}
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery timeline, warranty, or dispatch notes..."
                className={INPUT_CLASS}
              />
            </div>
          )}
        </div>
      )}

      <div className="space-y-2.5 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#344054]">
            Attach File(s) to {isQuoteOrProforma ? 'Document' : 'Invoice'}
          </span>

          <div className="relative">
            <div className="inline-flex rounded-lg border border-dashed border-[#D0D5DD] bg-white">
              <button
                type="button"
                onClick={() => desktopFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-l-lg px-3 py-1.5 text-xs font-semibold text-[#101828] transition hover:bg-[#F9FAFB]"
              >
                <UploadCloud className="h-3.5 w-3.5 text-[#0B5D38]" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                aria-label="Choose attachment source"
                aria-expanded={attachMenuOpen}
                onClick={() => setAttachMenuOpen((v) => !v)}
                className="inline-flex items-center border-l border-[#EAECF0] px-2 py-1.5 text-[#667085] transition hover:bg-[#F9FAFB] hover:text-[#101828]"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>

            {attachMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  aria-hidden="true"
                  onClick={() => setAttachMenuOpen(false)}
                />
                <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      desktopFileInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
                  >
                    <UploadCloud className="h-3.5 w-3.5 text-[#0B5D38]" />
                    <span>Attach From Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen(false);
                      setShowVaultPicker(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#101828] transition hover:bg-[#F4FBF7] hover:text-[#0B5D38]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#0B5D38]" />
                    <span>Attach From Documents</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <input
            ref={desktopFileInputRef}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.docx,.txt"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length > 0) {
                setPendingAttachments((prev) => [...prev, ...files]);
              }
              e.target.value = '';
            }}
            className="sr-only"
          />
        </div>

        <label
          onClick={(e) => {
            e.preventDefault();
            desktopFileInputRef.current?.click();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const files = Array.from(e.dataTransfer.files ?? []);
            if (files.length > 0) {
              setPendingAttachments((prev) => [...prev, ...files]);
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-4 text-center transition ${
            dragActive
              ? 'border-[#0B5D38] bg-[#F4FBF7]'
              : 'border-[#D0D5DD] bg-white hover:border-[#98A2B3] hover:bg-[#F9FAFB]/60'
          }`}
        >
          <div className="flex items-center gap-2 text-xs text-[#4B5563]">
            <UploadCloud className="h-4 w-4 text-[#0B5D38]" />
            <span>
              Drop files here or{' '}
              <span className="font-semibold text-[#0B5D38] underline-offset-2 hover:underline">
                select from your computer
              </span>
            </span>
          </div>
          <span className="text-[11px] text-[#667085]">
            PDF, PNG, JPG, WEBP, CSV, XLSX, DOCX, TXT (max 10 MB each)
          </span>
        </label>

        {(pendingAttachments.length > 0 || pendingVaultDocs.length > 0) && (
          <div className="divide-y divide-[#EAECF0] rounded-xl border border-[#EAECF0] bg-white">
            {pendingVaultDocs.map((doc) => {
              const sizeLabel =
                doc.size_bytes >= 1048576
                  ? `${(doc.size_bytes / 1048576).toFixed(2)} MB`
                  : `${Math.max(1, Math.round(doc.size_bytes / 1024))} KB`;
              return (
                <div
                  key={`vault-${doc.id}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#101828]">
                        {doc.title || doc.original_name}
                      </div>
                      <div className="text-[11px] text-[#067647]">From Document Vault</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[11px] font-medium text-[#667085] tabular-nums">
                      {sizeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingVaultDocs((prev) => prev.filter((item) => item.id !== doc.id))
                      }
                      aria-label={`Remove ${doc.original_name}`}
                      className="rounded-md p-1 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {pendingAttachments.map((file, idx) => {
              const sizeLabel =
                file.size >= 1048576
                  ? `${(file.size / 1048576).toFixed(2)} MB`
                  : `${Math.max(1, Math.round(file.size / 1024))} KB`;
              return (
                <div
                  key={`${file.name}-${file.size}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FilePreviewThumb file={file} />
                    <span className="truncate font-medium text-[#101828]">{file.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-[11px] font-medium text-[#667085] tabular-nums">
                      {sizeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${file.name}`}
                      title="Remove attachment"
                      className="rounded-md p-1 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <VaultDocumentPickerModal
          open={showVaultPicker}
          onClose={() => setShowVaultPicker(false)}
          excludeIds={pendingVaultDocs.map((d) => d.id)}
          onSelect={(picked) =>
            setPendingVaultDocs((prev) => {
              const existing = new Set(prev.map((d) => d.id));
              return [...prev, ...picked.filter((d) => !existing.has(d.id))];
            })
          }
        />
      </div>
    </div>
  );
}
