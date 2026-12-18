import { supabase } from '@/lib/supabase';
import {
  CatalogosRequerimiento,
  EstadoCoordinador,
  EstadoRequerimiento,
  Requerimiento,
  RequerimientoFormInput,
} from '@/types/requerimiento';

const SELECT_REQUERIMIENTO_FIELDS = `
  *,
  Detalle_Requerimiento(
    *,
    Especialidad(*),
    Naturaleza(*),
    Unidad(*),
    Proveedor(*)
  )
`;

export const requerimientoService = {
  getCatalogos: async (): Promise<CatalogosRequerimiento> => {
    const [espRes, natRes, uniRes] = await Promise.all([
      supabase.from('Especialidad').select('*').order('Nombre', { ascending: true }),
      supabase.from('Naturaleza').select('*').order('Nombre', { ascending: true }),
      supabase.from('Unidad').select('*').order('Nombre', { ascending: true }),
    ]);

    if (espRes.error) throw espRes.error;
    if (natRes.error) throw natRes.error;
    if (uniRes.error) throw uniRes.error;

    return {
      especialidades: espRes.data || [],
      naturalezas: natRes.data || [],
      unidades: uniRes.data || [],
    };
  },

  getByProject: async (projectId: number): Promise<Requerimiento[]> => {
    const { data, error } = await supabase
      .from('Requerimiento')
      .select(SELECT_REQUERIMIENTO_FIELDS)
      .eq('ID_Proyecto', projectId)
      .order('Numero_Requerimiento', { ascending: false });

    if (error) throw error;

    const rows = (data || []) as Requerimiento[];

    // Obtiene en lote los nombres de solicitantes desde Detalle_Usuario para evitar consultas N+1
    const userIds = Array.from(new Set(rows.map((r) => r.ID_Usuario).filter(Boolean)));
    const userNameMap = new Map<string, string>();

    if (userIds.length > 0) {
      const { data: detallesUsuario, error: userErr } = await supabase
        .from('Detalle_Usuario')
        .select('ID_Usuario, Nombre, Apellido')
        .in('ID_Usuario', userIds);

      if (!userErr && detallesUsuario) {
        detallesUsuario.forEach((u: any) => {
          const fullName = `${u.Nombre || ''} ${u.Apellido || ''}`.trim();
          if (u.ID_Usuario && fullName) {
            userNameMap.set(u.ID_Usuario, fullName);
          }
        });
      }
    }

    return rows.map((rq) => ({
      ...rq,
      Solicitante: userNameMap.get(rq.ID_Usuario) || 'Sin nombre registrado',
      Detalle_Requerimiento: [...(rq.Detalle_Requerimiento || [])].sort(
        (a, b) => (a.Numero_Item || 0) - (b.Numero_Item || 0)
      ),
    }));
  },

  create: async (input: RequerimientoFormInput): Promise<Requerimiento> => {
    if (!input.items || input.items.length === 0) {
      throw new Error('El requerimiento debe tener al menos un ítem.');
    }

    // Se inserta primero en Borrador para permitir insertar ítems bajo RLS y evitar aprobar/rechazar RQ sin ítems
    const { data: createdRq, error: rqError } = await supabase
      .from('Requerimiento')
      .insert([
        {
          ID_Proyecto: input.ID_Proyecto,
          ID_Usuario: input.ID_Usuario,
          Moneda: input.Moneda,
          Estado_Requerimiento: 'Borrador',
          Estado_Coordinador: 'Enviado',
          Observacion: input.Observacion?.trim() || null,
        },
      ])
      .select()
      .single();

    if (rqError) throw rqError;

    const idRequerimiento = createdRq.ID_Requerimiento;

    const detallePayload = input.items.map((item, idx) => ({
      ID_Requerimiento: idRequerimiento,
      Numero_Item: idx + 1,
      Frente: item.Frente?.trim() || null,
      Localidad: item.Localidad?.trim() || null,
      ID_Especialidad: item.ID_Especialidad,
      ID_Naturaleza: item.ID_Naturaleza,
      ID_Unidad: item.ID_Unidad,
      ID_Proveedor: item.ID_Proveedor,
      Descripcion: item.Descripcion.trim(),
      Cantidad: Number(item.Cantidad),
      Precio_Unitario: Number(item.Precio_Unitario),
    }));

    const { error: detError } = await supabase
      .from('Detalle_Requerimiento')
      .insert(detallePayload);

    if (detError) {
      // Revertir cabecera si falla el guardado de los ítems
      await supabase.from('Requerimiento').delete().eq('ID_Requerimiento', idRequerimiento);
      throw detError;
    }

    // Si se creó directamente como Aprobado o Rechazado, se actualiza el estado después de guardar los ítems
    if (input.Estado_Requerimiento !== 'Borrador') {
      const { error: statusError } = await supabase
        .from('Requerimiento')
        .update({ Estado_Requerimiento: input.Estado_Requerimiento })
        .eq('ID_Requerimiento', idRequerimiento);

      if (statusError) throw statusError;
    }

    return createdRq as Requerimiento;
  },

  update: async (idRequerimiento: number, input: RequerimientoFormInput): Promise<void> => {
    if (!input.items || input.items.length === 0) {
      throw new Error('El requerimiento debe tener al menos un ítem.');
    }

    // Primero reemplaza los ítems mientras el requerimiento aún está en Borrador
    const { error: delError } = await supabase
      .from('Detalle_Requerimiento')
      .delete()
      .eq('ID_Requerimiento', idRequerimiento);

    if (delError) throw delError;

    const detallePayload = input.items.map((item, idx) => ({
      ID_Requerimiento: idRequerimiento,
      Numero_Item: idx + 1,
      Frente: item.Frente?.trim() || null,
      Localidad: item.Localidad?.trim() || null,
      ID_Especialidad: item.ID_Especialidad,
      ID_Naturaleza: item.ID_Naturaleza,
      ID_Unidad: item.ID_Unidad,
      ID_Proveedor: item.ID_Proveedor,
      Descripcion: item.Descripcion.trim(),
      Cantidad: Number(item.Cantidad),
      Precio_Unitario: Number(item.Precio_Unitario),
    }));

    const { error: insError } = await supabase
      .from('Detalle_Requerimiento')
      .insert(detallePayload);

    if (insError) throw insError;

    // Finalmente actualiza cabecera y estado del requerimiento
    const { error: updError } = await supabase
      .from('Requerimiento')
      .update({
        Moneda: input.Moneda,
        Estado_Requerimiento: input.Estado_Requerimiento,
        Observacion: input.Observacion?.trim() || null,
      })
      .eq('ID_Requerimiento', idRequerimiento);

    if (updError) throw updError;
  },

  updateEstadoRequerimiento: async (
    idRequerimiento: number,
    estado: EstadoRequerimiento
  ): Promise<void> => {
    const { error } = await supabase
      .from('Requerimiento')
      .update({ Estado_Requerimiento: estado })
      .eq('ID_Requerimiento', idRequerimiento);

    if (error) throw error;
  },

  updateEstadoCoordinador: async (
    idRequerimiento: number,
    estado: EstadoCoordinador
  ): Promise<void> => {
    const { error } = await supabase
      .from('Requerimiento')
      .update({ Estado_Coordinador: estado })
      .eq('ID_Requerimiento', idRequerimiento);

    if (error) throw error;
  },

  delete: async (idRequerimiento: number): Promise<void> => {
    const { error } = await supabase
      .from('Requerimiento')
      .delete()
      .eq('ID_Requerimiento', idRequerimiento);

    if (error) throw error;
  },
};
