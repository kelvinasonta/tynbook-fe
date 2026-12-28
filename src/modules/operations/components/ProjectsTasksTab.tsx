import { Briefcase, FolderKanban, Plus } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { BTN_PRIMARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { formatDate, formatNaira } from '@shared/utils/format';
import {
  NEXT_TASK_STATUS,
  PRIORITY_STYLE,
  TASK_STATUS_LABEL,
  TASK_STATUS_STYLE,
} from '../types';
import type { OperationsState } from '../hooks/useOperationsState';

export function ProjectsTasksTab({ state }: { state: OperationsState }) {
  const taskStatusFilterId = useId();
  const taskProjectFilterId = useId();

  const {
    projects,
    tasks,
    employeeNameMap,
    taskStatusFilter,
    setTaskStatusFilter,
    taskProjectFilter,
    setTaskProjectFilter,
    setShowProjectModal,
    setShowTaskModal,
    busyTaskId,
    handleCycleTaskStatus,
  } = state;

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#101828]">Projects</h2>
          <button
            type="button"
            onClick={() => setShowProjectModal(true)}
            className="text-xs font-semibold text-[#0B5D38] hover:underline"
          >
            + Add Project
          </button>
        </div>
        {projects.length === 0 ? (
          <div className={CARD_CLASS}>
            <EmptyState
              compact
              icon={FolderKanban}
              title="No projects yet"
              description="Create a project to organize deliverables, team tasks, and budgets."
              action={
                <button
                  type="button"
                  onClick={() => setShowProjectModal(true)}
                  className={BTN_PRIMARY}
                >
                  <Plus className="h-4 w-4" /> New Project
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((proj) => (
              <div key={proj.id} className={`${CARD_CLASS} p-5`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#101828]">{proj.name}</h3>
                    {proj.code && (
                      <div className="font-mono text-[11px] text-[#667085]">{proj.code}</div>
                    )}
                  </div>
                  <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                    {proj.status.replace(/_/g, ' ')}
                  </span>
                </div>
                {proj.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-[#667085]">{proj.description}</p>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-[#EAECF0] pt-3 text-xs">
                  <span className="text-[#667085] tabular-nums">
                    {proj.tasks_count ?? 0} task(s)
                  </span>
                  <span className="font-semibold text-[#101828] tabular-nums">
                    {formatNaira(proj.budget_kobo)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className={`${CARD_CLASS} p-4`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={taskStatusFilterId} className={LABEL_CLASS}>
                Filter Tasks by Status
              </label>
              <select
                id={taskStatusFilterId}
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label htmlFor={taskProjectFilterId} className={LABEL_CLASS}>
                Filter Tasks by Project
              </label>
              <select
                id={taskProjectFilterId}
                value={taskProjectFilter}
                onChange={(e) => setTaskProjectFilter(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
          <div tabIndex={0} role="region" aria-label="Operational tasks" className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Task</th>
                  <th className="whitespace-nowrap px-4 py-3">Project</th>
                  <th className="whitespace-nowrap px-4 py-3">Assignee</th>
                  <th className="whitespace-nowrap px-4 py-3">Priority</th>
                  <th className="whitespace-nowrap px-4 py-3">Due Date</th>
                  <th className="whitespace-nowrap px-4 py-3">Status</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Advance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF0]">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        compact
                        icon={Briefcase}
                        tone="neutral"
                        title="No tasks found"
                        description="Assign a new operational task or adjust your status and project filters."
                        action={
                          <button
                            type="button"
                            onClick={() => setShowTaskModal(true)}
                            className={BTN_PRIMARY}
                          >
                            <Plus className="h-4 w-4" /> New Task
                          </button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => {
                    const nextStatus = NEXT_TASK_STATUS[task.status];
                    return (
                      <tr key={task.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#101828]">{task.title}</div>
                          {task.description && (
                            <div className="line-clamp-1 text-xs text-[#667085]">
                              {task.description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">
                          {task.project ? task.project.name : 'General'}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">
                          {task.assignee_id
                            ? employeeNameMap.get(task.assignee_id) ?? `User #${task.assignee_id}`
                            : 'Unassigned'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              PRIORITY_STYLE[task.priority] ?? PRIORITY_STYLE.medium
                            }`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                          {formatDate(task.due_date)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              TASK_STATUS_STYLE[task.status]
                            }`}
                          >
                            {TASK_STATUS_LABEL[task.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={busyTaskId === task.id}
                            onClick={() => handleCycleTaskStatus(task)}
                            className="rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB] disabled:opacity-50"
                          >
                            {busyTaskId === task.id
                              ? 'Updating...'
                              : `Move to ${TASK_STATUS_LABEL[nextStatus]}`}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
