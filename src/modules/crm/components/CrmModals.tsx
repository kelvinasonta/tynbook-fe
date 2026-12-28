import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { getValidCompanyName } from '@shared/utils/format';
import type { Customer } from '@shared/types';
import {
  DEAL_STAGE_DEFAULT_PROBABILITY,
  DEAL_STAGES,
  LEAD_STAGES,
  type DealRecord,
  type LeadRecord,
} from '../types';

export interface LeadFormState {
  name: string;
  company_name: string;
  email: string;
  phone: string;
  source: string;
  stage: string;
  estimated_value_naira: string;
  follow_up_at: string;
  notes: string;
}

export interface DealFormState {
  title: string;
  customer_id: string;
  lead_id: string;
  stage: string;
  value_naira: string;
  probability: string;
  expected_close_date: string;
  notes: string;
}

export interface ActivityFormState {
  entity_type: 'customer' | 'lead' | 'deal';
  entity_id: string;
  activity_type: 'note' | 'call' | 'email' | 'meeting' | 'follow_up';
  subject: string;
  body: string;
  due_at: string;
}

export function CrmModals({
  showLeadModal,
  editingLead,
  leadForm,
  setLeadForm,
  onCloseLeadModal,
  onSubmitLead,
  showDealModal,
  editingDeal,
  dealForm,
  setDealForm,
  onCloseDealModal,
  onSubmitDeal,
  showActivityModal,
  activityForm,
  setActivityForm,
  onCloseActivityModal,
  onSubmitActivity,
  customers,
  leads,
  deals,
  submitting,
  modalError,
}: {
  showLeadModal: boolean;
  editingLead: LeadRecord | null;
  leadForm: LeadFormState;
  setLeadForm: React.Dispatch<React.SetStateAction<LeadFormState>>;
  onCloseLeadModal: () => void;
  onSubmitLead: (e: React.FormEvent) => void;
  showDealModal: boolean;
  editingDeal: DealRecord | null;
  dealForm: DealFormState;
  setDealForm: React.Dispatch<React.SetStateAction<DealFormState>>;
  onCloseDealModal: () => void;
  onSubmitDeal: (e: React.FormEvent) => void;
  showActivityModal: boolean;
  activityForm: ActivityFormState;
  setActivityForm: React.Dispatch<React.SetStateAction<ActivityFormState>>;
  onCloseActivityModal: () => void;
  onSubmitActivity: (e: React.FormEvent) => void;
  customers: Customer[];
  leads: LeadRecord[];
  deals: DealRecord[];
  submitting: boolean;
  modalError: string | null;
}) {
  const leadNameId = useId();
  const leadCompanyId = useId();
  const leadEmailId = useId();
  const leadPhoneId = useId();
  const leadSourceId = useId();
  const leadStageId = useId();
  const leadValueId = useId();
  const leadFollowUpId = useId();
  const leadNotesId = useId();

  const dealTitleId = useId();
  const dealCustomerId = useId();
  const dealLeadId = useId();
  const dealStageId = useId();
  const dealValueId = useId();
  const dealProbId = useId();
  const dealCloseDateId = useId();
  const dealNotesId = useId();

  const actEntityTypeId = useId();
  const actEntityId = useId();
  const actTypeId = useId();
  const actSubjectId = useId();
  const actDueId = useId();
  const actBodyId = useId();

  const isLeadConverted = Boolean(editingLead?.converted_customer_id);

  return (
    <>
      <ModalDialog
        open={showLeadModal}
        onClose={onCloseLeadModal}
        title={editingLead ? `Edit Lead: ${editingLead.name}` : 'Add Pipeline Lead'}
        subtitle={
          editingLead
            ? 'Update contact information, follow-up schedule, or estimated pipeline value.'
            : 'Capture a prospective client and set an estimated deal value.'
        }
      >
        <form onSubmit={onSubmitLead} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={leadNameId} className={LABEL_CLASS}>
                Contact Name
              </label>
              <input
                id={leadNameId}
                required
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                placeholder="e.g. Chidi Okonkwo"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={leadCompanyId} className={LABEL_CLASS}>
                Company Name
              </label>
              <input
                id={leadCompanyId}
                value={leadForm.company_name}
                onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                placeholder="e.g. Zuma Logistics Ltd"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={leadEmailId} className={LABEL_CLASS}>
                Email
              </label>
              <input
                id={leadEmailId}
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="chidi@zumalogistics.ng"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor={leadPhoneId} className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id={leadPhoneId}
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                placeholder="+2348012345678"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={leadSourceId} className={LABEL_CLASS}>
                Source
              </label>
              <select
                id={leadSourceId}
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="direct">Direct</option>
                <option value="referral">Referral</option>
                <option value="website">Website</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="social">Social</option>
                <option value="event">Event</option>
              </select>
            </div>
            <div>
              <label htmlFor={leadStageId} className={LABEL_CLASS}>
                Stage
              </label>
              <select
                id={leadStageId}
                disabled={isLeadConverted}
                value={leadForm.stage}
                onChange={(e) => setLeadForm({ ...leadForm, stage: e.target.value })}
                className={INPUT_CLASS}
              >
                {LEAD_STAGES.filter((s) => isLeadConverted || s !== 'converted').map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={leadValueId} className={LABEL_CLASS}>
                Est. Value (₦)
              </label>
              <input
                id={leadValueId}
                type="number"
                step="0.01"
                min="0"
                value={leadForm.estimated_value_naira}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, estimated_value_naira: e.target.value })
                }
                placeholder="500000"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={leadFollowUpId} className={LABEL_CLASS}>
              Follow-Up Date (optional)
            </label>
            <input
              id={leadFollowUpId}
              type="date"
              value={leadForm.follow_up_at}
              onChange={(e) => setLeadForm({ ...leadForm, follow_up_at: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={leadNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={leadNotesId}
              rows={2}
              value={leadForm.notes}
              onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCloseLeadModal} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showDealModal}
        onClose={onCloseDealModal}
        title={editingDeal ? `Edit Deal: ${editingDeal.title}` : 'Create Sales Deal'}
        subtitle={
          editingDeal
            ? 'Adjust stage, probability, expected close date, or projected deal value.'
            : 'Track a qualified revenue opportunity through your pipeline stages.'
        }
      >
        <form onSubmit={onSubmitDeal} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div>
            <label htmlFor={dealTitleId} className={LABEL_CLASS}>
              Deal Title
            </label>
            <input
              id={dealTitleId}
              required
              value={dealForm.title}
              onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })}
              placeholder="e.g. Annual Supply Contract Q4"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={dealCustomerId} className={LABEL_CLASS}>
                Customer (optional)
              </label>
              <select
                id={dealCustomerId}
                value={dealForm.customer_id}
                onChange={(e) => setDealForm({ ...dealForm, customer_id: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">Select existing customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={dealLeadId} className={LABEL_CLASS}>
                Linked Lead (optional)
              </label>
              <select
                id={dealLeadId}
                value={dealForm.lead_id}
                onChange={(e) => setDealForm({ ...dealForm, lead_id: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {`${l.name}${getValidCompanyName(l.company_name) ? ` (${getValidCompanyName(l.company_name)})` : ''}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={dealStageId} className={LABEL_CLASS}>
                Stage
              </label>
              <select
                id={dealStageId}
                value={dealForm.stage}
                onChange={(e) => {
                  const nextStage = e.target.value;
                  setDealForm({
                    ...dealForm,
                    stage: nextStage,
                    probability:
                      DEAL_STAGE_DEFAULT_PROBABILITY[nextStage] ?? dealForm.probability,
                  });
                }}
                className={INPUT_CLASS}
              >
                {DEAL_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={dealValueId} className={LABEL_CLASS}>
                Deal Value (₦)
              </label>
              <input
                id={dealValueId}
                type="number"
                step="0.01"
                min="0"
                value={dealForm.value_naira}
                onChange={(e) => setDealForm({ ...dealForm, value_naira: e.target.value })}
                placeholder="1500000"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor={dealProbId} className={LABEL_CLASS}>
                Probability (%)
              </label>
              <input
                id={dealProbId}
                type="number"
                min="0"
                max="100"
                value={dealForm.probability}
                onChange={(e) => setDealForm({ ...dealForm, probability: e.target.value })}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor={dealCloseDateId} className={LABEL_CLASS}>
              Expected Close Date
            </label>
            <input
              id={dealCloseDateId}
              type="date"
              value={dealForm.expected_close_date}
              onChange={(e) => setDealForm({ ...dealForm, expected_close_date: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={dealNotesId} className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id={dealNotesId}
              rows={2}
              value={dealForm.notes}
              onChange={(e) => setDealForm({ ...dealForm, notes: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCloseDealModal} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : editingDeal ? 'Save Changes' : 'Create Deal'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showActivityModal}
        onClose={onCloseActivityModal}
        title="Log CRM Activity"
        subtitle="Add a note, call summary, meeting, or scheduled follow-up."
      >
        <form onSubmit={onSubmitActivity} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {modalError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={actEntityTypeId} className={LABEL_CLASS}>
                Related Record Type
              </label>
              <select
                id={actEntityTypeId}
                value={activityForm.entity_type}
                onChange={(e) =>
                  setActivityForm({
                    ...activityForm,
                    entity_type: e.target.value as 'customer' | 'lead' | 'deal',
                    entity_id: '',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="customer">Customer</option>
                <option value="lead">Lead</option>
                <option value="deal">Deal</option>
              </select>
            </div>
            <div>
              <label htmlFor={actEntityId} className={LABEL_CLASS}>
                Select {activityForm.entity_type}
              </label>
              {activityForm.entity_type === 'customer' ? (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {`${c.name}${getValidCompanyName(c.company_name) ? ` (${getValidCompanyName(c.company_name)})` : ''}`}
                    </option>
                  ))}
                </select>
              ) : activityForm.entity_type === 'lead' ? (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose lead...</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} {l.company_name ? `(${l.company_name})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  id={actEntityId}
                  required
                  value={activityForm.entity_id}
                  onChange={(e) => setActivityForm({ ...activityForm, entity_id: e.target.value })}
                  className={INPUT_CLASS}
                >
                  <option value="">Choose deal...</option>
                  {deals.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={actTypeId} className={LABEL_CLASS}>
                Activity Type
              </label>
              <select
                id={actTypeId}
                value={activityForm.activity_type}
                onChange={(e) =>
                  setActivityForm({
                    ...activityForm,
                    activity_type: e.target.value as
                      | 'note'
                      | 'call'
                      | 'email'
                      | 'meeting'
                      | 'follow_up',
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
                <option value="follow_up">Follow-up</option>
              </select>
            </div>
            <div>
              <label htmlFor={actDueId} className={LABEL_CLASS}>
                Due Date (optional)
              </label>
              <input
                id={actDueId}
                type="date"
                value={activityForm.due_at}
                onChange={(e) => setActivityForm({ ...activityForm, due_at: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor={actSubjectId} className={LABEL_CLASS}>
              Subject
            </label>
            <input
              id={actSubjectId}
              required
              value={activityForm.subject}
              onChange={(e) => setActivityForm({ ...activityForm, subject: e.target.value })}
              placeholder="e.g. Call to confirm LPO delivery schedule"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={actBodyId} className={LABEL_CLASS}>
              Details / Notes
            </label>
            <textarea
              id={actBodyId}
              rows={3}
              value={activityForm.body}
              onChange={(e) => setActivityForm({ ...activityForm, body: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className={`${SUBTLE_PANEL_CLASS} flex justify-end gap-2 p-3`}>
            <button type="button" onClick={onCloseActivityModal} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              {submitting ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
