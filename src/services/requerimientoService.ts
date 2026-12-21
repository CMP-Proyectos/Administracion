import { supabase } from '@/lib/supabase';
import { getUserFullNamesMap } from '@/lib/userProfileHelper';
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

  getByProject: async (
    projectId: number,
    options?: {
      onlyApproved?: boolean;
      includeCoordinatorComments?: boolean;
    }
  ): Promise<Requerimiento[]> => {
    let query = supabase
      .from('Requerimiento')
      .select(SELECT_REQUERIMIENTO_FIELDS)
      .eq('ID_Proyecto', projectId)
      .order('Numero_Requerimiento', { ascending: false });

    if (options?.onlyApproved) {
      query = query.eq('Estado_Requerimiento', 'Aprobado');
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data || []) as Requerimiento[];

    // Obtiene en lote los nombres de solicitantes desde Detalle_Usuario
    const userNameMap = await getUserFullNamesMap(
      supabase,
      rows.map((r) => r.ID_Usuario)
    );

    const hideComments = options?.includeCoordinatorComments === false;

    // Consulta en lote las OPs activas asociadas a los ítems para mostrar N° OP y alertas de metrado superado
    const detalleIds: number[] = [];
    rows.forEach((rq) => {
      (rq.Detalle_Requerimiento || []).forEach((it) => {
        if (it.ID_DetalleRequerimiento) detalleIds.push(it.ID_DetalleRequerimiento);
      });
    });

    const opInfoMap = new Map<number, { opIds: Set<number>; cantidadAcumulada: number }>();

    if (detalleIds.length > 0) {
      const { data: opDetalles, error: opDetErr } = await supabase
        .from('Detalle_OrdenPago')
        .select('ID_DetalleRequerimiento, ID_OrdenPago, Cantidad, Orden_Pago!inner(ID_OrdenPago, Estado)')
        .in('ID_DetalleRequerimiento', detalleIds);

      if (!opDetErr && opDetalles) {
        opDetalles.forEach((entry: any) => {
          const estadoOp = entry.Orden_Pago?.Estado;
          if (estadoOp === 'Cancelada') return;

          const detId = Number(entry.ID_DetalleRequerimiento);
          const opId = Number(entry.ID_OrdenPago);
          const qty = Number(entry.Cantidad) || 0;

          const current = opInfoMap.get(detId) || { opIds: new Set<number>(), cantidadAcumulada: 0 };
          if (opId > 0) current.opIds.add(opId);
          current.cantidadAcumulada = Math.round((current.cantidadAcumulada + qty) * 10000) / 10000;
          opInfoMap.set(detId, current);
        });
      }
    }

    return rows.map((rq) => ({
      ...rq,
      Solicitante: userNameMap.get(rq.ID_Usuario) || 'Sin nombre registrado',
      Detalle_Requerimiento: [...(rq.Detalle_Requerimiento || [])]
        .sort((a, b) => (a.Numero_Item || 0) - (b.Numero_Item || 0))
        .map((it) => {
          const opInfo = it.ID_DetalleRequerimiento
            ? opInfoMap.get(it.ID_DetalleRequerimiento)
            : undefined;
          const opIds = opInfo ? Array.from(opInfo.opIds).sort((a, b) => a - b) : [];
          const cantidadAcumulada = opInfo ? opInfo.cantidadAcumulada : 0;
          const metradoRq = Number(it.Cantidad) || 0;

          return {
            ...it,
            Estado_Coordinador: it.Estado_Coordinador || 'Pendiente',
            Comentario_Coordinador: hideComments ? null : it.Comentario_Coordinador ?? null,
            OP_Ids: opIds,
            Cantidad_OP_Acumulada: cantidadAcumulada,
            Supera_Metrado: cantidadAcumulada > metradoRq + 0.0001,
          };
        }),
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
      Estado_Coordinador: 'Pendiente',
    }));

    const { error: detError } = await supabase
      .from('Detalle_Requerimiento')
      .insert(detallePayload);

    if (detError) {
      await supabase.from('Requerimiento').delete().eq('ID_Requerimiento', idRequerimiento);
      throw detError;
    }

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

    // Reemplaza los ítems mientras el requerimiento aún está en Borrador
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
      Estado_Coordinador: 'Pendiente',
    }));

    const { error: insError } = await supabase
      .from('Detalle_Requerimiento')
      .insert(detallePayload);

    if (insError) throw insError;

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

  // Actualiza estado y/o comentario del coordinador sobre un ítem específico
  updateItemCoordinador: async (
    idDetalleRequerimiento: number,
    patch: {
      Estado_Coordinador?: EstadoCoordinador;
      Comentario_Coordinador?: string | null;
    }
  ): Promise<{ Estado_Coordinador: EstadoCoordinador; Comentario_Coordinador: string | null }> => {
    const payload: Record<string, any> = {};
    if (patch.Estado_Coordinador !== undefined) {
      payload.Estado_Coordinador = patch.Estado_Coordinador;
    }
    if (patch.Comentario_Coordinador !== undefined) {
      payload.Comentario_Coordinador = patch.Comentario_Coordinador?.trim() || null;
    }

    const { data, error } = await supabase
      .from('Detalle_Requerimiento')
      .update(payload)
      .eq('ID_DetalleRequerimiento', idDetalleRequerimiento)
      .select('Estado_Coordinador, Comentario_Coordinador')
      .single();

    if (error) throw error;
    return {
      Estado_Coordinador: data.Estado_Coordinador as EstadoCoordinador,
      Comentario_Coordinador: data.Comentario_Coordinador ?? null,
    };
  },

  delete: async (idRequerimiento: number): Promise<void> => {
    const { error } = await supabase
      .from('Requerimiento')
      .delete()
      .eq('ID_Requerimiento', idRequerimiento);

    if (error) throw error;
  },
};
