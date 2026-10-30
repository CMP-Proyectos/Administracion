import { supabase } from '../lib/supabase';
import { Pago, PagoViewRow } from '../types/factura_pago';

export const pagoService = {

  getFacturasParaProyecto: async (projectId: number) => {
    try {
      const { data, error } = await supabase
        .from('Facturas')
        .select(`
          ID_Facturas,
          Codigo,
          Importe,
          Moneda,
          Fecha,
          Estado,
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
        console.error('Error fetching Facturas para Pagos:', error);
        return [];
      }

      const allFacturas = data || [];
      const projectFacturas = allFacturas.filter((f: any) => {
        const guia = Array.isArray(f.Guia_Remision) ? f.Guia_Remision[0] : f.Guia_Remision;
        const oc = Array.isArray(guia?.Orden_Compra) ? guia?.Orden_Compra[0] : guia?.Orden_Compra;
        return oc?.ID_Proyecto === projectId;
      });

      return projectFacturas.length > 0 ? projectFacturas : allFacturas;
    } catch (err) {
      console.error('Error in pagoService.getFacturasParaProyecto:', err);
      return [];
    }
  },

  getByProject: async (projectId: number): Promise<PagoViewRow[]> => {
    try {
      const { data, error } = await supabase
        .from('Pagos')
        .select(`
          *,
          Facturas (
            ID_Facturas,
            Codigo,
            Importe,
            Moneda,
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
          )
        `)
        .order('ID_Pagos', { ascending: false });

      if (error) {
        console.error('Error fetching Pagos:', error);
        throw new Error(`Error al cargar pagos: ${error.message}`);
      }

      const projectIdsByPago = new Map<number, number | undefined>();
      const rows: PagoViewRow[] = (data || []).map((p: any) => {
        const fac = Array.isArray(p.Facturas) ? p.Facturas[0] : p.Facturas;
        const guia = Array.isArray(fac?.Guia_Remision) ? fac?.Guia_Remision[0] : fac?.Guia_Remision;
        const oc = Array.isArray(guia?.Orden_Compra) ? guia?.Orden_Compra[0] : guia?.Orden_Compra;
        const prov = Array.isArray(oc?.Proveedor) ? oc?.Proveedor[0] : oc?.Proveedor;
        projectIdsByPago.set(p.ID_Pagos, oc?.ID_Proyecto);

        return {
          ID_Pagos: p.ID_Pagos,
          ID_Facturas: p.ID_Facturas,
          Codigo_Factura: fac?.Codigo || (p.ID_Facturas ? `FAC-${p.ID_Facturas}` : 'Sin Factura'),
          Codigo_OC: oc ? `OC #${oc.ID_OrdenCompra}` : (guia?.ID_OrdenCompra ? `OC #${guia.ID_OrdenCompra}` : 'S/OC'),
          Proveedor: prov?.Nombre_Proveedor || 'Proveedor no especificado',
          Condicion_Pago: p.Condicion_Pago || 'Contado',
          Total_Pago: Number(p.Total_Pago) || 0,
          Moneda: p.Moneda || 'Soles',
          Tipo_Cambio: Number(p.Tipo_Cambio) || 1,
          Fecha_Registro: p.Fecha_Registro || null
        };
      });

      if (projectId) {
        const filtered = rows.filter(r => {
          const ocProjId = projectIdsByPago.get(r.ID_Pagos);
          return !ocProjId || ocProjId === projectId;
        });

        if (filtered.length > 0) return filtered;
      }

      return rows;
    } catch (err: any) {
      console.error('Error in pagoService.getByProject:', err);
      throw err;
    }
  },

  create: async (data: Partial<Pago>): Promise<any> => {
    const payload: any = {
      ID_Facturas: Number(data.ID_Facturas),
      Condicion_Pago: data.Condicion_Pago || 'Contado',
      Total_Pago: Number(data.Total_Pago) || 0,
      Moneda: data.Moneda || 'Soles',
      Tipo_Cambio: Number(data.Tipo_Cambio) || 1
    };

    const { data: newPago, error } = await supabase
      .from('Pagos')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error insertando Pago:', error);
      throw new Error(`Error al registrar el pago: ${error.message}`);
    }

    return newPago;
  },

  update: async (idPago: number, data: Partial<Pago>): Promise<any> => {
    const payload: any = {
      ID_Facturas: Number(data.ID_Facturas),
      Condicion_Pago: data.Condicion_Pago || 'Contado',
      Total_Pago: Number(data.Total_Pago) || 0,
      Moneda: data.Moneda || 'Soles',
      Tipo_Cambio: Number(data.Tipo_Cambio) || 1
    };

    const { data: updatedPago, error } = await supabase
      .from('Pagos')
      .update(payload)
      .eq('ID_Pagos', idPago)
      .select()
      .single();

    if (error) {
      console.error('Error actualizando Pago:', error);
      throw new Error(`Error al actualizar el pago: ${error.message}`);
    }

    return updatedPago;
  },

  delete: async (idPago: number): Promise<boolean> => {
    const { error } = await supabase
      .from('Pagos')
      .delete()
      .eq('ID_Pagos', idPago);

    if (error) {
      console.error('Error eliminando Pago:', error);
      throw new Error(`Error al eliminar el pago: ${error.message}`);
    }

    return true;
  }
};
