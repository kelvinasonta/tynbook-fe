import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import type { TaskPriority } from '../types';
import type { OperationsState } from '../hooks/useOperationsState';

export function OperationsWorkModals({ state }: { state: OperationsState }) {
  const projNameId = useId();
  const projCodeId = useId();
  const projDeptIdField = useId();
  const projStatusId = useId();
  const projBudgetId = useId();
  const projDueId = useId();
  const projDescId = useId();

  const taskTitleId = useId();
  const taskProjIdField = useId();
  const taskAssigneeIdField = useId();
  const taskPriorityId = useId();
  const taskDueId = useId();
  const taskDescId = useId();

  const appTitleId = useId();
  const appSubjectTypeId = useId();
  const appSubjectIdField = useId();
  const appAmountId = useId();
  const appReviewerIdField = useId();
  const appDescId = useId();
  const decisionNoteId = useId();

  const {
    departments,
    projects,
    employees,
    showProjectModal,
    setShowProjectModal,
    projName,
    setProjName,
    projCode,
    setProjCode,
    projDeptId,
    setProjDeptId,
    projStatus,
    setProjStatus,
    projBudget,
    setProjBudget,
    projDueDate,
    setProjDueDate,
    projDesc,
    setProjDesc,
    projSaving,
    handleCreateProject,
    showTaskModal,
    setShowTaskModal,
    taskTitle,
    setTaskTitle,
    taskProjectId,
    setTaskProjectId,
    taskAssigneeId,
    setTaskAssigneeId,
    taskPriority,
    setTaskPriority,
    taskDueDate,
    setTaskDueDate,
    taskDesc,
    setTaskDesc,
    taskSaving,
    handleCreateTask,
    showApprovalModal,
    setShowApprovalModal,
    appTitle,
    setAppTitle,
    appSubjectType,
    setAppSubjectType,
    appSubjectId,
    setAppSubjectId,
    appAmountNaira,
    setAppAmountNaira,
    appReviewerId,
    setAppReviewerId,
    appDesc,
    setAppDesc,
    appSaving,
    handleCreateApproval,
    decideTarget,
    setDecideTarget,
    decisionNote,
    setDecisionNote,
    deciding,
    handleDecideApproval,
  } = state;

  return (
    <>
      <ModalDialog
        open={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        title="New Project"
        subtitle="Create a project to group tasks and track budgets."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projNameId} className={LABEL_CLASS}>
                Project Name *
              </label>
              <input
                id={projNameId}
                type="text"
                required
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={projCodeId} className={LABEL_CLASS}>
                Code (optional)
              </label>
              <input
                id={projCodeId}
                type="text"
                value={projCode}
                onChange={(e) => setProjCode(e.target.value)}
                placeholder="PRJ-01"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projDeptIdField} className={LABEL_CLASS}>
                Department
              </label>
              <select
                id={projDeptIdField}
                value={projDeptId}
                onChange={(e) => setProjDeptId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={projStatusId} className={LABEL_CLASS}>
                Status
              </label>
              <select
                id={projStatusId}
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={projBudgetId} className={LABEL_CLASS}>
                Budget (₦)
              </label>
              <input
                id={projBudgetId}
                type="number"
                min="0"
                step="0.01"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={projDueId} className={LABEL_CLASS}>
                Target Due Date
              </label>
              <input
                id={projDueId}
                type="date"
                value={projDueDate}
                onChange={(e) => setProjDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={projDescId} className={LABEL_CLASS}>
              Description
            </label>
            <textarea
              id={projDescId}
              rows={3}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowProjectModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={projSaving} className={BTN_PRIMARY}>
              {projSaving ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        title="New Task"
        subtitle="Assign an operational task to a team member."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label htmlFor={taskTitleId} className={LABEL_CLASS}>
              Task Title *
            </label>
            <input
              id={taskTitleId}
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Reconcile Q4 Lagos vendor invoices"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={taskProjIdField} className={LABEL_CLASS}>
                Project
              </label>
              <select
                id={taskProjIdField}
                value={taskProjectId}
                onChange={(e) => setTaskProjectId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">General (no project)</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={taskAssigneeIdField} className={LABEL_CLASS}>
                Assignee
              </label>
              <select
                id={taskAssigneeIdField}
                value={taskAssigneeId}
                onChange={(e) => setTaskAssigneeId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {employees.map((emp) => (
                  <option key={emp.user_id} value={String(emp.user_id)}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={taskPriorityId} className={LABEL_CLASS}>
                Priority
              </label>
              <select
                id={taskPriorityId}
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className={INPUT_CLASS}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label htmlFor={taskDueId} className={LABEL_CLASS}>
                Due Date
              </label>
              <input
                id={taskDueId}
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={taskDescId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={taskDescId}
              rows={3}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowTaskModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={taskSaving} className={BTN_PRIMARY}>
              {taskSaving ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        title="Request Approval"
        subtitle="Route a spend, procurement, or operational request for review."
      >
        <form onSubmit={handleCreateApproval} className="space-y-4">
          <div>
            <label htmlFor={appTitleId} className={LABEL_CLASS}>
              Request Title *
            </label>
            <input
              id={appTitleId}
              type="text"
              required
              value={appTitle}
              onChange={(e) => setAppTitle(e.target.value)}
              placeholder="e.g. Approve Diesel Purchase for Abuja Branch"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={appSubjectTypeId} className={LABEL_CLASS}>
                Category / Type
              </label>
              <input
                id={appSubjectTypeId}
                type="text"
                value={appSubjectType}
                onChange={(e) => setAppSubjectType(e.target.value)}
                placeholder="purchase, expense, travel"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={appSubjectIdField} className={LABEL_CLASS}>
                Reference ID
              </label>
              <input
                id={appSubjectIdField}
                type="number"
                min="1"
                value={appSubjectId}
                onChange={(e) => setAppSubjectId(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={appAmountId} className={LABEL_CLASS}>
                Amount (₦)
              </label>
              <input
                id={appAmountId}
                type="number"
                min="0"
                step="0.01"
                value={appAmountNaira}
                onChange={(e) => setAppAmountNaira(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={appReviewerIdField} className={LABEL_CLASS}>
              Designated Reviewer
            </label>
            <select
              id={appReviewerIdField}
              value={appReviewerId}
              onChange={(e) => setAppReviewerId(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">Workspace Owner / Any Approver</option>
              {employees.map((emp) => (
                <option key={emp.user_id} value={String(emp.user_id)}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={appDescId} className={LABEL_CLASS}>
              Justification
            </label>
            <textarea
              id={appDescId}
              rows={3}
              value={appDesc}
              onChange={(e) => setAppDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowApprovalModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={appSaving} className={BTN_PRIMARY}>
              {appSaving ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={decideTarget !== null}
        onClose={() => setDecideTarget(null)}
        title={
          decideTarget
            ? `${decideTarget.decision === 'approved' ? 'Approve' : 'Reject'} Request`
            : 'Approval Decision'
        }
        subtitle={decideTarget?.approval.title}
      >
        <form onSubmit={handleDecideApproval} className="space-y-4">
          <div className={`${SUBTLE_PANEL_CLASS} p-3 text-xs text-[#4B5563]`}>
            You are about to mark this request as{' '}
            <span className="font-bold capitalize text-[#101828]">
              {decideTarget?.decision}
            </span>
            .
          </div>

          <div>
            <label htmlFor={decisionNoteId} className={LABEL_CLASS}>
              Decision Note (optional)
            </label>
            <textarea
              id={decisionNoteId}
              rows={3}
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder="Add rationale or instructions..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDecideTarget(null)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={deciding} className={BTN_PRIMARY}>
              {deciding ? 'Recording...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
