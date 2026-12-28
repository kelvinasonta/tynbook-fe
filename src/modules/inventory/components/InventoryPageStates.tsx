import { Boxes, CheckCircle2, Settings, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import { orgPath } from '@shared/utils/workspaceRoute';

export function InventoryLoadingSkeleton({ standalonePurchaseOrders }: { standalonePurchaseOrders: boolean }) {
  const kpiCount = standalonePurchaseOrders ? 3 : 4;
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading inventory workspace">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-[#EAECF0]" />
          <div className="h-4 w-80 max-w-full rounded bg-[#F2F4F7]" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-28 rounded-lg bg-[#EAECF0]" />
          <div className="h-9 w-32 rounded-lg bg-[#EAECF0]" />
        </div>
      </div>

      <div className={`grid gap-4 ${standalonePurchaseOrders ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
        {Array.from({ length: kpiCount }).map((_, idx) => (
          <div key={idx} className={`${CARD_CLASS} p-5 space-y-3`}>
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 rounded bg-[#EAECF0]" />
              <div className="h-4 w-4 rounded bg-[#F2F4F7]" />
            </div>
            <div className="h-7 w-24 rounded-md bg-[#EAECF0]" />
            <div className="h-3 w-36 rounded bg-[#F2F4F7]" />
          </div>
        ))}
      </div>

      {!standalonePurchaseOrders && (
        <div className="flex flex-wrap gap-2 border-b border-[#EAECF0] pb-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-8 w-28 rounded-lg bg-[#F2F4F7]" />
          ))}
        </div>
      )}

      <div className={`${CARD_CLASS} p-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="h-10 rounded-lg bg-[#F2F4F7]" />
          <div className="h-10 rounded-lg bg-[#F2F4F7]" />
          <div className="h-10 rounded-lg bg-[#F2F4F7]" />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div className="border-b border-[#EAECF0] bg-[#F9FAFB] px-4 py-3">
          <div className="h-3.5 w-48 rounded bg-[#EAECF0]" />
        </div>
        <div className="divide-y divide-[#EAECF0]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div className="space-y-1.5">
                <div className="h-4 w-44 rounded bg-[#EAECF0]" />
                <div className="h-3 w-24 rounded bg-[#F2F4F7]" />
              </div>
              <div className="hidden h-4 w-28 rounded bg-[#F2F4F7] sm:block" />
              <div className="h-4 w-20 rounded bg-[#EAECF0]" />
              <div className="h-6 w-20 rounded-full bg-[#F2F4F7]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InventoryDisabledBanner({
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
        title="Inventory & Procurement"
        subtitle="Manage warehouses, stock levels, suppliers, and purchase order receipts."
      />

      <div className={`${CARD_CLASS} mx-auto max-w-2xl p-8`}>
        <div className="flex flex-col items-start gap-4 sm:flex-row">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F9FAFB] text-[#101828] border border-[#EAECF0]">
            <Boxes className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              <ShieldAlert className="h-3.5 w-3.5" /> Module Disabled
            </div>
            <h2 className="text-lg font-bold text-[#101828]">
              Inventory &amp; Procurement is turned off for this organization
            </h2>
            <p className="text-sm text-[#667085]">
              Enable the optional Inventory &amp; Procurement module to track multi-warehouse SKU
              quantities, low-stock reorder alerts, supplier directories, and purchase order
              receipts linked directly to your expenses ledger.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={enablingModule}
                onClick={onEnable}
                className={BTN_PRIMARY}
              >
                <CheckCircle2 className="h-4 w-4" />
                {enablingModule ? 'Enabling Module...' : 'Enable Inventory & Procurement Module'}
              </button>
              <Link to={orgPath(businessUuid, '/settings')} className={BTN_SECONDARY}>
                <Settings className="h-4 w-4 text-[#667085]" /> Configure in Settings
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
