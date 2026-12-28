export interface VatWhtResult {
  subtotalKobo: number;
  vatKobo: number;
  grossTotalKobo: number;
  effectiveWhtRate: number;
  whtKobo: number;
  netCashExpectedKobo: number;
  smallBizExemptEligible: boolean;
}

export function calculateVatWht({
  amountKobo,
  mode,
  vatRate,
  baseWhtRate,
  hasClientTin,
  isSmallVendorExempt,
}: {
  amountKobo: number;
  mode: 'exclusive' | 'inclusive';
  vatRate: 0 | 7.5;
  baseWhtRate: 0 | 2 | 5 | 10;
  hasClientTin: boolean;
  isSmallVendorExempt: boolean;
}): VatWhtResult {
  const safeAmount = Math.max(0, Math.round(amountKobo));
  let subtotalKobo = safeAmount;
  let vatKobo = 0;

  if (vatRate === 7.5) {
    if (mode === 'exclusive') {
      vatKobo = Math.round((safeAmount * 75) / 1000);
      subtotalKobo = safeAmount;
    } else {
      subtotalKobo = Math.round((safeAmount * 1000) / 1075);
      vatKobo = Math.max(0, safeAmount - subtotalKobo);
    }
  }

  const grossTotalKobo = subtotalKobo + vatKobo;
  const smallBizExemptEligible = isSmallVendorExempt && subtotalKobo <= 200_000_000; // <= ₦2,000,000
  const effectiveWhtRate = smallBizExemptEligible
    ? 0
    : hasClientTin
      ? baseWhtRate
      : Math.min(20, baseWhtRate * 2);

  const whtKobo = Math.round((subtotalKobo * effectiveWhtRate) / 100);
  const netCashExpectedKobo = Math.max(0, grossTotalKobo - whtKobo);

  return {
    subtotalKobo,
    vatKobo,
    grossTotalKobo,
    effectiveWhtRate,
    whtKobo,
    netCashExpectedKobo,
    smallBizExemptEligible,
  };
}

export interface PayeBandBreakdown {
  label: string;
  ratePercent: number;
  taxableSliceNaira: number;
  taxNaira: number;
}

export interface PayeResult {
  annualGrossNaira: number;
  employeePensionAnnualNaira: number;
  employerPensionAnnualNaira: number;
  nhfAnnualNaira: number;
  rentReliefAnnualNaira: number;
  chargeableIncomeAnnualNaira: number;
  annualTaxNaira: number;
  monthlyTaxNaira: number;
  monthlyGrossNaira: number;
  monthlyPensionNaira: number;
  monthlyNhfNaira: number;
  monthlyNetPayNaira: number;
  effectiveRatePercent: number;
  bands: PayeBandBreakdown[];
}

// NTA 2025 progressive personal income tax brackets (signed June 2025, effective 2026)
const NTA_PAYE_BRACKETS: readonly { limit: number; rate: number; label: string }[] = [
  { limit: 800_000, rate: 0, label: 'First ₦800,000 (Tax-Free)' },
  { limit: 2_200_000, rate: 0.15, label: 'Next ₦2,200,000 (15%)' },
  { limit: 9_000_000, rate: 0.18, label: 'Next ₦9,000,000 (18%)' },
  { limit: 13_000_000, rate: 0.21, label: 'Next ₦13,000,000 (21%)' },
  { limit: 25_000_000, rate: 0.23, label: 'Next ₦25,000,000 (23%)' },
  { limit: Number.POSITIVE_INFINITY, rate: 0.25, label: 'Above ₦50,000,000 (25%)' },
];

