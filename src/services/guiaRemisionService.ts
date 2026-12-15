import { supabase } from '../lib/supabase';
import { GuiaRemision, DetalleGuiaRemision, ObservacionGuia, DetalleGuiaViewRow } from '../types/guia_remision';
import { sanitizeFileName, getFileExtension, uploadToUserAssets } from '../lib/storageHelper';

export const guiaRemisionService = {

  getOrdenesParaProyecto: async (projectId?: number) => {
    let query = supabase
      .from('Orden_Compra')
      .select(`
        ID_OrdenCompra,
        FechaEmision,
        ID_Proyecto,
        Proveedor (
          ID_Proveedor,
          Nombre_Proveedor
        ),
        Detalle_OrdenCompra (
          ID_DetalleOC,
          ID_Material,
          Cantidad,
          Unidad,
          Material (
            ID_Material,
            CODIGO_MATERIAL,
            Item,
            Unidad
          )
        )
      `)
      .order('ID_OrdenCompra', { ascending: false });

    if (projectId) {
      query = query.eq('ID_Proyecto', projectId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching OCs para guías:', error);
      throw new Error(`Error al obtener órdenes de compra: ${error.message}`);
    }

    if (projectId && (!data || data.length === 0)) {
      const { data: allData } = await supabase
        .from('Orden_Compra')
        .select(`
          ID_OrdenCompra,
          FechaEmision,
          ID_Proyecto,
          Proveedor (
            ID_Proveedor,
            Nombre_Proveedor
          ),
          Detalle_OrdenCompra (
            ID_DetalleOC,
            ID_Material,
            Cantidad,
            Unidad,
            Material (
              ID_Material,
              CODIGO_MATERIAL,
              Item,
              Unidad
            )
          )
        `)
        .order('ID_OrdenCompra', { ascending: false });
      return allData || [];
    }

    return data || [];
  },

  getDetallesGuia: async (projectId?: number): Promise<DetalleGuiaViewRow[]> => {
    const { data, error } = await supabase
      .from('Detalle_GuiaRemision')
      .select(`
        ID_DetalleGuia,
        ID_GuiaRemision,
        ID_DetalleOC,
        Cantidad_Base,
        Estado,
        Guia_Remision (
          ID_GuiaRemision,
          ID_OrdenCompra,
          Codigo,
          Contrasena,
          Fecha_Guia,
          ID_Usuario,
          Orden_Compra (
            ID_OrdenCompra,
            ID_Proyecto,
            Proveedor (
              Nombre_Proveedor
            )
          )
        ),
        Detalle_OrdenCompra (
          ID_DetalleOC,
          Cantidad,
          Unidad,
          Material (
            ID_Material,
            CODIGO_MATERIAL,
            Item,
            Unidad
          )
        ),
        Observaciones (
          ID_Observacion,
          ID_DetalleGuia,
          Observacion,
          Cantidad,
          Foto
        )
      `)
      .order('ID_DetalleGuia', { ascending: false });

    if (error) {
      console.error('Error fetching Detalle_GuiaRemision:', error);
      throw new Error(`Error al cargar guías de remisión: ${error.message}`);
    }

    const projectIdsByDetalle = new Map<number, number | undefined>();
    let rows: DetalleGuiaViewRow[] = (data || []).map((row: any) => {
      const guia = Array.isArray(row.Guia_Remision) ? row.Guia_Remision[0] : row.Guia_Remision;
      const doc = Array.isArray(row.Detalle_OrdenCompra) ? row.Detalle_OrdenCompra[0] : row.Detalle_OrdenCompra;
      const mat = Array.isArray(doc?.Material) ? doc?.Material[0] : doc?.Material;
      const oc = Array.isArray(guia?.Orden_Compra) ? guia?.Orden_Compra[0] : guia?.Orden_Compra;
      const prov = Array.isArray(oc?.Proveedor) ? oc?.Proveedor[0] : oc?.Proveedor;
      const observaciones: ObservacionGuia[] = row.Observaciones || [];
      projectIdsByDetalle.set(row.ID_DetalleGuia, oc?.ID_Proyecto);

      const cantColocada = Number(doc?.Cantidad) || 0;
      const cantBase = Number(row.Cantidad_Base) || 0;
      const cantObservada = observaciones.reduce((acc, o) => acc + (Number(o.Cantidad) || 0), 0);
      const cantNeta = Math.max(0, cantBase - cantObservada);

      const estadoConforme = row.Estado !== null && row.Estado !== undefined
        ? (row.Estado && cantObservada === 0)
        : (cantObservada === 0);

      return {
        ID_DetalleGuia: row.ID_DetalleGuia,
        ID_GuiaRemision: row.ID_GuiaRemision,
        Codigo_Guia: guia?.Codigo || `GR-${row.ID_GuiaRemision}`,
        ID_Material: mat?.ID_Material || doc?.ID_Material || null,
        Codigo_Material: mat?.CODIGO_MATERIAL || 'S/C',
        Item_Material: mat?.Item || 'Material sin descripción',
        Unidad: doc?.Unidad || mat?.Unidad || 'UND',
        Cantidad_Colocada: cantColocada,
        Cantidad_Base: cantBase,
        Cantidad_Observada: cantObservada,
        Cantidad_Neta: cantNeta,
        Estado: estadoConforme,
        Contrasena: guia?.Contrasena || null,
        Fecha_Guia: guia?.Fecha_Guia || null,
        ID_OrdenCompra: guia?.ID_OrdenCompra,
        Nombre_Proveedor: prov?.Nombre_Proveedor || 'Proveedor no especificado',
        Observaciones: observaciones
      };
    });

    if (projectId) {
      const filtered = rows.filter(r => {
        const ocProjId = projectIdsByDetalle.get(r.ID_DetalleGuia);
        return !ocProjId || ocProjId === projectId;
      });
      if (filtered.length > 0) {
        rows = filtered;
      }
    }

    return rows;
  },

  uploadFotoObservacion: async (file: File, codigoGuia: string, idDetalleGuia: number): Promise<string> => {
    const cleanCodigo = sanitizeFileName(codigoGuia, 'GUIA');
    const ext = getFileExtension(file.name, 'jpg');
    const filePath = `Observaciones_Guias_Remision/${cleanCodigo}/Observacion_${idDetalleGuia}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type || 'image/jpeg', upsert: false });
  },

  createGuiaConDetalles: async (
    guiaData: {
      Codigo: string;
      ID_OrdenCompra: number;
      Fecha_Guia?: string;
      Contrasena?: string | null;
    },
    detalles: {
      ID_DetalleOC: number;
      Cantidad_Base: number;
    }[]
  ) => {
    // 1. Filtrar solo los detalles con Cantidad_Base > 0
    const detallesValidos = detalles.filter(d => Number(d.Cantidad_Base) > 0);
    if (detallesValidos.length === 0) {
      throw new Error('Debes ingresar la cantidad recibida de al menos un material de la Orden de Compra.');
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id || null;

    const { data: newGuia, error: guiaError } = await supabase
      .from('Guia_Remision')
      .insert([{
        Codigo: guiaData.Codigo.trim(),
        ID_OrdenCompra: Number(guiaData.ID_OrdenCompra),
        Fecha_Guia: guiaData.Fecha_Guia || new Date().toISOString().split('T')[0],
        Contrasena: guiaData.Contrasena && guiaData.Contrasena.trim() !== '' ? guiaData.Contrasena.trim() : null,
        ID_Usuario: userId
      }])
      .select()
      .single();

    if (guiaError || !newGuia) {
      console.error('Error insertando Guia_Remision:', guiaError);
      throw new Error(`Error al crear la guía de remisión: ${guiaError?.message}`);
    }

    const detallesPayload = detallesValidos.map(d => ({
      ID_GuiaRemision: newGuia.ID_GuiaRemision,
      ID_DetalleOC: d.ID_DetalleOC,
      Cantidad_Base: Number(d.Cantidad_Base),
      Estado: true
    }));

    const { error: detallesError } = await supabase
      .from('Detalle_GuiaRemision')
      .insert(detallesPayload);

    if (detallesError) {
      console.error('Error insertando Detalle_GuiaRemision, revirtiendo Guia_Remision:', detallesError);
      await supabase.from('Guia_Remision').delete().eq('ID_GuiaRemision', newGuia.ID_GuiaRemision);
      throw new Error(`Error al guardar los detalles de la guía: ${detallesError.message}`);
    }

    return newGuia;
  },

  addObservacion: async (
    idDetalleGuia: number,
    codigoGuia: string,
    observacionTexto: string,
    cantidad: number,
    file?: File
  ) => {
    let fotoUrl: string | null = null;

    if (file) {
      fotoUrl = await guiaRemisionService.uploadFotoObservacion(file, codigoGuia, idDetalleGuia);
    }

    const { data: newObs, error: obsError } = await supabase
      .from('Observaciones')
      .insert([{
        ID_DetalleGuia: idDetalleGuia,
        Observacion: observacionTexto.trim(),
        Cantidad: Number(cantidad),
        Foto: fotoUrl
      }])
      .select()
      .single();

    if (obsError) {
      console.error('Error insertando Observación:', obsError);
      throw new Error(`Error al registrar la observación: ${obsError.message}`);
    }

    const { error: updError } = await supabase
      .from('Detalle_GuiaRemision')
      .update({ Estado: false })
      .eq('ID_DetalleGuia', idDetalleGuia);

    if (updError) {
      console.warn('Advertencia al actualizar estado de Detalle_GuiaRemision:', updError);
    }

    return newObs;
  },

  deleteGuia: async (idGuia: number) => {

    const { data: detalles } = await supabase
      .from('Detalle_GuiaRemision')
      .select('ID_DetalleGuia')
      .eq('ID_GuiaRemision', idGuia);

    const detalleIds = (detalles || []).map(d => d.ID_DetalleGuia);

    if (detalleIds.length > 0) {

      const { data: observaciones } = await supabase
        .from('Observaciones')
        .select('Foto')
        .in('ID_DetalleGuia', detalleIds);

      const fotosAEliminar: string[] = [];
      (observaciones || []).forEach(o => {
        if (o.Foto && o.Foto.includes('/user-assets/')) {
          const parts = o.Foto.split('/user-assets/');
          if (parts[1]) fotosAEliminar.push(decodeURIComponent(parts[1]));
        }
      });

      if (fotosAEliminar.length > 0) {
        try {
          await supabase.storage.from('user-assets').remove(fotosAEliminar);
        } catch (e) {
          console.warn('Error eliminando fotos de storage:', e);
        }
      }

      await supabase.from('Observaciones').delete().in('ID_DetalleGuia', detalleIds);

      await supabase.from('Detalle_GuiaRemision').delete().eq('ID_GuiaRemision', idGuia);
    }

    const { error: deleteGuiaErr } = await supabase
      .from('Guia_Remision')
      .delete()
      .eq('ID_GuiaRemision', idGuia);

    if (deleteGuiaErr) {
      console.error('Error eliminando Guia_Remision:', deleteGuiaErr);
      throw new Error(`Error al eliminar la guía: ${deleteGuiaErr.message}`);
    }

    return true;
  }
};
