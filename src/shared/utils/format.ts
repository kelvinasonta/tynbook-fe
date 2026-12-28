export function formatCurrency(kobo: number | null | undefined, currency = 'NGN'): string {
  const major = (kobo ?? 0) / 100;
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency || 'NGN'} ${major.toFixed(2)}`;
  }
}

export function formatNaira(kobo: number | null | undefined): string {
  return formatCurrency(kobo, 'NGN');
}

export function getCurrencySymbol(currency = 'NGN'): string {
  switch (currency.toUpperCase()) {
    case 'NGN':
      return '₦';
    case 'USD':
      return '$';
    case 'GBP':
      return '£';
    case 'EUR':
      return '€';
    case 'KES':
      return 'KSh';
    case 'GHS':
      return 'GH₵';
    case 'ZAR':
      return 'R';
    default:
      return currency.toUpperCase();
  }
}

export function nairaToKobo(naira: number | string): number {
  const num = typeof naira === 'string' ? parseFloat(naira) : naira;
  if (Number.isNaN(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function koboToNairaInput(kobo: number): string {
  return (kobo / 100).toFixed(2);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getValidCompanyName(companyName: string | null | undefined): string | null {
  const trimmed = companyName?.trim();
  if (!trimmed || trimmed === '-' || trimmed === '--') return null;
  return trimmed;
}

export function getCustomerDisplayName(
  customer: { name?: string | null; company_name?: string | null } | null | undefined,
  fallback = '—'
): string {
  const name = customer?.name?.trim();
  if (name) return name;
  return getValidCompanyName(customer?.company_name) ?? fallback;
}
