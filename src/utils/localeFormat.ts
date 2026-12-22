/**
 * Utilidades centralizadas de formato multi-país (moneda, locale y zona horaria).
 * Sincronizadas con la organización activa del usuario autenticado.
 */

export const CURRENCY_LOCALE_MAP: Record<string, string> = {
  COP: 'es-CO',
  USD: 'en-US',
  MXN: 'es-MX',
  PEN: 'es-PE',
  CLP: 'es-CL',
  ARS: 'es-AR',
  EUR: 'es-ES',
};

export const ZERO_DECIMAL_CURRENCIES = new Set(['COP', 'CLP']);

export const DEFAULT_CURRENCY = 'COP';
export const DEFAULT_LOCALE = 'es-CO';
export const DEFAULT_TIMEZONE = 'America/Bogota';

export interface OrgLocaleConfig {
  currency: string;
  locale: string;
  timezone: string;
  country: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
}

let activeOrgLocale: OrgLocaleConfig = {
  currency: DEFAULT_CURRENCY,
  locale: DEFAULT_LOCALE,
  timezone: DEFAULT_TIMEZONE,
  country: 'Colombia',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
};

export function getLocaleForCurrency(currency?: string | null): string {
  const code = String(currency || DEFAULT_CURRENCY).trim().toUpperCase();
  return CURRENCY_LOCALE_MAP[code] || DEFAULT_LOCALE;
}

export function setActiveOrgLocale(partial?: {
  currency?: string | null;
  timezone?: string | null;
  country?: string | null;
  dateFormat?: string | null;
  timeFormat?: string | null;
} | null): void {
  if (!partial) {
    activeOrgLocale = {
      currency: DEFAULT_CURRENCY,
      locale: DEFAULT_LOCALE,
      timezone: DEFAULT_TIMEZONE,
      country: 'Colombia',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '24h',
    };
    return;
  }

  const currency = String(partial.currency || DEFAULT_CURRENCY).trim().toUpperCase();
  activeOrgLocale = {
    currency,
    locale: getLocaleForCurrency(currency),
    timezone: partial.timezone?.trim() || DEFAULT_TIMEZONE,
    country: partial.country?.trim() || 'Colombia',
    dateFormat: partial.dateFormat?.trim() || 'DD/MM/YYYY',
    timeFormat: partial.timeFormat === '12h' ? '12h' : '24h',
  };
}

export function getActiveOrgLocale(): OrgLocaleConfig {
  return activeOrgLocale;
}

export function isColombianOrganization(opts?: {
  country?: string | null;
  currency?: string | null;
}): boolean {
  const c = String(opts?.country ?? '').trim().toLowerCase();
  const cur = String(opts?.currency ?? '').trim().toUpperCase();
  if (!c && !cur) return true;
  if (c) return c === 'co' || c === 'col' || c === 'colombia';
  return cur === 'COP';
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currencyOverride?: string | null,
): string {
  const value = Number(amount ?? 0);
  const safeValue = Number.isFinite(value) ? value : 0;
  const currency = String(currencyOverride || activeOrgLocale.currency || DEFAULT_CURRENCY)
    .trim()
    .toUpperCase();
  const locale = getLocaleForCurrency(currency);
  const zeroDec = ZERO_DECIMAL_CURRENCIES.has(currency);
  const isWhole = Number.isInteger(safeValue);

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDec ? 0 : isWhole ? 0 : 2,
      maximumFractionDigits: zeroDec ? 0 : 2,
    }).format(safeValue);
  } catch {
    return `$${safeValue.toLocaleString(DEFAULT_LOCALE)}`;
  }
}

export function formatNumber(
  value: number | string | null | undefined,
  currencyOverride?: string | null,
): string {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const locale = currencyOverride
    ? getLocaleForCurrency(currencyOverride)
    : activeOrgLocale.locale;
  return new Intl.NumberFormat(locale).format(safe);
}

export function formatDateTime(
  value: string | Date | number | null | undefined,
  opts?: { timezone?: string; locale?: string; timeFormat?: '12h' | '24h' },
): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = opts?.locale || activeOrgLocale.locale;
  const timezone = opts?.timezone || activeOrgLocale.timezone;
  const hour12 = (opts?.timeFormat || activeOrgLocale.timeFormat) === '12h';
  try {
    return date.toLocaleString(locale, {
      timeZone: timezone,
      dateStyle: 'short',
      timeStyle: 'short',
      hour12,
    });
  } catch {
    return date.toLocaleString(DEFAULT_LOCALE);
  }
}

export function formatDate(
  value: string | Date | number | null | undefined,
  opts?: { timezone?: string; locale?: string },
): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = opts?.locale || activeOrgLocale.locale;
  const timezone = opts?.timezone || activeOrgLocale.timezone;
  try {
    return date.toLocaleDateString(locale, { timeZone: timezone });
  } catch {
    return date.toLocaleDateString(DEFAULT_LOCALE);
  }
}

export function formatTime(
  value: string | Date | number | null | undefined,
  opts?: { timezone?: string; locale?: string; timeFormat?: '12h' | '24h' },
): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = opts?.locale || activeOrgLocale.locale;
  const timezone = opts?.timezone || activeOrgLocale.timezone;
  const hour12 = (opts?.timeFormat || activeOrgLocale.timeFormat) === '12h';
  try {
    return date.toLocaleTimeString(locale, {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12,
    });
  } catch {
    return date.toLocaleTimeString(DEFAULT_LOCALE);
  }
}
