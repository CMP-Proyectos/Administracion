export const UNIDADES_MEDIDA = [
  'Bolsa',
  'Unidad (UND)',
  'Par',
  'Paquete',
  'Metro (M)',
  'Kilometro (Km)',
] as const;

export type UnidadMedida = (typeof UNIDADES_MEDIDA)[number];

export function normalizeUnidad(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  if (lower === 'und' || lower === 'unidad' || lower === 'und.' || lower === 'unidad (und)') {
    return 'Unidad (UND)';
  }
  if (lower === 'm' || lower === 'metro' || lower === 'mt' || lower === 'mts' || lower === 'metro (m)') {
    return 'Metro (M)';
  }
  if (lower === 'km' || lower === 'kilometro' || lower === 'kilómetro' || lower === 'kilometro (km)') {
    return 'Kilometro (Km)';
  }
  if (lower === 'bolsa' || lower === 'bolsas' || lower === 'bls') {
    return 'Bolsa';
  }
  if (lower === 'par' || lower === 'pares') {
    return 'Par';
  }
  if (lower === 'paquete' || lower === 'paquetes' || lower === 'pqt') {
    return 'Paquete';
  }

  const exactMatch = UNIDADES_MEDIDA.find(u => u.toLowerCase() === lower);
  if (exactMatch) return exactMatch;

  return trimmed;
}

export function getUnidadesOptions(currentValue?: string | null): string[] {
  const normalized = normalizeUnidad(currentValue);
  const list = [...UNIDADES_MEDIDA];
  if (normalized && !list.includes(normalized as any)) {
    return [normalized, ...list];
  }
  return list;
}
