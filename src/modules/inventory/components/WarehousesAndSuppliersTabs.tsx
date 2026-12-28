import { Building2, Plus, Search, Warehouse as WarehouseIcon } from 'lucide-react';
import { useId } from 'react';
import { EmptyState } from '@shared/components/EmptyState';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
} from '@shared/components/uiStyles';
import type { InventoryState } from '../hooks/useInventoryState';

export function WarehousesTab({ state }: { state: InventoryState }) {
  const { warehouses, setShowWarehouseModal } = state;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {warehouses.length === 0 ? (
        <div className={`${CARD_CLASS} col-span-full p-2`}>
          <EmptyState
            icon={WarehouseIcon}
            title="No warehouses configured yet"
            description="Create your first storage branch or fulfillment depot to begin tracking multi-location stock."
            action={
              <button
                type="button"
                onClick={() => setShowWarehouseModal(true)}
                className={BTN_PRIMARY}
              >
                <Plus className="h-4 w-4" /> New Warehouse
              </button>
            }
          />
        </div>
      ) : (
        warehouses.map((wh) => (
          <div key={wh.id} className={`${CARD_CLASS} p-5`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#101828]">{wh.name}</h3>
                  {wh.is_default && (
                    <span className="rounded-full bg-[#F4FBF7] px-2 py-0.5 text-[10px] font-bold text-[#0B5D38]">
                      Default
                    </span>
                  )}
                </div>
                <div className="mt-0.5 font-mono text-xs text-[#667085]">{wh.code}</div>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  wh.is_active
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#EAECF0] bg-[#F9FAFB] text-[#667085]'
                }`}
              >
                {wh.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="mt-3 text-xs text-[#667085]">
              {wh.location || 'No street location recorded'}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#EAECF0] pt-3 text-xs">
              <span className="text-[#667085]">Assigned SKUs</span>
              <span className="font-bold text-[#101828] tabular-nums">
                {wh.items_count ?? 0}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function SuppliersTab({ state }: { state: InventoryState }) {
  const supplierSearchId = useId();
  const { suppliers, supplierSearch, setSupplierSearch, setShowSupplierModal } = state;

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} p-4`}>
        <label htmlFor={supplierSearchId} className={LABEL_CLASS}>
          Search Suppliers
        </label>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#9CA3AF]" />
          <input
            id={supplierSearchId}
            type="text"
            value={supplierSearch}
            onChange={(e) => setSupplierSearch(e.target.value)}
            placeholder="Search vendor name, contact, email, or phone..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAECF0] bg-white">
        <div tabIndex={0} role="region" aria-label="Suppliers directory" className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Supplier</th>
                <th className="whitespace-nowrap px-4 py-3">Contact Person</th>
                <th className="whitespace-nowrap px-4 py-3">Email &amp; Phone</th>
                <th className="whitespace-nowrap px-4 py-3">TIN</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Payment Terms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAECF0]">
              {suppliers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-0">
                    <EmptyState
                      icon={Building2}
                      title={supplierSearch ? 'No matching suppliers found' : 'No suppliers in your directory'}
                      description={
                        supplierSearch
                          ? 'No vendors matched your search query. Try a different name, email, or phone number.'
                          : 'Add your procurement vendors to issue purchase orders and track payment terms.'
                      }
                      action={
                        <button
                          type="button"
                          onClick={() => setShowSupplierModal(true)}
                          className={BTN_PRIMARY}
                        >
                          <Plus className="h-4 w-4" /> New Supplier
                        </button>
                      }
                      secondaryAction={
                        supplierSearch ? (
                          <button
                            type="button"
                            onClick={() => setSupplierSearch('')}
                            className={BTN_SECONDARY}
                          >
                            Clear Search
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                suppliers.map((sup) => (
                  <tr key={sup.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#101828]">{sup.name}</div>
                      {sup.address && (
                        <div className="text-xs text-[#667085]">{sup.address}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#4B5563]">{sup.contact_name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">
                      <div>{sup.email || '—'}</div>
                      <div className="text-[#667085]">{sup.phone || ''}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#4B5563]">
                      {sup.tin || '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-[#101828] tabular-nums">
                      Net {sup.payment_terms_days} days
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
