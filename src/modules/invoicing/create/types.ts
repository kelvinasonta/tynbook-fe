import type { DocumentType, TaxTreatment } from '@shared/types';

export interface LineDraft {
  catalog_item_id: string;
  description: string;
  quantity: string;
  unit_price_naira: string;
  discount_naira: string;
  tax_treatment: TaxTreatment;
  vat_rate: string;
  hsn_sac_code: string;
}

export const AI_INVOICE_DRAFT_ENABLED = import.meta.env.VITE_AI_INVOICING_ENABLED === 'true';

export function resolveInitialDocType(modeParam: string | null): DocumentType {
  if (modeParam === 'quotation' || modeParam === 'quote') return 'quotation';
  if (modeParam === 'proforma') return 'proforma';
  return 'invoice';
}
