export type ToolId =
  | 'vat-wht'
  | 'invoice-generator'
  | 'paye'
  | 'bulk-paye'
  | 'small-company-tax'
  | 'compliance-calendar'
  | 'cashflow-leak'
  | 'fx-margin'
  | 'early-discount'
  | 'credit-risk';

export type ToolCategory = 'tax' | 'payroll' | 'cashflow';

export interface ToolMeta {
  id: ToolId;
  slug: string;
  category: ToolCategory;
  shortTitle: string;
  title: string;
  description: string;
  exclusive?: boolean;
}

export const FREE_TOOLS: readonly ToolMeta[] = [
  {
    id: 'vat-wht',
    slug: 'vat-wht-calculator',
    category: 'tax',
    shortTitle: 'VAT & WHT Calculator',
    title: 'Nigerian 7.5% VAT & 2024 WHT Net-Cash Calculator',
    description:
      'Add or extract 7.5% VAT, apply sector WHT rates, check the ₦2M small-business exemption, and preview the missing-TIN 2× WHT rule.',
  },
  {
    id: 'invoice-generator',
    slug: 'free-invoice-generator',
    category: 'tax',
    shortTitle: 'Free Invoice Generator',
    title: 'Free Branded Nigerian VAT & WHT Invoice PDF Generator',
    description:
      'Build multi-line Naira invoices with bank NUBAN, TIN, 7.5% VAT, and WHT credit deductions—download as PDF or copy for WhatsApp.',
  },
  {
    id: 'compliance-calendar',
    slug: 'compliance-calendar',
    category: 'tax',
    shortTitle: 'Compliance Calendar',
    title: 'Live Nigerian Statutory Tax & Remittance Calendar',
    description:
      'Countdown to every monthly PenCom (7th), State IRS PAYE (10th), and NRS VAT/WHT (21st) deadline with a persistent checklist.',
    exclusive: true,
  },
  {
    id: 'paye',
    slug: 'paye-calculator',
    category: 'payroll',
    shortTitle: '2026 PAYE Calculator',
    title: 'NTA 2025 PAYE, Rent Relief & Pension Salary Calculator',
    description:
      'Estimate monthly take-home pay, 20% rent relief (up to ₦500k), 8% employee pension, and progressive PAYE bands under NTA 2025.',
  },
  {
    id: 'bulk-paye',
    slug: 'bulk-paye',
    category: 'payroll',
    shortTitle: 'Bulk PAYE Schedule',
    title: 'Bulk Staff PAYE, Pension & NHF CSV Schedule Builder',
    description:
      'Compute monthly PAYE, Pension, and NHF across multiple staff rows or paste CSV data, then export a ready filing sheet locally.',
  },
  {
    id: 'small-company-tax',
    slug: 'small-company-tax-checker',
    category: 'payroll',
    shortTitle: 'Small Company 0% CIT',
    title: 'NTA 2025 Small Company 0% CIT & 4% Dev Levy Checker',
    description:
      'Test turnover (≤₦100M) and fixed-asset (≤₦250M) thresholds to see if your company qualifies for 0% CIT and Development Levy exemption.',
  },
  {
    id: 'cashflow-leak',
    slug: 'cashflow-leak-calculator',
    category: 'cashflow',
    shortTitle: 'Late Invoice Cost',
    title: 'Overdue Invoice & Working-Capital Drag Calculator',
    description:
      'Measure how much cash is trapped by late B2B payers and how much financing cost faster WhatsApp & SMS chasers recover.',
    exclusive: true,
  },
  {
    id: 'fx-margin',
    slug: 'fx-margin-calculator',
    category: 'cashflow',
    shortTitle: 'FX Margin Protector',
    title: 'Naira FX Import Landed-Cost & Margin Calculator',
    description:
      'Convert USD/GBP/EUR supplier costs with bank/clearing surcharges and compute the exact Naira selling price to protect gross margin.',
    exclusive: true,
  },
  {
    id: 'early-discount',
    slug: 'early-discount-calculator',
    category: 'cashflow',
    shortTitle: 'Early-Pay vs Loan',
    title: 'Early-Payment Discount vs. Bank Overdraft Comparator',
    description:
      'See whether offering a 2–5% prompt-payment discount beats paying commercial overdraft interest while waiting 45–60 days for cash.',
    exclusive: true,
  },
  {
    id: 'credit-risk',
    slug: 'credit-limit-calculator',
    category: 'cashflow',
    shortTitle: 'Credit Limit Scorer',
    title: 'B2B Customer Credit Limit & Exposure Estimator',
    description:
      'Calculate a safe Naira credit ceiling for each wholesale or corporate buyer using order frequency, gross margin, and target DSO.',
    exclusive: true,
  },
];

export const TOOL_BY_SLUG: Record<string, ToolMeta> = Object.fromEntries(
  FREE_TOOLS.map((t) => [t.slug, t])
);

export const TOOL_BY_ID: Record<ToolId, ToolMeta> = Object.fromEntries(
  FREE_TOOLS.map((t) => [t.id, t])
) as Record<ToolId, ToolMeta>;
