import { CalendarDays, Megaphone, Pencil, Pin, Plus, Users } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import { BTN_SECONDARY, CARD_CLASS, INPUT_CLASS } from '@shared/components/uiStyles';
import { formatDate } from '@shared/utils/format';
import { PRIORITY_STYLE } from '../types';
import type { OperationsState } from '../hooks/useOperationsState';

export function WorkforceTab({ state }: { state: OperationsState }) {
  const { departments, employees, setShowDeptModal, openEditEmployeeModal } = state;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#101828]">Departments</h2>
        <button
          type="button"
          onClick={() => setShowDeptModal(true)}
          className={BTN_SECONDARY}
        >
          <Plus className="h-4 w-4 text-[#667085]" /> New Department
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.length === 0 ? (
          <div className={`${CARD_CLASS} col-span-full`}>
            <EmptyState
              compact
              icon={Users}
              tone="neutral"
              title="No departments defined yet"
              description="Organize your workforce into functional teams with dedicated leads."
              action={
                <button
                  type="button"
                  onClick={() => setShowDeptModal(true)}
                  className={BTN_SECONDARY}
                >
                  <Plus className="h-4 w-4 text-[#667085]" /> New Department
                </button>
              }
            />
          </div>
        ) : (
          departments.map((dept) => (
            <div key={dept.id} className={`${CARD_CLASS} p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">{dept.name}</h3>
                  <div className="font-mono text-xs text-[#667085]">{dept.code}</div>
                </div>
                <span className="rounded-full bg-[#F9FAFB] px-2.5 py-0.5 text-xs font-semibold text-[#101828] tabular-nums">
                  {dept.employees_count ?? 0} staff
                </span>
              </div>
              {dept.description && (
                <p className="mt-2 text-xs text-[#667085]">{dept.description}</p>
              )}
              <div className="mt-3 border-t border-[#EAECF0] pt-2.5 text-xs text-[#667085]">
                Lead: <span className="font-medium text-[#101828]">{dept.manager?.name ?? 'Unassigned'}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div className="border-b border-[#EAECF0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#101828]">Employee Directory</h2>
        </div>
        <div tabIndex={0} role="region" aria-label="Employee directory" className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Employee</th>
                <th className="whitespace-nowrap px-4 py-3">Department</th>
                <th className="whitespace-nowrap px-4 py-3">Job Title &amp; Code</th>
                <th className="whitespace-nowrap px-4 py-3">Type</th>
                <th className="whitespace-nowrap px-4 py-3">Joined</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {employees.map((emp) => (
                <tr key={emp.user_id} className="hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#101828]">{emp.name}</div>
                    <div className="text-xs text-[#667085]">{emp.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">
                    {emp.department ? `${emp.department.name} (${emp.department.code})` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-[#101828]">{emp.job_title || emp.role}</div>
                    {emp.employee_code && (
                      <div className="font-mono text-[#667085]">{emp.employee_code}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4B5563]">
                      {emp.employment_type.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#667085] tabular-nums">
                    {formatDate(emp.joined_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditEmployeeModal(emp)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101828] hover:bg-[#F9FAFB]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#667085]" /> Edit Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AnnouncementsCalendarTab({ state }: { state: OperationsState }) {
  const calendarTypeFilterId = useId();
  const {
    announcements,
    setShowAnnouncementModal,
    calendarEvents,
    calendarTypeFilter,
    setCalendarTypeFilter,
  } = state;

  const filteredCalendarEvents =
    calendarTypeFilter === 'all'
      ? calendarEvents
      : calendarEvents.filter((ev) => ev.type === calendarTypeFilter);

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#101828]">Company Announcements</h2>
          <button
            type="button"
            onClick={() => setShowAnnouncementModal(true)}
            className={BTN_SECONDARY}
          >
            <Megaphone className="h-4 w-4 text-[#667085]" /> New Announcement
          </button>
        </div>
        {announcements.length === 0 ? (
          <div className={CARD_CLASS}>
            <EmptyState
              compact
              icon={Megaphone}
              tone="neutral"
              title="No announcements published yet"
              description="Broadcast company memos and updates to everyone in the workspace."
              action={
                <button
                  type="button"
                  onClick={() => setShowAnnouncementModal(true)}
                  className={BTN_SECONDARY}
                >
                  <Megaphone className="h-4 w-4 text-[#667085]" /> New Announcement
                </button>
              }
            />
          </div>
        ) : (
          announcements.map((ann) => (
            <div key={ann.id} className={`${CARD_CLASS} p-5`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-[#101828]">{ann.title}</h3>
                {ann.pinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F4FBF7] px-2.5 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                    <Pin className="h-3 w-3" /> Pinned
                  </span>
                )}
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-[#4B5563]">{ann.body}</p>
              <div className="mt-3 flex items-center justify-between border-t border-[#EAECF0] pt-2.5 text-xs text-[#667085]">
                <span>By {ann.author?.name ?? 'Team'}</span>
                <span className="tabular-nums">{formatDate(ann.published_at ?? ann.created_at)}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
            <CalendarDays className="h-4 w-4 text-[#667085]" /> Operational Schedule
          </h2>
          <div className="w-48">
            <label htmlFor={calendarTypeFilterId} className="sr-only">
              Filter calendar events
            </label>
            <select
              id={calendarTypeFilterId}
              value={calendarTypeFilter}
              onChange={(e) => setCalendarTypeFilter(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="all">All event types</option>
              <option value="task">Task Deadlines</option>
              <option value="approval">Pending Approvals</option>
              <option value="lead_follow_up">Lead Follow-ups</option>
              <option value="invoice">Invoice Due Dates</option>
            </select>
          </div>
        </div>

        <div className={`${CARD_CLASS} divide-y divide-[#EAECF0]`}>
          {filteredCalendarEvents.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarDays}
              tone="neutral"
              title="No upcoming events in the active window"
              description="Task deadlines, pending approvals, lead follow-ups, and invoice due dates will appear here."
            />
          ) : (
            filteredCalendarEvents.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-[#101828]">{ev.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                    <span className="rounded bg-[#F9FAFB] px-1.5 py-0.5 font-medium capitalize text-[#4B5563]">
                      {ev.type.replace(/_/g, ' ')}
                    </span>
                    <span className="capitalize">{ev.status.replace(/_/g, ' ')}</span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs font-semibold text-[#101828] tabular-nums">
                    {formatDate(ev.date)}
                  </div>
                  <span
                    className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                      PRIORITY_STYLE[ev.priority] ?? PRIORITY_STYLE.medium
                    }`}
                  >
                    {ev.priority}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
