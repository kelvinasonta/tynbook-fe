export const INDUSTRIES = [
  'Agency & Consulting',
  'Retail & E-Commerce',
  'Wholesale & Distribution',
  'Real Estate & Estates',
  'IT & Software Services',
  'Logistics & Supply Chain',
  'Healthcare & Pharmacy',
  'Construction & Engineering',
  'Hospitality & Events',
  'Freelance & Creative',
];

export const NIGERIAN_BANKS = [
  'GTBank',
  'Zenith Bank',
  'Access Bank',
  'UBA',
  'First Bank',
  'Moniepoint MFB',
  'Kuda Bank',
  'Wema Bank',
  'Fidelity Bank',
  'Sterling Bank',
];

export const BRAND_SWATCHES = [
  { label: 'Emerald Green', primary: '#0B5D38', accent: '#9FE624' },
  { label: 'Midnight', primary: '#101828', accent: '#9FE624' },
  { label: 'Royal Blue', primary: '#1E3A8A', accent: '#60A5FA' },
  { label: 'Burgundy', primary: '#881337', accent: '#FBBF24' },
  { label: 'Slate', primary: '#334155', accent: '#38BDF8' },
];

export interface DraftLineItem {
  description: string;
  quantity: string;
  unitPrice: string;
}

export interface BusinessInfoForm {
  name: string;
  industry: string;
  email: string;
  phone: string;
  address: string;
  rc_number: string;
  tagline: string;
}

export interface BrandColorsForm {
  brand_color: string;
  accent_color: string;
}

export interface TaxSettingsForm {
  currency: string;
  vat_registered: boolean;
  default_vat_rate: string;
  wht_agent: boolean;
  default_wht_rate: string;
  tin: string;
  tax_office: string;
  invoice_prefix: string;
}

export interface BankDetailsForm {
  bank_name: string;
  account_number: string;
  account_name: string;
  paystack_payment_link: string;
}

export interface TemplateSelectionForm {
  invoice_template_id: number | null;
  receipt_template_id: number | null;
}

export interface TeamInviteForm {
  name: string;
  email: string;
  role: string;
}

export interface OnboardingCustomerForm {
  name: string;
  company_name: string;
  email: string;
  phone: string;
  payment_terms_days: string;
}
