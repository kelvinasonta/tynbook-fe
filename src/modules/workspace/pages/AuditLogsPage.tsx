import { Download, Eye, History, Search, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '@shared/components/EmptyState';
import { ExportFormatModal, type SpreadsheetExportFormat } from '@shared/components/ExportFormatModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { PageLoader } from '@shared/components/PageLoader';
import { Pagination } from '@shared/components/Pagination';
import { BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch, downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';
import { formatDate } from '@shared/utils/format';
import type { AuditLogEntry, PaginationMeta } from '@shared/types';

interface AuditLogsResponse {
  audit_logs: AuditLogEntry[];
  meta: PaginationMeta;
  actors: Array<{ id: number; name: string; email: string }>;
  retention_days: number;
}

const CATEGORIES = [
  { key: 'all', label: 'All Events' },
  { key: 'auth.', label: 'Auth & Sessions' },
  { key: 'invoice.', label: 'Invoices & Terms' },
  { key: 'quote.', label: 'Quotes & Proformas' },
  { key: 'payment.', label: 'Payments & Proofs' },
  { key: 'customer.', label: 'Customers & Credit' },
  { key: 'team.', label: 'Team & Permissions' },
  { key: 'role.', label: 'Roles & RBAC' },
  { key: 'organization.', label: 'Organization & Bank' },
  { key: 'approval.', label: 'Approval Workflows' },
  { key: 'expense.', label: 'Expenses' },
  { key: 'export.', label: 'Data Exports' },
  { key: 'ownership.', label: 'Retention & Closure' },
];

export function AuditLogsPage() {
  const { pushToast } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [actors, setActors] = useState<Array<{ id: number; name: string; email: string }>>([]);
  const [retentionDays, setRetentionDays] = useState(2555);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [searchParams] = useSearchParams();
  const initialCategoryParam = searchParams.get('category') ?? 'all';
  const validCategory = CATEGORIES.some((c) => c.key === initialCategoryParam)
    ? initialCategoryParam
    : 'all';
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [category, setCategory] = useState(validCategory);
  const [userId, setUserId] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), per_page: '10' });
    if (search.trim()) params.set('search', search.trim());
    if (category !== 'all') params.set('category', category);
    if (userId !== 'all') params.set('user_id', userId);
    if (fromDate) params.set('from_date', fromDate);
    if (toDate) params.set('to_date', toDate);

    apiFetch<AuditLogsResponse>(`/audit-logs?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setLogs(res.audit_logs);
        setMeta(res.meta);
        setActors(res.actors);
        setRetentionDays(res.retention_days);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load audit logs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, category, userId, fromDate, toDate]);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const handleExportAuditLogs = async (format: SpreadsheetExportFormat) => {
    setExporting(true);
    try {
      const result = await downloadAuthorizedExport(
        `/audit-logs/export.csv?format=${format}`,
        `${brandSlug()}-audit-logs-${new Date().toISOString().slice(0, 10)}.${format}`
      );
      pushToast({
        title: result.queued
          ? (result.message ?? 'Your export has been queued and will be ready shortly.')
          : 'Export downloaded.',
        severity: result.queued ? 'info' : 'success',
      });
    } catch (err: unknown) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to export audit logs.',
        severity: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const formatMetaValue = (val: unknown): string => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  };

  const getExtraMetadataEntries = (metadata: Record<string, unknown> | null) => {
    if (!metadata) return [];
    const ignored = new Set(['changes', 'actor_name', 'actor_email']);
    return Object.entries(metadata).filter(([key, val]) => !ignored.has(key) && val !== undefined && val !== null && val !== '');
  };

  const renderChanges = (metadata: Record<string, unknown> | null) => {
    if (!metadata) return null;
    const rawChanges = metadata.changes;
    if (!rawChanges || typeof rawChanges !== 'object' || Array.isArray(rawChanges)) {
      return null;
    }

    const entries = Object.entries(rawChanges as Record<string, { from?: unknown; to?: unknown }>);
    if (entries.length === 0) return null;

    return (
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {entries.map(([field, diff]) => (
          <span
            key={field}
            className="inline-flex max-w-full flex-wrap items-center gap-1 break-words rounded-md border border-[#EAECF0] bg-[#F9FAFB] px-2 py-0.5 text-[11px] text-[#101828]"
          >
            <strong className="font-mono">{field}:</strong>
            <span className="break-all text-rose-600 line-through">{formatMetaValue(diff?.from)}</span>
            <span className="text-[#667085]">-&gt;</span>
            <span className="break-all font-semibold text-[#0B5D38]">{formatMetaValue(diff?.to)}</span>
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs & Activity History"
        subtitle={`Immutable financial, permission, bank-change, and export activity trail (Retention: ${retentionDays} days).`}
        actions={
          <button
            type="button"
            disabled={exporting}
            onClick={() => setExportModalOpen(true)}
            className={BTN_SECONDARY}
          >
            <Download className="h-4 w-4 text-[#667085]" />
            {exporting ? 'Exporting...' : 'Export Audit Logs'}
          </button>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Filters */}
      <div className={`${CARD_CLASS} grid gap-3 p-4 sm:grid-cols-12`}>
        <div className="sm:col-span-3">
          <label className={LABEL_CLASS}>Search Action, Actor, IP</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#667085]" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="invoice, bank, permissions..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
        </div>
        <div className="sm:col-span-3">
          <label className={LABEL_CLASS}>Category</label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL_CLASS}>Actor</label>
          <select
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              setPage(1);
            }}
            className={INPUT_CLASS}
          >
            <option value="all">All Team Members</option>
            {actors.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.name} ({a.email})
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className={`${CARD_CLASS} min-w-0 overflow-hidden`}>
        {loading ? (
          <PageLoader label="Loading audit history..." minHeightClass="min-h-[220px] py-12" />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={History}
            tone="neutral"
            title="No matching audit entries"
            description="Try widening your date range, clearing filters, or selecting All Events."
          />
        ) : (
          <div tabIndex={0} role="region" aria-label="Audit logs" className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Timestamp</th>
                  <th className="whitespace-nowrap px-4 py-3">Actor</th>
                  <th className="whitespace-nowrap px-4 py-3">Action &amp; Metadata</th>
                  <th className="whitespace-nowrap px-4 py-3">Subject</th>
                  <th className="whitespace-nowrap px-4 py-3">IP Address</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAE7]/70">
                {logs.map((log) => {
                  const metaObj = (log.metadata || {}) as Record<string, unknown>;
                  const actorName =
                    log.user?.name || (metaObj.actor_name as string | undefined) || 'System';
                  const actorEmail =
                    log.user?.email || (metaObj.actor_email as string | undefined) || '';

                  return (
                    <tr key={log.id} className="align-top hover:bg-[#F9FAFB]">
                      <td className="whitespace-nowrap px-4 py-3 text-[#4B5563]">
                        <div className="font-medium text-[#101828]">{formatDate(log.created_at)}</div>
                        <div className="font-mono text-[11px] text-[#667085]">
                          {new Date(log.created_at).toLocaleTimeString('en-NG', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </div>
                      </td>
                      <td className="max-w-[200px] break-words px-4 py-3">
                        <div className="font-semibold text-[#101828]">{actorName}</div>
                        {actorEmail && <div className="break-all text-[11px] text-[#667085]">{actorEmail}</div>}
                      </td>
                      <td className="max-w-md break-words px-4 py-3">
                        <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 break-all rounded-md bg-[#F9FAFB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#101828]">
                          <Shield className="h-3 w-3 shrink-0 text-[#0B5D38]" />
                          <span>{log.action}</span>
                        </div>
                        {renderChanges(metaObj)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#4B5563]">
                        {log.subject_type ? (
                          <span className="font-mono text-[11px]">
                            {(metaObj.subject_uuid as string | undefined)
                              ? `${log.subject_type} · ${String(metaObj.subject_uuid).slice(0, 8)}`
                              : log.subject_type}
                          </span>
                        ) : (
                          'Workspace'
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#667085]">
                        {log.ip_address || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAECF0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#344054] transition hover:border-[#D0D5DD] hover:bg-[#F9FAFB] hover:text-[#101828]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#0B5D38]" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && <Pagination meta={meta} onPageChange={(nextPage) => setPage(nextPage)} />}
      </div>

      <ExportFormatModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title="Export Audit Logs"
        onExport={handleExportAuditLogs}
      />

      <ModalDialog
        open={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Audit Log Details"
        subtitle={selectedLog ? selectedLog.action : undefined}
        maxWidthClass="max-w-2xl"
      >
        {selectedLog && (() => {
          const metaObj = (selectedLog.metadata || {}) as Record<string, unknown>;
          const actorName =
            selectedLog.user?.name || (metaObj.actor_name as string | undefined) || 'System';
          const actorEmail =
            selectedLog.user?.email || (metaObj.actor_email as string | undefined) || '';
          const extraEntries = getExtraMetadataEntries(metaObj);

          return (
            <div className="space-y-4 text-xs">
              <div className={`${SUBTLE_PANEL_CLASS} grid gap-3 p-4 sm:grid-cols-2`}>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    Actor
                  </div>
                  <div className="mt-0.5 font-semibold text-[#101828]">{actorName}</div>
                  {actorEmail && <div className="text-[#667085]">{actorEmail}</div>}
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    Timestamp
                  </div>
                  <div className="mt-0.5 font-medium text-[#101828]">
                    {formatDate(selectedLog.created_at)}{' '}
                    <span className="font-mono text-[#667085]">
                      {new Date(selectedLog.created_at).toLocaleTimeString('en-NG', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    Subject
                  </div>
                  <div className="mt-0.5 font-mono text-[#101828]">
                    {selectedLog.subject_type
                      ? (metaObj.subject_uuid as string | undefined)
                        ? `${selectedLog.subject_type} · ${String(metaObj.subject_uuid)}`
                        : selectedLog.subject_type
                      : 'Workspace'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    IP Address
                  </div>
                  <div className="mt-0.5 font-mono text-[#101828]">
                    {selectedLog.ip_address || '—'}
                  </div>
                </div>
              </div>

              {renderChanges(metaObj) && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                    Field Changes
                  </div>
                  {renderChanges(metaObj)}
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Metadata
                </div>
                {extraEntries.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-[#EAECF0]">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-[#EAECF0] bg-white">
                        {extraEntries.map(([key, val]) => (
                          <tr key={key}>
                            <td className="w-44 bg-[#F9FAFB] px-3.5 py-2 font-mono text-[11px] font-semibold text-[#344054]">
                              {key}
                            </td>
                            <td className="break-all px-3.5 py-2 text-[#101828]">
                              {typeof val === 'object' && val !== null ? (
                                <pre className="whitespace-pre-wrap font-mono text-[11px] text-[#344054]">
                                  {JSON.stringify(val, null, 2)}
                                </pre>
                              ) : (
                                formatMetaValue(val)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-[#667085]">No additional metadata recorded for this event.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  Raw Payload
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl border border-[#EAECF0] bg-[#101828] p-3.5 font-mono text-[11px] leading-relaxed text-[#EAECF0]">
                  {JSON.stringify(selectedLog.metadata ?? {}, null, 2)}
                </pre>
              </div>

              <div className="flex justify-end border-t border-[#EAECF0] pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className={BTN_SECONDARY}
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </ModalDialog>
    </div>
  );
}
