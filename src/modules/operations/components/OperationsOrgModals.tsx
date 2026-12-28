import { UserCheck } from 'lucide-react';
import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import type { OperationsState } from '../hooks/useOperationsState';

export function OperationsOrgModals({ state }: { state: OperationsState }) {
  const deptNameId = useId();
  const deptCodeId = useId();
  const deptManagerIdField = useId();
  const deptDescId = useId();

  const empDeptIdField = useId();
  const empTitleId = useId();
  const empCodeId = useId();
  const empTypeId = useId();
  const empPhoneId = useId();
  const empJoinedId = useId();
  const empNotesId = useId();

  const annTitleId = useId();
  const annBodyId = useId();
  const annPinnedId = useId();

  const {
    departments,
    employees,
    showDeptModal,
    setShowDeptModal,
    deptName,
    setDeptName,
    deptCode,
    setDeptCode,
    deptManagerId,
    setDeptManagerId,
    deptDesc,
    setDeptDesc,
    deptSaving,
    handleCreateDepartment,
    editingEmployee,
    setEditingEmployee,
    empDeptId,
    setEmpDeptId,
    empTitle,
    setEmpTitle,
    empCode,
    setEmpCode,
    empType,
    setEmpType,
    empPhone,
    setEmpPhone,
    empJoinedAt,
    setEmpJoinedAt,
    empNotes,
    setEmpNotes,
    empSaving,
    handleSaveEmployeeProfile,
    showAnnouncementModal,
    setShowAnnouncementModal,
    annTitle,
    setAnnTitle,
    annBody,
    setAnnBody,
    annPinned,
    setAnnPinned,
    annSaving,
    handleCreateAnnouncement,
  } = state;

  return (
    <>
      <ModalDialog
        open={showDeptModal}
        onClose={() => setShowDeptModal(false)}
        title="New Department"
        subtitle="Organize your workforce into functional teams."
      >
        <form onSubmit={handleCreateDepartment} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={deptNameId} className={LABEL_CLASS}>
                Department Name *
              </label>
              <input
                id={deptNameId}
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder="e.g. Finance & Treasury"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={deptCodeId} className={LABEL_CLASS}>
                Code (optional)
              </label>
              <input
                id={deptCodeId}
                type="text"
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder="FIN-01"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={deptManagerIdField} className={LABEL_CLASS}>
              Department Lead
            </label>
            <select
              id={deptManagerIdField}
              value={deptManagerId}
              onChange={(e) => setDeptManagerId(e.target.value)}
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

          <div>
            <label htmlFor={deptDescId} className={LABEL_CLASS}>
              Description
            </label>
            <input
              id={deptDescId}
              type="text"
              value={deptDesc}
              onChange={(e) => setDeptDesc(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowDeptModal(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={deptSaving} className={BTN_PRIMARY}>
              {deptSaving ? 'Creating...' : 'Create Department'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={editingEmployee !== null}
        onClose={() => setEditingEmployee(null)}
        title={editingEmployee ? `Edit Profile — ${editingEmployee.name}` : 'Edit Employee Profile'}
        subtitle={editingEmployee?.email}
      >
        <form onSubmit={handleSaveEmployeeProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empDeptIdField} className={LABEL_CLASS}>
                Department
              </label>
              <select
                id={empDeptIdField}
                value={empDeptId}
                onChange={(e) => setEmpDeptId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={empTypeId} className={LABEL_CLASS}>
                Employment Type
              </label>
              <select
                id={empTypeId}
                value={empType}
                onChange={(e) =>
                  setEmpType(
                    e.target.value as 'full_time' | 'part_time' | 'contract' | 'intern'
                  )
                }
                className={INPUT_CLASS}
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empTitleId} className={LABEL_CLASS}>
                Job Title
              </label>
              <input
                id={empTitleId}
                type="text"
                value={empTitle}
                onChange={(e) => setEmpTitle(e.target.value)}
                placeholder="e.g. Senior Accountant"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={empCodeId} className={LABEL_CLASS}>
                Employee Code
              </label>
              <input
                id={empCodeId}
                type="text"
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value)}
                placeholder="EMP-004"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={empPhoneId} className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id={empPhoneId}
                type="text"
                value={empPhone}
                onChange={(e) => setEmpPhone(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={empJoinedId} className={LABEL_CLASS}>
                Joined Date
              </label>
              <input
                id={empJoinedId}
                type="date"
                value={empJoinedAt}
                onChange={(e) => setEmpJoinedAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={empNotesId} className={LABEL_CLASS}>
              HR / Operations Notes
            </label>
            <textarea
              id={empNotesId}
              rows={2}
              value={empNotes}
              onChange={(e) => setEmpNotes(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingEmployee(null)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={empSaving} className={BTN_PRIMARY}>
              <UserCheck className="h-4 w-4" />
              {empSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showAnnouncementModal}
        onClose={() => setShowAnnouncementModal(false)}
        title="Post Company Announcement"
        subtitle="Broadcast updates and memos to everyone in the workspace."
      >
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div>
            <label htmlFor={annTitleId} className={LABEL_CLASS}>
              Title *
            </label>
            <input
              id={annTitleId}
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={annBodyId} className={LABEL_CLASS}>
              Message *
            </label>
            <textarea
              id={annBodyId}
              rows={4}
              required
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <label htmlFor={annPinnedId} className="flex items-center gap-2 text-xs text-[#4B5563]">
            <input
              id={annPinnedId}
              type="checkbox"
              checked={annPinned}
              onChange={(e) => setAnnPinned(e.target.checked)}
              className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
            />
            Pin this announcement to the top of Operations Overview
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAnnouncementModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={annSaving} className={BTN_PRIMARY}>
              {annSaving ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
