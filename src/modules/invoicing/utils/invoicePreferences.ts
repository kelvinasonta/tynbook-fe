import type { Business, InvoicePreferences } from '@shared/types';

export const DEFAULT_INVOICE_PREFERENCES: InvoicePreferences = {
  enable_discount: true,
  enable_wht: true,
  enable_lpo_number: true,
  enable_approval_ref: true,
  enable_wht_category: true,
  enable_per_item_vat: false,
  enable_nrs_einvoicing: true,
};

export function resolveInvoicePreferences(business: Business | null): InvoicePreferences {
  const raw = business?.invoice_preferences;
  const isNgn = !business?.currency || business.currency.toUpperCase() === 'NGN';
  return {
    enable_discount: raw?.enable_discount ?? true,
    enable_wht: raw?.enable_wht ?? isNgn,
    enable_lpo_number: raw?.enable_lpo_number ?? true,
    enable_approval_ref: raw?.enable_approval_ref ?? true,
    enable_wht_category: raw?.enable_wht_category ?? isNgn,
    enable_per_item_vat: raw?.enable_per_item_vat ?? false,
    enable_nrs_einvoicing: raw?.enable_nrs_einvoicing ?? isNgn,
  };
}
