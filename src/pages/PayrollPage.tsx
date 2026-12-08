import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  Eye,
  Plus,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ExportFormatModal, type SpreadsheetExportFormat } from '../components/ExportFormatModal';
import { ModalDialog } from '../components/ModalDialog';
import { PageHeader } from '../components/PageHeader';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS, INPUT_CLASS, LABEL_CLASS, SUBTLE_PANEL_CLASS } from '../components/uiStyles';
import { useToast } from '../context/useToast';
import { apiFetch, downloadAuthorizedExport } from '../lib/api';
import { formatDate, formatNaira, koboToNairaInput, nairaToKobo } from '../lib/format';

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
  const { pushToast } = useToast();
  const [tab, setTab] = useState<'runs' | 'compensation'>('runs');
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [exportRunTarget, setExportRunTarget] = useState<PayrollRun | null>(null);

  // Create Run Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [periodStart, setPeriodStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [periodEnd, setPeriodEnd] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  });
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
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
    }
  }

  async function handleApproveRun(runId: number) {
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
    }
  }

  async function handleMarkPaid(runId: number) {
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
    }
  }

  async function handleDeleteRun() {
    if (!deleteRun) return;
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
    }
  }

  function openCompensationModal(emp: EmployeeRow) {
    setCompTarget(emp);
    setBaseSalary(koboToNairaInput(emp.profile?.base_salary_kobo ?? 0));
    setHousing(koboToNairaInput(emp.profile?.housing_allowance_kobo ?? 0));
    setTransport(koboToNairaInput(emp.profile?.transport_allowance_kobo ?? 0));
    setOtherAllow(koboToNairaInput(emp.profile?.other_allowance_kobo ?? 0));
    setBankName(emp.profile?.bank_name ?? '');
    setBankAcc(emp.profile?.bank_account_number ?? '');
    setPayeEnabled(emp.profile?.paye_enabled ?? true);
    setPensionEnabled(emp.profile?.pension_enabled ?? true);
    setNhfEnabled(emp.profile?.nhf_enabled ?? false);
  }

  async function handleSaveCompensation(e: React.FormEvent) {
    e.preventDefault();
    if (!compTarget) return;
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
    }
  }

  async function exportBankSchedule(run: PayrollRun, format: SpreadsheetExportFormat) {
    try {
      await downloadAuthorizedExport(
        `/payroll/runs/${run.id}/export?format=${format}`,
        `${run.run_number}-bank-schedule.${format}`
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
  const monthlyEstimatedNet = employees.reduce(
    (sum, e) =>
      sum +
      (e.profile?.base_salary_kobo ?? 0) +
      (e.profile?.housing_allowance_kobo ?? 0) +
      (e.profile?.transport_allowance_kobo ?? 0) +
      (e.profile?.other_allowance_kobo ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payroll"
        subtitle="Nigerian PAYE, Pension (8%/10%), NHF & monthly salary disbursements"
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" />
            Run Payroll
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Salaried Staff</div>
          <div className="mt-1 text-2xl font-semibold text-[#101828] tabular-nums">
            {salariedCount} / {employees.length}
          </div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Configured Monthly Gross</div>
          <div className="mt-1 text-2xl font-semibold text-[#101828] tabular-nums">{formatNaira(monthlyEstimatedNet)}</div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Latest Run Net Pay</div>
          <div className="mt-1 text-2xl font-semibold text-[#027A48] tabular-nums">
            {latestRun ? formatNaira(latestRun.total_net_kobo) : '₦0.00'}
          </div>
        </div>
        <div className={CARD_CLASS}>
          <div className="text-xs text-[#667085]">Latest Run Statutory (PAYE + Pen)</div>
          <div className="mt-1 text-2xl font-semibold text-[#101828] tabular-nums">
            {latestRun
              ? formatNaira(latestRun.total_paye_kobo + latestRun.total_pension_employee_kobo + latestRun.total_pension_employer_kobo)
              : '₦0.00'}
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[#EAECF0] pb-3">
        <button
          type="button"
          onClick={() => setTab('runs')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'runs' ? 'bg-[#C8EE44] text-[#1B212D]' : 'bg-[#F8F9FA] text-[#6B7280]'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          Payroll Runs ({runs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('compensation')}
          className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            tab === 'compensation' ? 'bg-[#C8EE44] text-[#1B212D]' : 'bg-[#F8F9FA] text-[#6B7280]'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Staff Compensation ({employees.length})
        </button>
      </div>

      {tab === 'runs' && (
        <div className={CARD_CLASS}>
          {loading ? (
            <p className="py-10 text-center text-sm text-[#667085]">Loading payroll runs...</p>
          ) : runs.length === 0 ? (
            <div className="py-10 text-center">
              <Wallet className="mx-auto h-8 w-8 text-[#98A2B3]" />
              <p className="mt-2 text-sm font-medium text-[#101828]">No payroll runs yet</p>
              <p className="text-xs text-[#667085]">Configure staff salaries first, then click Run Payroll.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EAECF0] text-xs text-[#667085]">
                  <tr>
                    <th className="py-2 pr-3">Run #</th>
                    <th className="py-2 pr-3">Period</th>
                    <th className="py-2 pr-3">Pay Date</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Gross</th>
                    <th className="py-2 pr-3 text-right">PAYE & Pen</th>
                    <th className="py-2 pr-3 text-right">Net Pay</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                  {runs.map((run) => (
                    <tr key={run.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#101828]">{run.run_number}</td>
                      <td className="py-2.5 pr-3 text-xs text-[#475467]">
                        {formatDate(run.period_start)} – {formatDate(run.period_end)}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#475467]">{formatDate(run.pay_date)}</td>
                      <td className="py-2.5 pr-3">
                        <RunStatusBadge status={run.status} />
                      </td>
                      <td className="py-2.5 pr-3 text-right text-xs">{formatNaira(run.total_gross_kobo)}</td>
                      <td className="py-2.5 pr-3 text-right text-xs text-[#667085]">
                        {formatNaira(run.total_paye_kobo + run.total_pension_employee_kobo)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-xs font-semibold text-[#027A48]">
                        {formatNaira(run.total_net_kobo)}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button type="button" onClick={() => setSelectedRun(run)} className={BTN_SECONDARY}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          {run.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() => setDeleteRun(run)}
                              className="rounded-lg border border-[#EAECF0] p-1.5 text-[#667085] hover:border-rose-200 hover:text-rose-600"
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
        <div className={CARD_CLASS}>
          <div className="space-y-2">
            {employees.map((emp) => {
              const gross =
                (emp.profile?.base_salary_kobo ?? 0) +
                (emp.profile?.housing_allowance_kobo ?? 0) +
                (emp.profile?.transport_allowance_kobo ?? 0) +
                (emp.profile?.other_allowance_kobo ?? 0);
              return (
                <div key={emp.user_id} className={`${SUBTLE_PANEL_CLASS} flex flex-wrap items-center justify-between gap-3`}>
                  <div>
                    <div className="text-sm font-semibold text-[#101828]">{emp.name}</div>
                    <div className="text-xs text-[#667085]">
                      {emp.profile?.job_title ?? emp.email} ·{' '}
                      {emp.profile?.bank_name ? `${emp.profile.bank_name} (${emp.profile.bank_account_number ?? '—'})` : 'No bank details'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-semibold text-[#101828]">{formatNaira(gross)} / mo</div>
                      <div className="text-[11px] text-[#667085]">
                        {emp.profile?.paye_enabled ?? true ? 'PAYE' : 'No PAYE'} ·{' '}
                        {emp.profile?.pension_enabled ?? true ? 'Pension 8%/10%' : 'No Pension'}
                      </div>
                    </div>
                    <button type="button" onClick={() => openCompensationModal(emp)} className={BTN_SECONDARY}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Payroll Run Modal */}
      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Payroll Run">
        <form onSubmit={(e) => void handleCreateRun(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Period Start</label>
              <input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} className={INPUT_CLASS} required />
            </div>
            <div>
              <label className={LABEL_CLASS}>Period End</label>
              <input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} className={INPUT_CLASS} required />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Pay Date</label>
            <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className={INPUT_CLASS} required />
          </div>
          <div>
            <label className={LABEL_CLASS}>Notes</label>
            <input value={runNotes} onChange={(e) => setRunNotes(e.target.value)} placeholder="Monthly payroll" className={INPUT_CLASS} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Generate Draft Run</button>
          </div>
        </form>
      </ModalDialog>

      {/* Run Details Modal */}
      <ModalDialog
        open={Boolean(selectedRun)}
        onClose={() => setSelectedRun(null)}
        title={selectedRun ? `Payroll Run ${selectedRun.run_number}` : 'Payroll Run'}
        subtitle={selectedRun ? `${formatDate(selectedRun.period_start)} – ${formatDate(selectedRun.period_end)}` : undefined}
      >
        {selectedRun && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 text-xs tabular-nums sm:grid-cols-3">
              <div className={SUBTLE_PANEL_CLASS}>
                <div className="text-[#667085]">Gross Pay</div>
                <div className="font-semibold text-[#101828]">{formatNaira(selectedRun.total_gross_kobo)}</div>
              </div>
              <div className={SUBTLE_PANEL_CLASS}>
                <div className="text-[#667085]">PAYE + Pension (EE)</div>
                <div className="font-semibold text-[#B54708]">
                  {formatNaira(selectedRun.total_paye_kobo + selectedRun.total_pension_employee_kobo)}
                </div>
              </div>
              <div className={SUBTLE_PANEL_CLASS}>
                <div className="text-[#667085]">Net Disbursement</div>
                <div className="font-semibold text-[#027A48]">{formatNaira(selectedRun.total_net_kobo)}</div>
              </div>
            </div>

            <div className="max-h-64 overflow-auto rounded-lg border border-[#EAECF0]">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead className="border-b border-[#EAECF0] bg-[#F9FAFB] text-[#667085]">
                  <tr>
                    <th className="px-3 py-2">Employee</th>
                    <th className="px-3 py-2 text-right">Gross</th>
                    <th className="px-3 py-2 text-right">PAYE</th>
                    <th className="px-3 py-2 text-right">Pension</th>
                    <th className="px-3 py-2 text-right">Net Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECF0] tabular-nums">
                  {(selectedRun.items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2 font-medium text-[#101828]">{item.employee_name}</td>
                      <td className="px-3 py-2 text-right">{formatNaira(item.gross_pay_kobo)}</td>
                      <td className="px-3 py-2 text-right">{formatNaira(item.paye_tax_kobo)}</td>
                      <td className="px-3 py-2 text-right">{formatNaira(item.pension_employee_kobo)}</td>
                      <td className="px-3 py-2 text-right font-semibold text-[#027A48]">{formatNaira(item.net_pay_kobo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <button type="button" onClick={() => setExportRunTarget(selectedRun)} className={BTN_SECONDARY}>
                <Download className="h-3.5 w-3.5" />
                Export Bank Schedule
              </button>
              <div className="flex gap-2">
                {selectedRun.status === 'draft' && (
                  <button type="button" onClick={() => void handleApproveRun(selectedRun.id)} className={BTN_PRIMARY}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Run
                  </button>
                )}
                {selectedRun.status === 'approved' && (
                  <button type="button" onClick={() => void handleMarkPaid(selectedRun.id)} className={BTN_PRIMARY}>
                    <CreditCard className="h-3.5 w-3.5" />
                    Mark Paid & Record Expense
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
              <input type="number" step="0.01" min="0" value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} className={INPUT_CLASS} required />
            </div>
            <div>
              <label className={LABEL_CLASS}>Housing Allowance (₦)</label>
              <input type="number" step="0.01" min="0" value={housing} onChange={(e) => setHousing(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Transport Allowance (₦)</label>
              <input type="number" step="0.01" min="0" value={transport} onChange={(e) => setTransport(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Other Allowances (₦)</label>
              <input type="number" step="0.01" min="0" value={otherAllow} onChange={(e) => setOtherAllow(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Bank Name</label>
              <input value={bankName} onChange={(e) => setBankName(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Account Number</label>
              <input value={bankAcc} onChange={(e) => setBankAcc(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[#344054]">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={payeEnabled} onChange={(e) => setPayeEnabled(e.target.checked)} />
              PAYE Tax
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={pensionEnabled} onChange={(e) => setPensionEnabled(e.target.checked)} />
              Pension (8% EE / 10% ER)
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={nhfEnabled} onChange={(e) => setNhfEnabled(e.target.checked)} />
              NHF (2.5% Basic)
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompTarget(null)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" className={BTN_PRIMARY}>Save Compensation</button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteRun)}
        title="Delete Payroll Run"
        description={`Delete draft payroll run ${deleteRun?.run_number ?? ''}?`}
        confirmLabel="Delete"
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
