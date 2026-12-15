export interface Almacen {
  ID_Almacen: number;
  ID_Proyecto: number;
  Nombre_Almacen: string;
}

export interface DetalleGuiaInterna {
  ID_DetalleGI?: number;
  ID_DetalleGR: number;
  Cantidad: number;
  ID_GuiaInterna?: number;
  Detalle_GuiaRemision?: {
    ID_DetalleGuia: number;
    ID_DetalleOC?: number | null;
    Cantidad_Base?: number | null;
    Detalle_OrdenCompra?: {
      Material?: {
        ID_Material?: number | null;
        CODIGO_MATERIAL?: string | null;
        Item?: string | null;
        Unidad?: string | null;
        Tipo?: string | null;
      } | null;
    } | null;
  } | null;
}

export interface GuiaInterna {
  ID_GuiaInterna?: number;
  Codigo: string;
  Fecha_Creacion?: string;
  ID_GuiaRemision: number;
  ID_Almacen: number;
  Contrasena?: string | null;
  Responsable?: string | null;
  Fecha_Envio?: string | null;
  Fecha_Estimada_Llegada?: string | null;
  ID_Usuario?: string | null;
  Estado?: boolean | null;
  Foto?: string | null;
  Guia_Remision?: {
    ID_GuiaRemision: number;
    Codigo?: string | null;
    ID_OrdenCompra?: number | null;
    Fecha_Guia?: string | null;
    Orden_Compra?: {
      ID_OrdenCompra: number;
      Proveedor?: {
        Nombre_Proveedor: string;
      } | null;
    } | null;
  } | null;
  Almacen?: {
    ID_Almacen: number;
    Nombre_Almacen: string;
  } | null;
  Detalle_GuiaInterna?: DetalleGuiaInterna[];
}

export interface MaterialGuiaRemisionDisponible {
  ID_DetalleGuia: number;
  ID_Material?: number | null;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Cantidad_Base: number;
  Cantidad_Observada: number;
  Cantidad_Neta: number;
  Cantidad_Ya_Enviada: number;
  Saldo_Disponible: number;
  Cantidad_Enviar: number;
}
