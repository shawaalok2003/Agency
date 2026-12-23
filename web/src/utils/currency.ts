export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

const LOCALE_MAP: Record<string, string> = {
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
  INR: 'en-IN',
  CAD: 'en-CA',
  AUD: 'en-AU',
};

export const formatMoney = (amount: number | string | null | undefined, currency = 'USD'): string => {
  const num = Number(amount || 0);
  const code = (currency || 'USD').toUpperCase();
  const locale = LOCALE_MAP[code] || 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(num) ? num : 0);
  } catch {
    return `${code} ${num.toFixed(2)}`;
  }
};

export const formatFileSize = (bytes?: number | null): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export function formatINR(amount: number | string, currency = 'INR'): string {
  return formatMoney(amount, currency);
}

export function formatCompactMoney(amount: number | string, currency = 'USD'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) || 0 : amount;
  const code = (currency || 'USD').toUpperCase();
  const locale = LOCALE_MAP[code] || 'en-US';
  if (code === 'INR') {
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
    return formatMoney(num, 'INR');
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(Number.isFinite(num) ? num : 0);
  } catch {
    return formatMoney(num, code);
  }
}

export function formatCompactINR(amount: number | string, currency = 'INR'): string {
  return formatCompactMoney(amount, currency);
}

export const currencyLabel = (code: string) =>
  code === 'INR' ? 'INR - Indian rupee (₹)' : code;

export function invoiceTotals(
  invoices: { amount: number | string; currency?: string | null; status: string; paid?: number; balance?: number }[],
  fallback: string,
  paid: boolean,
) {
  const totals = new Map<string, number>();
  for (const invoice of invoices) {
    const code = invoice.currency || fallback;
    if (paid) {
      const collected = typeof invoice.paid === 'number'
        ? invoice.paid
        : invoice.status === 'PAID'
        ? Number(invoice.amount || 0)
        : 0;
      if (collected > 0) totals.set(code, (totals.get(code) || 0) + collected);
    } else if (invoice.status !== 'PAID') {
      const outstanding = Number(invoice.balance ?? invoice.amount ?? 0);
      if (outstanding > 0) totals.set(code, (totals.get(code) || 0) + outstanding);
    }
  }
  return Array.from(totals, ([code, value]) => formatMoney(value, code)).join(' / ') || formatMoney(0, fallback);
}
