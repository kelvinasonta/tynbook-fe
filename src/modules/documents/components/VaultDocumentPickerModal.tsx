import { Check, FileText, FolderOpen, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch } from '@shared/api/api';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS } from '@shared/components/uiStyles';

export interface PickableVaultDocument {
  id: number;
  title: string;
  original_name: string;
  folder: string;
  size_bytes: number;
  created_at: string;
}

export function VaultDocumentPickerModal({
  open,
  onClose,
  onSelect,
  excludeIds = [],
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (docs: PickableVaultDocument[]) => void;
  excludeIds?: number[];
}) {
  const [docs, setDocs] = useState<PickableVaultDocument[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      apiFetch<{ documents: PickableVaultDocument[] }>(`/documents?${params.toString()}`)
        .then((res) => {
          if (active) setDocs(res.documents ?? []);
        })
        .catch(() => {
          if (active) setDocs([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, search]);

  const toggle = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const picked = docs.filter((d) => selectedIds.includes(d.id));
    onSelect(picked);
    setSelectedIds([]);
    setSearch('');
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setSelectedIds([]);
        onClose();
      }}
      title="Attach From Document Vault"
      subtitle="Select existing files from your workspace Document Vault."
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vault documents..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <div className="max-h-72 divide-y divide-[#EAECF0] overflow-y-auto rounded-xl border border-[#EAECF0] bg-white">
          {loading ? (
            <div className="p-6 text-center text-xs text-[#667085]">Loading Document Vault...</div>
          ) : docs.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 p-6 text-center text-xs text-[#667085]">
              <FolderOpen className="h-5 w-5 text-[#98A2B3]" />
              <span>No documents found in your Document Vault.</span>
            </div>
          ) : (
            docs.map((doc) => {
              const alreadyAttached = excludeIds.includes(doc.id);
              const isSelected = selectedIds.includes(doc.id);
              const sizeLabel =
                doc.size_bytes >= 1048576
                  ? `${(doc.size_bytes / 1048576).toFixed(2)} MB`
                  : `${Math.max(1, Math.round(doc.size_bytes / 1024))} KB`;
              return (
                <button
                  key={doc.id}
                  type="button"
                  disabled={alreadyAttached}
                  onClick={() => toggle(doc.id)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition ${
                    alreadyAttached
                      ? 'cursor-not-allowed bg-[#F9FAFB] opacity-50'
                      : isSelected
                        ? 'bg-[#ECFDF3]/70'
                        : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? 'border-[#0B5D38] bg-[#0B5D38] text-white'
                          : 'border-[#D0D5DD] bg-white'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                    <FileText className="h-4 w-4 shrink-0 text-[#667085]" />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#101828]">
                        {doc.title || doc.original_name}
                      </div>
                      <div className="truncate text-[11px] text-[#667085]">
                        <span className="capitalize">{doc.folder}</span> ·{' '}
                        <span className="tabular-nums">{sizeLabel}</span>
                        {alreadyAttached ? ' · Already attached' : ''}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedIds([]);
              onClose();
            }}
            className={BTN_SECONDARY}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleConfirm}
            className={BTN_PRIMARY}
          >
            Attach Selected ({selectedIds.length})
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
