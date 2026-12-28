import { CheckCircle2, FolderKanban, Settings, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { orgPath } from '@shared/utils/workspaceRoute';

export function OperationsLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading operations workspace">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-60 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-[#F2F4F7]" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-9 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
          <div className="h-9 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-4 w-4 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
            <div className="h-7 w-16 animate-pulse rounded bg-[#F2F4F7]" />
            <div className="h-3 w-32 animate-pulse rounded bg-[#F2F4F7]" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-9 w-36 animate-pulse rounded-lg bg-[#F2F4F7]" />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className={`${CARD_CLASS} space-y-3 p-5`}>
            <div className="flex items-start justify-between gap-2">
              <div className="h-4 w-36 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
            </div>
            <div className="h-3 w-full animate-pulse rounded bg-[#F2F4F7]" />
            <div className="flex items-center justify-between border-t border-[#EAECF0] pt-3">
              <div className="h-3 w-20 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
            </div>
          </div>
        ))}
      </div>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        <div className="divide-y divide-[#EAECF0] px-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 py-3.5">
              <div className="h-4 w-44 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-3.5 w-24 animate-pulse rounded bg-[#F2F4F7]" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-[#F2F4F7]" />
              <div className="h-7 w-28 animate-pulse rounded-lg bg-[#F2F4F7]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OperationsDisabledBanner({
  businessUuid,
  enablingModule,
  onEnable,
}: {
  businessUuid?: string;
  enablingModule: boolean;
  onEnable: () => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations & Workforce"
        subtitle="Projects, tasks, approvals inbox, departments, announcements, and schedule."
      />
      <div className={`${CARD_CLASS} mx-auto max-w-2xl p-8`}>
        <div className="flex flex-col items-start gap-4 sm:flex-row">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAECF0] bg-[#F9FAFB] text-[#101828]">
            <FolderKanban className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              <ShieldAlert className="h-3.5 w-3.5" /> Module Disabled
            </div>
            <h2 className="text-lg font-bold text-[#101828]">
              Business Operations module is disabled
            </h2>
            <p className="text-sm text-[#667085]">
              Enable Business Operations to manage projects, assign team tasks, review internal
              approvals, and coordinate company announcements.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={enablingModule}
                onClick={onEnable}
                className={BTN_PRIMARY}
              >
                <CheckCircle2 className="h-4 w-4" />
                {enablingModule ? 'Enabling...' : 'Enable Operations Module'}
              </button>
              <Link to={orgPath(businessUuid, '/settings')} className={BTN_SECONDARY}>
                <Settings className="h-4 w-4 text-[#667085]" /> Settings
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
