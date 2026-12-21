import { formatCurrency, getCurrencySymbol as getMonedaSymbol } from '@/constants/monedas';

export function getCurrencySymbol(moneda?: string | null): string {
  return getMonedaSymbol(moneda);
}

export function formatMoney(amount: number | null | undefined, moneda?: string | null): string {
  return formatCurrency(amount, moneda);
}

export function formatNumberPE(value: number | null | undefined, fractionDigits?: number): string {
  const val = Number(value) || 0;
  if (typeof fractionDigits === 'number') {
    return val.toLocaleString('es-PE', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  }
  return val.toLocaleString('es-PE');
}

export function formatDatePE(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('es-PE');
}
