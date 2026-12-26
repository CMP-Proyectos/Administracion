import { supabase } from '@/lib/supabase';
import { getUserFullNamesMap } from '@/lib/userProfileHelper';
import {
  CatalogosRequerimiento,
  EstadoCoordinador,
  EstadoRequerimiento,
  Requerimiento,
  RequerimientoAccion,
  RequerimientoFormInput,
} from '@/types/requerimiento';

const SELECT_REQUERIMIENTO_FIELDS = `
  *,
  Requerimiento_Acciones(*),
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

    // Obtiene en lote los nombres de solicitantes y usuarios de auditoría desde Detalle_Usuario
    const userIdsToResolve: Array<string | null | undefined> = [];
    rows.forEach((r) => {
      userIdsToResolve.push(r.ID_Usuario);
      (r.Requerimiento_Acciones || []).forEach((acc) => {
        userIdsToResolve.push(acc.ID_Usuario);
      });
    });
    const userNameMap = await getUserFullNamesMap(supabase, userIdsToResolve);

    const hideComments = options?.includeCoordinatorComments === false;

    // Consulta en lote las OPs activas asociadas a los ítems para mostrar N° OP y alertas de metrado/precio superado
    const detalleIds: number[] = [];
    rows.forEach((rq) => {
      (rq.Detalle_Requerimiento || []).forEach((it) => {
        if (it.ID_DetalleRequerimiento) detalleIds.push(it.ID_DetalleRequerimiento);
      });
    });

    interface ActiveOpItemSummary {
      opIds: Set<number>;
      opStates: Set<string>;
      voucherUrl: string | null;
      cantidadAcumulada: number;
      maxPrecioOp: number | null;
      entries: Array<{
        idDetalleOp: number;
        precioUnitario: number;
        alertaMetradoValidada: boolean;
        alertaPrecioValidada: boolean;
      }>;
    }

    const opInfoMap = new Map<number, ActiveOpItemSummary>();

    if (detalleIds.length > 0) {
      const { data: opDetalles, error: opDetErr } = await supabase
        .from('Detalle_OrdenPago')
        .select(
          'ID_DetalleOP, ID_DetalleRequerimiento, ID_OrdenPago, Cantidad, Precio_Unitario, Supera_Metrado, Supera_Precio_Unitario, Alerta_Metrado_Validada, Alerta_Precio_Validada, Orden_Pago!inner(ID_OrdenPago, Estado, Voucher_URL)'
        )
        .in('ID_DetalleRequerimiento', detalleIds);

      if (!opDetErr && opDetalles) {
        opDetalles.forEach((entry: any) => {
          const estadoOp = entry.Orden_Pago?.Estado;
          if (estadoOp === 'Cancelada') return;

          const detId = Number(entry.ID_DetalleRequerimiento);
          const opId = Number(entry.ID_OrdenPago);
          const detOpId = Number(entry.ID_DetalleOP);
          const qty = Number(entry.Cantidad) || 0;
          const precioOp = Number(entry.Precio_Unitario) || 0;
          const voucherUrl =
            typeof entry.Orden_Pago?.Voucher_URL === 'string' &&
            entry.Orden_Pago.Voucher_URL.trim().length > 0
              ? entry.Orden_Pago.Voucher_URL.trim()
              : null;

          const current: ActiveOpItemSummary = opInfoMap.get(detId) || {
            opIds: new Set<number>(),
            opStates: new Set<string>(),
            voucherUrl: null,
            cantidadAcumulada: 0,
            maxPrecioOp: null,
            entries: [],
          };
          if (opId > 0) current.opIds.add(opId);
          if (estadoOp) current.opStates.add(estadoOp);
          if (!current.voucherUrl && voucherUrl) current.voucherUrl = voucherUrl;
          current.cantidadAcumulada = Math.round((current.cantidadAcumulada + qty) * 10000) / 10000;
          current.maxPrecioOp =
            current.maxPrecioOp === null ? precioOp : Math.max(current.maxPrecioOp, precioOp);
          if (detOpId > 0) {
            current.entries.push({
              idDetalleOp: detOpId,
              precioUnitario: precioOp,
              alertaMetradoValidada: Boolean(entry.Alerta_Metrado_Validada),
              alertaPrecioValidada: Boolean(entry.Alerta_Precio_Validada),
            });
          }
          opInfoMap.set(detId, current);
        });
      }
    }

    return rows.map((rq) => {
      const acciones: RequerimientoAccion[] = [...(rq.Requerimiento_Acciones || [])]
        .sort((a, b) => new Date(b.Fecha).getTime() - new Date(a.Fecha).getTime())
        .map((acc) => ({
          ...acc,
          Usuario_Nombre: userNameMap.get(acc.ID_Usuario) || 'Sin nombre registrado',
        }));

      const lastApproval = acciones.find((acc) => acc.Accion === 'Aprobado');
      const lastDeletion = acciones.find((acc) => acc.Accion === 'Eliminado');

      return {
        ...rq,
        Solicitante: userNameMap.get(rq.ID_Usuario) || 'Sin nombre registrado',
        Requerimiento_Acciones: acciones,
        Ultima_Aprobacion: lastApproval
          ? {
              usuario: lastApproval.Usuario_Nombre || 'Sin nombre registrado',
              fecha: lastApproval.Fecha,
            }
          : null,
        Ultima_Eliminacion: lastDeletion
          ? {
              usuario: lastDeletion.Usuario_Nombre || 'Sin nombre registrado',
              fecha: lastDeletion.Fecha,
            }
          : null,
        Detalle_Requerimiento: [...(rq.Detalle_Requerimiento || [])]
          .sort((a, b) => (a.Numero_Item || 0) - (b.Numero_Item || 0))
          .map((it) => {
            const opInfo = it.ID_DetalleRequerimiento
              ? opInfoMap.get(it.ID_DetalleRequerimiento)
              : undefined;
            const opIds = opInfo ? Array.from(opInfo.opIds).sort((a, b) => a - b) : [];
            const opEstado: 'Por Pagar' | 'Pagada' | null =
              !opInfo || opInfo.opStates.size === 0
                ? null
                : Array.from(opInfo.opStates).every((st) => st === 'Pagada')
                ? 'Pagada'
                : 'Por Pagar';
            const opVoucherUrl = opInfo ? opInfo.voucherUrl : null;
            const cantidadAcumulada = opInfo ? opInfo.cantidadAcumulada : 0;
            const precioOpMax = opInfo ? opInfo.maxPrecioOp : null;
            const metradoRq = Number(it.Cantidad) || 0;
            const precioRq = Number(it.Precio_Unitario) || 0;

            const superaMetrado = cantidadAcumulada > metradoRq + 0.0001;
            const superaPrecio = precioOpMax !== null && precioOpMax > precioRq + 0.0001;

            const metradoPendienteIds =
              superaMetrado && opInfo
                ? opInfo.entries
                    .filter((entry) => !entry.alertaMetradoValidada)
                    .map((entry) => entry.idDetalleOp)
                : [];

            const precioPendienteIds =
              superaPrecio && opInfo
                ? opInfo.entries
                    .filter(
                      (entry) =>
                        entry.precioUnitario > precioRq + 0.0001 && !entry.alertaPrecioValidada
                    )
                    .map((entry) => entry.idDetalleOp)
                : [];

            return {
              ...it,
              Estado_Coordinador: it.Estado_Coordinador || 'Pendiente',
              Comentario_Coordinador: hideComments ? null : it.Comentario_Coordinador ?? null,
              OP_Ids: opIds,
              OP_Estado: opEstado,
              OP_Voucher_URL: opVoucherUrl,
              Cantidad_OP_Acumulada: cantidadAcumulada,
              Precio_Unitario_OP: precioOpMax,
              Supera_Metrado: superaMetrado,
              Supera_Precio_Unitario: superaPrecio,
              Detalle_OP_Ids_Metrado_Pendiente: metradoPendienteIds,
              Detalle_OP_Ids_Precio_Pendiente: precioPendienteIds,
              Alerta_Metrado_Pendiente: superaMetrado && metradoPendienteIds.length > 0,
              Alerta_Precio_Pendiente: superaPrecio && precioPendienteIds.length > 0,
            };
          }),
      };
    });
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

  // Permite al administrador validar las alertas de metrado y/o precio unitario de un ítem en OP
  validarAlertaItem: async (params: {
    metradoDetalleOpIds?: number[];
    precioDetalleOpIds?: number[];
  }): Promise<void> => {
    const metradoSet = new Set(
      (params.metradoDetalleOpIds || []).filter((id) => Number.isInteger(id) && id > 0)
    );
    const precioSet = new Set(
      (params.precioDetalleOpIds || []).filter((id) => Number.isInteger(id) && id > 0)
    );

    const bothIds: number[] = [];
    const onlyMetradoIds: number[] = [];
    const onlyPrecioIds: number[] = [];

    metradoSet.forEach((id) => {
      if (precioSet.has(id)) bothIds.push(id);
      else onlyMetradoIds.push(id);
    });
    precioSet.forEach((id) => {
      if (!metradoSet.has(id)) onlyPrecioIds.push(id);
    });

    const tasks: Array<PromiseLike<any>> = [];

    if (bothIds.length > 0) {
      tasks.push(
        supabase
          .from('Detalle_OrdenPago')
          .update({ Alerta_Metrado_Validada: true, Alerta_Precio_Validada: true })
          .in('ID_DetalleOP', bothIds)
      );
    }
    if (onlyMetradoIds.length > 0) {
      tasks.push(
        supabase
          .from('Detalle_OrdenPago')
          .update({ Alerta_Metrado_Validada: true })
          .in('ID_DetalleOP', onlyMetradoIds)
      );
    }
    if (onlyPrecioIds.length > 0) {
      tasks.push(
        supabase
          .from('Detalle_OrdenPago')
          .update({ Alerta_Precio_Validada: true })
          .in('ID_DetalleOP', onlyPrecioIds)
      );
    }

    if (tasks.length === 0) return;

    const results = await Promise.all(tasks);
    const firstError = results.find((res) => res?.error)?.error;
    if (firstError) throw firstError;
  },

  // Eliminación lógica: marca Estado_Requerimiento como 'Eliminado' para conservar trazabilidad en Requerimiento_Acciones.
  // No encadenar .select() porque el administrador pierde visibilidad SELECT inmediatamente tras marcarlo como Eliminado.
  delete: async (idRequerimiento: number): Promise<void> => {
    const { error } = await supabase
      .from('Requerimiento')
      .update({ Estado_Requerimiento: 'Eliminado' })
      .eq('ID_Requerimiento', idRequerimiento);

    if (error) throw error;
  },
};
