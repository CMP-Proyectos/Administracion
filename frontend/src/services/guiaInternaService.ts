import { supabase } from '@/lib/supabase';
import {
  GuiaInterna,
  DetalleGuiaInterna,
  Almacen,
  MaterialGuiaRemisionDisponible
} from '@/types/guia_interna';
import { sanitizeFolderSegment, getFileExtension, uploadToUserAssets } from '@/lib/storageHelper';

export const guiaInternaService = {

  getAlmacenes: async (projectId: number): Promise<Almacen[]> => {
    try {
      const { data, error } = await supabase
        .from('Almacen')
        .select('*')
        .eq('ID_Proyecto', projectId)
        .order('Nombre_Almacen', { ascending: true });

      if (error) {
        console.error('Error fetching almacenes:', error);
        return [];
      }
      return data || [];
    } catch (err) {
      console.error('Error in getAlmacenes:', err);
      return [];
    }
  },

  getByProject: async (projectId: number): Promise<GuiaInterna[]> => {
    try {

      const almacenes = await guiaInternaService.getAlmacenes(projectId);
      const almacenIds = almacenes.map(a => a.ID_Almacen);

      let query = supabase
        .from('Guia_Interna')
        .select(`
          ID_GuiaInterna,
          Codigo,
          Fecha_Creacion,
          ID_GuiaRemision,
          ID_Almacen,
          Contrasena,
          Responsable,
          Fecha_Envio,
          Fecha_Estimada_Llegada,
          ID_Usuario,
          Estado,
          Foto,
          Almacen (
            ID_Almacen,
            Nombre_Almacen
          ),
          Guia_Remision (
            ID_GuiaRemision,
            Codigo,
            Fecha_Guia,
            ID_OrdenCompra,
            Orden_Compra (
              ID_OrdenCompra,
              Proveedor (
                Nombre_Proveedor
              )
            )
          ),
          Detalle_GuiaInterna (
            ID_DetalleGI,
            ID_DetalleGR,
            Cantidad,
            Detalle_GuiaRemision (
              ID_DetalleGuia,
              Cantidad_Base,
              Detalle_OrdenCompra (
                Material (
                  ID_Material,
                  CODIGO_MATERIAL,
                  Item,
                  Unidad,
                  Tipo
                )
              )
            )
          )
        `)
        .order('ID_GuiaInterna', { ascending: false });

      if (almacenIds.length > 0) {
        query = query.in('ID_Almacen', almacenIds);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Error fetching Guias Internas:', error);
        return [];
      }

      return (data || []) as unknown as GuiaInterna[];
    } catch (err) {
      console.error('Error in getByProject:', err);
      return [];
    }
  },

  getGuiasRemisionDisponibles: async (projectId: number) => {
    try {

      const { data: ocs, error: ocError } = await supabase
        .from('Orden_Compra')
        .select('ID_OrdenCompra')
        .eq('ID_Proyecto', projectId);

      if (ocError || !ocs || ocs.length === 0) {
        return [];
      }

      const ocIds = ocs.map(o => o.ID_OrdenCompra);

      const { data: guias, error: guiaError } = await supabase
        .from('Guia_Remision')
        .select(`
          ID_GuiaRemision,
          Codigo,
          Fecha_Guia,
          ID_OrdenCompra,
          Orden_Compra (
            ID_OrdenCompra,
            Proveedor (
              Nombre_Proveedor
            )
          ),
          Detalle_GuiaRemision (
            ID_DetalleGuia,
            ID_DetalleOC,
            Cantidad_Base,
            Estado,
            Observaciones (
              Cantidad
            ),
            Detalle_OrdenCompra (
              ID_Material,
              Unidad,
              Material (
                ID_Material,
                CODIGO_MATERIAL,
                Item,
                Unidad
              )
            )
          )
        `)
        .in('ID_OrdenCompra', ocIds)
        .order('ID_GuiaRemision', { ascending: false });

      if (guiaError || !guias) {
        console.error('Error fetching guias remision:', guiaError);
        return [];
      }

      const allDetalleGuiaIds: number[] = [];
      for (const g of guias) {
        for (const dg of (g.Detalle_GuiaRemision || [])) {
          allDetalleGuiaIds.push(dg.ID_DetalleGuia);
        }
      }

      let enviosPreviosMap = new Map<number, number>();
      if (allDetalleGuiaIds.length > 0) {
        const { data: enviosPrevios } = await supabase
          .from('Detalle_GuiaInterna')
          .select('ID_DetalleGR, Cantidad')
          .in('ID_DetalleGR', allDetalleGuiaIds);

        if (enviosPrevios) {
          for (const ep of enviosPrevios) {
            const current = enviosPreviosMap.get(ep.ID_DetalleGR) || 0;
            enviosPreviosMap.set(ep.ID_DetalleGR, current + (Number(ep.Cantidad) || 0));
          }
        }
      }

      return guias.map(g => {
        const materialesDisponibles: MaterialGuiaRemisionDisponible[] = (g.Detalle_GuiaRemision || []).map((dg: any) => {
          const cantBase = Number(dg.Cantidad_Base) || 0;
          const obsTotal = (dg.Observaciones || []).reduce((acc: number, o: any) => acc + (Number(o.Cantidad) || 0), 0);
          const cantNeta = Math.max(0, cantBase - obsTotal);
          const yaEnviado = enviosPreviosMap.get(dg.ID_DetalleGuia) || 0;
          const saldo = Math.max(0, cantNeta - yaEnviado);

          const mat = dg.Detalle_OrdenCompra?.Material;
          return {
            ID_DetalleGuia: dg.ID_DetalleGuia,
            ID_Material: mat?.ID_Material || null,
            CODIGO_MATERIAL: mat?.CODIGO_MATERIAL || 'S/C',
            Item: mat?.Item || 'Material sin descripción',
            Unidad: dg.Detalle_OrdenCompra?.Unidad || mat?.Unidad || 'UND',
            Cantidad_Base: cantBase,
            Cantidad_Observada: obsTotal,
            Cantidad_Neta: cantNeta,
            Cantidad_Ya_Enviada: yaEnviado,
            Saldo_Disponible: saldo,
            Cantidad_Enviar: 0
          };
        });

        return {
          ID_GuiaRemision: g.ID_GuiaRemision,
          Codigo: g.Codigo || `GR-${g.ID_GuiaRemision}`,
          Fecha_Guia: g.Fecha_Guia,
          Proveedor: (g.Orden_Compra as any)?.Proveedor?.Nombre_Proveedor || 'Sin Proveedor',
          ID_OrdenCompra: g.ID_OrdenCompra,
          Materiales: materialesDisponibles
        };
      });
    } catch (err) {
      console.error('Error in getGuiasRemisionDisponibles:', err);
      return [];
    }
  },

  uploadFoto: async (file: File, codigoGI: string, codigoGR: string): Promise<string> => {
    const cleanGI = sanitizeFolderSegment(codigoGI, 'GI');
    const cleanGR = sanitizeFolderSegment(codigoGR, 'GR');
    const ext = getFileExtension(file.name, 'jpg');
    const filePath = `Guias_Internas/${cleanGI}_${cleanGR}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type, upsert: false });
  },

  create: async (
    guia: Partial<GuiaInterna>,
    detalles: { ID_DetalleGR: number; Cantidad: number }[]
  ) => {

    let userId = guia.ID_Usuario || null;
    if (!userId) {
      const { data: authData } = await supabase.auth.getUser();
      userId = authData?.user?.id || null;
    }

    const payloadGuia: any = {
      Codigo: (guia.Codigo || '').trim(),
      ID_GuiaRemision: guia.ID_GuiaRemision,
      ID_Almacen: guia.ID_Almacen,
      Contrasena: guia.Contrasena || null,
      Responsable: guia.Responsable ? guia.Responsable.trim() : null,
      Fecha_Envio: guia.Fecha_Envio || null,
      Fecha_Estimada_Llegada: guia.Fecha_Estimada_Llegada || null,
      ID_Usuario: userId,
      Estado: false, // En tránsito por defecto
      Foto: guia.Foto || null
    };

    const { data: newGuia, error: guiaError } = await supabase
      .from('Guia_Interna')
      .insert([payloadGuia])
      .select('*')
      .single();

    if (guiaError) {
      console.error('Error creating Guia_Interna:', guiaError);
      throw new Error(`Error al registrar la Guía Interna: ${guiaError.message}`);
    }

    const detallesToInsert = detalles
      .filter(d => Number(d.Cantidad) > 0)
      .map(d => ({
        ID_GuiaInterna: newGuia.ID_GuiaInterna,
        ID_DetalleGR: d.ID_DetalleGR,
        Cantidad: Number(d.Cantidad)
      }));

    if (detallesToInsert.length > 0) {
      const { error: detalleError } = await supabase
        .from('Detalle_GuiaInterna')
        .insert(detallesToInsert);

      if (detalleError) {
        console.error('Error creating Detalle_GuiaInterna:', detalleError);
        throw new Error(`Error al registrar los materiales de la guía interna: ${detalleError.message}`);
      }
    }

    return newGuia;
  },

  confirmarRecepcion: async (guiaId: number, contrasenaIngresada: string) => {

    const { data: guia, error: fetchError } = await supabase
      .from('Guia_Interna')
      .select('ID_GuiaInterna, Contrasena, Estado')
      .eq('ID_GuiaInterna', guiaId)
      .single();

    if (fetchError || !guia) {
      throw new Error('No se encontró la Guía Interna especificada.');
    }

    const storedPass = (guia.Contrasena || '').trim();
    const inputPass = (contrasenaIngresada || '').trim();

    if (storedPass && storedPass !== inputPass) {
      throw new Error('La contraseña ingresada no es válida para esta Guía Interna.');
    }

    const { data: updated, error: updateError } = await supabase
      .from('Guia_Interna')
      .update({ Estado: true })
      .eq('ID_GuiaInterna', guiaId)
      .select('*')
      .single();

    if (updateError) {
      console.error('Error confirming recepcion:', updateError);
      throw new Error(`Error al confirmar la recepción en obra: ${updateError.message}`);
    }

    return updated;
  }
};
