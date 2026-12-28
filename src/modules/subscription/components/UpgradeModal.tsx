import { ArrowRight, Check, KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ModalDialog } from '@shared/components/ModalDialog';
import { BTN_PRIMARY, BTN_SECONDARY, SUBTLE_PANEL_CLASS } from '@shared/components/uiStyles';
import { orgPath } from '@shared/utils/workspaceRoute';

export interface UpgradePromptTarget {
  featureName: string;
  requiredPlan: 'business' | 'enterprise';
}

interface UpgradeModalProps {
  target: UpgradePromptTarget | null;
  businessUuid?: string | null;
  onClose: () => void;
}

const PLAN_COPY: Record<
  'business' | 'enterprise',
  { title: string; price: string; summary: string; highlights: string[] }
> = {
  business: {
    title: 'Business Plan',
    price: '₦15,000 / month',
    summary: 'Built for growing SMEs with a finance desk, CRM, projects, and recurring clients.',
    highlights: [
      'Up to 500 invoices / month, unlimited quotes & customers',
      'Up to 5 team members · 10 GB Document Vault',
      'Excel & CSV Import + Export',
      'Bills, Expenses, CRM, Sales Orders, Projects & Tax Reports',
      'Multi-stage Approval Workflows & Maker-Checker Controls',
      'Recurring invoices + WhatsApp/SMS chasers',
    ],
  },
  enterprise: {
    title: 'Enterprise Plan',
    price: '₦45,000 / month',
    summary: 'Complete Business OS for multi-branch teams, inventory, payroll, and governance.',
    highlights: [
      'Everything in Business + up to 5 Multi-Org workspaces',
      'Unlimited invoices, team seats & 50 GB Document Vault',
      'Inventory/WMS, Payroll & Workforce Operations',
      'Automation Workflows, BI Analytics & FIRS E-Invoicing',
      'Background Queued Exports & 7-year Audit Logs',
    ],
  },
};

export function UpgradeModal({ target, businessUuid, onClose }: UpgradeModalProps) {
  const planKey = target?.requiredPlan ?? 'business';
  const plan = PLAN_COPY[planKey];

  return (
    <ModalDialog
      open={Boolean(target)}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      title={`Unlock ${target?.featureName ?? 'Feature'}`}
      subtitle={`Available on the ${plan.title} (${plan.price}).`}
    >
      <div className="space-y-4">
        <div className={`${SUBTLE_PANEL_CLASS} flex items-start gap-3 p-4`}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3] text-[#0B5D38]">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#101828]">{plan.title}</span>
              <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B5D38]">
                {plan.price}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#667085]">{plan.summary}</p>
          </div>
        </div>

        <ul className="space-y-2 text-xs text-[#344054]">
          {plan.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B5D38]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-end gap-2 border-t border-[#EAECF0] pt-4">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Not Now
          </button>
          <Link
            to={orgPath(businessUuid, '/billing')}
            onClick={onClose}
            className={BTN_PRIMARY}
          >
            View Plans &amp; Upgrade
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </ModalDialog>
  );
}
