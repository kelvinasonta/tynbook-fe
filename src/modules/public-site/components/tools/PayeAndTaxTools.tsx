import { ArrowRight, Building2, CheckCircle2, Download, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { AppLink } from '@shared/components/CrossOriginLink';
import { useSiteBrand } from '@shared/utils/brand';
import { calculateNtPaye, checkSmallCompanyCit } from './taxMath';

function formatNairaWhole(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function PayeCalculatorTool() {
  const brand = useSiteBrand();
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [grossInput, setGrossInput] = useState('450000');
  const [annualRentInput, setAnnualRentInput] = useState('1200000');
  const [includePension, setIncludePension] = useState(true);
  const [includeNhf, setIncludeNhf] = useState(false);

  const rawGross = Math.max(0, Number.parseFloat(grossInput) || 0);
  const annualGrossNaira = period === 'monthly' ? rawGross * 12 : rawGross;
  const annualRentNaira = Math.max(0, Number.parseFloat(annualRentInput) || 0);

  const res = calculateNtPaye({
    annualGrossNaira,
    annualRentNaira,
    includePension,
    includeNhf,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Users className="h-3.5 w-3.5" /> NTA 2025 Salary &amp; Rent Relief Engine
        </div>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          2026 Nigeria PAYE &amp; Take-Home Salary Calculator
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Applies the NTA 2025 ₦800,000 annual tax-free band, 20% rent relief (capped at ₦500,000/yr), 8% employee pension, and optional 2.5% NHF.
        </p>

        <div className="space-y-3 text-xs">
          <div className="flex gap-2">
            {(['monthly', 'annual'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPeriod(mode)}
                className={`flex-1 rounded-full border py-2 font-bold capitalize ${
                  period === mode
                    ? 'border-[#0B3B24] bg-[#0B3B24] text-[#A3E635]'
                    : 'border-[#D8E2DC] text-[#0F1F17]'
                }`}
              >
                {mode} Salary Input
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="paye-gross" className="mb-1 block font-semibold text-[#3B4E44]">
                {period === 'monthly' ? 'Monthly Gross Pay (₦)' : 'Annual Gross Pay (₦)'}
              </label>
              <input
                id="paye-gross"
                type="number"
                min="0"
                value={grossInput}
                onChange={(e) => setGrossInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums focus:border-[#0B3B24] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="paye-rent" className="mb-1 block font-semibold text-[#3B4E44]">
                Annual Rent Paid (₦)
              </label>
              <input
                id="paye-rent"
                type="number"
                min="0"
                value={annualRentInput}
                onChange={(e) => setAnnualRentInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums focus:border-[#0B3B24] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#3B4E44]">
              <input
                type="checkbox"
                checked={includePension}
                onChange={(e) => setIncludePension(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B3B24]"
              />
              Pension (8% employee + 10% employer)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#3B4E44]">
              <input
                type="checkbox"
                checked={includeNhf}
                onChange={(e) => setIncludeNhf(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0B3B24]"
              />
              NHF Deduction (2.5%)
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-2.5 text-xs">
          <p className="font-bold uppercase tracking-wider text-[#A3E635]">
            Monthly Payslip &amp; Tax Breakdown
          </p>
          <div className="flex justify-between border-b border-white/10 py-1.5">
            <span className="text-[#C4DBD0]">Monthly Gross Salary</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.monthlyGrossNaira)}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-1.5">
            <span className="text-[#C4DBD0]">Annual Rent Relief (20%, max ₦500k)</span>
            <span className="font-bold tabular-nums">{formatNairaWhole(res.rentReliefAnnualNaira)} / yr</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-1.5">
            <span className="text-[#C4DBD0]">Employee Pension (8%/mo)</span>
            <span className="font-bold tabular-nums">-{formatNairaWhole(res.monthlyPensionNaira)}</span>
          </div>
          {includeNhf && (
            <div className="flex justify-between border-b border-white/10 py-1.5">
              <span className="text-[#C4DBD0]">NHF (2.5%/mo)</span>
              <span className="font-bold tabular-nums">-{formatNairaWhole(res.monthlyNhfNaira)}</span>
            </div>
          )}
          <div className="flex justify-between border-b border-white/10 py-1.5">
            <span className="text-[#C4DBD0]">
              Monthly PAYE Tax ({res.effectiveRatePercent.toFixed(1)}% eff.)
            </span>
            <span className="font-bold text-[#A3E635] tabular-nums">
              -{formatNairaWhole(res.monthlyTaxNaira)}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Monthly Take-Home Pay</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.monthlyNetPayNaira)}
            </span>
          </div>
          <p className="text-[11px] text-[#9FB3A8]">
            Employer pension (10%): {formatNairaWhole(res.employerPensionAnnualNaira / 12)}/mo · Chargeable Income: {formatNairaWhole(res.chargeableIncomeAnnualNaira)}/yr
          </p>
        </div>

        <AppLink
          to="/auth?mode=register"
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#A3E635] px-5 py-2.5 text-xs font-bold text-[#072A19] hover:bg-[#93D826]"
        >
          Manage Staff &amp; Expenses in {brand.site_name} <ArrowRight className="h-3.5 w-3.5" />
        </AppLink>
      </div>
    </div>
  );
}

interface StaffRow {
  id: number;
  name: string;
  monthlyGross: string;
  annualRent: string;
}

export function BulkPayeScheduleTool() {
  const [rows, setRows] = useState<StaffRow[]>([
    { id: 1, name: 'Chinedu Okafor', monthlyGross: '450000', annualRent: '1200000' },
    { id: 2, name: 'Aisha Bello', monthlyGross: '280000', annualRent: '800000' },
    { id: 3, name: 'Tunde Adeyemi', monthlyGross: '750000', annualRent: '2400000' },
  ]);

  const computed = rows.map((row) => {
    const calc = calculateNtPaye({
      annualGrossNaira: (Number.parseFloat(row.monthlyGross) || 0) * 12,
      annualRentNaira: Number.parseFloat(row.annualRent) || 0,
      includePension: true,
      includeNhf: false,
    });
    return { ...row, ...calc };
  });

  const totals = computed.reduce(
    (acc, r) => ({
      gross: acc.gross + r.monthlyGrossNaira,
      tax: acc.tax + r.monthlyTaxNaira,
      pension: acc.pension + r.monthlyPensionNaira,
      net: acc.net + r.monthlyNetPayNaira,
    }),
    { gross: 0, tax: 0, pension: 0, net: 0 }
  );

  const downloadCsv = () => {
    const header = 'Employee,Monthly Gross (NGN),Annual Rent (NGN),Monthly Pension 8% (NGN),Monthly PAYE (NGN),Monthly Net Pay (NGN)\n';
    const body = computed
      .map((r) =>
        [
          `"${r.name.replace(/"/g, '""')}"`,
          Math.round(r.monthlyGrossNaira),
          Math.round(Number.parseFloat(r.annualRent) || 0),
          Math.round(r.monthlyPensionNaira),
          Math.round(r.monthlyTaxNaira),
          Math.round(r.monthlyNetPayNaira),
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nigeria-paye-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
            <Users className="h-3.5 w-3.5" /> Multi-Employee Schedule (Zero Upload)
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#0F1F17]">
            Bulk Monthly PAYE &amp; Pension Schedule Builder
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setRows((prev) => [
                ...prev,
                { id: Date.now(), name: `Staff ${prev.length + 1}`, monthlyGross: '250000', annualRent: '600000' },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E2DC] px-4 py-2 text-xs font-bold text-[#0F1F17] hover:bg-[#F8FAF9]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Staff
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#062C1C] px-4 py-2 text-xs font-bold text-[#A3E635] hover:bg-[#0B3B24]"
          >
            <Download className="h-3.5 w-3.5" /> Export Schedule CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5EAE7] text-[#667085]">
              <th className="py-2 pr-3">Employee Name</th>
              <th className="py-2 pr-3">Monthly Gross (₦)</th>
              <th className="py-2 pr-3">Annual Rent (₦)</th>
              <th className="py-2 pr-3 text-right">Pension (8%)</th>
              <th className="py-2 pr-3 text-right">Monthly PAYE</th>
              <th className="py-2 pr-3 text-right">Net Pay</th>
              <th className="py-2 text-right">Remove</th>
            </tr>
          </thead>
          <tbody>
            {computed.map((row) => (
              <tr key={row.id} className="border-b border-[#F1F5F9]">
                <td className="py-2 pr-3">
                  <input
                    aria-label="Employee name"
                    value={row.name}
                    onChange={(e) =>
                      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)))
                    }
                    className="w-full rounded-lg border border-[#D8E2DC] px-2.5 py-1.5 font-medium"
                  />
                </td>
                <td className="py-2 pr-3">
                  <input
                    aria-label="Monthly gross pay"
                    type="number"
                    min="0"
                    value={row.monthlyGross}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r) => (r.id === row.id ? { ...r, monthlyGross: e.target.value } : r))
                      )
                    }
                    className="w-28 rounded-lg border border-[#D8E2DC] px-2.5 py-1.5 text-right tabular-nums"
                  />
                </td>
                <td className="py-2 pr-3">
                  <input
                    aria-label="Annual rent"
                    type="number"
                    min="0"
                    value={row.annualRent}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((r) => (r.id === row.id ? { ...r, annualRent: e.target.value } : r))
                      )
                    }
                    className="w-28 rounded-lg border border-[#D8E2DC] px-2.5 py-1.5 text-right tabular-nums"
                  />
                </td>
                <td className="py-2 pr-3 text-right font-semibold tabular-nums">
                  {formatNairaWhole(row.monthlyPensionNaira)}
                </td>
                <td className="py-2 pr-3 text-right font-bold text-[#0B5D38] tabular-nums">
                  {formatNairaWhole(row.monthlyTaxNaira)}
                </td>
                <td className="py-2 pr-3 text-right font-extrabold text-[#0F1F17] tabular-nums">
                  {formatNairaWhole(row.monthlyNetPayNaira)}
                </td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    aria-label="Delete staff row"
                    onClick={() => setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev))}
                    className="rounded-lg p-1.5 text-[#667085] hover:bg-[#FEF2F2] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-[#F8FAF9] font-extrabold text-[#062C1C]">
              <td className="rounded-l-xl px-2.5 py-3" colSpan={3}>
                Monthly Totals ({computed.length} staff) · Gross: {formatNairaWhole(totals.gross)}
              </td>
              <td className="py-3 pr-3 text-right tabular-nums">{formatNairaWhole(totals.pension)}</td>
              <td className="py-3 pr-3 text-right text-[#0B5D38] tabular-nums">{formatNairaWhole(totals.tax)}</td>
              <td className="py-3 pr-3 text-right tabular-nums">{formatNairaWhole(totals.net)}</td>
              <td className="rounded-r-xl" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function SmallCompanyTaxTool() {
  const [turnoverInput, setTurnoverInput] = useState('65000000');
  const [assetsInput, setAssetsInput] = useState('90000000');
  const [profitInput, setProfitInput] = useState('14000000');
  const [isProfessionalService, setIsProfessionalService] = useState(false);

  const res = checkSmallCompanyCit({
    annualTurnoverNaira: Number.parseFloat(turnoverInput) || 0,
    fixedAssetsNaira: Number.parseFloat(assetsInput) || 0,
    assessableProfitNaira: Number.parseFloat(profitInput) || 0,
    isProfessionalService,
  });

  return (
    <div className="grid gap-8 rounded-3xl border border-[#E5EAE7] bg-white p-6 shadow-xs sm:p-9 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#0B5D38]">
          <Building2 className="h-3.5 w-3.5" /> NTA 2025 Small Company Exemption Checker
        </div>
        <h2 className="text-2xl font-extrabold text-[#0F1F17]">
          Check 0% CIT &amp; 4% Development Levy Eligibility
        </h2>
        <p className="text-xs leading-relaxed text-[#52635A]">
          Under Nigeria Tax Act (NTA) 2025, qualifying small companies (≤₦100M turnover and ≤₦250M fixed assets, excluding regulated professional services) qualify for 0% Company Income Tax and 0% Development Levy.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="cit-turnover" className="mb-1 block font-semibold text-[#3B4E44]">
              Annual Gross Turnover (₦)
            </label>
            <input
              id="cit-turnover"
              type="number"
              min="0"
              value={turnoverInput}
              onChange={(e) => setTurnoverInput(e.target.value)}
              className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cit-assets" className="mb-1 block font-semibold text-[#3B4E44]">
                Total Fixed Assets (₦)
              </label>
              <input
                id="cit-assets"
                type="number"
                min="0"
                value={assetsInput}
                onChange={(e) => setAssetsInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cit-profit" className="mb-1 block font-semibold text-[#3B4E44]">
                Assessable Profit (₦)
              </label>
              <input
                id="cit-profit"
                type="number"
                min="0"
                value={profitInput}
                onChange={(e) => setProfitInput(e.target.value)}
                className="w-full rounded-xl border border-[#D8E2DC] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 pt-1 font-medium text-[#3B4E44]">
            <input
              type="checkbox"
              checked={isProfessionalService}
              onChange={(e) => setIsProfessionalService(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0B3B24]"
            />
            Business provides regulated professional services (legal, audit, medical, consulting)
          </label>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0B3B24] p-6 text-white lg:col-span-6">
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-bold uppercase tracking-wider text-[#A3E635]">Eligibility Verdict</p>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                res.eligible ? 'bg-[#A3E635] text-[#072A19]' : 'bg-white/15 text-white'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {res.eligible ? '0% Small Company Exempt' : 'Standard Rate (30% CIT + 4% Levy)'}
            </span>
          </div>

          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Turnover ≤ ₦100,000,000</span>
            <span className="font-bold">{res.turnoverOk ? 'Pass' : 'Exceeds cap'}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Fixed Assets ≤ ₦250,000,000</span>
            <span className="font-bold">{res.assetsOk ? 'Pass' : 'Exceeds cap'}</span>
          </div>
          <div className="flex justify-between border-b border-white/10 py-2">
            <span className="text-[#C4DBD0]">Estimated CIT + Development Levy</span>
            <span className="font-bold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.totalTaxPayable)}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-2">
            <span className="text-sm font-bold">Annual Tax Saved vs. Standard</span>
            <span className="text-2xl font-extrabold text-[#A3E635] tabular-nums">
              {formatNairaWhole(res.estimatedAnnualSavings)}
            </span>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-[#9FB3A8]">
          Note: Small companies still file annual returns with NRS/FIRS even when tax payable is ₦0.
        </p>
      </div>
    </div>
  );
}
