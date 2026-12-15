export type CondicionPagoTipo = 'Anticipo' | 'Contra Entrega' | 'A tratar' | 'Contado';
export type MonedaTipo = 'Soles' | 'Dólares' | 'Dolares' | 'Euros';

export interface Factura {
  ID_Facturas?: number;
  ID_GuiaRemision: number;
  Codigo: string;
  Concepto: string;
  Moneda: string;
  Importe: number;
  Archivo?: string | null;
  Fecha: string;
  Fecha_Registro?: string;
  Estado_Pago?: boolean | null;
  Estado_Factura?: boolean | null;

  Estado?: boolean | null;

  Guia_Remision?: {
    ID_GuiaRemision: number;
    Codigo: string;
    ID_OrdenCompra: number;
    Orden_Compra?: {
      ID_OrdenCompra: number;
      ID_Proyecto?: number;
      Proveedor?: {
        Nombre_Proveedor: string;
      };
    };
  };
}

export interface FacturaViewRow {
  ID_Facturas: number;
  ID_GuiaRemision: number;
  Codigo_Factura: string;
  Codigo_OC: string;
  Codigo_Guia: string;
  Proveedor: string;
  Concepto: string;
  Moneda: string;
  Importe: number;
  Importe_Sin_IGV: number;
  Fecha: string;
  Estado_Pago: boolean;
  Estado_Factura: boolean;

  Estado?: boolean;
  Archivo?: string | null;
}

export interface Pago {
  ID_Pagos?: number;
  ID_Facturas: number;
  Fecha_Registro?: string;
  Condicion_Pago: string;
  Total_Pago: number;
  Moneda: string;
  Tipo_Cambio: number;

  Facturas?: Factura;
}

export interface PagoViewRow {
  ID_Pagos: number;
  ID_Facturas: number;
  Codigo_Factura: string;
  Codigo_OC: string;
  Proveedor: string;
  Condicion_Pago: string;
  Total_Pago: number;
  Moneda: string;
  Tipo_Cambio: number;
  Fecha_Registro?: string;
}
