import { Palette, Save, SlidersHorizontal, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ApiError } from '@shared/api/api';
import { orgPath } from '@shared/utils/workspaceRoute';
import type {
  Business,
  DocumentTemplate,
  DocumentTemplateStyle,
  Invoice,
} from '@shared/types';
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';

const STYLE_OPTIONS: Array<{ value: DocumentTemplateStyle; label: string }> = [
  { value: 'modern', label: 'Modern' },
  { value: 'classic', label: 'Classic' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'corporate', label: 'Corporate' },
  { value: 'elegant', label: 'Elegant' },
  { value: 'professional', label: 'Professional' },
];

interface CustomizeInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  template: DocumentTemplate | null;
  templates: DocumentTemplate[];
  business: Business | null;
  mode: 'invoice' | 'quotation' | 'proforma';
  invoice: Partial<Invoice> & {
    customer?: Invoice['customer'];
    items?: Invoice['items'];
  };
  onSaved: (updatedTemplate: DocumentTemplate) => void;
  onSelectTemplate?: (templateId: string) => void;
}

export function CustomizeInvoiceModal({
  open,
  onClose,
  template,
  templates,
  business,
  mode,
  invoice,
  onSaved,
  onSelectTemplate,
}: CustomizeInvoiceModalProps) {
  const [editedDraft, setEditedDraft] = useState<DocumentTemplate | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draft = editedDraft ?? template;
  const setDraft = (next: DocumentTemplate | null) => setEditedDraft(next);

  const handleClose = () => {
    setEditedDraft(null);
    setError(null);
    onClose();
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ template: DocumentTemplate }>(
        `/templates/${draft.uuid ?? draft.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: draft.name,
            style: draft.style,
            primary_color: draft.primary_color,
            accent_color: draft.accent_color,
            show_logo: draft.show_logo,
            show_business_details: draft.show_business_details,
            show_tax_breakdown: draft.show_tax_breakdown,
            show_payment_instructions: draft.show_payment_instructions,
            show_signature: draft.show_signature,
            header_text: draft.header_text,
            payment_instructions: draft.payment_instructions,
            footer_text: draft.footer_text,
          }),
        }
      );
      onSaved(res.template);
      handleClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save template customization.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      maxWidthClass="max-w-6xl"
      title="Customize Invoice"
      subtitle="Personalize your layout, colors, and visible sections with live preview."
    >
      {!draft ? (
        <div className="py-10 text-center text-sm text-[#667085]">
          No template selected. Choose or create a template in Template Studio first.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left: Live Invoice Sheet Preview */}
          <div className="max-h-[72vh] overflow-auto rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 sm:p-5">
            <DocumentTemplateSheet
              template={draft}
              business={business}
              mode={mode}
              invoice={invoice}
            />
          </div>

          {/* Right: Zoho-style Customization Controls */}
          <div className="flex max-h-[72vh] flex-col justify-between gap-4 overflow-y-auto rounded-xl border border-[#EAECF0] bg-white p-4">
            <div className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {templates.length > 0 && onSelectTemplate && (
                <div>
                  <label className={LABEL_CLASS}>Active Template</label>
                  <select
                    value={String(draft.id)}
                    onChange={(e) => {
                      const next = templates.find((t) => String(t.id) === e.target.value);
                      if (next) setDraft({ ...next });
                      onSelectTemplate(e.target.value);
                    }}
                    className={INPUT_CLASS}
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.style})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={LABEL_CLASS}>
                  <span className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#667085]" />
                    Visual Style
                  </span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, style: opt.value })}
                      className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                        draft.style === opt.value
                          ? 'border-[#0B5D38] bg-[#F4FBF7] text-[#0B5D38]'
                          : 'border-[#D0D5DD] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={LABEL_CLASS}>
                    <span className="inline-flex items-center gap-1">
                      <Palette className="h-3.5 w-3.5 text-[#667085]" />
                      Primary
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={draft.primary_color}
                      onChange={(e) => setDraft({ ...draft, primary_color: e.target.value })}
                      className="h-8 w-8 shrink-0 cursor-pointer rounded border border-[#D0D5DD] p-0.5"
                    />
                    <input
                      value={draft.primary_color}
                      onChange={(e) => setDraft({ ...draft, primary_color: e.target.value })}
                      className={`${INPUT_CLASS} py-1 font-mono text-xs`}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Accent</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={draft.accent_color}
                      onChange={(e) => setDraft({ ...draft, accent_color: e.target.value })}
                      className="h-8 w-8 shrink-0 cursor-pointer rounded border border-[#D0D5DD] p-0.5"
                    />
                    <input
                      value={draft.accent_color}
                      onChange={(e) => setDraft({ ...draft, accent_color: e.target.value })}
                      className={`${INPUT_CLASS} py-1 font-mono text-xs`}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 text-xs">
                <div className="font-semibold text-[#101828]">Show / Hide Sections</div>
                {[
                  { key: 'show_logo', label: 'Organization Logo' },
                  { key: 'show_business_details', label: 'Business Address & TIN' },
                  { key: 'show_tax_breakdown', label: 'VAT & WHT Breakdown' },
                  { key: 'show_payment_instructions', label: 'Payment Instructions' },
                  { key: 'show_signature', label: 'Authorized Signature' },
                ].map((toggle) => (
                  <label key={toggle.key} className="flex cursor-pointer items-center justify-between">
                    <span className="text-[#4B5563]">{toggle.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draft[toggle.key as keyof DocumentTemplate])}
                      onChange={(e) =>
                        setDraft({ ...draft, [toggle.key]: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-[#0B5D38]"
                    />
                  </label>
                ))}
              </div>

              <div>
                <label className={LABEL_CLASS}>Header Label</label>
                <input
                  value={draft.header_text ?? ''}
                  onChange={(e) => setDraft({ ...draft, header_text: e.target.value })}
                  placeholder="e.g. TAX INVOICE"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Footer Note</label>
                <input
                  value={draft.footer_text ?? ''}
                  onChange={(e) => setDraft({ ...draft, footer_text: e.target.value })}
                  placeholder="e.g. Thank you for your business"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-[#EAECF0] pt-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={saving}
                  className={`${BTN_SECONDARY} flex-1`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className={`${BTN_PRIMARY} flex-1`}
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
              <Link
                to={orgPath(business?.uuid, '/templates')}
                className="inline-flex w-full items-center justify-center gap-1 pt-1 text-xs font-medium text-[#0B5D38] hover:underline"
              >
                Open Full Template Studio <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
