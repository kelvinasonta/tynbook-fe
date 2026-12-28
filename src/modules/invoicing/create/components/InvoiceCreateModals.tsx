import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { CustomizeInvoiceDrawer } from '../../components/CustomizeInvoiceDrawer';
import { DocumentTemplateSheet } from '@modules/documents/components/DocumentTemplateSheet';
import { InvoiceAiDraftModal } from '../../components/InvoiceAiDraftModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { formatNaira } from '@shared/utils/format';
import { AI_INVOICE_DRAFT_ENABLED } from '../types';
import type { InvoiceCreateState } from '../useInvoiceCreateState';

export function InvoiceCreateModals({ state }: { state: InvoiceCreateState }) {
  const {
    business,
    pushToast,
    documentType,
    isQuoteOrProforma,
    showPreview,
    setShowPreview,
    selectedTemplate,
    previewInvoice,
    submitting,
    markSent,
    submitDocument,
    showCatalogModal,
    setShowCatalogModal,
    catalogError,
    handleCreateCatalogItem,
    newCatalogItem,
    setNewCatalogItem,
    savingCatalog,
    catalogItems,
    setDeleteCatalogTarget,
    deleteCatalogTarget,
    handleDeleteCatalogItem,
    deletingCatalogItem,
    showNewCustomer,
    setShowNewCustomer,
    customerError,
    handleQuickAddCustomer,
    newCustomer,
    setNewCustomer,
    showCustomizeModal,
    setShowCustomizeModal,
    showAiModal,
    setShowAiModal,
    handleApplyAiDraft,
    showScheduleModal,
    setShowScheduleModal,
    scheduledSendAt,
    setScheduledSendAt,
  } = state;

  return (
    <>
      <ModalDialog
        open={showPreview}
        onClose={() => setShowPreview(false)}
        title={`${
          documentType === 'quotation'
            ? 'Quotation'
            : documentType === 'proforma'
              ? 'Proforma Invoice'
              : 'Invoice'
        } Preview`}
        subtitle="Exact template rendering matching downloadable PDF output."
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="overflow-x-auto rounded-xl border border-[#EAECF0] p-3 sm:p-5">
            <DocumentTemplateSheet
              template={selectedTemplate}
              business={business}
              mode={documentType}
              invoice={previewInvoice}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPreview(false)} className={BTN_SECONDARY}>
              Close Preview
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setShowPreview(false);
                void submitDocument(markSent);
              }}
              className={BTN_PRIMARY}
            >
              {isQuoteOrProforma
                ? `Save ${documentType === 'proforma' ? 'Proforma' : 'Quotation'}`
                : markSent
                  ? 'Issue Invoice'
                  : 'Save Draft'}
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        title="Products & Services Catalog"
        subtitle="Reusable items for quick invoice and quotation entry."
        maxWidthClass="max-w-lg"
      >
        {catalogError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {catalogError}
          </div>
        )}
        <form onSubmit={handleCreateCatalogItem} className="space-y-3 border-b border-[#EAECF0] pb-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              aria-label="Catalog item type"
              value={newCatalogItem.type}
              onChange={(e) =>
                setNewCatalogItem({
                  ...newCatalogItem,
                  type: e.target.value as 'product' | 'service',
                })
              }
              className={INPUT_CLASS}
            >
              <option value="product">Product</option>
              <option value="service">Service</option>
            </select>
            <input
              required
              placeholder="Item / Service Name *"
              value={newCatalogItem.name}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, name: e.target.value })}
              className={`${INPUT_CLASS} sm:col-span-2`}
            />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              placeholder="SKU (optional)"
              value={newCatalogItem.sku}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, sku: e.target.value })}
              className={`${INPUT_CLASS} font-mono`}
            />
            <input
              placeholder="Unit (e.g. bag, hr)"
              value={newCatalogItem.unit}
              onChange={(e) => setNewCatalogItem({ ...newCatalogItem, unit: e.target.value })}
              className={INPUT_CLASS}
            />
            <input
              required
              type="number"
              step="0.01"
              min="0"
              placeholder="Unit Price (₦) *"
              value={newCatalogItem.unit_price_naira}
              onChange={(e) =>
                setNewCatalogItem({ ...newCatalogItem, unit_price_naira: e.target.value })
              }
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingCatalog} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" /> {savingCatalog ? 'Adding...' : 'Add Catalog Item'}
            </button>
          </div>
        </form>

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
          {catalogItems.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#667085]">
              No saved catalog items yet. Add products or services above.
            </p>
          ) : (
            catalogItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EAECF0] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#101828]">{item.name}</div>
                  <div className="text-[#667085]">
                    {item.type.toUpperCase()}
                    {item.sku ? ` · ${item.sku}` : ''}
                    {item.unit ? ` · per ${item.unit}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-[#101828] tabular-nums">
                    {formatNaira(item.unit_price_kobo)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => setDeleteCatalogTarget(item)}
                    className="rounded p-1 text-[#9CA3AF] hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </ModalDialog>

      <ModalDialog
        open={showNewCustomer}
        onClose={() => setShowNewCustomer(false)}
        title="Add Customer"
        subtitle="Create a client directly while drafting this document."
      >
        {customerError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {customerError}
          </div>
        )}
        <form onSubmit={handleQuickAddCustomer} className="space-y-3.5">
          <div>
            <label className={LABEL_CLASS}>Contact Name *</label>
            <input
              required
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Company Name</label>
            <input
              value={newCustomer.company_name}
              onChange={(e) => setNewCustomer({ ...newCustomer, company_name: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>WhatsApp / Phone *</label>
              <input
                required
                type="tel"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Email</label>
              <input
                type="email"
                value={newCustomer.email}
                onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Address</label>
            <input
              value={newCustomer.address}
              onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowNewCustomer(false)} className={BTN_SECONDARY}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              Save Customer
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteCatalogTarget)}
        onClose={() => setDeleteCatalogTarget(null)}
        onConfirm={handleDeleteCatalogItem}
        loading={deletingCatalogItem}
        title="Delete Catalog Item"
        description={
          deleteCatalogTarget
            ? `Are you sure you want to remove "${deleteCatalogTarget.name}" from your saved catalog?`
            : ''
        }
        confirmLabel="Delete Item"
      />

      <CustomizeInvoiceDrawer
        open={showCustomizeModal}
        onClose={() => setShowCustomizeModal(false)}
      />

      {AI_INVOICE_DRAFT_ENABLED && (
        <InvoiceAiDraftModal
          open={showAiModal}
          onClose={() => setShowAiModal(false)}
          defaultDocumentType={documentType}
          onApply={handleApplyAiDraft}
          onQuickAddCustomer={(suggestedName) => {
            setNewCustomer((prev) => ({
              ...prev,
              name: suggestedName,
              company_name: suggestedName,
            }));
            setShowNewCustomer(true);
          }}
        />
      )}

      <ModalDialog
        open={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        maxWidthClass="max-w-sm"
        title="Schedule Invoice Send"
        subtitle="Automatically issue and email this invoice PDF to the customer at the chosen time."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scheduledSendAt) {
              pushToast({ title: 'Please select a date and time.', severity: 'error' });
              return;
            }
            const parsed = new Date(scheduledSendAt);
            if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
              pushToast({ title: 'Please choose a future date and time.', severity: 'error' });
              return;
            }
            setShowScheduleModal(false);
            void submitDocument(false, false, { scheduledSendAt: parsed.toISOString() });
          }}
          className="space-y-4"
        >
          <div>
            <label className={LABEL_CLASS}>Date &amp; Time</label>
            <input
              type="datetime-local"
              required
              value={scheduledSendAt}
              onChange={(e) => setScheduledSendAt(e.target.value)}
              className={INPUT_CLASS}
            />
            <p className="mt-1.5 text-[11px] text-[#667085]">
              Uses your local timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). The invoice will be issued and emailed automatically.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowScheduleModal(false)}
              className={BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={BTN_PRIMARY}>
              <CalendarClock className="h-3.5 w-3.5" />
              {submitting ? 'Scheduling...' : 'Schedule Send'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
