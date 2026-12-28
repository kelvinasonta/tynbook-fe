import {
  AlertTriangle,
  Archive,
  Clock,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Receipt,
  RefreshCw,
  Shield,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExportFormatModal, type SpreadsheetExportFormat } from '@shared/components/ExportFormatModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import { PageLoader } from '@shared/components/PageLoader';
import {
  BTN_MINT,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { ApiError, apiFetch, downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';
import { formatDate } from '@shared/utils/format';
import { orgPath } from '@shared/utils/workspaceRoute';
import type { Business, OrganizationSummary } from '@shared/types';

interface OwnershipOverviewPayload {
  organization: {
    id: number;
    name: string;
    status: string;
    currency: string;
    audit_retention_days: number;
    closure_requested_at: string | null;
    closure_scheduled_for: string | null;
    closure_reason: string | null;
  };
  dataset_counts: {
    customers: number;
    invoices: number;
    payments: number;
    receipts: number;
    expenses: number;
    documents: number;
    audit_logs: number;
  };
  policy: {
    portability_guarantee: string;
    statutory_retention_guidance: string;
    closure_grace_days: number;
    closure_rules: string[];
  };
}

interface QueuedExportItem {
  id: number;
  uuid: string;
  resource: 'customers' | 'invoices' | string;
  format: 'csv' | 'xlsx' | string;
  status: 'queued' | 'processing' | 'ready' | 'failed' | 'expired' | string;
  filename: string | null;
  row_count: number;
  created_at: string;
  expires_at: string | null;
  user?: { id: number; name: string; email: string } | null;
}

export function DataOwnershipPage() {
  const navigate = useNavigate();
  const { business, role, user, setBusiness, refreshMe } = useAuth();
  const { pushToast } = useToast();
  const isOwner = role === 'owner' || (business && user && business.owner_id === user.id);

  const [overview, setOverview] = useState<OwnershipOverviewPayload | null>(null);
  const [exportJobs, setExportJobs] = useState<QueuedExportItem[]>([]);
  const [retentionDays, setRetentionDays] = useState('2555');
  const [loading, setLoading] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [exportCardTarget, setExportCardTarget] = useState<{
    key: string;
    title: string;
    endpoint: string;
    baseFilename: string;
  } | null>(null);
  const [savingRetention, setSavingRetention] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  // Closure / Purge Modals
  const [showClosureModal, setShowClosureModal] = useState(false);
  const [closureConfirmName, setClosureConfirmName] = useState('');
  const [closureReason, setClosureReason] = useState('');
  const [submittingClosure, setSubmittingClosure] = useState(false);

  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeConfirmName, setPurgeConfirmName] = useState('');
  const [exportAcknowledged, setExportAcknowledged] = useState(false);
  const [purging, setPurging] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<OwnershipOverviewPayload>('/ownership'),
      apiFetch<{ export_jobs: QueuedExportItem[] }>('/exports/jobs').catch(() => ({
        export_jobs: [] as QueuedExportItem[],
      })),
    ])
      .then(([res, jobsRes]) => {
        if (!active) return;
        setOverview(res);
        setExportJobs(jobsRes.export_jobs);
        setRetentionDays(String(res.organization.audit_retention_days || 2555));
      })
      .catch((err) => {
        if (!active) return;
        pushToast({
          title: err instanceof ApiError ? err.message : 'Unable to load ownership details.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick, pushToast]);

  const downloadExport = async (key: string, endpoint: string, fallbackFilename: string) => {
    setDownloadingKey(key);
    try {
      await downloadAuthorizedExport(endpoint, fallbackFilename);
      pushToast({ title: `Downloaded ${fallbackFilename}.`, severity: 'success' });
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Unable to download export.',
        severity: 'error',
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleSaveRetention = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRetention(true);
    try {
      const res = await apiFetch<{ business: Business }>('/ownership/retention', {
        method: 'PUT',
        body: JSON.stringify({ audit_retention_days: parseInt(retentionDays, 10) || 2555 }),
      });
      setBusiness(res.business);
      pushToast({ title: 'Data & audit retention policy updated.', severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Failed to update retention policy.',
        severity: 'error',
      });
    } finally {
      setSavingRetention(false);
    }
  };

  const handleRequestClosure = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingClosure(true);
    try {
      const res = await apiFetch<{
        business: Business;
        organizations: OrganizationSummary[];
        message: string;
      }>('/ownership/closure/request', {
        method: 'POST',
        body: JSON.stringify({
          confirm_business_name: closureConfirmName,
          reason: closureReason || null,
        }),
      });
      setBusiness(res.business, res.organizations);
      setShowClosureModal(false);
      setClosureConfirmName('');
      setClosureReason('');
      pushToast({ title: res.message, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Could not schedule closure.',
        severity: 'error',
      });
    } finally {
      setSubmittingClosure(false);
    }
  };

  const handleCancelClosure = async () => {
    try {
      const res = await apiFetch<{
        business: Business;
        organizations: OrganizationSummary[];
        message: string;
      }>('/ownership/closure/cancel', { method: 'POST' });
      setBusiness(res.business, res.organizations);
      pushToast({ title: res.message, severity: 'success' });
      setReloadTick((t) => t + 1);
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Could not cancel closure.',
        severity: 'error',
      });
    }
  };

  const handlePurgeOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    setPurging(true);
    try {
      await apiFetch('/ownership/closure/purge', {
        method: 'DELETE',
        body: JSON.stringify({
          confirm_business_name: purgeConfirmName,
          export_acknowledged: exportAcknowledged,
        }),
      });
      setShowPurgeModal(false);
      await refreshMe();
      navigate('/', { replace: true });
    } catch (err) {
      pushToast({
        title: err instanceof ApiError ? err.message : 'Unable to permanently delete workspace.',
        severity: 'error',
      });
    } finally {
      setPurging(false);
    }
  };

  if (loading || !overview) {
    return <PageLoader label="Loading data portability & ownership controls..." />;
  }

  const counts = overview.dataset_counts;
  const isPendingClosure = overview.organization.status === 'pending_closure';

  const exportCards = [
    {
      key: 'customers',
      title: 'Customers Directory',
      count: `${counts.customers} records`,
      desc: 'Contacts, company names, TINs, credit limits, and payment terms.',
      icon: Users,
      endpoint: '/exports/customers.csv',
      filename: `${brandSlug()}-customers-${overview.organization.id}.csv`,
      tabular: true,
    },
    {
      key: 'invoices',
      title: 'Invoices & Quotes',
      count: `${counts.invoices} records`,
      desc: 'All invoices, tax breakdowns, balances, and lifecycle statuses.',
      icon: FileSpreadsheet,
      endpoint: '/exports/invoices.csv',
      filename: `${brandSlug()}-invoices-${overview.organization.id}.csv`,
      tabular: true,
    },
    {
      key: 'transactions',
      title: 'Transactions & Payments',
      count: `${counts.payments} records`,
      desc: 'Verified payments, Paystack/transfer references, and receipt numbers.',
      icon: Receipt,
      endpoint: '/exports/transactions.csv',
      filename: `${brandSlug()}-transactions-${overview.organization.id}.csv`,
      tabular: true,
    },
    {
      key: 'expenses',
      title: 'Operating Expenses',
      count: `${counts.expenses} records`,
      desc: 'All expense entries, categories, vendors, tax, and approval statuses.',
      icon: Wallet,
      endpoint: '/exports/expenses.csv',
      filename: `${brandSlug()}-expenses-${overview.organization.id}.csv`,
      tabular: true,
    },
    {
      key: 'financial_report',
      title: 'Financial Statement Summary',
      count: 'P&L, Cashflow & AR',
      desc: 'Summary of invoiced revenue, collections, expenses, and net cashflow.',
      icon: FileSpreadsheet,
      endpoint: '/exports/financial-report.csv',
      filename: `${brandSlug()}-financial-statement-${overview.organization.id}.csv`,
      tabular: true,
    },
    {
      key: 'documents',
      title: 'Company Document Vault (ZIP)',
      count: `${counts.documents} files`,
      desc: 'Every uploaded contract, LPO, receipt, and tax document plus manifest.',
      icon: FolderArchive,
      endpoint: '/exports/documents.zip',
      filename: `${brandSlug()}-company-documents-${overview.organization.id}.zip`,
      tabular: false,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Export & Business Ownership"
        subtitle="Zero lock-in portability: download any financial dataset, company document archive, or full workspace snapshot anytime."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={orgPath(business?.uuid, '/reports')} className={BTN_SECONDARY}>
              VAT / WHT Tax Reports
            </Link>
            <Link to={orgPath(business?.uuid, '/audit-logs')} className={BTN_SECONDARY}>
              Audit &amp; Activity Logs ({counts.audit_logs})
            </Link>
          </div>
        }
      />

      {isPendingClosure && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-xs text-rose-900">
          <div>
            <p className="font-bold">Account Closure Scheduled</p>
            <p className="mt-0.5">
              Permanent deletion is scheduled for{' '}
              <strong>{formatDate(overview.organization.closure_scheduled_for)}</strong>. You can still export all records or cancel closure below.
            </p>
          </div>
          {isOwner && (
            <button type="button" onClick={() => void handleCancelClosure()} className={BTN_PRIMARY}>
              Cancel Closure &amp; Restore
            </button>
          )}
        </div>
      )}

      {/* Full Organization Archive Hero */}
      <div className="rounded-2xl bg-[#101828] px-6 py-6 text-white sm:flex sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B5D38] px-3 py-1 text-[11px] font-semibold text-white">
            <Archive className="h-3.5 w-3.5" />
            Complete Business Portability Package
          </div>
          <h2 className="mt-2.5 text-lg font-bold">
            Full Organization Data Export (ZIP)
          </h2>
          <p className="mt-1 text-xs text-[#B3B9C4]">
            {overview.policy.portability_guarantee} Includes organization settings (secrets redacted), all CSV datasets, all isolated Business OS tables (CRM, Sales Orders, Inventory, Operations, Approvals, Workflows), and every vault document.
          </p>
        </div>

        <div className="mt-4 shrink-0 sm:mt-0">
          <button
            type="button"
            disabled={!isOwner || downloadingKey === 'full_archive'}
            onClick={() =>
              void downloadExport(
                'full_archive',
                '/exports/full-archive.zip',
                `${brandSlug()}-full-export-${overview.organization.id}.zip`
              )
            }
            className={BTN_MINT}
          >
            <Download className="h-4 w-4" />
            {downloadingKey === 'full_archive'
              ? 'Preparing Full Archive...'
              : 'Download Full Organization ZIP'}
          </button>
          {!isOwner && (
            <p className="mt-1 text-right text-[11px] text-[#D0D5DD]">Owner / Admin access required</p>
          )}
        </div>
      </div>

      {/* Individual Dataset Exports */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exportCards.map((item) => {
          const Icon = item.icon;
          const busy = downloadingKey === item.key;
          return (
            <div key={item.key} className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F6F8] text-[#101828]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#667085]">
                    {item.count}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#101828]">{item.title}</h3>
                <p className="mt-1 text-xs text-[#667085]">{item.desc}</p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (item.tabular) {
                    setExportCardTarget({
                      key: item.key,
                      title: `Export ${item.title}`,
                      endpoint: item.endpoint,
                      baseFilename: item.filename.replace(/\.csv$/, ''),
                    });
                  } else {
                    void downloadExport(item.key, item.endpoint, item.filename);
                  }
                }}
                className={`${BTN_SECONDARY} mt-4 w-full`}
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? 'Exporting...' : 'Download'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Background / Queued Exports */}
      {exportJobs.length > 0 && (
        <div className={`${CARD_CLASS} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECF0] px-5 py-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#0B5D38]" />
              <div>
                <h2 className="text-sm font-bold text-[#101828]">Recent Queued Exports</h2>
                <p className="text-[11px] text-[#667085]">
                  Large exports processed in the background remain downloadable for 48 hours.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className={`${BTN_SECONDARY} !px-3 !py-1.5 text-xs`}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
          <div className="divide-y divide-[#EAECF0]">
            {exportJobs.map((job) => {
              const busy = downloadingKey === `job_${job.uuid}`;
              const statusBadge =
                job.status === 'ready'
                  ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                  : job.status === 'failed' || job.status === 'expired'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';
              return (
                <div
                  key={job.uuid}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold capitalize text-[#101828]">
                        {job.resource} ({job.format.toUpperCase()})
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusBadge}`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#667085]">
                      {job.row_count.toLocaleString()} row(s) • Requested {formatDate(job.created_at)}
                      {job.expires_at && job.status === 'ready'
                        ? ` • Expires ${formatDate(job.expires_at)}`
                        : ''}
                    </p>
                  </div>
                  {job.status === 'ready' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void downloadExport(
                          `job_${job.uuid}`,
                          `/exports/jobs/${job.uuid}/download`,
                          job.filename ?? `${brandSlug()}-${job.resource}.${job.format}`
                        )
                      }
                      className={`${BTN_SECONDARY} !px-3 !py-1.5 text-xs`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {busy ? 'Downloading...' : 'Download'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Retention, Closure & Deletion Governance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className={`${CARD_CLASS} space-y-4 p-6`}>
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#0B5D38]" />
            <h2 className="text-base font-bold text-[#101828]">
              Retention &amp; Deletion Policy
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[#4B5563]">
            {overview.policy.statutory_retention_guidance}
          </p>
          <ul className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 text-xs text-[#4B5563]">
            {overview.policy.closure_rules.map((rule, idx) => (
              <li key={idx} className="flex gap-2">
                <span className="font-bold text-[#101828]">{idx + 1}.</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>

          <form onSubmit={(e) => void handleSaveRetention(e)} className="flex flex-wrap items-end gap-3 pt-2">
            <div className="flex-1 min-w-[200px]">
              <label className={LABEL_CLASS}>Audit Log &amp; Compliance Retention Window</label>
              <select
                disabled={!isOwner}
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="365">1 Year (365 days)</option>
                <option value="1095">3 Years (1,095 days)</option>
                <option value="2555">7 Years — CAMA / FIRS Statutory Default (2,555 days)</option>
                <option value="3650">10 Years (3,650 days)</option>
              </select>
            </div>
            {isOwner && (
              <button type="submit" disabled={savingRetention} className={BTN_PRIMARY}>
                {savingRetention ? 'Saving...' : 'Save Retention Policy'}
              </button>
            )}
          </form>
        </div>

        {/* Account Closure & Permanent Deletion */}
        <div className={`${CARD_CLASS} flex flex-col justify-between border-rose-200/80 p-6`}>
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-bold">Account Closure &amp; Permanent Deletion</h2>
            </div>
            <p className="text-xs leading-relaxed text-[#4B5563]">
              We recommend downloading the <strong>Full Organization Data Export (ZIP)</strong> before closing your workspace. You can either schedule a reversible 30-day closure or immediately delete the workspace and drop its isolated tenant schema (<code className="rounded bg-[#F5F6F8] px-1 py-0.5 text-[11px]">tenant_{overview.organization.id}</code>).
            </p>
          </div>

          {isOwner ? (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#F0F1F3] pt-4">
              {!isPendingClosure && (
                <button
                  type="button"
                  onClick={() => setShowClosureModal(true)}
                  className={BTN_SECONDARY}
                >
                  Schedule 30-Day Closure
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPurgeModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Permanently Delete Organization
              </button>
            </div>
          ) : (
            <p className="mt-4 text-xs text-[#667085]">
              Only the organization owner ({business?.name}) can initiate closure or permanent deletion.
            </p>
          )}
        </div>
      </div>

      {/* 30-Day Closure Modal */}
      <ModalDialog
        open={showClosureModal}
        onClose={() => setShowClosureModal(false)}
        title="Schedule 30-Day Account Closure"
        subtitle="Your workspace remains accessible for exports and cancellation for 30 days."
      >
        <form onSubmit={(e) => void handleRequestClosure(e)} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>
              Type <strong>{overview.organization.name}</strong> to confirm *
            </label>
            <input
              required
              value={closureConfirmName}
              onChange={(e) => setClosureConfirmName(e.target.value)}
              className={INPUT_CLASS}
              placeholder={overview.organization.name}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Reason for Closing (Optional)</label>
            <textarea
              rows={3}
              value={closureReason}
              onChange={(e) => setClosureReason(e.target.value)}
              className={INPUT_CLASS}
              placeholder="Seasonal pause, migrating accounting workspace, etc."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowClosureModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submittingClosure} className={BTN_PRIMARY}>
              {submittingClosure ? 'Scheduling...' : 'Confirm 30-Day Closure'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Permanent Purge Modal */}
      <ModalDialog
        open={showPurgeModal}
        onClose={() => setShowPurgeModal(false)}
        title="Permanently Delete Organization"
        subtitle="Irreversible action: drops tenant schema, vault files, invoices, and customer records."
      >
        <form onSubmit={(e) => void handlePurgeOrganization(e)} className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            This action cannot be undone. Make sure you have already downloaded your{' '}
            <strong>Full Organization ZIP</strong>.
          </div>
          <div>
            <label className={LABEL_CLASS}>
              Type <strong>{overview.organization.name}</strong> to confirm permanent deletion *
            </label>
            <input
              required
              value={purgeConfirmName}
              onChange={(e) => setPurgeConfirmName(e.target.value)}
              className={INPUT_CLASS}
              placeholder={overview.organization.name}
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-[#101828]">
            <input
              type="checkbox"
              required
              checked={exportAcknowledged}
              onChange={(e) => setExportAcknowledged(e.target.checked)}
              className="mt-0.5 rounded accent-[#0B5D38]"
            />
            <span>
              I have exported any required business/tax records and understand all workspace data will be permanently erased.
            </span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPurgeModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={purging || !exportAcknowledged}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {purging ? 'Deleting Workspace...' : 'Delete Permanently'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ExportFormatModal
        open={exportCardTarget !== null}
        onClose={() => setExportCardTarget(null)}
        title={exportCardTarget?.title ?? 'Choose Export Format'}
        onExport={async (format: SpreadsheetExportFormat) => {
          if (!exportCardTarget) return;
          await downloadExport(
            exportCardTarget.key,
            `${exportCardTarget.endpoint}?format=${format}`,
            `${exportCardTarget.baseFilename}.${format}`
          );
        }}
      />
    </div>
  );
}
