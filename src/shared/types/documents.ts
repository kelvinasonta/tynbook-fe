export type DocumentTemplateType =
  | 'invoice'
  | 'receipt'
  | 'quotation'
  | 'proforma'
  | 'email'
  | 'payment_reminder'
  | 'customer_notification';

export type DocumentTemplateStyle =
  | 'minimal'
  | 'corporate'
  | 'modern'
  | 'elegant'
  | 'classic'
  | 'professional';

export interface DocumentTemplate {
  id: number;
  uuid?: string;
  business_id: number;
  name: string;
  type: DocumentTemplateType;
  style: DocumentTemplateStyle;
  is_default: boolean;
  primary_color: string;
  accent_color: string;
  show_logo: boolean;
  show_business_details: boolean;
  show_tax_breakdown: boolean;
  show_payment_instructions: boolean;
  show_signature: boolean;
  custom_business_name: string | null;
  custom_address: string | null;
  custom_contact: string | null;
  header_text: string | null;
  payment_instructions: string | null;
  footer_text: string | null;
  signature_name: string | null;
  signature_title: string | null;
  email_subject: string | null;
  body_template: string | null;
}

export interface TemplateTypeMeta {
  id: DocumentTemplateType;
  label: string;
  category: 'document' | 'message';
  description: string;
}

export interface TemplateStyleMeta {
  id: DocumentTemplateStyle;
  label: string;
  description: string;
}

export interface TemplateVariableMeta {
  token: string;
  label: string;
  example: string;
}
