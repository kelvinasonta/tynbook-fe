import {
  BellRing,
  Briefcase,
  ClipboardCheck,
  FolderKanban,
  Megaphone,
  Plus,
  Users,
} from 'lucide-react';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_MINT, BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { ApprovalsTab } from '../components/ApprovalsTab';
import { OperationsOrgModals } from '../components/OperationsOrgModals';
import {
  OperationsDisabledBanner,
  OperationsLoadingSkeleton,
} from '../components/OperationsPageStates';
import { OperationsWorkModals } from '../components/OperationsWorkModals';
import { ProjectsTasksTab } from '../components/ProjectsTasksTab';
import {
  AnnouncementsCalendarTab,
  WorkforceTab,
} from '../components/WorkforceAndCalendarTabs';
import { useOperationsState } from '../hooks/useOperationsState';

export function OperationsPage() {
  const state = useOperationsState();
  const {
    business,
    activeTab,
    setActiveTab,
    loading,
    moduleDisabled,
    enablingModule,
    overview,
    projects,
    employees,
    handleEnableModule,
    setShowAnnouncementModal,
    setShowApprovalModal,
    setShowProjectModal,
    setShowTaskModal,
  } = state;

  if (loading) {
    return <OperationsLoadingSkeleton />;
  }

  if (moduleDisabled) {
    return (
      <OperationsDisabledBanner
        businessUuid={business?.uuid}
        enablingModule={enablingModule}
        onEnable={handleEnableModule}
      />
    );
  }

  const summary = overview?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations & Workforce"
        subtitle="Coordinate projects, team tasks, internal approvals, departments, announcements, and deadlines."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowAnnouncementModal(true)}
              className={BTN_SECONDARY}
            >
              <Megaphone className="h-4 w-4 text-[#667085]" /> Post Announcement
            </button>
            <button
              type="button"
              onClick={() => setShowApprovalModal(true)}
              className={BTN_SECONDARY}
            >
              <ClipboardCheck className="h-4 w-4 text-[#667085]" /> Request Approval
            </button>
            <button
              type="button"
              onClick={() => setShowProjectModal(true)}
              className={BTN_MINT}
            >
              <FolderKanban className="h-4 w-4" /> New Project
            </button>
            <button
              type="button"
              onClick={() => setShowTaskModal(true)}
              className={BTN_PRIMARY}
            >
              <Plus className="h-4 w-4" /> New Task
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Active Projects</span>
            <FolderKanban className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {summary?.active_projects_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {projects.length} total project(s)
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Open Tasks</span>
            <Briefcase className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {summary?.open_tasks_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            {summary?.my_open_tasks_count ?? 0} assigned to you
          </div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-amber-700">
            <span>Pending Approvals</span>
            <BellRing className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
            {summary?.pending_approvals_count ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#667085]">Awaiting reviewer sign-off</div>
        </div>

        <div className={`${CARD_CLASS} p-5`}>
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Workforce &amp; Depts</span>
            <Users className="h-4 w-4 text-[#667085]" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-[#101828] tabular-nums">
            {employees.length}
          </div>
          <div className="mt-1 text-xs text-[#667085] tabular-nums">
            Across {summary?.departments_count ?? 0} department(s)
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
        {(
          [
            { id: 'projects_tasks', label: 'Projects & Tasks' },
            { id: 'approvals', label: `Approvals Inbox (${summary?.pending_approvals_count ?? 0})` },
            { id: 'workforce', label: 'Workforce & Departments' },
            { id: 'announcements_calendar', label: 'Announcements & Calendar' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#0B5D38] text-white'
                : 'bg-[#F9FAFB] text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'projects_tasks' && <ProjectsTasksTab state={state} />}
      {activeTab === 'approvals' && <ApprovalsTab state={state} />}
      {activeTab === 'workforce' && <WorkforceTab state={state} />}
      {activeTab === 'announcements_calendar' && <AnnouncementsCalendarTab state={state} />}

      <OperationsWorkModals state={state} />
      <OperationsOrgModals state={state} />
    </div>
  );
}
