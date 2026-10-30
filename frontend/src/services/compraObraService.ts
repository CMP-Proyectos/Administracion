import { supabase } from '@/lib/supabase';
import { CompraObra, DetalleCompraObra } from '@/types/compra_obra';
import { getFileExtension, uploadToUserAssets } from '@/lib/storageHelper';

export const compraObraService = {

  getByProject: async (projectId: number): Promise<CompraObra[]> => {
    try {

      const { data: compras, error } = await supabase
        .from('Compra_Obra')
        .select(`
          ID_Compra,
          Proveedor,
          Comprobante,
          ID_Proyecto,
          ID_Almacen,
          Almacen (
            ID_Almacen,
            Nombre_Almacen
          ),
          Detalle_CompraObra (
            ID_DetalleCompraObra,
            ID_CompraObra,
            ID_Material,
            ID_Proveedor,
            Cantidad,
            Costo_Unitario,
            Material (
              ID_Material,
              CODIGO_MATERIAL,
              Item,
              Unidad
            )
          )
        `)
        .eq('ID_Proyecto', projectId)
        .order('ID_Compra', { ascending: false });

      if (error || !compras) {
        console.error('Error fetching Compra_Obra:', error);
        return [];
      }

      const proveedorIds = Array.from(
        new Set(compras.map(c => c.Proveedor).filter((p): p is number => p != null))
      );

      let proveedoresMap = new Map<number, any>();
      if (proveedorIds.length > 0) {
        const { data: provs } = await supabase
          .from('Proveedor')
          .select('ID_Proveedor, Nombre_Proveedor, RUC')
          .in('ID_Proveedor', proveedorIds);

        if (provs) {
          for (const p of provs) {
            proveedoresMap.set(p.ID_Proveedor, p);
          }
        }
      }

      return compras.map(c => {
        const provInfo = c.Proveedor ? proveedoresMap.get(c.Proveedor) : null;
        const detalles: DetalleCompraObra[] = (c.Detalle_CompraObra || []).map((d: any) => ({
          ID_DetalleCompraObra: d.ID_DetalleCompraObra,
          ID_CompraObra: d.ID_CompraObra,
          ID_Material: d.ID_Material,
          ID_Proveedor: d.ID_Proveedor,
          Cantidad: Number(d.Cantidad) || 0,
          Costo_Unitario: Number(d.Costo_Unitario) || 0,
          Material: d.Material
        }));

        const totalCompra = detalles.reduce(
          (acc, curr) => acc + curr.Cantidad * curr.Costo_Unitario,
          0
        );

        return {
          ID_Compra: c.ID_Compra,
          Proveedor: c.Proveedor,
          Comprobante: c.Comprobante,
          ID_Proyecto: c.ID_Proyecto,
          ID_Almacen: c.ID_Almacen,
          Almacen: Array.isArray(c.Almacen) ? c.Almacen[0] : c.Almacen,
          Proveedor_Info: provInfo,
          Detalle_CompraObra: detalles,
          Total_Compra: totalCompra
        };
      });
    } catch (err) {
      console.error('Error in compraObraService.getByProject:', err);
      return [];
    }
  },

  uploadComprobante: async (file: File, idProveedor: number): Promise<string> => {
    const ext = getFileExtension(file.name, 'pdf');
    const filePath = `Compra_Obra/compra_${idProveedor}_${Date.now()}.${ext}`;
    return uploadToUserAssets(filePath, file, { contentType: file.type, upsert: false });
  },

  create: async (
    compra: { Proveedor: number; ID_Proyecto: number; ID_Almacen?: number | null; Comprobante?: string | null },
    detalles: { ID_Material: number; Cantidad: number; Costo_Unitario: number }[]
  ) => {

    const { data: newCompra, error: compraError } = await supabase
      .from('Compra_Obra')
      .insert([
        {
          Proveedor: compra.Proveedor,
          ID_Proyecto: compra.ID_Proyecto,
          ID_Almacen: compra.ID_Almacen || null,
          Comprobante: compra.Comprobante || null
        }
      ])
      .select('*')
      .single();

    if (compraError || !newCompra) {
      console.error('Error creating Compra_Obra:', compraError);
      throw new Error(`Error al registrar compra en obra: ${compraError?.message}`);
    }

    const detallesToInsert = detalles
      .filter(d => Number(d.Cantidad) > 0)
      .map(d => ({
        ID_CompraObra: newCompra.ID_Compra,
        ID_Material: d.ID_Material,
        ID_Proveedor: compra.Proveedor,
        Cantidad: Number(d.Cantidad),
        Costo_Unitario: Number(d.Costo_Unitario) || 0
      }));

    if (detallesToInsert.length > 0) {
      const { error: detalleError } = await supabase
        .from('Detalle_CompraObra')
        .insert(detallesToInsert);

      if (detalleError) {
        console.error('Error creating Detalle_CompraObra:', detalleError);
        throw new Error(`Error al registrar el detalle de la compra: ${detalleError.message}`);
      }
    }

    return newCompra;
  }
};
