import { Material } from './material';
import { Proveedor } from './proveedor';

export interface DetalleOrdenCompra {
  ID_DetalleOC?: number;
  ID_OC?: number;
  ID_Material: number;
  Costo_Unitario: number;
  Cantidad: number;
  Unidad?: string;
  Costo_Parcial?: number;
  Cantidad_PorAtender?: number;
  Cantidad_Atendida?: number;
  Material?: Material;
}

export interface OrdenCompra {
  ID_OrdenCompra?: number;
  FechaRegistro?: string;
  FechaEmision: string;
  ID_Proveedor: number;
  Moneda: string;
  Forma_Pago: string;
  ID_Proyecto: number;
  ID_Usuario: string;
  Estado?: string;
  Costo_Total?: number;
  Detalle_OrdenCompra?: DetalleOrdenCompra[];
  Proveedor?: Proveedor;
}
