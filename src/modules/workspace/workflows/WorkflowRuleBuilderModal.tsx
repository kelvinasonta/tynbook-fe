import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useId } from 'react';
import { ModalDialog } from '@shared/components/ModalDialog';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import {
  ACTION_URL_OPTIONS,
  WORKFLOW_PRESETS,
  type TriggerCatalogEntry,
  type WorkflowActionDraft,
  type WorkflowActionType,
  type WorkflowPreset,
  type WorkflowTeamMember,
} from './workflowTypes';

interface WorkflowRuleBuilderModalProps {
  open: boolean;
  editingRuleId: number | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  savingRule: boolean;
  ruleName: string;
  setRuleName: (v: string) => void;
  triggerEvent: string;
  setTriggerEvent: (v: string) => void;
  supportedTriggers: string[];
  triggerCatalog: TriggerCatalogEntry[];
  teamMembers: WorkflowTeamMember[];
  minAmountNaira: string;
  setMinAmountNaira: (v: string) => void;
  maxAmountNaira: string;
  setMaxAmountNaira: (v: string) => void;
  conditionCategory: string;
  setConditionCategory: (v: string) => void;
  conditionStage: string;
  setConditionStage: (v: string) => void;
  conditionCurrency: string;
  setConditionCurrency: (v: string) => void;
  conditionPaymentMethod: string;
  setConditionPaymentMethod: (v: string) => void;
  conditionMinDaysOverdue: string;
  setConditionMinDaysOverdue: (v: string) => void;
  conditionContainsText: string;
  setConditionContainsText: (v: string) => void;
  actions: WorkflowActionDraft[];
  onAddAction: () => void;
  onRemoveAction: (key: string) => void;
  onUpdateAction: (key: string, patch: Partial<WorkflowActionDraft>) => void;
  onApplyPreset: (preset: WorkflowPreset) => void;
  ruleActive: boolean;
  setRuleActive: (v: boolean) => void;
}

