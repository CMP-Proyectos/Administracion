// Resuelve en lote los nombres completos (Nombre + Apellido) desde Detalle_Usuario evitando consultas N+1
export async function getUserFullNamesMap(
  supabase: any,
  userIds: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
  );

  const map = new Map<string, string>();
  if (uniqueIds.length === 0) return map;

  const { data, error } = await supabase
    .from('Detalle_Usuario')
    .select('ID_Usuario, Nombre, Apellido')
    .in('ID_Usuario', uniqueIds);

  if (!error && data) {
    data.forEach((row: any) => {
      const fullName = `${row.Nombre || ''} ${row.Apellido || ''}`.trim();
      if (row.ID_Usuario && fullName) {
        map.set(row.ID_Usuario, fullName);
      }
    });
  }

  return map;
}
