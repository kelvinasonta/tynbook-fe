import { useCallback, useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  Eye,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { ConfirmDialog } from '@shared/components/ConfirmDialog';
import { EmptyState } from '@shared/components/EmptyState';
import { ExportFormatModal, type SpreadsheetExportFormat } from '@shared/components/ExportFormatModal';
import { ModalDialog } from '@shared/components/ModalDialog';
import { PageHeader } from '@shared/components/PageHeader';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  SUBTLE_PANEL_CLASS,
} from '@shared/components/uiStyles';
import { useAuth } from '@app/providers/useAuth';
import { useToast } from '@app/providers/useToast';
import { apiFetch, downloadAuthorizedExport } from '@shared/api/api';
import { brandSlug } from '@shared/utils/brand';
import { formatDate, formatNaira, koboToNairaInput, nairaToKobo } from '@shared/utils/format';

interface EmployeeCompProfile {
  base_salary_kobo?: number;
  housing_allowance_kobo?: number;
  transport_allowance_kobo?: number;
  other_allowance_kobo?: number;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_name?: string | null;
  tax_id?: string | null;
  pension_pin?: string | null;
  paye_enabled?: boolean;
  pension_enabled?: boolean;
  nhf_enabled?: boolean;
  job_title?: string | null;
  employee_code?: string | null;
}

interface EmployeeRow {
  user_id: number;
  name: string;
  email: string;
  profile: EmployeeCompProfile | null;
}

interface PayrollItem {
  id: number;
  user_id: number;
  employee_name: string;
  employee_code: string | null;
  job_title: string | null;
  base_salary_kobo: number;
  allowances_kobo: number;
  bonus_kobo: number;
  gross_pay_kobo: number;
  paye_tax_kobo: number;
  pension_employee_kobo: number;
  pension_employer_kobo: number;
  nhf_kobo: number;
  other_deductions_kobo: number;
  total_deductions_kobo: number;
  net_pay_kobo: number;
  bank_name: string | null;
  bank_account_number: string | null;
}