export function WorkflowRuleBuilderModal({
  open,
  editingRuleId,
  onClose,
  onSubmit,
  savingRule,
  ruleName,
  setRuleName,
  triggerEvent,
  setTriggerEvent,
  supportedTriggers,
  triggerCatalog,
  teamMembers,
  minAmountNaira,
  setMinAmountNaira,
  maxAmountNaira,
  setMaxAmountNaira,
  conditionCategory,
  setConditionCategory,
  conditionStage,
  setConditionStage,
  conditionCurrency,
  setConditionCurrency,
  conditionPaymentMethod,
  setConditionPaymentMethod,
  conditionMinDaysOverdue,
  setConditionMinDaysOverdue,
  conditionContainsText,
  setConditionContainsText,
  actions,
  onAddAction,
  onRemoveAction,
  onUpdateAction,
  onApplyPreset,
  ruleActive,
  setRuleActive,
}: WorkflowRuleBuilderModalProps) {
  const ruleNameId = useId();
  const triggerEventId = useId();
  const minAmountId = useId();
  const maxAmountId = useId();
  const categoryId = useId();
  const stageId = useId();
  const currencyId = useId();
  const paymentMethodId = useId();
  const daysOverdueId = useId();
  const containsTextId = useId();
  const ruleActiveId = useId();

  const selectedCatalog = triggerCatalog.find((item) => item.event === triggerEvent);
  const groupedCatalog = triggerCatalog.reduce<Record<string, TriggerCatalogEntry[]>>((acc, entry) => {
    if (!acc[entry.group]) acc[entry.group] = [];
    acc[entry.group].push(entry);
    return acc;
  }, {});

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingRuleId ? 'Edit Workflow Rule' : 'New Workflow Rule'}
      subtitle="Configure an event trigger, filter conditions, and one or more automated actions."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {!editingRuleId && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
              <Sparkles className="h-3.5 w-3.5 text-[#0B5D38]" />
              <span>Quick Templates</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WORKFLOW_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className="rounded-lg border border-[#CDE7D8] bg-[#F4FBF7] px-2.5 py-1 text-xs font-semibold text-[#0B5D38] transition hover:bg-[#E2F6DE]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={ruleNameId} className={LABEL_CLASS}>
              Rule Name *
            </label>
            <input
              id={ruleNameId}
              type="text"
              required
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="e.g. Escalate High-Value Overdue Invoices"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor={triggerEventId} className={LABEL_CLASS}>
              Trigger Event *
            </label>
            <select
              id={triggerEventId}
              value={triggerEvent}
              onChange={(e) => setTriggerEvent(e.target.value)}
              className={INPUT_CLASS}
            >
              {Object.keys(groupedCatalog).length > 0
                ? Object.entries(groupedCatalog).map(([group, entries]) => (
                    <optgroup key={group} label={group}>
                      {entries.map((entry) => (
                        <option key={entry.event} value={entry.event}>
                          {entry.label} ({entry.event})
                        </option>
                      ))}
                    </optgroup>
                  ))
                : supportedTriggers.map((trg) => (
                    <option key={trg} value={trg}>
                      {trg}
                    </option>
                  ))}
            </select>
            {selectedCatalog && (
              <p className="mt-1 text-[11px] text-[#667085]">{selectedCatalog.description}</p>
            )}
          </div>
        </div>

        {/* Conditions Section */}
        <div className={`${SUBTLE_PANEL_CLASS} space-y-3 p-4`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#101828]">
              Trigger Conditions (optional)
            </span>
            <span className="text-[11px] text-[#667085]">Leave blank to run on all matching events</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={minAmountId} className={LABEL_CLASS}>
                Min Amount (₦)
              </label>
              <input
                id={minAmountId}
                type="number"
                min="0"
                step="0.01"
                value={minAmountNaira}
                onChange={(e) => setMinAmountNaira(e.target.value)}
                placeholder="0.00"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={maxAmountId} className={LABEL_CLASS}>
                Max Amount (₦)
              </label>
              <input
                id={maxAmountId}
                type="number"
                min="0"
                step="0.01"
                value={maxAmountNaira}
                onChange={(e) => setMaxAmountNaira(e.target.value)}
                placeholder="No upper cap"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={currencyId} className={LABEL_CLASS}>
                Currency
              </label>
              <select
                id={currencyId}
                value={conditionCurrency}
                onChange={(e) => setConditionCurrency(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Any currency</option>
                <option value="NGN">NGN</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
              </select>
            </div>

            <div>
              <label htmlFor={categoryId} className={LABEL_CLASS}>
                Category
              </label>
              <input
                id={categoryId}
                type="text"
                value={conditionCategory}
                onChange={(e) => setConditionCategory(e.target.value)}
                placeholder="e.g. operations, travel"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={paymentMethodId} className={LABEL_CLASS}>
                Payment Method
              </label>
              <select
                id={paymentMethodId}
                value={conditionPaymentMethod}
                onChange={(e) => setConditionPaymentMethod(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Any method</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="paystack">Paystack</option>
                <option value="flutterwave">Flutterwave</option>
                <option value="cash">Cash</option>
                <option value="pos">POS</option>
              </select>
            </div>

            <div>
              <label htmlFor={daysOverdueId} className={LABEL_CLASS}>
                Min Days Overdue
              </label>
              <input
                id={daysOverdueId}
                type="number"
                min="0"
                max="3650"
                value={conditionMinDaysOverdue}
                onChange={(e) => setConditionMinDaysOverdue(e.target.value)}
                placeholder="e.g. 7"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor={stageId} className={LABEL_CLASS}>
                Stage / Status
              </label>
              <input
                id={stageId}
                type="text"
                value={conditionStage}
                onChange={(e) => setConditionStage(e.target.value)}
                placeholder="e.g. qualified, won"
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={containsTextId} className={LABEL_CLASS}>
                Keyword Contains (Customer, Title, Vendor, Ref)
              </label>
              <input
                id={containsTextId}
                type="text"
                value={conditionContainsText}
                onChange={(e) => setConditionContainsText(e.target.value)}
                placeholder="e.g. VIP, Enterprise, Lagos"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Actions Chain */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-[#101828]">
                Automated Actions ({actions.length}/10)
              </span>
              {selectedCatalog && selectedCatalog.placeholders.length > 0 && (
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Placeholders:{' '}
                  {selectedCatalog.placeholders.map((ph) => `{{${ph}}}`).join(', ')}
                </p>
              )}
            </div>
            {actions.length < 10 && (
              <button type="button" onClick={onAddAction} className={BTN_SECONDARY}>
                <Plus className="h-3.5 w-3.5" /> Add Action
              </button>
            )}
          </div>

          <div className="space-y-3">
            {actions.map((act, index) => (
              <div
                key={act.key}
                className="space-y-3 rounded-xl border border-[#EAECF0] bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B5D38]">Action #{index + 1}</span>
                  {actions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveAction(act.key)}
                      aria-label={`Remove action ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Action Type *</label>
                    <select
                      aria-label={`Action ${index + 1} type`}
                      value={act.type}
                      onChange={(e) =>
                        onUpdateAction(act.key, { type: e.target.value as WorkflowActionType })
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="send_in_app_notification">Send In-App Notification</option>
                      <option value="send_email">Send Email Alert</option>
                      <option value="create_task">Create Operations Task</option>
                      <option value="log_activity">Log CRM / Audit Activity</option>
                      <option value="send_webhook">Send Outbound Webhook (HTTP POST)</option>
                    </select>
                  </div>

                  {act.type === 'send_in_app_notification' && (
                    <>
                      <div>
                        <label className={LABEL_CLASS}>Severity</label>
                        <select
                          aria-label={`Action ${index + 1} severity`}
                          value={act.severity}
                          onChange={(e) =>
                            onUpdateAction(act.key, {
                              severity: e.target.value as WorkflowActionDraft['severity'],
                            })
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="info">Info</option>
                          <option value="success">Success</option>
                          <option value="warning">Warning</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Notify Team Member</label>
                        <select
                          aria-label={`Action ${index + 1} recipient`}
                          value={act.user_id}
                          onChange={(e) => onUpdateAction(act.key, { user_id: e.target.value })}
                          className={INPUT_CLASS}
                        >
                          <option value="">Default (Event actor / Owner)</option>
                          {teamMembers.map((m) => (
                            <option key={m.id} value={String(m.id)}>
                              {m.name} ({m.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Open Page on Click</label>
                        <select
                          aria-label={`Action ${index + 1} target link`}
                          value={act.action_url}
                          onChange={(e) => onUpdateAction(act.key, { action_url: e.target.value })}
                          className={INPUT_CLASS}
                        >
                          {ACTION_URL_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {act.type === 'create_task' && (
                    <>
                      <div>
                        <label className={LABEL_CLASS}>Task Priority</label>
                        <select
                          aria-label={`Action ${index + 1} task priority`}
                          value={act.priority}
                          onChange={(e) =>
                            onUpdateAction(act.key, {
                              priority: e.target.value as WorkflowActionDraft['priority'],
                            })
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Assign To</label>
                        <select
                          aria-label={`Action ${index + 1} assignee`}
                          value={act.assignee_id}
                          onChange={(e) => onUpdateAction(act.key, { assignee_id: e.target.value })}
                          className={INPUT_CLASS}
                        >
                          <option value="">Default (Event owner)</option>
                          {teamMembers.map((m) => (
                            <option key={m.id} value={String(m.id)}>
                              {m.name} ({m.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Due In (Days)</label>
                        <input
                          type="number"
                          min="1"
                          max="90"
                          aria-label={`Action ${index + 1} due days`}
                          value={act.due_days}
                          onChange={(e) => onUpdateAction(act.key, { due_days: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                    </>
                  )}

                  {act.type === 'send_email' && (
                    <div>
                      <label className={LABEL_CLASS}>
                        Recipient Email (blank = customer/trigger email)
                      </label>
                      <input
                        type="email"
                        aria-label={`Action ${index + 1} recipient email`}
                        value={act.recipient_email}
                        onChange={(e) =>
                          onUpdateAction(act.key, { recipient_email: e.target.value })
                        }
                        placeholder="finance@company.com or leave blank"
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}

                  {act.type === 'log_activity' && (
                    <div>
                      <label className={LABEL_CLASS}>CRM Activity Type</label>
                      <select
                        aria-label={`Action ${index + 1} activity type`}
                        value={act.activity_type}
                        onChange={(e) =>
                          onUpdateAction(act.key, {
                            activity_type: e.target.value as WorkflowActionDraft['activity_type'],
                          })
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="follow_up">Follow-up</option>
                        <option value="call">Call</option>
                        <option value="email">Email</option>
                        <option value="meeting">Meeting</option>
                        <option value="note">Note</option>
                      </select>
                    </div>
                  )}

                  {act.type === 'send_webhook' && (
                    <div>
                      <label className={LABEL_CLASS}>Webhook Endpoint URL *</label>
                      <input
                        type="url"
                        required
                        aria-label={`Action ${index + 1} webhook url`}
                        value={act.webhook_url}
                        onChange={(e) => onUpdateAction(act.key, { webhook_url: e.target.value })}
                        placeholder="https://hooks.slack.com/services/..."
                        className={INPUT_CLASS}
                      />
                    </div>
                  )}
                </div>

                {act.type !== 'send_webhook' && (
                  <div>
                    <label className={LABEL_CLASS}>Title / Subject Template</label>
                    <input
                      type="text"
                      value={act.title}
                      onChange={(e) => onUpdateAction(act.key, { title: e.target.value })}
                      placeholder="e.g. Action needed on {{invoice_number}}"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}

                <div>
                  <label className={LABEL_CLASS}>
                    {act.type === 'send_webhook' ? 'Webhook Message Note' : 'Body / Description Template'}
                  </label>
                  <textarea
                    rows={2}
                    value={act.body}
                    onChange={(e) => onUpdateAction(act.key, { body: e.target.value })}
                    placeholder="Supports {{title}}, {{amount}}, {{reference}}, {{invoice_number}}, {{customer_name}}, {{actor_name}}"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <label htmlFor={ruleActiveId} className="flex items-center gap-2 text-xs text-[#4B5563]">
          <input
            id={ruleActiveId}
            type="checkbox"
            checked={ruleActive}
            onChange={(e) => setRuleActive(e.target.checked)}
            className="h-4 w-4 rounded border-[#D0D5DD] accent-[#0B5D38]"
          />
          Activate rule immediately after saving
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button type="submit" disabled={savingRule} className={BTN_PRIMARY}>
            {savingRule
              ? 'Saving...'
              : editingRuleId
                ? 'Save Changes'
                : 'Create Workflow Rule'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
