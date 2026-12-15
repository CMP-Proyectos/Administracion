import { supabase } from '../lib/supabase';
import { Cotizacion, CotizacionViewRow, DetalleCotizacion, DetalleCotizacionConCalculo } from '../types/cotizacion';
import { getFileExtension, uploadToUserAssets } from '../lib/storageHelper';

export const cotizacionService = {
  uploadFoto: async (file: File, idCotizacion: number): Promise<string> => {
    const ext = getFileExtension(file.name, 'jpg');
    const filePath = `Cotizaciones/Fotos/cotizacion_${idCotizacion}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type || 'image/jpeg', upsert: true });
  },

  uploadArchivo: async (file: File, idCotizacion: number): Promise<string> => {
    const ext = getFileExtension(file.name, 'pdf');
    const filePath = `Cotizaciones/Archivos/cotizacion_${idCotizacion}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type || 'application/octet-stream', upsert: true });
  },

  getByProject: async (projectId: number): Promise<CotizacionViewRow[]> => {
    try {

      const { data: cotizaciones, error: cotError } = await supabase
        .from('Cotizacion')
        .select(`
          ID_Cotizacion,
          ID_Proyectos,
          ID_Proveedor,
          Fecha_Cotizacion,
          Condicion_Mercado,
          Foto,
          Archivo,
          ID_Usuario,
          Proveedor (
            ID_Proveedor,
            Nombre_Proveedor,
            RUC
          ),
          Detalle_Cotizacion (
            ID_DetalleCotizacion,
            ID_Cotizacion,
            ID_Material,
            Precio_Unitario,
            Unidad,
            Moneda,
            Caracteristicas,
            Material (
              ID_Material,
              CODIGO_MATERIAL,
              Item,
              Unidad,
              Tipo
            )
          )
        `)
        .eq('ID_Proyectos', projectId)
        .order('ID_Cotizacion', { ascending: false });

      if (cotError) {
        console.error('Error fetching Cotizacion:', cotError);
        throw new Error(`Error al cargar cotizaciones: ${cotError.message}`);
      }

      const { data: matsProyecto } = await supabase
        .from('Material_Proyecto')
        .select('ID_Material, CU_Contractual, Metrado_Contractual')
        .eq('ID_Proyecto', projectId);

      const mpMap = new Map<number, { cu: number; metrado: number }>();
      (matsProyecto || []).forEach((mp: any) => {
        if (mp.ID_Material) {
          mpMap.set(mp.ID_Material, {
            cu: Number(mp.CU_Contractual) || 0,
            metrado: Number(mp.Metrado_Contractual) || 0
          });
        }
      });

      const rows: CotizacionViewRow[] = (cotizaciones || []).map((c: any) => {
        const prov = Array.isArray(c.Proveedor) ? c.Proveedor[0] : c.Proveedor;
        const rawDetalles = Array.isArray(c.Detalle_Cotizacion) ? c.Detalle_Cotizacion : [];

        const detallesCalculados: DetalleCotizacionConCalculo[] = rawDetalles.map((d: any) => {
          const mat = Array.isArray(d.Material) ? d.Material[0] : d.Material;
          const mpInfo = mpMap.get(d.ID_Material) || { cu: 0, metrado: 0 };
          const cuContractual = mpInfo.cu;
          const metradoContractual = mpInfo.metrado;
          const precioUnitario = Number(d.Precio_Unitario) || 0;

          let utilidadPorcentaje = 0;
          if (cuContractual > 0) {
            utilidadPorcentaje = ((cuContractual - precioUnitario) / cuContractual) * 100;
          }

          const utilidadGeneral = metradoContractual * (cuContractual - precioUnitario);

          return {
            ID_DetalleCotizacion: d.ID_DetalleCotizacion,
            ID_Cotizacion: d.ID_Cotizacion,
            ID_Material: d.ID_Material,
            Precio_Unitario: precioUnitario,
            Unidad: d.Unidad || mat?.Unidad || 'UND',
            Moneda: d.Moneda || 'Soles',
            Caracteristicas: d.Caracteristicas || null,
            Material: mat,
            CU_Contractual: cuContractual,
            Metrado_Contractual: metradoContractual,
            Utilidad_Porcentaje: utilidadPorcentaje,
            Utilidad_General: utilidadGeneral
          };
        });

        return {
          ID_Cotizacion: c.ID_Cotizacion,
          ID_Proyectos: c.ID_Proyectos,
          ID_Proveedor: c.ID_Proveedor,
          Nombre_Proveedor: prov?.Nombre_Proveedor || 'Proveedor no especificado',
          Fecha_Cotizacion: c.Fecha_Cotizacion || null,
          Condicion_Mercado: c.Condicion_Mercado || null,
          Foto: c.Foto || null,
          Archivo: c.Archivo || null,
          ID_Usuario: c.ID_Usuario || null,
          Detalle_Cotizacion: detallesCalculados,
          totalMateriales: detallesCalculados.length
        };
      });

      return rows;
    } catch (err: any) {
      console.error('Error in cotizacionService.getByProject:', err);
      throw err;
    }
  },

  create: async (
    header: Partial<Cotizacion>,
    items: Array<Partial<DetalleCotizacion>>,
    fotoFile?: File,
    docFile?: File
  ): Promise<any> => {
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id || null;

    const payload: any = {
      ID_Proyectos: Number(header.ID_Proyectos),
      ID_Proveedor: Number(header.ID_Proveedor),
      Fecha_Cotizacion: header.Fecha_Cotizacion || new Date().toISOString().split('T')[0],
      Condicion_Mercado: header.Condicion_Mercado?.trim() || null,
      Foto: null,
      Archivo: null,
      ID_Usuario: userId
    };

    const { data: newCot, error: cotErr } = await supabase
      .from('Cotizacion')
      .insert([payload])
      .select()
      .single();

    if (cotErr || !newCot) {
      console.error('Error insertando Cotizacion:', cotErr);
      throw new Error(`Error al crear la cotización: ${cotErr?.message}`);
    }

    const idCot = newCot.ID_Cotizacion;
    let fotoUrl: string | null = null;
    let archivoUrl: string | null = null;

    if (fotoFile) {
      fotoUrl = await cotizacionService.uploadFoto(fotoFile, idCot);
    }
    if (docFile) {
      archivoUrl = await cotizacionService.uploadArchivo(docFile, idCot);
    }

    if (fotoUrl || archivoUrl) {
      const updatePayload: any = {};
      if (fotoUrl) updatePayload.Foto = fotoUrl;
      if (archivoUrl) updatePayload.Archivo = archivoUrl;

      await supabase
        .from('Cotizacion')
        .update(updatePayload)
        .eq('ID_Cotizacion', idCot);
    }

    if (items.length > 0) {
      const itemsPayload = items.map(item => ({
        ID_Cotizacion: idCot,
        ID_Material: Number(item.ID_Material),
        Precio_Unitario: Number(item.Precio_Unitario) || 0,
        Unidad: item.Unidad || 'UND',
        Moneda: item.Moneda || 'Soles',
        Caracteristicas: item.Caracteristicas && Object.keys(item.Caracteristicas).length > 0 ? item.Caracteristicas : null
      }));

      const { error: itemsErr } = await supabase
        .from('Detalle_Cotizacion')
        .insert(itemsPayload);

      if (itemsErr) {
        console.error('Error insertando Detalle_Cotizacion:', itemsErr);
        throw new Error(`Error al registrar los materiales de la cotización: ${itemsErr.message}`);
      }
    }

    return newCot;
  },

  update: async (
    idCotizacion: number,
    header: Partial<Cotizacion>,
    items: Array<Partial<DetalleCotizacion>>,
    newFotoFile?: File,
    newDocFile?: File
  ): Promise<any> => {
    let fotoUrl = header.Foto || null;
    let archivoUrl = header.Archivo || null;

    if (newFotoFile) {
      fotoUrl = await cotizacionService.uploadFoto(newFotoFile, idCotizacion);
    }
    if (newDocFile) {
      archivoUrl = await cotizacionService.uploadArchivo(newDocFile, idCotizacion);
    }

    const headerPayload: any = {
      ID_Proveedor: Number(header.ID_Proveedor),
      Fecha_Cotizacion: header.Fecha_Cotizacion || new Date().toISOString().split('T')[0],
      Condicion_Mercado: header.Condicion_Mercado?.trim() || null,
      Foto: fotoUrl,
      Archivo: archivoUrl
    };

    const { error: updErr } = await supabase
      .from('Cotizacion')
      .update(headerPayload)
      .eq('ID_Cotizacion', idCotizacion);

    if (updErr) {
      console.error('Error actualizando encabezado de Cotizacion:', updErr);
      throw new Error(`Error al actualizar cotización: ${updErr.message}`);
    }

    const { error: delErr } = await supabase
      .from('Detalle_Cotizacion')
      .delete()
      .eq('ID_Cotizacion', idCotizacion);

    if (delErr) {
      console.error('Error eliminando detalles previos:', delErr);
      throw new Error(`Error al actualizar detalles: ${delErr.message}`);
    }

    if (items.length > 0) {
      const itemsPayload = items.map(item => ({
        ID_Cotizacion: idCotizacion,
        ID_Material: Number(item.ID_Material),
        Precio_Unitario: Number(item.Precio_Unitario) || 0,
        Unidad: item.Unidad || 'UND',
        Moneda: item.Moneda || 'Soles',
        Caracteristicas: item.Caracteristicas && Object.keys(item.Caracteristicas).length > 0 ? item.Caracteristicas : null
      }));

      const { error: insErr } = await supabase
        .from('Detalle_Cotizacion')
        .insert(itemsPayload);

      if (insErr) {
        console.error('Error insertando nuevos detalles de cotización:', insErr);
        throw new Error(`Error al registrar nuevos materiales: ${insErr.message}`);
      }
    }

    return true;
  },

  delete: async (idCotizacion: number): Promise<boolean> => {

    const { data: existing } = await supabase
      .from('Cotizacion')
      .select('Foto, Archivo')
      .eq('ID_Cotizacion', idCotizacion)
      .single();

    if (existing) {
      const filesToRemove: string[] = [];
      if (existing.Foto && existing.Foto.includes('/user-assets/')) {
        const parts = existing.Foto.split('/user-assets/');
        if (parts[1]) filesToRemove.push(decodeURIComponent(parts[1]));
      }
      if (existing.Archivo && existing.Archivo.includes('/user-assets/')) {
        const parts = existing.Archivo.split('/user-assets/');
        if (parts[1]) filesToRemove.push(decodeURIComponent(parts[1]));
      }
      if (filesToRemove.length > 0) {
        try {
          await supabase.storage.from('user-assets').remove(filesToRemove);
        } catch (e) {
          console.warn('Error eliminando archivos de cotización en Storage:', e);
        }
      }
    }

    await supabase
      .from('Detalle_Cotizacion')
      .delete()
      .eq('ID_Cotizacion', idCotizacion);

    const { error } = await supabase
      .from('Cotizacion')
      .delete()
      .eq('ID_Cotizacion', idCotizacion);

    if (error) {
      console.error('Error eliminando Cotizacion:', error);
      throw new Error(`Error al eliminar la cotización: ${error.message}`);
    }

    return true;
  }
};
