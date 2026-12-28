import { Check, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '@shared/components/PageHeader';
import { BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';
import {
  OnboardingCompletedScreen,
  OnboardingFocusModal,
  OnboardingLivePreview,
} from '../onboarding/components/OnboardingPreviewPanel';
import {
  BankingStep,
  TeamInviteStep,
  TemplatesStep,
} from '../onboarding/components/OnboardingStepsBrandTeam';
import {
  BrandingStep,
  BusinessInfoStep,
  CurrencyTaxStep,
} from '../onboarding/components/OnboardingStepsBusiness';
import {
  CustomerStep,
  FirstInvoiceStep,
} from '../onboarding/components/OnboardingStepsCustomerInvoice';
import { useOnboardingState } from '../onboarding/useOnboardingState';
import { orgPath } from '@shared/utils/workspaceRoute';

export function OnboardingWizardPage() {
  const state = useOnboardingState();

  if (state.loading || !state.status) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-[#101828]/90" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-[460px] rounded-2xl border border-[#EAECF0] bg-white lg:col-span-4" />
          <div className="h-[460px] rounded-2xl border border-[#EAECF0] bg-white lg:col-span-8" />
        </div>
      </div>
    );
  }

  if (state.completedBanner && state.createdInvoice) {
    return (
      <OnboardingCompletedScreen
        business={state.business}
        createdInvoice={state.createdInvoice}
        activeCurrency={state.activeCurrency}
        copiedUrl={state.copiedUrl}
        onCopy={state.copyText}
        onGoDashboard={() =>
          state.navigate(orgPath(state.business?.uuid, '/'), { replace: true })
        }
      />
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Setup Guide"
        subtitle={`Configure ${state.business?.name || 'your workspace'} in under a minute — ${state.status.completed_steps_count} of ${state.status.total_steps_count} steps complete.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => state.setFocusOpen(true)}
              className={BTN_SECONDARY}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#52635A]" />
              Workspace Focus
            </button>
            <button
              type="button"
              onClick={() => void state.handleFinishOnly()}
              disabled={state.saving}
              className={BTN_SECONDARY}
            >
              Skip to Dashboard
            </button>
          </>
        }
      />

      <div className="flex items-center justify-between gap-4 border-b border-[#E5EAE7]">
        <nav
          aria-label="Onboarding steps"
          className="-mb-px flex items-center gap-5 overflow-x-auto"
        >
          {state.status.steps.map((step, idx) => {
            const stepNum = idx + 1;
            const clickable = stepNum >= 2;
            const isCurrent = state.activeStep === stepNum;

            return (
              <button
                key={step.key}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && state.setActiveStep(stepNum)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 text-xs font-medium transition ${
                  isCurrent
                    ? 'border-[#0B5D38] font-semibold text-[#0F1F17]'
                    : clickable
                      ? 'border-transparent text-[#52635A] hover:border-[#E5EAE7] hover:text-[#0F1F17]'
                      : 'cursor-default border-transparent text-[#52635A]'
                }`}
              >
                <span
                  className={`flex h-4.5 w-4.5 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                    step.completed
                      ? 'bg-[#ECFDF3] text-[#0B5D38]'
                      : isCurrent
                        ? 'bg-[#0B5D38] text-white'
                        : 'bg-[#F8FAF9] text-[#52635A]'
                  }`}
                >
                  {step.completed ? <Check className="h-3 w-3 stroke-[2.5]" /> : stepNum}
                </span>
                <span>{step.label}</span>
              </button>
            );
          })}
        </nav>

        <span className="hidden shrink-0 pb-3 text-xs font-medium text-[#0B5D38] tabular-nums sm:inline">
          {state.status.completion_percent}% complete
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <section className="min-w-0 lg:col-span-7">
          <div className={`${CARD_CLASS} min-w-0 p-5 sm:p-7`}>
            {state.activeStep === 2 && (
              <BusinessInfoStep
                totalSteps={state.status.total_steps_count}
                infoForm={state.infoForm}
                setInfoForm={state.setInfoForm}
                saving={state.saving}
                onSave={state.saveStep}
              />
            )}

            {state.activeStep === 3 && (
              <BrandingStep
                totalSteps={state.status.total_steps_count}
                business={state.business}
                infoForm={state.infoForm}
                brandColors={state.brandColors}
                setBrandColors={state.setBrandColors}
                uploadingLogo={state.uploadingLogo}
                saving={state.saving}
                onLogoUpload={state.handleLogoUpload}
                onSave={state.saveStep}
                onBack={() => state.setActiveStep(2)}
              />
            )}

            {state.activeStep === 4 && (
              <CurrencyTaxStep
                status={state.status}
                taxForm={state.taxForm}
                setTaxForm={state.setTaxForm}
                saving={state.saving}
                onSave={state.saveStep}
                onBack={() => state.setActiveStep(3)}
              />
            )}

            {state.activeStep === 5 && (
              <BankingStep
                totalSteps={state.status.total_steps_count}
                bankForm={state.bankForm}
                setBankForm={state.setBankForm}
                saving={state.saving}
                onSave={state.saveStep}
                onBack={() => state.setActiveStep(4)}
              />
            )}

            {state.activeStep === 6 && (
              <TemplatesStep
                status={state.status}
                templateSelection={state.templateSelection}
                setTemplateSelection={state.setTemplateSelection}
                selectedInvoiceTemplate={state.selectedInvoiceTemplate}
                selectedReceiptTemplate={state.selectedReceiptTemplate}
                bankForm={state.bankForm}
                activeCurrency={state.activeCurrency}
                brandColors={state.brandColors}
                saving={state.saving}
                onSave={state.saveStep}
                onBack={() => state.setActiveStep(5)}
              />
            )}

            {state.activeStep === 7 && (
              <TeamInviteStep
                totalSteps={state.status.total_steps_count}
                business={state.business}
                roles={state.roles}
                invitations={state.invitations}
                inviteForm={state.inviteForm}
                setInviteForm={state.setInviteForm}
                lastAcceptUrl={state.lastAcceptUrl}
                copiedUrl={state.copiedUrl}
                saving={state.saving}
                onInvite={state.handleInviteTeammate}
                onCopy={state.copyText}
                onSave={state.saveStep}
                onBack={() => state.setActiveStep(6)}
                onNext={() => state.setActiveStep(8)}
              />
            )}

            {state.activeStep === 8 && (
              <CustomerStep
                totalSteps={state.status.total_steps_count}
                customers={state.customers}
                selectedCustomerId={state.selectedCustomerId}
                setSelectedCustomerId={state.setSelectedCustomerId}
                customerForm={state.customerForm}
                setCustomerForm={state.setCustomerForm}
                saving={state.saving}
                onCreateCustomer={state.handleCreateCustomer}
                onBack={() => state.setActiveStep(7)}
                onNext={() => state.setActiveStep(9)}
              />
            )}

            {state.activeStep === 9 && (
              <FirstInvoiceStep
                totalSteps={state.status.total_steps_count}
                customers={state.customers}
                selectedCustomerId={state.selectedCustomerId}
                setSelectedCustomerId={state.setSelectedCustomerId}
                invoiceDueDays={state.invoiceDueDays}
                setInvoiceDueDays={state.setInvoiceDueDays}
                invoiceTitle={state.invoiceTitle}
                setInvoiceTitle={state.setInvoiceTitle}
                lineItems={state.lineItems}
                setLineItems={state.setLineItems}
                taxForm={state.taxForm}
                activeCurrency={state.activeCurrency}
                invoiceTotals={state.invoiceTotals}
                saving={state.saving}
                onCreateInvoice={state.handleCreateFirstInvoice}
                onBack={() => state.setActiveStep(8)}
              />
            )}
          </div>
        </section>

        <OnboardingLivePreview
          previewMode={state.previewMode}
          setPreviewMode={state.setPreviewMode}
          business={state.business}
          infoForm={state.infoForm}
          brandColors={state.brandColors}
          taxForm={state.taxForm}
          customerForm={state.customerForm}
          bankForm={state.bankForm}
          invoiceTitle={state.invoiceTitle}
          onPortalDemoClick={() =>
            state.pushToast({
              title:
                'Clients can pay here online or upload transfer proof for instant Finance verification.',
              severity: 'info',
            })
          }
        />
      </div>

      <OnboardingFocusModal
        open={state.focusOpen}
        onClose={() => state.setFocusOpen(false)}
        onUpdated={() => {
          state.setFocusOpen(false);
          state.pushToast({
            title: 'Workspace focus updated — your sidebar now shows only what you need.',
            severity: 'success',
          });
        }}
      />
    </div>
  );
}
