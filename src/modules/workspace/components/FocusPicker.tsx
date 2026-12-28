import { Boxes, CheckCircle2, FileText, Landmark, Layers } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@app/providers/useAuth';
import { apiFetch } from '@shared/api/api';
import { useSiteBrand } from '@shared/utils/brand';
import { useFeatureFlags } from '@shared/utils/features';
import type { Business, FocusMode } from '@shared/types';

const FOCUS_OPTIONS: Array<{
  id: FocusMode;
  title: string;
  description: string;
  icon: typeof Landmark;
}> = [
  {
    id: 'invoicing_bills',
    title: 'Invoicing and bills',
    description: 'Send invoices, record bills, see who owes what.',
    icon: FileText,
  },
  {
    id: 'bank_bookkeeping',
    title: 'Bookkeeping from bank',
    description: 'Upload statements, we categorise them, you get reports.',
    icon: Landmark,
  },
  {
    id: 'inventory_sales',
    title: 'Inventory and sales',
    description: 'Track stock, sell and restock, with invoices and bills.',
    icon: Boxes,
  },
  {
    id: 'full_accounting',
    title: 'Full accounting',
    description: 'Everything, including journals, payroll, assets and projects.',
    icon: Layers,
  },
];

export function FocusPicker({
  onUpdated,
}: {
  onUpdated?: (focus: FocusMode) => void;
}) {
  const { business, setBusiness } = useAuth();
  const brand = useSiteBrand();
  const featureFlags = useFeatureFlags();
  const [savingId, setSavingId] = useState<FocusMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleOptions = FOCUS_OPTIONS.filter((opt) => {
    if (opt.id === 'bank_bookkeeping') return featureFlags.finance;
    if (opt.id === 'inventory_sales') return featureFlags.inventory || featureFlags.crm;
    return true;
  });

  const activeFocus: FocusMode = business?.focus_mode ?? 'full_accounting';

  async function handleSelect(focus: FocusMode) {
    if (savingId) return;
    setSavingId(focus);
    setError(null);
    try {
      const res = await apiFetch<{ business: Business; focus_mode: FocusMode }>('/modules/focus', {
        method: 'PUT',
        body: JSON.stringify({ focus_mode: focus }),
      });
      setBusiness(res.business);
      onUpdated?.(focus);
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update workspace focus.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E5EAE7] bg-white p-5 sm:p-6">
      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B5D38]">Your focus</p>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#0F1F17]">
          Make {brand.site_name} fit how you work
        </h2>
        <p className="mt-0.5 text-xs text-[#52635A]">
          Pick what you need now. You&apos;ll only see that.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {visibleOptions.map((opt) => {
          const Icon = opt.icon;
          const selected = activeFocus === opt.id;
          const busy = savingId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={savingId !== null}
              onClick={() => void handleSelect(opt.id)}
              className={`group flex items-start gap-3.5 rounded-xl border p-4 text-left transition ${
                selected
                  ? 'border-[#027A48] bg-[#ECFDF3]/60 ring-1 ring-[#027A48]'
                  : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:bg-[#F9FAFB]'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selected ? 'bg-[#027A48] text-white' : 'bg-[#F2F4F7] text-[#344054]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#101828]">{opt.title}</span>
                  {busy ? (
                    <span className="text-[11px] font-medium text-[#027A48]">Applying...</span>
                  ) : selected ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#027A48]" />
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#667085]">{opt.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
