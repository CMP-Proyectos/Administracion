import { supabase } from '@/lib/supabase';
import {
  ReporteMaterialContractual,
  ReporteOtroMaterial,
  ReporteActivoLima,
  ReporteEnvioAlmacen
} from '@/types/reportes_lima';

export const reportesLimaService = {

  getMaterialesContractuales: async (projectId: number): Promise<ReporteMaterialContractual[]> => {
    try {

      const { data, error } = await supabase
        .from('v_reporte_lima_material_contractual')
        .select('*')
        .eq('ID_Proyecto', projectId)
        .order('CODIGO_MATERIAL', { ascending: true });

      if (!error && data) {
        return data.map((r: any) => ({
          ID_Proyecto: Number(r.ID_Proyecto),
          ID_MaterialProyecto: r.ID_MaterialProyecto ? Number(r.ID_MaterialProyecto) : undefined,
          ID_Material: Number(r.ID_Material),
          CODIGO_MATERIAL: r.CODIGO_MATERIAL || 'S/C',
          Item: r.Item || 'Sin descripción',
          Unidad: r.Unidad || 'UND',
          Metrado_Contractual: Number(r.Metrado_Contractual) || 0,
          Colocado_OC: Number(r.Colocado_OC) || 0,
          En_Almacen: Number(r.En_Almacen) || 0,
          Por_Entregar: Number(r.Por_Entregar) || 0,
          En_Transito: Number(r.En_Transito) || 0,
          Stock_Fisico_Lima: Number(r.Stock_Fisico_Lima) || 0
        }));
      }

      console.warn('v_reporte_lima_material_contractual no disponible, ejecutando fallback.');
      return await reportesLimaService.fallbackMaterialesContractuales(projectId);
    } catch (err) {
      console.error('Error in getMaterialesContractuales:', err);
      return await reportesLimaService.fallbackMaterialesContractuales(projectId);
    }
  },

  getOtrosMateriales: async (projectId: number): Promise<ReporteOtroMaterial[]> => {
    try {

      const { data, error } = await supabase
        .from('v_reporte_lima_otros_materiales')
        .select('*')
        .eq('ID_Proyecto', projectId)
        .order('CODIGO_MATERIAL', { ascending: true });

      if (!error && data) {
        return data.map((r: any) => ({
          ID_Proyecto: Number(r.ID_Proyecto),
          ID_Material: Number(r.ID_Material),
          CODIGO_MATERIAL: r.CODIGO_MATERIAL || 'S/C',
          Item: r.Item || 'Sin descripción',
          Unidad: r.Unidad || 'UND',
          Colocado_OC: Number(r.Colocado_OC) || 0,
          En_Almacen: Number(r.En_Almacen) || 0,
          Por_Entregar: Number(r.Por_Entregar) || 0,
          En_Transito: Number(r.En_Transito) || 0,
          Stock_Fisico_Lima: Number(r.Stock_Fisico_Lima) || 0
        }));
      }

      console.warn('v_reporte_lima_otros_materiales no disponible, ejecutando fallback.');
      return await reportesLimaService.fallbackOtrosMateriales(projectId);
    } catch (err) {
      console.error('Error in getOtrosMateriales:', err);
      return await reportesLimaService.fallbackOtrosMateriales(projectId);
    }
  },

  getActivosLima: async (): Promise<ReporteActivoLima[]> => {
    try {

      const { data, error } = await supabase
        .from('v_reporte_lima_activos')
        .select('*')
        .order('ID_Activos', { ascending: false });

      if (!error && data) {
        return data.map((r: any) => ({
          ID_Activos: Number(r.ID_Activos),
          Numero_Serie: r.Numero_Serie || r['Numero de Serie'] || 'S/N',
          Modelo: r.Modelo || 'Sin Modelo',
          Serie: r.Serie || 'S/S',
          Archivo: r.Archivo || null,
          Caracteristicas: r.Caracteristicas || null
        }));
      }

      const { data: rawActivos, error: rawError } = await supabase
        .from('Activos')
        .select('*')
        .is('ID_Proyecto', null)
        .order('ID_Activos', { ascending: false });

      if (rawError || !rawActivos) return [];

      return rawActivos.map(r => ({
        ID_Activos: Number(r.ID_Activos),
        Numero_Serie: r.Numero_Serie || (r as any)['Numero de Serie'] || 'S/N',
        Modelo: r.Modelo || 'Sin Modelo',
        Serie: r.Serie || 'S/S',
        Archivo: r.Archivo || null,
        Caracteristicas: r.Caracteristicas || null
      }));
    } catch (err) {
      console.error('Error in getActivosLima:', err);
      return [];
    }
  },

  getEnviosPorAlmacen: async (projectId: number): Promise<ReporteEnvioAlmacen[]> => {
    try {

      const { data, error } = await supabase
        .from('v_reporte_lima_envios_almacen')
        .select('*')
        .eq('ID_Proyecto', projectId)
        .order('Nombre_Almacen', { ascending: true });

      if (!error && data) {
        return data.map((r: any) => ({
          ID_Proyecto: Number(r.ID_Proyecto),
          ID_Almacen: Number(r.ID_Almacen),
          Nombre_Almacen: r.Nombre_Almacen || 'Sin Nombre',
          ID_Material: r.ID_Material ? Number(r.ID_Material) : null,
          CODIGO_MATERIAL: r.CODIGO_MATERIAL || 'S/C',
          Item: r.Item || 'Sin descripción',
          Unidad: r.Unidad || 'UND',
          Cantidad_Total_Enviada: Number(r.Cantidad_Total_Enviada) || 0,
          Cantidad_En_Almacen: Number(r.Cantidad_En_Almacen) || 0,
          Cantidad_En_Transito: Number(r.Cantidad_En_Transito) || 0,
          Ultimo_Envio: r.Ultimo_Envio || null,
          Total_Guias: Number(r.Total_Guias) || 0
        }));
      }

      console.warn('v_reporte_lima_envios_almacen no disponible, ejecutando fallback.');
      return await reportesLimaService.fallbackEnviosPorAlmacen(projectId);
    } catch (err) {
      console.error('Error in getEnviosPorAlmacen:', err);
      return await reportesLimaService.fallbackEnviosPorAlmacen(projectId);
    }
  },

  fallbackMaterialesContractuales: async (projectId: number): Promise<ReporteMaterialContractual[]> => {
    try {

      const { data: matsProy } = await supabase
        .from('Material_Proyecto')
        .select(`
          ID_MaterialProyecto,
          ID_Proyecto,
          ID_Material,
          Metrado_Contractual,
          Material (
            ID_Material,
            CODIGO_MATERIAL,
            Item,
            Unidad
          )
        `)
        .eq('ID_Proyecto', projectId);

      if (!matsProy || matsProy.length === 0) return [];

      const stats = await reportesLimaService.computeMaterialStats(projectId);

      return matsProy.map(mp => {
        const matId = mp.ID_Material || 0;
        const s = stats.get(matId) || { colocado: 0, enAlmacen: 0, enTransito: 0 };
        const mat = (mp as any).Material;
        const porEntregar = Math.max(0, s.colocado - s.enAlmacen);
        const stockLima = Math.max(0, s.enAlmacen - s.enTransito);

        return {
          ID_Proyecto: projectId,
          ID_MaterialProyecto: mp.ID_MaterialProyecto,
          ID_Material: matId,
          CODIGO_MATERIAL: mat?.CODIGO_MATERIAL || 'S/C',
          Item: mat?.Item || 'Sin descripción',
          Unidad: mat?.Unidad || 'UND',
          Metrado_Contractual: Number(mp.Metrado_Contractual) || 0,
          Colocado_OC: s.colocado,
          En_Almacen: s.enAlmacen,
          Por_Entregar: porEntregar,
          En_Transito: s.enTransito,
          Stock_Fisico_Lima: stockLima
        };
      });
    } catch (err) {
      console.error('Error in fallbackMaterialesContractuales:', err);
      return [];
    }
  },

  fallbackOtrosMateriales: async (projectId: number): Promise<ReporteOtroMaterial[]> => {
    try {

      const { data: matsProy } = await supabase
        .from('Material_Proyecto')
        .select('ID_Material')
        .eq('ID_Proyecto', projectId);

      const contractualIds = new Set((matsProy || []).map(m => m.ID_Material));

      const stats = await reportesLimaService.computeMaterialStats(projectId);

      const nonContractualIds = Array.from(stats.keys()).filter(id => !contractualIds.has(id));
      if (nonContractualIds.length === 0) return [];

      const { data: matsInfo } = await supabase
        .from('Material')
        .select('ID_Material, CODIGO_MATERIAL, Item, Unidad')
        .in('ID_Material', nonContractualIds);

      const matsMap = new Map((matsInfo || []).map(m => [m.ID_Material, m]));

      return nonContractualIds.map(id => {
        const s = stats.get(id) || { colocado: 0, enAlmacen: 0, enTransito: 0 };
        const mat = matsMap.get(id);
        const porEntregar = Math.max(0, s.colocado - s.enAlmacen);
        const stockLima = Math.max(0, s.enAlmacen - s.enTransito);

        return {
          ID_Proyecto: projectId,
          ID_Material: id,
          CODIGO_MATERIAL: mat?.CODIGO_MATERIAL || 'S/C',
          Item: mat?.Item || 'Material sin descripción',
          Unidad: mat?.Unidad || 'UND',
          Colocado_OC: s.colocado,
          En_Almacen: s.enAlmacen,
          Por_Entregar: porEntregar,
          En_Transito: s.enTransito,
          Stock_Fisico_Lima: stockLima
        };
      });
    } catch (err) {
      console.error('Error in fallbackOtrosMateriales:', err);
      return [];
    }
  },

  fallbackEnviosPorAlmacen: async (projectId: number): Promise<ReporteEnvioAlmacen[]> => {
    try {
      const { data: almacenes } = await supabase
        .from('Almacen')
        .select('ID_Almacen, Nombre_Almacen')
        .eq('ID_Proyecto', projectId);

      if (!almacenes || almacenes.length === 0) return [];
      const almacenIds = almacenes.map(a => a.ID_Almacen);
      const almacenMap = new Map(almacenes.map(a => [a.ID_Almacen, a.Nombre_Almacen]));

      const { data: guias } = await supabase
        .from('Guia_Interna')
        .select(`
          ID_GuiaInterna,
          ID_Almacen,
          Estado,
          Fecha_Envio,
          Detalle_GuiaInterna (
            Cantidad,
            Detalle_GuiaRemision (
              Detalle_OrdenCompra (
                ID_Material,
                Material (
                  ID_Material,
                  CODIGO_MATERIAL,
                  Item,
                  Unidad
                )
              )
            )
          )
        `)
        .in('ID_Almacen', almacenIds);

      if (!guias || guias.length === 0) return [];

      interface EnvioKeyGroup {
        idAlmacen: number;
        idMaterial: number;
        codigoMaterial: string;
        item: string;
        unidad: string;
        total: number;
        enAlmacen: number;
        enTransito: number;
        ultimoEnvio: string | null;
        guiasSet: Set<number>;
      }

      const map = new Map<string, EnvioKeyGroup>();

      for (const g of guias) {
        const idAlm = g.ID_Almacen;
        const isRecibido = g.Estado === true;
        const fEnvio = g.Fecha_Envio || null;

        for (const d of ((g as any).Detalle_GuiaInterna || [])) {
          const dg = Array.isArray(d.Detalle_GuiaRemision) ? d.Detalle_GuiaRemision[0] : d.Detalle_GuiaRemision;
          const doc = Array.isArray(dg?.Detalle_OrdenCompra) ? dg.Detalle_OrdenCompra[0] : dg?.Detalle_OrdenCompra;
          const mat = Array.isArray(doc?.Material) ? doc.Material[0] : doc?.Material;
          const matId = mat?.ID_Material || 0;
          const key = `${idAlm}_${matId}`;

          if (!map.has(key)) {
            map.set(key, {
              idAlmacen: idAlm,
              idMaterial: matId,
              codigoMaterial: mat?.CODIGO_MATERIAL || 'S/C',
              item: mat?.Item || 'Sin descripción',
              unidad: mat?.Unidad || 'UND',
              total: 0,
              enAlmacen: 0,
              enTransito: 0,
              ultimoEnvio: fEnvio,
              guiasSet: new Set()
            });
          }

          const acc = map.get(key)!;
          const cant = Number(d.Cantidad) || 0;
          acc.total += cant;
          if (isRecibido) {
            acc.enAlmacen += cant;
          } else {
            acc.enTransito += cant;
          }
          acc.guiasSet.add(g.ID_GuiaInterna);
          if (fEnvio && (!acc.ultimoEnvio || fEnvio > acc.ultimoEnvio)) {
            acc.ultimoEnvio = fEnvio;
          }
        }
      }

      return Array.from(map.values()).map(val => ({
        ID_Proyecto: projectId,
        ID_Almacen: val.idAlmacen,
        Nombre_Almacen: almacenMap.get(val.idAlmacen) || 'Sin Nombre',
        ID_Material: val.idMaterial,
        CODIGO_MATERIAL: val.codigoMaterial,
        Item: val.item,
        Unidad: val.unidad,
        Cantidad_Total_Enviada: val.total,
        Cantidad_En_Almacen: val.enAlmacen,
        Cantidad_En_Transito: val.enTransito,
        Ultimo_Envio: val.ultimoEnvio,
        Total_Guias: val.guiasSet.size
      }));
    } catch (err) {
      console.error('Error in fallbackEnviosPorAlmacen:', err);
      return [];
    }
  },

  computeMaterialStats: async (projectId: number): Promise<Map<number, { colocado: number; enAlmacen: number; enTransito: number }>> => {
    const stats = new Map<number, { colocado: number; enAlmacen: number; enTransito: number }>();

    const { data: ocs } = await supabase
      .from('Orden_Compra')
      .select('ID_OrdenCompra, Detalle_OrdenCompra (ID_DetalleOC, ID_Material, Cantidad)')
      .eq('ID_Proyecto', projectId);

    if (!ocs) return stats;

    const allDetalleOCIds: number[] = [];
    const detalleOCToMaterial = new Map<number, number>();

    for (const oc of ocs) {
      for (const d of (oc.Detalle_OrdenCompra || [])) {
        if (!d.ID_Material) continue;
        const matId = d.ID_Material;
        allDetalleOCIds.push(d.ID_DetalleOC);
        detalleOCToMaterial.set(d.ID_DetalleOC, matId);

        if (!stats.has(matId)) stats.set(matId, { colocado: 0, enAlmacen: 0, enTransito: 0 });
        stats.get(matId)!.colocado += Number(d.Cantidad) || 0;
      }
    }

    if (allDetalleOCIds.length === 0) return stats;

    const { data: dgrs } = await supabase
      .from('Detalle_GuiaRemision')
      .select(`
        ID_DetalleGuia,
        ID_DetalleOC,
        Cantidad_Base,
        Observaciones (Cantidad)
      `)
      .in('ID_DetalleOC', allDetalleOCIds);

    const detalleGuiaIds: number[] = [];
    const detalleGuiaToMaterial = new Map<number, number>();

    for (const dg of (dgrs || [])) {
      const matId = detalleOCToMaterial.get(dg.ID_DetalleOC);
      if (!matId) continue;

      detalleGuiaIds.push(dg.ID_DetalleGuia);
      detalleGuiaToMaterial.set(dg.ID_DetalleGuia, matId);

      const cantBase = Number(dg.Cantidad_Base) || 0;
      const obsTotal = (dg.Observaciones || []).reduce((acc: number, o: any) => acc + (Number(o.Cantidad) || 0), 0);
      const cantNeta = Math.max(0, cantBase - obsTotal);

      stats.get(matId)!.enAlmacen += cantNeta;
    }

    if (detalleGuiaIds.length === 0) return stats;

    const { data: dgis } = await supabase
      .from('Detalle_GuiaInterna')
      .select('ID_DetalleGR, Cantidad')
      .in('ID_DetalleGR', detalleGuiaIds);

    for (const dgi of (dgis || [])) {
      const matId = detalleGuiaToMaterial.get(dgi.ID_DetalleGR);
      if (!matId || !stats.has(matId)) continue;
      stats.get(matId)!.enTransito += Number(dgi.Cantidad) || 0;
    }

    return stats;
  }
};
