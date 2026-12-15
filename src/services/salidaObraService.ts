import { supabase } from '@/lib/supabase';
import { SalidaObra, StockAlmacenMaterial, DetalleSalida } from '@/types/salida_obra';
import { sanitizeFolderSegment, getFileExtension, uploadToUserAssets } from '@/lib/storageHelper';

export const salidaObraService = {

  getByProject: async (projectId: number): Promise<SalidaObra[]> => {
    try {

      const { data: almacenes, error: almError } = await supabase
        .from('Almacen')
        .select('ID_Almacen, Nombre_Almacen, ID_Proyecto')
        .eq('ID_Proyecto', projectId);

      if (almError || !almacenes || almacenes.length === 0) {
        if (almError) console.error('Error fetching Almacen in salidaObraService:', almError);
        return [];
      }

      const almacenIds = almacenes.map(a => a.ID_Almacen);
      const almacenMap = new Map(almacenes.map(a => [a.ID_Almacen, a]));

      const { data: salidas, error: salidasError } = await supabase
        .from('Salidas_Obras')
        .select(`
          ID_Salidas,
          ID_Almacen,
          Codigo,
          Responsable,
          Foto,
          Fecha_Salida,
          Fecha_Llegada,
          Detalle_Salidas (
            ID_DetallesSalida,
            ID_Salida,
            ID_Material,
            Cantidad,
            Material:Material (
              ID_Material,
              CODIGO_MATERIAL,
              Item,
              Unidad
            )
          )
        `)
        .in('ID_Almacen', almacenIds)
        .order('ID_Salidas', { ascending: false });

      if (!salidasError && salidas) {
        return salidas.map((s: any) => ({
          ID_Salidas: s.ID_Salidas,
          ID_Almacen: s.ID_Almacen,
          Codigo: s.Codigo,
          Responsable: s.Responsable,
          Foto: s.Foto,
          Fecha_Salida: s.Fecha_Salida,
          Fecha_Llegada: s.Fecha_Llegada,
          Almacen: almacenMap.get(s.ID_Almacen),
          Detalle_Salidas: (s.Detalle_Salidas || []).map((d: any) => ({
            ID_DetallesSalida: d.ID_DetallesSalida,
            ID_Salida: d.ID_Salida,
            ID_Material: d.ID_Material,
            Cantidad: Number(d.Cantidad) || 0,
            Material: Array.isArray(d.Material) ? d.Material[0] : d.Material
          }))
        }));
      }

      console.warn('Consulta anidada no disponible, ejecutando consulta directa de salidas:', salidasError?.message);

      const { data: rawSalidas, error: rawError } = await supabase
        .from('Salidas_Obras')
        .select('*')
        .in('ID_Almacen', almacenIds)
        .order('ID_Salidas', { ascending: false });

      if (rawError || !rawSalidas) {
        console.error('Error fetching raw Salidas_Obras:', rawError);
        return [];
      }

      const salidaIds = rawSalidas.map(s => s.ID_Salidas);
      let detallesMap = new Map<number, any[]>();
      let materialIds: number[] = [];

      if (salidaIds.length > 0) {
        const { data: rawDetalles } = await supabase
          .from('Detalle_Salidas')
          .select('*')
          .in('ID_Salida', salidaIds);

        (rawDetalles || []).forEach(d => {
          const list = detallesMap.get(d.ID_Salida) || [];
          list.push(d);
          detallesMap.set(d.ID_Salida, list);
          if (d.ID_Material) materialIds.push(d.ID_Material);
        });
      }

      let matsMap = new Map<number, any>();
      if (materialIds.length > 0) {
        const { data: mats } = await supabase
          .from('Material')
          .select('ID_Material, CODIGO_MATERIAL, Item, Unidad')
          .in('ID_Material', Array.from(new Set(materialIds)));

        (mats || []).forEach(m => matsMap.set(m.ID_Material, m));
      }

      return rawSalidas.map(s => ({
        ID_Salidas: s.ID_Salidas,
        ID_Almacen: s.ID_Almacen,
        Codigo: s.Codigo,
        Responsable: s.Responsable,
        Foto: s.Foto,
        Fecha_Salida: s.Fecha_Salida,
        Fecha_Llegada: s.Fecha_Llegada,
        Almacen: almacenMap.get(s.ID_Almacen),
        Detalle_Salidas: (detallesMap.get(s.ID_Salidas) || []).map(d => ({
          ID_DetallesSalida: d.ID_DetallesSalida,
          ID_Salida: d.ID_Salida,
          ID_Material: d.ID_Material,
          Cantidad: Number(d.Cantidad) || 0,
          Material: matsMap.get(d.ID_Material)
        }))
      }));
    } catch (err) {
      console.error('Error in salidaObraService.getByProject:', err);
      return [];
    }
  },

  getStockByAlmacen: async (almacenId: number): Promise<StockAlmacenMaterial[]> => {
    try {

      const { data: viewData, error: viewError } = await supabase
        .from('v_stock_almacen')
        .select('*')
        .eq('ID_Almacen', almacenId);

      if (!viewError && viewData) {
        return viewData.map((row: any) => ({
          ID_Almacen: Number(row.ID_Almacen),
          ID_Material: Number(row.ID_Material),
          CODIGO_MATERIAL: row.CODIGO_MATERIAL || '',
          Item: row.Item || '',
          Unidad: row.Unidad || 'UND',
          Ingresos_Lima: Number(row.Ingresos_Lima) || 0,
          Ingresos_Compras: Number(row.Ingresos_Compras) || 0,
          Total_Ingresos: Number(row.Total_Ingresos) || 0,
          Total_Salidas: Number(row.Total_Salidas) || 0,
          Stock_Disponible: Math.max(0, Number(row.Stock_Disponible) || 0)
        }));
      }

      console.warn('v_stock_almacen no disponible o error, usando cálculo fallback:', viewError?.message);

      const { data: giData } = await supabase
        .from('Guia_Interna')
        .select(`
          ID_GuiaInterna,
          Estado,
          Detalle_GuiaInterna (
            ID_Material,
            Cantidad
          )
        `)
        .eq('ID_Almacen', almacenId)
        .eq('Estado', true);

      const { data: comprasData } = await supabase
        .from('Compra_Obra')
        .select(`
          ID_Compra,
          Detalle_CompraObra (
            ID_Material,
            Cantidad
          )
        `)
        .eq('ID_Almacen', almacenId);

      const { data: salidasData } = await supabase
        .from('Salidas_Obras')
        .select(`
          ID_Salidas,
          Detalle_Salidas (
            ID_Material,
            Cantidad
          )
        `)
        .eq('ID_Almacen', almacenId);

      const ingresosMap = new Map<number, number>();
      const salidasMap = new Map<number, number>();

      (giData || []).forEach((gi: any) => {
        (gi.Detalle_GuiaInterna || []).forEach((d: any) => {
          const matId = Number(d.ID_Material);
          const cant = Number(d.Cantidad) || 0;
          ingresosMap.set(matId, (ingresosMap.get(matId) || 0) + cant);
        });
      });

      (comprasData || []).forEach((c: any) => {
        (c.Detalle_CompraObra || []).forEach((d: any) => {
          const matId = Number(d.ID_Material);
          const cant = Number(d.Cantidad) || 0;
          ingresosMap.set(matId, (ingresosMap.get(matId) || 0) + cant);
        });
      });

      (salidasData || []).forEach((s: any) => {
        (s.Detalle_Salidas || []).forEach((d: any) => {
          const matId = Number(d.ID_Material);
          const cant = Number(d.Cantidad) || 0;
          salidasMap.set(matId, (salidasMap.get(matId) || 0) + cant);
        });
      });

      const allMaterialIds = Array.from(new Set([...Array.from(ingresosMap.keys()), ...Array.from(salidasMap.keys())]));
      if (allMaterialIds.length === 0) {
        return [];
      }

      const { data: mats } = await supabase
        .from('Material')
        .select('ID_Material, CODIGO_MATERIAL, Item, Unidad')
        .in('ID_Material', allMaterialIds);

      const matsMap = new Map((mats || []).map((m: any) => [m.ID_Material, m]));

      const results: StockAlmacenMaterial[] = [];
      for (const matId of allMaterialIds) {
        const mat = matsMap.get(matId);
        const totalIng = ingresosMap.get(matId) || 0;
        const totalSal = salidasMap.get(matId) || 0;
        const stockDisp = Math.max(0, totalIng - totalSal);

        results.push({
          ID_Almacen: almacenId,
          ID_Material: matId,
          CODIGO_MATERIAL: mat?.CODIGO_MATERIAL || 'S/C',
          Item: mat?.Item || `Material #${matId}`,
          Unidad: mat?.Unidad || 'UND',
          Total_Ingresos: totalIng,
          Total_Salidas: totalSal,
          Stock_Disponible: stockDisp
        });
      }

      return results;
    } catch (err) {
      console.error('Error in salidaObraService.getStockByAlmacen:', err);
      return [];
    }
  },

  uploadFoto: async (file: File, codigo: string): Promise<string> => {
    const ext = getFileExtension(file.name, 'jpg');
    const cleanCodigo = sanitizeFolderSegment(codigo, 'SALIDA').toUpperCase();
    const filePath = `Salidas_Obras/salida_${cleanCodigo}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type, upsert: false });
  },

  create: async (
    salida: {
      ID_Almacen: number;
      Codigo: string;
      Responsable: string;
      Foto?: string | null;
      Fecha_Salida: string;
      Fecha_Llegada: string;
    },
    detalles: { ID_Material: number; Cantidad: number }[]
  ) => {

    const { data: newSalida, error: salidaError } = await supabase
      .from('Salidas_Obras')
      .insert([
        {
          ID_Almacen: salida.ID_Almacen,
          Codigo: salida.Codigo.trim().toUpperCase(),
          Responsable: salida.Responsable.trim(),
          Foto: salida.Foto || null,
          Fecha_Salida: salida.Fecha_Salida,
          Fecha_Llegada: salida.Fecha_Llegada
        }
      ])
      .select('*')
      .single();

    if (salidaError || !newSalida) {
      console.error('Error creating Salidas_Obras:', salidaError);
      if (salidaError?.code === '23505') {
        throw new Error(`El código "${salida.Codigo}" ya se encuentra registrado. Utilice un código diferente.`);
      }
      throw new Error(`Error al registrar salida de obra: ${salidaError?.message}`);
    }

    const detallesToInsert = detalles
      .filter(d => Number(d.Cantidad) > 0)
      .map(d => ({
        ID_Salida: newSalida.ID_Salidas,
        ID_Material: d.ID_Material,
        Cantidad: Number(d.Cantidad)
      }));

    if (detallesToInsert.length > 0) {
      const { error: detalleError } = await supabase
        .from('Detalle_Salidas')
        .insert(detallesToInsert);

      if (detalleError) {
        console.error('Error creating Detalle_Salidas:', detalleError);

        throw new Error(`Error al registrar los materiales de la salida: ${detalleError.message}`);
      }
    }

    return newSalida;
  }
};
