import { supabase } from '@/lib/supabase';
import { LiquidacionOrden, MaterialAvance } from '@/types/liquidacion';

export const liquidacionService = {
  getByProject: async (projectId: number): Promise<LiquidacionOrden[]> => {
    try {

      const { data: viewData, error: viewError } = await supabase
        .from('v_liquidacion_ordenes')
        .select('*')
        .eq('ID_Proyecto', projectId)
        .order('ID_OrdenCompra', { ascending: false });

      if (!viewError && viewData) {
        return viewData.map((row: any) => ({
          ID_OrdenCompra: Number(row.ID_OrdenCompra),
          ID_Proyecto: Number(row.ID_Proyecto),
          FechaEmision: row.FechaEmision || null,
          Nombre_Proveedor: row.Nombre_Proveedor || 'Proveedor no especificado',
          RUC: row.RUC || '',
          Moneda: row.Moneda || 'SOLES',
          Total_Colocado: Number(row.Total_Colocado) || 0,
          Total_Despachado: Number(row.Total_Despachado) || 0,
          Total_Por_Atender: Number(row.Total_Por_Atender) || 0,
          Total_Facturado: Number(row.Total_Facturado) || 0,
          Moneda_Facturacion: row.Moneda_Facturacion || '-',
          Conceptos: row.Conceptos || '-',
          Importe_Pagado: Number(row.Importe_Pagado) || 0,
          Estado_Entrega: row.Estado_Entrega || 'Por Entregar',
          Total_Por_Pagar_OC: Number(row.Total_Por_Pagar_OC) || 0,
          Estado_Pagos: row.Estado_Pagos || 'Por Pagar',
          Detalle_Materiales: Array.isArray(row.Detalle_Materiales)
            ? row.Detalle_Materiales
            : typeof row.Detalle_Materiales === 'string'
              ? JSON.parse(row.Detalle_Materiales)
              : []
        }));
      }

      console.warn('v_liquidacion_ordenes no disponible o error:', viewError?.message, '- Ejecutando cálculo en fallback.');
      return await liquidacionService.getByProjectFallback(projectId);
    } catch (err) {
      console.error('Error in liquidacionService.getByProject:', err);
      return await liquidacionService.getByProjectFallback(projectId);
    }
  },

  getByProjectFallback: async (projectId: number): Promise<LiquidacionOrden[]> => {
    try {

      const { data: ocs, error: ocError } = await supabase
        .from('Orden_Compra')
        .select(`
          ID_OrdenCompra,
          ID_Proyecto,
          FechaEmision,
          Moneda,
          Costo_Total,
          Proveedor (
            Nombre_Proveedor,
            RUC
          ),
          Detalle_OrdenCompra (
            ID_DetalleOC,
            ID_Material,
            Cantidad,
            Unidad,
            Costo_Unitario,
            Costo_Parcial,
            Material (
              CODIGO_MATERIAL,
              Item,
              Unidad
            )
          )
        `)
        .eq('ID_Proyecto', projectId)
        .order('ID_OrdenCompra', { ascending: false });

      if (ocError || !ocs) {
        console.error('Error fetching OCs in fallback:', ocError);
        return [];
      }

      const ocIds = ocs.map(o => o.ID_OrdenCompra);
      if (ocIds.length === 0) return [];

      const { data: guias } = await supabase
        .from('Guia_Remision')
        .select(`
          ID_GuiaRemision,
          ID_OrdenCompra,
          Detalle_GuiaRemision (
            ID_DetalleGuia,
            ID_DetalleOC,
            Cantidad_Base,
            Observaciones (
              Cantidad
            )
          )
        `)
        .in('ID_OrdenCompra', ocIds);

      const guiaIds = (guias || []).map(g => g.ID_GuiaRemision);
      let facturasData: any[] = [];
      if (guiaIds.length > 0) {
        const { data: facts } = await supabase
          .from('Facturas')
          .select(`
            ID_Facturas,
            ID_GuiaRemision,
            Concepto,
            Moneda,
            Importe,
            Pagos (
              ID_Pagos,
              Total_Pago,
              Moneda,
              Tipo_Cambio
            )
          `)
          .in('ID_GuiaRemision', guiaIds);
        facturasData = facts || [];
      }

      const despachoPorDetalleOC = new Map<number, number>();
      for (const g of (guias || [])) {
        for (const dg of (g.Detalle_GuiaRemision || [])) {
          if (!dg.ID_DetalleOC) continue;
          const cantBase = Number(dg.Cantidad_Base) || 0;
          const obsTotal = (dg.Observaciones || []).reduce((acc: number, o: any) => acc + (Number(o.Cantidad) || 0), 0);
          const cantNeta = Math.max(0, cantBase - obsTotal);
          despachoPorDetalleOC.set(
            dg.ID_DetalleOC,
            (despachoPorDetalleOC.get(dg.ID_DetalleOC) || 0) + cantNeta
          );
        }
      }

      const guiaToOC = new Map<number, number>();
      for (const g of (guias || [])) {
        guiaToOC.set(g.ID_GuiaRemision, g.ID_OrdenCompra);
      }

      interface FacturacionOC {
        totalFacturado: number;
        monedas: Set<string>;
        conceptos: Set<string>;
        totalPagado: number;
      }
      const facturacionPorOC = new Map<number, FacturacionOC>();

      for (const f of facturasData) {
        const ocId = guiaToOC.get(f.ID_GuiaRemision);
        if (!ocId) continue;

        if (!facturacionPorOC.has(ocId)) {
          facturacionPorOC.set(ocId, {
            totalFacturado: 0,
            monedas: new Set(),
            conceptos: new Set(),
            totalPagado: 0
          });
        }
        const acc = facturacionPorOC.get(ocId)!;
        acc.totalFacturado += Number(f.Importe) || 0;
        if (f.Moneda?.trim()) acc.monedas.add(f.Moneda.trim());
        if (f.Concepto?.trim()) acc.conceptos.add(f.Concepto.trim());

        const fMoneda = (f.Moneda || '').toUpperCase().trim();
        for (const p of (f.Pagos || [])) {
          const pMoneda = (p.Moneda || '').toUpperCase().trim();
          const pMonto = Number(p.Total_Pago) || 0;
          const tc = Number(p.Tipo_Cambio) || 1;
          const pagadoConv = (pMoneda === fMoneda || !fMoneda) ? pMonto : pMonto * tc;
          acc.totalPagado += pagadoConv;
        }
      }

      const resultado: LiquidacionOrden[] = [];

      for (const oc of ocs) {
        const prov = (oc as any).Proveedor;
        const nombreProv = prov?.Nombre_Proveedor || 'Proveedor no especificado';
        const rucProv = prov?.RUC || '';
        const items = (oc as any).Detalle_OrdenCompra || [];

        let sumaColocado = 0;
        let sumaDespachado = 0;
        let tienePendiente = false;
        let tieneMayor = false;
        const detalleMateriales: MaterialAvance[] = [];

        for (const it of items) {
          const cantContratada = Number(it.Cantidad) || 0;
          const cu = Number(it.Costo_Unitario) || 0;
          const cantDesp = despachoPorDetalleOC.get(it.ID_DetalleOC) || 0;
          const cantPorAtender = Math.max(0, cantContratada - cantDesp);
          const totalContratado = cantContratada * cu;
          const totalDesp = cantDesp * cu;

          sumaColocado += totalContratado;
          sumaDespachado += totalDesp;

          let estadoItem = 'Por Entregar';
          if (cantDesp < cantContratada) {
            tienePendiente = true;
            estadoItem = 'Por Entregar';
          } else if (cantDesp === cantContratada) {
            estadoItem = 'Despachado';
          } else {
            tieneMayor = true;
            estadoItem = 'Mayor Metrado';
          }

          detalleMateriales.push({
            ID_DetalleOC: it.ID_DetalleOC,
            ID_Material: it.ID_Material,
            CODIGO_MATERIAL: it.Material?.CODIGO_MATERIAL || 'S/C',
            Item: it.Material?.Item || 'Material sin descripción',
            Unidad: it.Unidad || it.Material?.Unidad || 'UND',
            Costo_Unitario: cu,
            Cantidad_Contratada: cantContratada,
            Cantidad_Despachada: cantDesp,
            Cantidad_Por_Atender: cantPorAtender,
            Total_Contratado: totalContratado,
            Total_Despachado: totalDesp,
            Estado_Material: estadoItem
          });
        }

        const totalColocadoFinal = Number(oc.Costo_Total) || sumaColocado;
        const totalPorAtender = Math.max(0, totalColocadoFinal - sumaDespachado);

        let estadoEntrega = 'Por Entregar';
        if (items.length === 0) {
          estadoEntrega = 'Por Entregar';
        } else if (tienePendiente) {
          estadoEntrega = 'Por Entregar';
        } else if (tieneMayor) {
          estadoEntrega = 'Mayor Metrado';
        } else {
          estadoEntrega = 'Despachado';
        }

        const factInfo = facturacionPorOC.get(oc.ID_OrdenCompra);
        const totalFacturado = factInfo ? factInfo.totalFacturado : 0;
        const monedaFacturacion = (factInfo && factInfo.monedas.size > 0)
          ? Array.from(factInfo.monedas).join(', ')
          : '-';
        const conceptos = (factInfo && factInfo.conceptos.size > 0)
          ? Array.from(factInfo.conceptos).join(' / ')
          : '-';
        const importePagado = factInfo ? factInfo.totalPagado : 0;
        const totalPorPagar = Math.max(0, totalColocadoFinal - importePagado);
        const estadoPagos = (importePagado >= totalColocadoFinal && totalColocadoFinal > 0)
          ? 'Pago Completo'
          : 'Por Pagar';

        resultado.push({
          ID_OrdenCompra: oc.ID_OrdenCompra,
          ID_Proyecto: oc.ID_Proyecto,
          FechaEmision: oc.FechaEmision,
          Nombre_Proveedor: nombreProv,
          RUC: rucProv,
          Moneda: oc.Moneda || 'SOLES',
          Total_Colocado: totalColocadoFinal,
          Total_Despachado: sumaDespachado,
          Total_Por_Atender: totalPorAtender,
          Total_Facturado: totalFacturado,
          Moneda_Facturacion: monedaFacturacion,
          Conceptos: conceptos,
          Importe_Pagado: importePagado,
          Estado_Entrega: estadoEntrega,
          Total_Por_Pagar_OC: totalPorPagar,
          Estado_Pagos: estadoPagos,
          Detalle_Materiales: detalleMateriales
        });
      }

      return resultado;
    } catch (err) {
      console.error('Error in getByProjectFallback:', err);
      return [];
    }
  }
};