interface PayrollRun {
  id: number;
  run_number: string;
  period_start: string;
  period_end: string;
  pay_date: string;
  status: string;
  total_gross_kobo: number;
  total_deductions_kobo: number;
  total_paye_kobo: number;
  total_pension_employee_kobo: number;
  total_pension_employer_kobo: number;
  total_net_kobo: number;
  expense_id: number | null;
  notes: string | null;
  items?: PayrollItem[];
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function RunStatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === 'paid'
      ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
      : s === 'approved'
        ? 'bg-[#F0F9FF] text-[#026AA2] border-[#B9E6FE]'
        : 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${cls}`}>
      {status}
    </span>
  );
}

export function PayrollPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();

  const canCreate = hasPermission('payroll.create');
  const canApprove = hasPermission('payroll.approve');
  const canPay = hasPermission('payroll.pay');

  const [tab, setTab] = useState<'runs' | 'compensation'>('runs');
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [exportRunTarget, setExportRunTarget] = useState<PayrollRun | null>(null);

  // Create Run Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [periodStart, setPeriodStart] = useState(() => {
    const now = new Date();
    return toLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [periodEnd, setPeriodEnd] = useState(() => {
    const now = new Date();
    return toLocalIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  });
  const [payDate, setPayDate] = useState(() => toLocalIsoDate(new Date()));
  const [runNotes, setRunNotes] = useState('');

  // Run Details Modal
  const [selectedRun, setSelectedRun] = useState<PayrollRun | null>(null);
  const [deleteRun, setDeleteRun] = useState<PayrollRun | null>(null);

  // Edit Compensation Modal
  const [compTarget, setCompTarget] = useState<EmployeeRow | null>(null);
  const [baseSalary, setBaseSalary] = useState('');
  const [housing, setHousing] = useState('');
  const [transport, setTransport] = useState('');
  const [otherAllow, setOtherAllow] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankAccName, setBankAccName] = useState('');
  const [taxId, setTaxId] = useState('');
  const [pensionPin, setPensionPin] = useState('');
  const [payeEnabled, setPayeEnabled] = useState(true);
  const [pensionEnabled, setPensionEnabled] = useState(true);
  const [nhfEnabled, setNhfEnabled] = useState(false);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    apiFetch<{ payroll_runs: PayrollRun[]; employees: EmployeeRow[] }>('/payroll')
      .then((res) => {
        if (!active) return;
        setRuns(res.payroll_runs);
        setEmployees(res.employees);
      })
      .catch((err: unknown) => {
        if (!active) return;
        pushToast({
          title: err instanceof Error ? err.message : 'Failed to load payroll.',
          severity: 'error',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick, pushToast]);

  async function handleCreateRun(e: React.FormEvent) {
    e.preventDefault();
    if (!canCreate || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ payroll_run: PayrollRun }>('/payroll/runs', {
        method: 'POST',
        body: JSON.stringify({
          period_start: periodStart,
          period_end: periodEnd,
          pay_date: payDate,
          notes: runNotes.trim() || undefined,
        }),
      });
      setCreateOpen(false);
      setRunNotes('');
      setSelectedRun(res.payroll_run);
      pushToast({ title: `Payroll run ${res.payroll_run.run_number} drafted.`, severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Failed to create payroll run.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApproveRun(runId: number) {
    if (!canApprove || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ payroll_run: PayrollRun }>(`/payroll/runs/${runId}/approve`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setSelectedRun(res.payroll_run);
      pushToast({ title: `Approved ${res.payroll_run.run_number}.`, severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not approve payroll run.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkPaid(runId: number) {
    if (!canPay || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ payroll_run: PayrollRun }>(`/payroll/runs/${runId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ record_expense: true }),
      });
      setSelectedRun(res.payroll_run);
      pushToast({
        title: `Marked ${res.payroll_run.run_number} as paid and recorded payroll expense.`,
        severity: 'success',
      });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not mark payroll run paid.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteRun() {
    if (!deleteRun || !canCreate || submitting) return;
    setSubmitting(true);
    try {
      await apiFetch(`/payroll/runs/${deleteRun.id}`, { method: 'DELETE' });
      setDeleteRun(null);
      if (selectedRun?.id === deleteRun.id) setSelectedRun(null);
      pushToast({ title: 'Draft payroll run deleted.', severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not delete payroll run.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function openCompensationModal(emp: EmployeeRow) {
    if (!canCreate) return;
    setCompTarget(emp);
    setBaseSalary(koboToNairaInput(emp.profile?.base_salary_kobo ?? 0));
    setHousing(koboToNairaInput(emp.profile?.housing_allowance_kobo ?? 0));
    setTransport(koboToNairaInput(emp.profile?.transport_allowance_kobo ?? 0));
    setOtherAllow(koboToNairaInput(emp.profile?.other_allowance_kobo ?? 0));
    setBankName(emp.profile?.bank_name ?? '');
    setBankAcc(emp.profile?.bank_account_number ?? '');
    setBankAccName(emp.profile?.bank_account_name ?? '');
    setTaxId(emp.profile?.tax_id ?? '');
    setPensionPin(emp.profile?.pension_pin ?? '');
    setPayeEnabled(emp.profile?.paye_enabled ?? true);
    setPensionEnabled(emp.profile?.pension_enabled ?? true);
    setNhfEnabled(emp.profile?.nhf_enabled ?? false);
  }

  async function handleSaveCompensation(e: React.FormEvent) {
    e.preventDefault();
    if (!compTarget || !canCreate || submitting) return;
    setSubmitting(true);
    try {
      await apiFetch(`/payroll/employees/${compTarget.user_id}/compensation`, {
        method: 'PUT',
        body: JSON.stringify({
          base_salary_kobo: nairaToKobo(baseSalary || '0'),
          housing_allowance_kobo: nairaToKobo(housing || '0'),
          transport_allowance_kobo: nairaToKobo(transport || '0'),
          other_allowance_kobo: nairaToKobo(otherAllow || '0'),
          bank_name: bankName.trim() || null,
          bank_account_number: bankAcc.trim() || null,
          bank_account_name: bankAccName.trim() || null,
          tax_id: taxId.trim() || null,
          pension_pin: pensionPin.trim() || null,
          paye_enabled: payeEnabled,
          pension_enabled: pensionEnabled,
          nhf_enabled: nhfEnabled,
        }),
      });
      setCompTarget(null);
      pushToast({ title: `Updated compensation for ${compTarget.name}.`, severity: 'success' });
      reload();
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not update compensation.',
        severity: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function exportBankSchedule(run: PayrollRun, format: SpreadsheetExportFormat) {
    try {
      const safeRunNumber = (run.run_number || `run-${run.id}`)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      await downloadAuthorizedExport(
        `/payroll/runs/${run.id}/export?format=${format}`,
        `${brandSlug()}-payroll-${safeRunNumber}-bank-schedule.${format}`
      );
    } catch (err) {
      pushToast({
        title: err instanceof Error ? err.message : 'Could not export bank schedule.',
        severity: 'error',
      });
    }
  }

  const salariedCount = employees.filter((e) => (e.profile?.base_salary_kobo ?? 0) > 0).length;
  const latestRun = runs[0];
  const monthlyConfiguredGross = employees.reduce(
    (sum, e) =>
      sum +
      (e.profile?.base_salary_kobo ?? 0) +
      (e.profile?.housing_allowance_kobo ?? 0) +
      (e.profile?.transport_allowance_kobo ?? 0) +
      (e.profile?.other_allowance_kobo ?? 0),
    0
  );
  const latestRunStatutory = latestRun
    ? latestRun.total_paye_kobo + latestRun.total_pension_employee_kobo + latestRun.total_pension_employer_kobo
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payroll"
        subtitle="Nigerian PAYE, Pension (8%/10%), NHF & monthly salary disbursements"
        actions={
          canCreate ? (
            <button type="button" onClick={() => setCreateOpen(true)} className={BTN_PRIMARY}>
              <Plus className="h-4 w-4" />
              Run Payroll
            </button>
          ) : undefined
        }
      />

      {/* Full-Width 4-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Hero Card: Latest Run Net Pay */}
        <div className="relative overflow-hidden rounded-xl border border-[#062C1C] bg-gradient-to-br from-[#062C1C] via-[#093B25] to-[#0B4B2E] p-5 text-white shadow-[0_12px_28px_-10px_rgba(6,44,28,0.45)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[#9FE624]/15 blur-2xl"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-100/80">Latest Run Net Pay</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#9FE624]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-36 animate-pulse rounded-md bg-white/15" />
          ) : (
            <div className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
              {latestRun ? formatNaira(latestRun.total_net_kobo) : '₦0.00'}
            </div>
          )}
          <div className="mt-2.5 flex items-center justify-between text-xs text-emerald-100/80">
            <span className="tabular-nums">
              {latestRun ? `${latestRun.run_number} · ${latestRun.status}` : 'No payroll runs yet'}
            </span>
          </div>
        </div>

        {/* Configured Monthly Gross */}
        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Configured Monthly Gross</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-32 animate-pulse rounded-md bg-[#EAECF0]" />
          ) : (
            <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
              {formatNaira(monthlyConfiguredGross)}
            </div>
          )}
          <div className="mt-2.5 text-xs text-[#667085]">Base salaries &amp; allowances</div>
        </div>

        {/* Salaried Staff */}
        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Salaried Staff</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-md bg-[#EAECF0]" />
          ) : (
            <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
              {salariedCount}{' '}
              <span className="text-base font-medium text-[#667085]">/ {employees.length}</span>
            </div>
          )}
          <div className="mt-2.5 text-xs text-[#667085]">Active compensation profiles</div>
        </div>

        {/* Latest Run Statutory */}
        <div className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#667085]">Latest Run Statutory</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4FBF7] text-[#0B5D38]">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          {loading ? (
            <div className="mt-3 h-8 w-32 animate-pulse rounded-md bg-[#EAECF0]" />
          ) : (
            <div className="mt-3 text-2xl font-bold tracking-tight text-[#101828] tabular-nums">
              {formatNaira(latestRunStatutory)}
            </div>
          )}
          <div className="mt-2.5 text-xs text-[#667085]">PAYE + Pension (EE &amp; ER)</div>
        </div>
      </div>

      {/* Underline Tabs */}
      <div className="flex gap-6 border-b border-[#EAECF0]">
        <button
          type="button"
          onClick={() => setTab('runs')}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 py-3 text-xs font-semibold transition ${
            tab === 'runs'
              ? 'border-[#0B5D38] text-[#0B5D38]'
              : 'border-transparent text-[#667085] hover:border-[#D0D5DD] hover:text-[#344054]'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          <span>Payroll Runs</span>
          <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#475467] tabular-nums">
            {runs.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('compensation')}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 py-3 text-xs font-semibold transition ${
            tab === 'compensation'
              ? 'border-[#0B5D38] text-[#0B5D38]'
              : 'border-transparent text-[#667085] hover:border-[#D0D5DD] hover:text-[#344054]'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Staff Compensation</span>
          <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#475467] tabular-nums">
            {employees.length}
          </span>
        </button>
      </div>

      {tab === 'runs' && (
        <div className={`${CARD_CLASS} p-5`}>
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="grid grid-cols-6 items-center gap-4 rounded-lg border border-[#EAECF0] p-3.5">
                  <div className="h-4 w-24 rounded bg-[#EAECF0]" />
                  <div className="h-4 w-32 rounded bg-[#EAECF0]" />
                  <div className="h-5 w-16 rounded-md bg-[#EAECF0]" />
                  <div className="ml-auto h-4 w-20 rounded bg-[#EAECF0]" />
                  <div className="ml-auto h-4 w-20 rounded bg-[#EAECF0]" />
                  <div className="ml-auto h-7 w-16 rounded-lg bg-[#EAECF0]" />
                </div>
              ))}
            </div>
          ) : runs.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No payroll runs yet"
              description="Configure staff salaries and PAYE/Pension details first, then run your monthly payroll."
              action={
                <button
                  type="button"
                  onClick={() => setTab('compensation')}
                  className={BTN_SECONDARY}
                >
                  <Users className="h-4 w-4" />
                  Configure Staff Compensation
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-3">Run #</th>
                    <th className="whitespace-nowrap px-3 py-3">Period</th>
                    <th className="whitespace-nowrap px-3 py-3">Pay Date</th>
                    <th className="whitespace-nowrap px-3 py-3">Status</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Gross</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">PAYE &amp; Pen</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Net Pay</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                  {runs.map((run) => (
                    <tr key={run.id} className="transition hover:bg-[#F9FAFB]">
                      <td className="px-3 py-3 font-mono text-xs font-semibold text-[#101828]">{run.run_number}</td>
                      <td className="px-3 py-3 text-xs text-[#475467]">
                        {formatDate(run.period_start)} – {formatDate(run.period_end)}
                      </td>
                      <td className="px-3 py-3 text-xs text-[#475467]">{formatDate(run.pay_date)}</td>
                      <td className="px-3 py-3">
                        <RunStatusBadge status={run.status} />
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-[#101828]">{formatNaira(run.total_gross_kobo)}</td>
                      <td className="px-3 py-3 text-right text-xs text-[#667085]">
                        {formatNaira(run.total_paye_kobo + run.total_pension_employee_kobo)}
                      </td>
                      <td className="px-3 py-3 text-right text-xs font-semibold text-[#027A48]">
                        {formatNaira(run.total_net_kobo)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => setSelectedRun(run)} className={BTN_SECONDARY}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          {canCreate && run.status === 'draft' && (
                            <button
                              type="button"
                              aria-label={`Delete ${run.run_number}`}
                              onClick={() => setDeleteRun(run)}
                              className="rounded-lg border border-[#EAECF0] p-2 text-[#667085] transition hover:border-rose-200 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'compensation' && (
        <div className={`${CARD_CLASS} p-5`}>
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className={`${SUBTLE_PANEL_CLASS} flex items-center justify-between gap-4 p-4`}>
                  <div className="space-y-2">
                    <div className="h-4 w-36 rounded bg-[#EAECF0]" />
                    <div className="h-3 w-56 rounded bg-[#EAECF0]" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="space-y-1.5 text-right">
                      <div className="ml-auto h-4 w-24 rounded bg-[#EAECF0]" />
                      <div className="ml-auto h-3 w-28 rounded bg-[#EAECF0]" />
                    </div>
                    <div className="h-9 w-16 rounded-lg bg-[#EAECF0]" />
                  </div>
                </div>
              ))}
            </div>
          ) : employees.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No staff members found"
              description="Add employees to your organization first, then configure their base salary, allowances, and statutory deductions here."
            />
          ) : (
            <div className="space-y-2.5">
              {employees.map((emp) => {
                const gross =
                  (emp.profile?.base_salary_kobo ?? 0) +
                  (emp.profile?.housing_allowance_kobo ?? 0) +
                  (emp.profile?.transport_allowance_kobo ?? 0) +
                  (emp.profile?.other_allowance_kobo ?? 0);
                return (
                  <div
                    key={emp.user_id}
                    className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3 p-4`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#101828]">{emp.name}</div>
                      <div className="mt-0.5 text-xs text-[#667085]">
                        {emp.profile?.job_title ?? emp.email} ·{' '}
                        {emp.profile?.bank_name
                          ? `${emp.profile.bank_name} (${emp.profile.bank_account_number ?? '—'})`
                          : 'No bank details'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-semibold text-[#101828]">{formatNaira(gross)} / mo</div>
                        <div className="text-[11px] text-[#667085]">
                          {(emp.profile?.paye_enabled ?? true) ? 'PAYE' : 'No PAYE'} ·{' '}
                          {(emp.profile?.pension_enabled ?? true) ? 'Pension 8%/10%' : 'No Pension'}
                          {emp.profile?.nhf_enabled ? ' · NHF 2.5%' : ''}
                        </div>
                      </div>
                      {canCreate && (
                        <button type="button" onClick={() => openCompensationModal(emp)} className={BTN_SECONDARY}>
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create Payroll Run Modal */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Payroll Run">
        <form onSubmit={(e) => void handleCreateRun(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Period Start</label>
              <input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Period End</label>
              <input
                type="date"
                min={periodStart}
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Pay Date</label>
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <input
              value={runNotes}
              onChange={(e) => setRunNotes(e.target.value)}
              placeholder="Monthly payroll"
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={BTN_SECONDARY} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY} disabled={submitting || !canCreate}>
              {submitting ? 'Generating...' : 'Generate Draft Run'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Run Details Modal */}
      <ModalDialog
        open={Boolean(selectedRun)}
        onClose={() => setSelectedRun(null)}
        title={selectedRun ? `Payroll Run ${selectedRun.run_number}` : 'Payroll Run'}
        subtitle={
          selectedRun ? `${formatDate(selectedRun.period_start)} – ${formatDate(selectedRun.period_end)}` : undefined
        }
      >
        {selectedRun && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 text-xs tabular-nums sm:grid-cols-3">
              <div className={`${SUBTLE_PANEL_CLASS} p-4`}>
                <div className="text-[#667085]">Gross Pay</div>
                <div className="mt-1 text-sm font-semibold text-[#101828]">
                  {formatNaira(selectedRun.total_gross_kobo)}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-4`}>
                <div className="text-[#667085]">PAYE + Pension (EE)</div>
                <div className="mt-1 text-sm font-semibold text-[#B54708]">
                  {formatNaira(selectedRun.total_paye_kobo + selectedRun.total_pension_employee_kobo)}
                </div>
              </div>
              <div className={`${SUBTLE_PANEL_CLASS} p-4`}>
                <div className="text-[#667085]">Net Disbursement</div>
                <div className="mt-1 text-sm font-semibold text-[#027A48]">
                  {formatNaira(selectedRun.total_net_kobo)}
                </div>
              </div>
            </div>

            {(selectedRun.items ?? []).length === 0 ? (
              <EmptyState
                compact
                icon={Users}
                title="No employees in this run"
                description="This payroll run has no line items."
              />
            ) : (
              <div className="max-h-64 overflow-auto rounded-lg border border-[#EAECF0]">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
                    <tr>
                      <th className="whitespace-nowrap px-3 py-2.5">Employee</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Gross</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">PAYE</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Pension</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">NHF</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right">Net Pay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                    {(selectedRun.items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 font-medium text-[#101828]">{item.employee_name}</td>
                        <td className="px-3 py-2 text-right text-[#344054]">{formatNaira(item.gross_pay_kobo)}</td>
                        <td className="px-3 py-2 text-right text-[#475467]">{formatNaira(item.paye_tax_kobo)}</td>
                        <td className="px-3 py-2 text-right text-[#475467]">
                          {formatNaira(item.pension_employee_kobo)}
                        </td>
                        <td className="px-3 py-2 text-right text-[#475467]">{formatNaira(item.nhf_kobo)}</td>
                        <td className="px-3 py-2 text-right font-semibold text-[#027A48]">
                          {formatNaira(item.net_pay_kobo)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={() => setExportRunTarget(selectedRun)}
                className={BTN_SECONDARY}
              >
                <Download className="h-3.5 w-3.5" />
                Export Bank Schedule
              </button>
              <div className="flex gap-2">
                {canApprove && selectedRun.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() => void handleApproveRun(selectedRun.id)}
                    className={BTN_PRIMARY}
                    disabled={submitting}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {submitting ? 'Approving...' : 'Approve Run'}
                  </button>
                )}
                {canPay && selectedRun.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => void handleMarkPaid(selectedRun.id)}
                    className={BTN_PRIMARY}
                    disabled={submitting}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {submitting ? 'Processing...' : 'Mark Paid & Record Expense'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Edit Compensation Modal */}
      <ModalDialog
        open={Boolean(compTarget)}
        onClose={() => setCompTarget(null)}
        title={compTarget ? `Compensation · ${compTarget.name}` : 'Edit Compensation'}
      >
        <form onSubmit={(e) => void handleSaveCompensation(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Base Salary (₦/mo)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Housing Allowance (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={housing}
                onChange={(e) => setHousing(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Transport Allowance (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={transport}
                onChange={(e) => setTransport(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Other Allowances (₦)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={otherAllow}
                onChange={(e) => setOtherAllow(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Bank Name</label>
              <input value={bankName} onChange={(e) => setBankName(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Account Number</label>
              <input
                value={bankAcc}
                onChange={(e) => setBankAcc(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Account Name</label>
              <input
                value={bankAccName}
                onChange={(e) => setBankAccName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Tax ID (TIN)</label>
              <input value={taxId} onChange={(e) => setTaxId(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Pension PIN (RSA)</label>
            <input value={pensionPin} onChange={(e) => setPensionPin(e.target.value)} className={INPUT_CLASS} />
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[#344054]">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={payeEnabled}
                onChange={(e) => setPayeEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B5D38]"
              />
              PAYE Tax
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={pensionEnabled}
                onChange={(e) => setPensionEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B5D38]"
              />
              Pension (8% EE / 10% ER)
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={nhfEnabled}
                onChange={(e) => setNhfEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B5D38]"
              />
              NHF (2.5% Basic)
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompTarget(null)} className={BTN_SECONDARY} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY} disabled={submitting || !canCreate}>
              {submitting ? 'Saving...' : 'Save Compensation'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteRun)}
        title="Delete Payroll Run"
        description={`Delete draft payroll run ${deleteRun?.run_number ?? ''}?`}
        confirmLabel={submitting ? 'Deleting...' : 'Delete'}
        onConfirm={() => void handleDeleteRun()}
        onClose={() => setDeleteRun(null)}
      />

      <ExportFormatModal
        open={exportRunTarget !== null}
        onClose={() => setExportRunTarget(null)}
        title="Export Bank Schedule"
        onExport={async (format) => {
          if (exportRunTarget) {
            await exportBankSchedule(exportRunTarget, format);
          }
        }}
      />
    </div>
  );
}
