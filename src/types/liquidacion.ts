export interface MaterialAvance {
  ID_DetalleOC: number;
  ID_Material?: number | null;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Costo_Unitario: number;
  Cantidad_Contratada: number;
  Cantidad_Despachada: number;
  Cantidad_Por_Atender: number;
  Total_Contratado: number;
  Total_Despachado: number;
  Estado_Material: 'Por Entregar' | 'Despachado' | 'Mayor Metrado' | string;
}

export interface LiquidacionOrden {
  ID_OrdenCompra: number;
  ID_Proyecto: number;
  FechaEmision?: string | null;
  Nombre_Proveedor?: string | null;
  RUC?: string | null;
  Moneda: string;
  Total_Colocado: number;
  Total_Despachado: number;
  Total_Por_Atender: number;
  Total_Facturado: number;
  Moneda_Facturacion: string;
  Conceptos: string;
  Importe_Pagado: number;
  Estado_Entrega: 'Por Entregar' | 'Despachado' | 'Mayor Metrado' | string;
  Total_Por_Pagar_OC: number;
  Estado_Pagos: 'Pago Completo' | 'Por Pagar' | string;
  Detalle_Materiales?: MaterialAvance[];
}
