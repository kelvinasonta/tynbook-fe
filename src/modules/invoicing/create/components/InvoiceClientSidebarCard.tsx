import { Check, CheckCircle2, ChevronDown, Search, UserPlus, X } from 'lucide-react';
import { UserAvatar } from '@shared/components/BrandMark';
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '@shared/components/uiStyles';
import { getCustomerDisplayName, getValidCompanyName } from '@shared/utils/format';
import type { InvoiceCreateState } from '../useInvoiceCreateState';

export function InvoiceClientSidebarCard({
  state,
  customerSelectId,
}: {
  state: InvoiceCreateState;
  customerSelectId: string;
}) {
  const {
    customerPickerRef,
    customerDropdownOpen,
    setCustomerDropdownOpen,
    customerSearch,
    setCustomerSearch,
    setRemoteCustomers,
    searchingCustomers,
    filteredCustomers,
    customerId,
    setCustomerId,
    setCustomers,
    selectedCustomer,
    setShowNewCustomer,
  } = state;

  return (
    <div className={`${CARD_CLASS} space-y-4 p-5`}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#101828]">Client Details</h2>
        <button
          type="button"
          onClick={() => setShowNewCustomer(true)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D38] hover:underline"
        >
          <UserPlus className="h-3.5 w-3.5" /> New
        </button>
      </div>

      <div ref={customerPickerRef} className="relative">
        <label htmlFor={customerSelectId} className={LABEL_CLASS}>
          Select Customer *
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#98A2B3]" />
          <input
            id={customerSelectId}
            type="text"
            role="combobox"
            aria-expanded={customerDropdownOpen}
            aria-autocomplete="list"
            value={customerSearch}
            onFocus={() => setCustomerDropdownOpen(true)}
            onChange={(e) => {
              const val = e.target.value;
              setCustomerSearch(val);
              if (!val.trim()) {
                setRemoteCustomers(null);
              }
              setCustomerDropdownOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setCustomerDropdownOpen(false);
              } else if (e.key === 'Enter' && customerDropdownOpen && filteredCustomers.length > 0) {
                e.preventDefault();
                const first = filteredCustomers[0];
                setCustomerId(String(first.id));
                setCustomers((prev) => (prev.some((p) => p.id === first.id) ? prev : [first, ...prev]));
                setCustomerSearch('');
                setCustomerDropdownOpen(false);
              }
            }}
            placeholder={
              selectedCustomer
                ? getCustomerDisplayName(selectedCustomer)
                : 'Search customer by name, email, or phone...'
            }
            className={`${INPUT_CLASS} pr-14 pl-9`}
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-1">
            {customerSearch && (
              <button
                type="button"
                onClick={() => {
                  setCustomerSearch('');
                  setRemoteCustomers(null);
                }}
                className="rounded p-1 text-[#98A2B3] hover:text-[#344054]"
                aria-label="Clear customer search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCustomerDropdownOpen((o) => !o)}
              className="rounded p-1 text-[#667085] hover:text-[#101828]"
              aria-label="Toggle customer list"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${customerDropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {customerDropdownOpen && (
          <div className="quiet-scroll absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-[#EAECF0] bg-white p-1.5 shadow-lg">
            {searchingCustomers ? (
              <div className="px-3 py-2.5 text-xs text-[#667085]">Searching customers...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="space-y-2 px-3 py-2.5 text-xs text-[#667085]">
                <div>No matching customers found.</div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerDropdownOpen(false);
                    setShowNewCustomer(true);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#0B5D38] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Create new customer
                </button>
              </div>
            ) : (
              filteredCustomers.map((c) => {
                const active = String(c.id) === customerId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCustomerId(String(c.id));
                      setCustomers((prev) => (prev.some((p) => p.id === c.id) ? prev : [c, ...prev]));
                      setCustomerSearch('');
                      setCustomerDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? 'bg-[#ECFDF3] font-semibold text-[#0B5D38]'
                        : 'text-[#101828] hover:bg-[#F4FBF7]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{getCustomerDisplayName(c)}</div>
                      <div className="truncate text-[11px] text-[#667085]">
                        {getValidCompanyName(c.company_name) &&
                        getValidCompanyName(c.company_name) !== c.name?.trim()
                          ? `${getValidCompanyName(c.company_name)} · `
                          : ''}
                        {c.email || c.phone || 'No contact info'}
                      </div>
                    </div>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {selectedCustomer && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <UserAvatar name={getCustomerDisplayName(selectedCustomer)} />
            <div className="min-w-0 space-y-0.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#101828]">
                <span className="truncate">{getCustomerDisplayName(selectedCustomer)}</span>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />
              </div>
              {(selectedCustomer.email || selectedCustomer.phone) && (
                <div className="truncate text-[#667085]">
                  {selectedCustomer.email || selectedCustomer.phone}
                </div>
              )}
              {selectedCustomer.address && (
                <div className="truncate text-[#667085]">{selectedCustomer.address}</div>
              )}
              {selectedCustomer.tin && (
                <div className="font-mono text-[11px] text-[#667085]">
                  TIN: {selectedCustomer.tin}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomerId('');
              setCustomerSearch('');
              setCustomerDropdownOpen(true);
            }}
            aria-label="Change selected customer"
            className="shrink-0 text-[11px] font-semibold text-[#667085] hover:text-[#101828]"
          >
            Change
          </button>
        </div>
      )}
    </div>
  );
}
