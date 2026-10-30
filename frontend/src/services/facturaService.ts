import { supabase } from '../lib/supabase';
import { Factura, FacturaViewRow } from '../types/factura_pago';
import {
  sanitizeFolderSegment,
  getFileExtension,
  uploadToUserAssets,
  removeFromUserAssetsByUrl,
} from '../lib/storageHelper';

export const facturaService = {

  getGuiasParaProyecto: async (projectId: number) => {
    try {
      const { data, error } = await supabase
        .from('Guia_Remision')
        .select(`
          ID_GuiaRemision,
          Codigo,
          Fecha_Guia,
          ID_OrdenCompra,
          Orden_Compra (
            ID_OrdenCompra,
            ID_Proyecto,
            Proveedor (
              ID_Proveedor,
              Nombre_Proveedor
            )
          )
        `)
        .order('ID_GuiaRemision', { ascending: false });

      if (error) {
        console.error('Error fetching Guías para Facturas:', error);
        return [];
      }

      const allGuias = data || [];

      const projectGuias = allGuias.filter((g: any) => {
        const oc = Array.isArray(g.Orden_Compra) ? g.Orden_Compra[0] : g.Orden_Compra;
        return oc?.ID_Proyecto === projectId;
      });

      return projectGuias.length > 0 ? projectGuias : allGuias;
    } catch (err) {
      console.error('Error in facturaService.getGuiasParaProyecto:', err);
      return [];
    }
  },

  uploadArchivo: async (file: File, idFactura: number, codigoFactura: string): Promise<string> => {
    const cleanCodigo = sanitizeFolderSegment(codigoFactura, 'FAC');
    const ext = getFileExtension(file.name, 'pdf');
    const filePath = `Facturas/factura_${idFactura}_${cleanCodigo}.${ext}`;
    return uploadToUserAssets(filePath, file, {
      contentType: file.type || 'application/pdf',
      upsert: true,
    });
  },

  getByProject: async (projectId: number): Promise<FacturaViewRow[]> => {
    try {
      const { data, error } = await supabase
        .from('Facturas')
        .select(`
          *,
          Guia_Remision (
            ID_GuiaRemision,
            Codigo,
            ID_OrdenCompra,
            Orden_Compra (
              ID_OrdenCompra,
              ID_Proyecto,
              Proveedor (
                ID_Proveedor,
                Nombre_Proveedor
              )
            )
          )
        `)
        .order('ID_Facturas', { ascending: false });

      if (error) {
        console.error('Error fetching Facturas:', error);
        throw new Error(`Error al cargar facturas: ${error.message}`);
      }

      const projectIdsByFactura = new Map<number, number | undefined>();
      const rows: FacturaViewRow[] = (data || []).map((f: any) => {
        const guia = Array.isArray(f.Guia_Remision) ? f.Guia_Remision[0] : f.Guia_Remision;
        const oc = Array.isArray(guia?.Orden_Compra) ? guia?.Orden_Compra[0] : guia?.Orden_Compra;
        const prov = Array.isArray(oc?.Proveedor) ? oc?.Proveedor[0] : oc?.Proveedor;
        projectIdsByFactura.set(f.ID_Facturas, oc?.ID_Proyecto);

        const importeTotal = Number(f.Importe) || 0;
        const importeSinIGV = Math.round((importeTotal / 1.18) * 100) / 100;

        const estadoPago = Boolean(f.Estado_Pago ?? f.Estado);
        const estadoFactura = Boolean(f.Estado_Factura);

        return {
          ID_Facturas: f.ID_Facturas,
          ID_GuiaRemision: f.ID_GuiaRemision,
          Codigo_Factura: f.Codigo || `FAC-${f.ID_Facturas}`,
          Codigo_OC: oc ? `OC #${oc.ID_OrdenCompra}` : (guia?.ID_OrdenCompra ? `OC #${guia.ID_OrdenCompra}` : 'S/OC'),
          Codigo_Guia: guia?.Codigo || 'S/G',
          Proveedor: prov?.Nombre_Proveedor || 'Proveedor no especificado',
          Concepto: f.Concepto || 'Sin concepto',
          Moneda: f.Moneda || 'Soles',
          Importe: importeTotal,
          Importe_Sin_IGV: importeSinIGV,
          Fecha: f.Fecha || '',
          Estado_Pago: estadoPago,
          Estado_Factura: estadoFactura,
          Estado: estadoPago,
          Archivo: f.Archivo || null
        };
      });

      if (projectId) {
        const filtered = rows.filter(r => {
          const ocProjId = projectIdsByFactura.get(r.ID_Facturas);
          return !ocProjId || ocProjId === projectId;
        });

        if (filtered.length > 0) return filtered;
      }

      return rows;
    } catch (err: any) {
      console.error('Error in facturaService.getByProject:', err);
      throw err;
    }
  },

  updateEstadoFactura: async (idFactura: number, nuevoEstado: boolean): Promise<boolean> => {
    const { error } = await supabase
      .from('Facturas')
      .update({ Estado_Factura: nuevoEstado })
      .eq('ID_Facturas', idFactura);

    if (error) {
      console.error('Error updating Estado_Factura:', error);
      throw new Error(`Error al actualizar estado de la factura: ${error.message}`);
    }

    return true;
  },

  create: async (data: Partial<Factura>, file?: File): Promise<any> => {

    const payload: any = {
      ID_GuiaRemision: Number(data.ID_GuiaRemision),
      Codigo: data.Codigo?.trim() || '',
      Concepto: data.Concepto?.trim() || '',
      Moneda: data.Moneda || 'Soles',
      Importe: Number(data.Importe) || 0,
      Fecha: data.Fecha || new Date().toISOString().split('T')[0],
      Archivo: null,
      Estado_Pago: false, // Por defecto No Pagado hasta que los pagos lo alcancen
      Estado_Factura: data.Estado_Factura !== undefined ? Boolean(data.Estado_Factura) : false
    };

    const { data: newFactura, error: insertError } = await supabase
      .from('Facturas')
      .insert([payload])
      .select()
      .single();

    if (insertError || !newFactura) {
      console.error('Error insertando Factura:', insertError);
      throw new Error(`Error al crear la factura: ${insertError?.message}`);
    }

    const idFactura = newFactura.ID_Facturas;
    let archivoUrl = null;

    if (file) {
      archivoUrl = await facturaService.uploadArchivo(file, idFactura, data.Codigo || 'FAC');
      const { data: updated, error: updError } = await supabase
        .from('Facturas')
        .update({ Archivo: archivoUrl })
        .eq('ID_Facturas', idFactura)
        .select()
        .single();

      if (!updError && updated) {
        return updated;
      }
    }

    return newFactura;
  },

  update: async (idFactura: number, data: Partial<Factura>, newFile?: File): Promise<any> => {
    let archivoUrl = data.Archivo || null;

    if (newFile) {
      archivoUrl = await facturaService.uploadArchivo(newFile, idFactura, data.Codigo || 'FAC');
    }

    const payload: any = {
      ID_GuiaRemision: Number(data.ID_GuiaRemision),
      Codigo: data.Codigo?.trim() || '',
      Concepto: data.Concepto?.trim() || '',
      Moneda: data.Moneda || 'Soles',
      Importe: Number(data.Importe) || 0,
      Fecha: data.Fecha || new Date().toISOString().split('T')[0],
      Archivo: archivoUrl
    };

    if (data.Estado_Factura !== undefined) {
      payload.Estado_Factura = Boolean(data.Estado_Factura);
    }

    const { data: updatedFactura, error: updateError } = await supabase
      .from('Facturas')
      .update(payload)
      .eq('ID_Facturas', idFactura)
      .select()
      .single();

    if (updateError) {
      console.error('Error actualizando Factura:', updateError);
      throw new Error(`Error al actualizar la factura: ${updateError.message}`);
    }

    return updatedFactura;
  },

  delete: async (idFactura: number): Promise<boolean> => {
    const { data: existing } = await supabase
      .from('Facturas')
      .select('Archivo')
      .eq('ID_Facturas', idFactura)
      .single();

    await removeFromUserAssetsByUrl(existing?.Archivo);

    const { error: deleteError } = await supabase
      .from('Facturas')
      .delete()
      .eq('ID_Facturas', idFactura);

    if (deleteError) {
      console.error('Error eliminando Factura:', deleteError);
      throw new Error(`Error al eliminar factura: ${deleteError.message}`);
    }

    return true;
  }
};