export function calculateNtPaye({
  annualGrossNaira,
  annualRentNaira,
  includePension,
  includeNhf,
}: {
  annualGrossNaira: number;
  annualRentNaira: number;
  includePension: boolean;
  includeNhf: boolean;
}): PayeResult {
  const gross = Math.max(0, annualGrossNaira);
  const employeePension = includePension ? gross * 0.08 : 0;
  const employerPension = includePension ? gross * 0.1 : 0;
  const nhf = includeNhf ? gross * 0.025 : 0;
  const rentRelief = Math.min(500_000, Math.max(0, annualRentNaira) * 0.2);

  const chargeable = Math.max(0, gross - employeePension - nhf - rentRelief);
  let remaining = chargeable;
  let annualTax = 0;
  const bands: PayeBandBreakdown[] = [];

  for (const bracket of NTA_PAYE_BRACKETS) {
    if (remaining <= 0) {
      bands.push({
        label: bracket.label,
        ratePercent: bracket.rate * 100,
        taxableSliceNaira: 0,
        taxNaira: 0,
      });
      continue;
    }
    const slice = Math.min(remaining, bracket.limit);
    const tax = slice * bracket.rate;
    annualTax += tax;
    remaining -= slice;
    bands.push({
      label: bracket.label,
      ratePercent: bracket.rate * 100,
      taxableSliceNaira: slice,
      taxNaira: tax,
    });
  }

  const monthlyGross = gross / 12;
  const monthlyTax = annualTax / 12;
  const monthlyPension = employeePension / 12;
  const monthlyNhf = nhf / 12;
  const monthlyNet = Math.max(0, monthlyGross - monthlyTax - monthlyPension - monthlyNhf);

  return {
    annualGrossNaira: gross,
    employeePensionAnnualNaira: employeePension,
    employerPensionAnnualNaira: employerPension,
    nhfAnnualNaira: nhf,
    rentReliefAnnualNaira: rentRelief,
    chargeableIncomeAnnualNaira: chargeable,
    annualTaxNaira: annualTax,
    monthlyTaxNaira: monthlyTax,
    monthlyGrossNaira: monthlyGross,
    monthlyPensionNaira: monthlyPension,
    monthlyNhfNaira: monthlyNhf,
    monthlyNetPayNaira: monthlyNet,
    effectiveRatePercent: gross > 0 ? (annualTax / gross) * 100 : 0,
    bands,
  };
}

export function checkSmallCompanyCit({
  annualTurnoverNaira,
  fixedAssetsNaira,
  assessableProfitNaira,
  isProfessionalService,
}: {
  annualTurnoverNaira: number;
  fixedAssetsNaira: number;
  assessableProfitNaira: number;
  isProfessionalService: boolean;
}) {
  const turnoverOk = annualTurnoverNaira <= 100_000_000;
  const assetsOk = fixedAssetsNaira <= 250_000_000;
  const eligible = turnoverOk && assetsOk && !isProfessionalService;
  const profit = Math.max(0, assessableProfitNaira);

  const citRate = eligible ? 0 : 0.3;
  const devLevyRate = eligible ? 0 : 0.04;
  const citPayable = profit * citRate;
  const devLevyPayable = profit * devLevyRate;
  const totalTaxPayable = citPayable + devLevyPayable;
  const standardComparison = profit * 0.34;

  return {
    eligible,
    turnoverOk,
    assetsOk,
    citPayable,
    devLevyPayable,
    totalTaxPayable,
    estimatedAnnualSavings: eligible ? standardComparison : 0,
  };
}

export function calculateCashflowLeak({
  overdueReceivablesNaira,
  averageDaysLate,
  expectedRecoveryDaysGain,
  annualCostOfCapitalPercent,
}: {
  overdueReceivablesNaira: number;
  averageDaysLate: number;
  expectedRecoveryDaysGain: number;
  annualCostOfCapitalPercent: number;
}) {
  const principal = Math.max(0, overdueReceivablesNaira);
  const daysLate = Math.max(0, averageDaysLate);
  const savedDays = Math.min(daysLate, Math.max(0, expectedRecoveryDaysGain));
  const rate = Math.max(0, annualCostOfCapitalPercent) / 100;

  const annualFinancingDrag = principal * rate * (daysLate / 365);
  const annualUnlockedSavings = principal * rate * (savedDays / 365);
  const workingCapitalFreedPerMonth = savedDays > 0 ? principal * (savedDays / 30) : 0;

  return {
    annualFinancingDrag,
    annualUnlockedSavings,
    workingCapitalFreedPerMonth,
    newAverageDaysLate: Math.max(0, daysLate - savedDays),
  };
}

