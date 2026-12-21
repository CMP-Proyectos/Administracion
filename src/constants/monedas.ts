export const MONEDAS = ['Soles', 'Dólares', 'Euros'] as const;

export type MonedaSistema = (typeof MONEDAS)[number];

export interface MonedaOption {
  value: MonedaSistema;
  label: string;
  symbol: string;
}

export const MONEDAS_OPTIONS: MonedaOption[] = [
  { value: 'Soles', label: 'Soles (S/)', symbol: 'S/' },
  { value: 'Dólares', label: 'Dólares ($)', symbol: '$' },
  { value: 'Euros', label: 'Euros (€)', symbol: '€' },
];

export function normalizeMoneda(raw?: string | null): MonedaSistema {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('dolar') || lower.includes('dólar') || lower === 'usd' || lower === '$') {
    return 'Dólares';
  }
  if (lower.includes('euro') || lower === 'eur' || lower === '€') {
    return 'Euros';
  }
  return 'Soles';
}

export function getCurrencySymbol(moneda?: string | null): string {
  const normalized = normalizeMoneda(moneda);
  if (normalized === 'Dólares') return '$';
  if (normalized === 'Euros') return '€';
  return 'S/';
}

export function formatCurrency(amount: number | null | undefined, moneda?: string | null): string {
  const symbol = getCurrencySymbol(moneda);
  const safeAmount = Number(amount);
  const value = Number.isFinite(safeAmount) ? safeAmount : 0;
  return `${symbol} ${value.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
