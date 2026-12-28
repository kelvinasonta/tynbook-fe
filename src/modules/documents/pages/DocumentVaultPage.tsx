import {
  Download,
  FileArchive,
  FileText,
  FolderOpen,
  HardDrive,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { apiFetch, downloadAuthorizedExport } from '@shared/api/api';
import { formatDate } from '@shared/utils/format';
import { useToast } from '@app/providers/useToast';

const PRIMARY_FOLDERS = ['all', 'general', 'contracts', 'invoices', 'compliance', 'hr'] as const;

interface VaultDocument {
  id: number;
  title: string;
  folder: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  entity_type: string | null;
  entity_id: number | null;
  uploaded_by: number | null;
  created_at: string;
  uploader?: { id: number; name: string; email: string } | null;
}

interface VaultStorageUsage {
  used_bytes: number;
  limit_bytes: number;
  plan_id: string;
  plan_name: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function DocumentVaultPage() {
  const { pushToast } = useToast();
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [availableFolders, setAvailableFolders] = useState<string[]>([]);
  const [storageUsage, setStorageUsage] = useState<VaultStorageUsage | null>(null);
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  // Download & Delete states
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showEmptyVaultModal, setShowEmptyVaultModal] = useState(false);
  const [emptyConfirmation, setEmptyConfirmation] = useState('');
  const [emptyingVault, setEmptyingVault] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);

  // Upload Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFolder, setUploadFolder] = useState('general');
  const [uploading, setUploading] = useState(false);

  const searchId = useId();
  const uploadFileId = useId();
  const uploadTitleId = useId();
  const uploadFolderId = useId();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (activeFolder !== 'all') params.set('folder', activeFolder);
      if (search.trim()) params.set('search', search.trim());

      apiFetch<{ documents: VaultDocument[]; folders: string[]; storage?: VaultStorageUsage }>(
        `/documents?${params.toString()}`
      )
        .then((res) => {
          if (!active) return;
          setDocuments(res.documents);
          setAvailableFolders(res.folders ?? []);
          setStorageUsage(res.storage ?? null);
        })
        .catch((err: unknown) => {
          if (!active) return;
          pushToast({
            title: err instanceof Error ? err.message : 'Unable to load document vault.',
            severity: 'error',
          });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeFolder, search, reloadTick, pushToast]);

  const refresh = () => setReloadTick((t) => t + 1);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      pushToast({ title: 'Please select a file to upload.', severity: 'error' });
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadFile);
    if (uploadTitle.trim()) {
      formData.append('title', uploadTitle.trim());
    }
    formData.append('folder', uploadFolder.trim() || 'general');

    setUploading(true);
    try {
      await apiFetch('/documents', {
        method: 'POST',
        body: formData,
      });
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadFolder(activeFolder === 'all' ? 'general' : activeFolder);
      pushToast({ title: 'Document uploaded securely to your workspace vault.', severity: 'success' });
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Document upload failed.',
        severity: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    setDownloadingId(doc.id);
    try {
      await downloadAuthorizedExport(
        `/documents/${doc.id}/download`,
        doc.original_name || `${doc.title}`
      );
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Download failed.',
        severity: 'error',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/documents/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      pushToast({ title: `Deleted "${deleteTarget.title}".`, severity: 'success' });
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to delete document.',
        severity: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const visibleIds = documents.map((d) => d.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const res = await apiFetch<{ message: string; deleted_count: number }>(
        '/documents/bulk-delete',
        {
          method: 'POST',
          body: JSON.stringify({ ids: selectedIds }),
        }
      );
      pushToast({
        title: res.message || `Deleted ${selectedIds.length} document(s).`,
        severity: 'success',
      });
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to delete selected documents.',
        severity: 'error',
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleExportAll = async () => {
    setExportingAll(true);
    try {
      await downloadAuthorizedExport('/documents/export-all', 'document-vault-export.zip');
      pushToast({ title: 'Compressed vault archive downloaded.', severity: 'success' });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to export vault archive.',
        severity: 'error',
      });
    } finally {
      setExportingAll(false);
    }
  };

  const handleEmptyVault = async () => {
    if (emptyConfirmation.trim() !== 'EMPTY VAULT') return;
    setEmptyingVault(true);
    try {
      const res = await apiFetch<{ message: string; deleted_count: number }>(
        '/documents/empty',
        {
          method: 'DELETE',
          body: JSON.stringify({ confirmation: emptyConfirmation.trim() }),
        }
      );
      pushToast({
        title: res.message || 'Document vault emptied.',
        severity: 'success',
      });
      setSelectedIds([]);
      setEmptyConfirmation('');
      setShowEmptyVaultModal(false);
      refresh();
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to empty document vault.',
        severity: 'error',
      });
    } finally {
      setEmptyingVault(false);
    }
  };

  const folderTabs = Array.from(
    new Set([...PRIMARY_FOLDERS, ...availableFolders.map((f) => f.toLowerCase())])
  );
  const totalBytes = storageUsage?.used_bytes ?? documents.reduce((sum, d) => sum + (d.size_bytes || 0), 0);
  const limitBytes = storageUsage?.limit_bytes ?? 1073741824;
  const usagePct = limitBytes > 0 ? Math.min(100, Math.round((totalBytes / limitBytes) * 100)) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Vault"
        subtitle="Store contracts, compliance certificates, HR records, and invoice backups in isolated tenant storage."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(totalBytes > 0 || documents.length > 0) && (
              <>
                <button
                  type="button"
                  disabled={exportingAll}
                  onClick={handleExportAll}
                  className={BTN_SECONDARY}
                >
                  <FileArchive className="h-4 w-4 text-[#667085]" />
                  {exportingAll ? 'Compressing...' : 'Export All (.zip)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmptyConfirmation('');
                    setShowEmptyVaultModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" /> Empty Vault
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setUploadFile(null);
                setUploadTitle('');
                setUploadFolder(activeFolder === 'all' ? 'general' : activeFolder);
                setShowUploadModal(true);
              }}
              className={BTN_PRIMARY}
            >
              <UploadCloud className="h-4 w-4" /> Upload Document
            </button>
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Files in View</span>
            <FileArchive className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {documents.length}
          </div>
          <div className="mt-1 text-xs text-[#667085] capitalize">
            Folder: {activeFolder}
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Vault Storage ({storageUsage?.plan_name ?? 'Starter'})</span>
            <HardDrive className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl font-bold text-[#101828]">{formatBytes(totalBytes)}</span>
            <span className="text-xs font-medium text-[#667085]">/ {formatBytes(limitBytes)}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAECF0]">
            <div
              className={`h-full rounded-full transition-all ${
                usagePct >= 90 ? 'bg-rose-600' : 'bg-[#0B5D38]'
              }`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Active Folders</span>
            <FolderOpen className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {Math.max(availableFolders.length, 5)}
          </div>
          <div className="mt-1 text-xs text-[#667085]">
            Contracts, invoices, compliance &amp; HR
          </div>
        </div>
      </div>

      {/* Folder Tabs & Search */}
      <div className={`${CARD_CLASS} space-y-4 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {folderTabs.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setActiveFolder(folder)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  activeFolder === folder
                    ? 'bg-[#0B5D38] text-white'
                    : 'bg-[#F9FAFB] text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828]'
                }`}
              >
                {folder === 'hr' ? 'HR' : folder}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Search documents
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
              <input
                id={searchId}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or filename..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3">
          <div className="text-sm font-semibold text-[#101828]">
            {selectedIds.length} document{selectedIds.length === 1 ? '' : 's'} selected
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className={BTN_SECONDARY}
            >
              Clear Selection
            </button>
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Documents Table */}
      <div className="overflow-hidden rounded-xl border border-[#E5EAE7] bg-white">
        <div tabIndex={0} role="region" aria-label="Vault documents" className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible documents"
                    checked={allVisibleSelected}
                    disabled={loading || documents.length === 0}
                    onChange={toggleSelectAllVisible}
                    className="h-4 w-4 rounded border-[#D0D5DD] text-[#0B5D38] focus:ring-[#0B5D38]"
                  />
                </th>
                <th className="whitespace-nowrap px-3 py-3">Document</th>
                <th className="whitespace-nowrap px-3 py-3">Folder</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Size</th>
                <th className="whitespace-nowrap px-3 py-3">Uploaded By</th>
                <th className="whitespace-nowrap px-3 py-3">Date</th>
                <th className="whitespace-nowrap px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <div className="h-4 w-4 animate-pulse rounded bg-[#F2F4F7]" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-[#F2F4F7]" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-44 animate-pulse rounded bg-[#F2F4F7]" />
                          <div className="h-3 w-32 animate-pulse rounded bg-[#F2F4F7]" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-5 w-20 animate-pulse rounded-full bg-[#F2F4F7]" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-3.5 w-14 animate-pulse rounded bg-[#F2F4F7]" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-20 animate-pulse rounded bg-[#F2F4F7]" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto inline-flex items-center gap-1.5">
                        <div className="h-7 w-24 animate-pulse rounded-lg bg-[#F2F4F7]" />
                        <div className="h-7 w-7 animate-pulse rounded-lg bg-[#F2F4F7]" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={FolderOpen}
                      title="No documents in this folder yet"
                      description="Upload contracts, tax filings, receipts, or spreadsheets to keep your workspace records organized."
                      action={
                        <button
                          type="button"
                          onClick={() => setShowUploadModal(true)}
                          className={BTN_PRIMARY}
                        >
                          <UploadCloud className="h-4 w-4" /> Upload Document
                        </button>
                      }
                    />
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr
                    key={doc.id}
                    className={`hover:bg-[#F9FAFB] ${
                      selectedIds.includes(doc.id) ? 'bg-[#F0FDF4]/60' : ''
                    }`}
                  >
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${doc.title}`}
                        checked={selectedIds.includes(doc.id)}
                        onChange={() => toggleSelect(doc.id)}
                        className="h-4 w-4 rounded border-[#D0D5DD] text-[#0B5D38] focus:ring-[#0B5D38]"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#101828]">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 max-w-[220px]">
                          <div className="truncate font-semibold text-[#101828]">{doc.title}</div>
                          <div className="truncate font-mono text-xs text-[#667085]">
                            {doc.original_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="inline-flex rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                        {doc.folder}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-xs font-medium text-[#4B5563] tabular-nums">
                      {formatBytes(doc.size_bytes)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-[#4B5563]">
                      {doc.uploader?.name ?? 'Team Member'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-[#667085] tabular-nums">
                      {formatDate(doc.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={downloadingId === doc.id}
                          onClick={() => handleDownload(doc)}
                          aria-label={`Download ${doc.title}`}
                          title="Download file"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5 text-[#667085]" />
                          {downloadingId === doc.id ? 'Fetching...' : 'Download'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          aria-label={`Delete ${doc.title}`}
                          title="Delete document"
                          className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Document Modal */}
      <ModalDialog
        open={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload Document"
        subtitle="Accepted formats: PDF, PNG, JPG, WEBP, CSV, XLSX, DOCX, TXT (max 10 MB)."
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label htmlFor={uploadFileId} className={LABEL_CLASS}>
              Select File *
            </label>
            <input
              id={uploadFileId}
              type="file"
              required
              accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.docx,.txt"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-3 py-2 text-sm text-[#101828] file:mr-3 file:rounded-md file:border-0 file:bg-[#0B5D38] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
          </div>

          <div>
            <label htmlFor={uploadTitleId} className={LABEL_CLASS}>
              Document Title (optional)
            </label>
            <input
              id={uploadTitleId}
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Defaults to original filename"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={uploadFolderId} className={LABEL_CLASS}>
              Folder
            </label>
            <select
              id={uploadFolderId}
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="general">General</option>
              <option value="contracts">Contracts</option>
              <option value="invoices">Invoices</option>
              <option value="compliance">Compliance</option>
              <option value="hr">HR</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowUploadModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={uploading} className={BTN_PRIMARY}>
              <UploadCloud className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload to Vault'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Modal */}
      <ModalDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Document"
        subtitle="This permanently removes the file from your tenant storage."
      >
        <div className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} p-3 text-sm text-[#101828]`}>
            Delete <span className="font-semibold">{deleteTarget?.title}</span> (
            <span className="font-mono text-xs">{deleteTarget?.original_name}</span>)?
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Bulk Delete Confirmation Modal */}
      <ModalDialog
        open={showBulkDeleteModal}
        onClose={() => setShowBulkDeleteModal(false)}
        title={`Delete ${selectedIds.length} Selected Document${selectedIds.length === 1 ? '' : 's'}`}
        subtitle="These files will be permanently removed from your tenant storage."
      >
        <div className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} p-3 text-sm text-[#101828]`}>
            Are you sure you want to permanently delete{' '}
            <span className="font-semibold">{selectedIds.length}</span> selected document
            {selectedIds.length === 1 ? '' : 's'}? This action cannot be undone.
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulkDeleteModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkDeleting}
              onClick={handleBulkDelete}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              {bulkDeleting
                ? 'Deleting...'
                : `Delete ${selectedIds.length} Document${selectedIds.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Empty Vault Confirmation Modal */}
      <ModalDialog
        open={showEmptyVaultModal}
        onClose={() => {
          setShowEmptyVaultModal(false);
          setEmptyConfirmation('');
        }}
        title="Empty Document Vault"
        subtitle="This permanently removes EVERY file across all folders in your workspace."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
            All stored files ({formatBytes(totalBytes)} currently used) will be permanently deleted
            from private storage. This action cannot be undone.
          </div>

          <div className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3 p-3`}>
            <div>
              <div className="text-xs font-semibold text-[#101828]">
                Want a backup before deleting?
              </div>
              <div className="text-xs text-[#667085]">
                Compress and download all vault files as a single ZIP archive.
              </div>
            </div>
            <button
              type="button"
              disabled={exportingAll}
              onClick={handleExportAll}
              className={BTN_SECONDARY}
            >
              <FileArchive className="h-4 w-4 text-[#0B5D38]" />
              {exportingAll ? 'Compressing...' : 'Export All (.zip)'}
            </button>
          </div>

          <div>
            <label className={LABEL_CLASS}>
              Type <span className="font-mono font-bold text-rose-700">EMPTY VAULT</span> to confirm *
            </label>
            <input
              type="text"
              value={emptyConfirmation}
              onChange={(e) => setEmptyConfirmation(e.target.value)}
              placeholder="EMPTY VAULT"
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowEmptyVaultModal(false);
                setEmptyConfirmation('');
              }}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={emptyingVault || emptyConfirmation.trim() !== 'EMPTY VAULT'}
              onClick={handleEmptyVault}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {emptyingVault ? 'Emptying Vault...' : 'Yes, Empty Entire Vault'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
