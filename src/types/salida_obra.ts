export interface DetalleSalida {
  ID_DetallesSalida: number;
  ID_Salida: number;
  ID_Material: number;
  Cantidad: number;
  Material?: {
    ID_Material: number;
    CODIGO_MATERIAL: string;
    Item: string;
    Unidad: string;
  };
}

export interface SalidaObra {
  ID_Salidas: number;
  ID_Almacen: number;
  Codigo: string;
  Responsable: string;
  Foto: string | null;
  Fecha_Salida: string;
  Fecha_Llegada: string;
  Almacen?: {
    ID_Almacen: number;
    Nombre_Almacen: string;
    ID_Proyecto?: number;
  };
  Detalle_Salidas?: DetalleSalida[];
}

export interface StockAlmacenMaterial {
  ID_Almacen: number;
  ID_Material: number;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Ingresos_Lima?: number;
  Ingresos_Compras?: number;
  Total_Ingresos?: number;
  Total_Salidas?: number;
  Stock_Disponible: number;
}

export interface SalidaObraItemForm {
  id: string;
  idMaterial: number | '';
  cantidad: number | '';
  stockDisponible?: number;
}