export function calculateFxMargin({
  foreignUnitCost,
  quantity,
  fxRateNaira,
  clearingAndBankFeePercent,
  targetGrossMarginPercent,
  applyVatOnSale,
}: {
  foreignUnitCost: number;
  quantity: number;
  fxRateNaira: number;
  clearingAndBankFeePercent: number;
  targetGrossMarginPercent: number;
  applyVatOnSale: boolean;
}) {
  const qty = Math.max(1, quantity);
  const baseUnitNaira = Math.max(0, foreignUnitCost) * Math.max(0, fxRateNaira);
  const feeMultiplier = 1 + Math.max(0, clearingAndBankFeePercent) / 100;
  const landedUnitNaira = baseUnitNaira * feeMultiplier;
  const totalLandedNaira = landedUnitNaira * qty;

  const clampedMargin = Math.min(0.85, Math.max(0, targetGrossMarginPercent / 100));
  const sellingExVatUnitNaira = clampedMargin < 1 ? landedUnitNaira / (1 - clampedMargin) : landedUnitNaira;
  const unitVatNaira = applyVatOnSale ? sellingExVatUnitNaira * 0.075 : 0;
  const sellingIncVatUnitNaira = sellingExVatUnitNaira + unitVatNaira;
  const totalProfitNaira = (sellingExVatUnitNaira - landedUnitNaira) * qty;

  return {
    landedUnitNaira,
    totalLandedNaira,
    sellingExVatUnitNaira,
    unitVatNaira,
    sellingIncVatUnitNaira,
    totalProfitNaira,
  };
}

export function calculateEarlyDiscount({
  invoiceAmountNaira,
  discountPercent,
  standardNetDays,
  earlyPayDays,
  bankOverdraftAprPercent,
}: {
  invoiceAmountNaira: number;
  discountPercent: number;
  standardNetDays: number;
  earlyPayDays: number;
  bankOverdraftAprPercent: number;
}) {
  const amount = Math.max(0, invoiceAmountNaira);
  const disc = Math.max(0, Math.min(50, discountPercent)) / 100;
  const daysSaved = Math.max(1, standardNetDays - earlyPayDays);

  const discountCostNaira = amount * disc;
  // Standard annualized cost formula: (discount / (1 - discount)) * (365 / daysSaved)
  const annualizedDiscountAprPercent =
    disc < 1 ? (disc / (1 - disc)) * (365 / daysSaved) * 100 : 0;
  const equivalentBankInterestNaira =
    amount * (Math.max(0, bankOverdraftAprPercent) / 100) * (daysSaved / 365);

  return {
    daysSaved,
    discountCostNaira,
    annualizedDiscountAprPercent,
    equivalentBankInterestNaira,
    isCheaperThanOverdraft: annualizedDiscountAprPercent <= bankOverdraftAprPercent,
  };
}

export function calculateCreditLimit({
  monthlyOrderVolumeNaira,
  grossMarginPercent,
  maxAcceptableExposureDays,
  lateRiskTier,
}: {
  monthlyOrderVolumeNaira: number;
  grossMarginPercent: number;
  maxAcceptableExposureDays: number;
  lateRiskTier: 'low' | 'medium' | 'high';
}) {
  const dailySales = Math.max(0, monthlyOrderVolumeNaira) / 30;
  const riskMultiplier = lateRiskTier === 'low' ? 1 : lateRiskTier === 'medium' ? 0.75 : 0.45;
  const recommendedLimitNaira = dailySales * Math.max(7, maxAcceptableExposureDays) * riskMultiplier;
  const maxAtRiskCostNaira =
    recommendedLimitNaira * (1 - Math.min(0.95, Math.max(0, grossMarginPercent / 100)));

  return {
    recommendedLimitNaira,
    maxAtRiskCostNaira,
    riskMultiplier,
  };
}
