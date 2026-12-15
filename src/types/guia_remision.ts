import { DetalleOrdenCompra, OrdenCompra } from './orden_compra';
import { Material } from './material';

export interface GuiaRemision {
  ID_GuiaRemision?: number;
  ID_OrdenCompra: number;
  Codigo: string;
  Contrasena?: string | null;
  ID_Usuario?: string | null;
  Fecha_Guia?: string | null;

  Orden_Compra?: OrdenCompra & {
    Proveedor?: {
      Nombre_Proveedor: string;
    };
  };
}

export interface ObservacionGuia {
  ID_Observacion?: number;
  ID_DetalleGuia: number;
  Observacion?: string | null;
  Cantidad?: number | null;
  Foto?: string | null;
}

export interface DetalleGuiaRemision {
  ID_DetalleGuia?: number;
  ID_GuiaRemision: number;
  ID_DetalleOC?: number | null;
  Cantidad_Base?: number | null;
  Estado?: boolean | null;

  Guia_Remision?: GuiaRemision;
  Detalle_OrdenCompra?: DetalleOrdenCompra & {
    Material?: Material;
  };
  Observaciones?: ObservacionGuia[];
}

export interface DetalleGuiaViewRow {
  ID_DetalleGuia: number;
  ID_GuiaRemision: number;
  Codigo_Guia: string;
  ID_Material?: number | null;
  Codigo_Material: string;
  Item_Material: string;
  Unidad: string;
  Cantidad_Colocada: number;
  Cantidad_Base: number;
  Cantidad_Observada: number;
  Cantidad_Neta: number;
  Estado: boolean;
  Contrasena?: string | null;
  Fecha_Guia?: string | null;
  ID_OrdenCompra?: number;
  Nombre_Proveedor?: string;
  Observaciones: ObservacionGuia[];
}
