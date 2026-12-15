export interface DetalleCompraObra {
  ID_DetalleCompraObra?: number;
  ID_CompraObra: number;
  ID_Material?: number | null;
  ID_Proveedor?: number | null;
  Cantidad: number;
  Costo_Unitario: number;
  Material?: {
    ID_Material: number;
    CODIGO_MATERIAL?: string | null;
    Item?: string | null;
    Unidad?: string | null;
  } | null;
}

export interface CompraObra {
  ID_Compra?: number;
  Proveedor?: number | null;
  Comprobante?: string | null;
  ID_Proyecto?: number | null;
  ID_Almacen?: number | null;
  Almacen?: {
    ID_Almacen: number;
    Nombre_Almacen: string;
  } | null;
  Proveedor_Info?: {
    ID_Proveedor: number;
    Nombre_Proveedor: string;
    RUC?: string | null;
  } | null;
  Detalle_CompraObra?: DetalleCompraObra[];
  Total_Compra?: number;
}

export interface CompraObraItemForm {
  id: string;
  idMaterial: number | '';
  cantidad: number | '';
  costoUnitario: number | '';
}
