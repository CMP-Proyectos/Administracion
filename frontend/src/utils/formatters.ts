export function getCurrencySymbol(moneda?: string | null): string {
  if (!moneda) return 'S/';
  const m = moneda.toUpperCase();
  if (m.includes('DOLAR') || m.includes('DÓLAR') || m.includes('USD') || m === '$') return '$';
  if (m.includes('EURO') || m.includes('EUR') || m === '€') return '€';
  return 'S/';
}

export function formatMoney(amount: number | null | undefined, moneda?: string | null): string {
  const val = Number(amount) || 0;
  return `${getCurrencySymbol(moneda)} ${val.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatNumberPE(value: number | null | undefined, fractionDigits?: number): string {
  const val = Number(value) || 0;
  if (typeof fractionDigits === 'number') {
    return val.toLocaleString('es-PE', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits
    });
  }
  return val.toLocaleString('es-PE');
}

