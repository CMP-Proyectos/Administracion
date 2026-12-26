import { MonedaSistema } from '@/constants/monedas';
import { DetalleRequerimiento } from './requerimiento';

export type PrioridadOrdenPago = 'Urgente' | 'Prioritaria' | 'Programable';

export type EstadoOrdenPago = 'Por Pagar' | 'Pagada' | 'Cancelada';

export const PRIORIDADES_ORDEN_PAGO: PrioridadOrdenPago[] = [
  'Urgente',
  'Prioritaria',
  'Programable',
];

export const ESTADOS_ORDEN_PAGO: EstadoOrdenPago[] = [
  'Por Pagar',
  'Pagada',
  'Cancelada',
];

export interface OrdenPagoArchivo {
  ID_OrdenPago_Archivos?: number;
  ID_OrdenPago: number;
  Nombre_Archivo?: string | null;
  URL_Archivo?: string | null;
}

export interface DetalleOrdenPago {
  ID_DetalleOP?: number;
  ID_OrdenPago?: number;
  ID_DetalleRequerimiento: number;
  Numero_Item: number;
  Cantidad: number;
  Precio_Unitario: number;
  Total: number;
  Supera_Metrado?: boolean;
  Supera_Precio_Unitario?: boolean;
  Alerta_Metrado_Validada?: boolean;
  Alerta_Precio_Validada?: boolean;
  ID_Usuario_Validacion_Alerta?: string | null;
  Fecha_Validacion_Alerta?: string | null;
  // Relaciones expandidas
  Detalle_Requerimiento?: DetalleRequerimiento & {
    Requerimiento?: {
      ID_Requerimiento: number;
      Numero_Requerimiento: number;
      ID_Usuario: string;
      Moneda: MonedaSistema;
    };
  };
}

export interface OrdenPago {
  ID_OrdenPago?: number;
  ID_Proyecto: number;
  ID_Coordinador: string;
  Fecha_Solicitud: string;
  Moneda: MonedaSistema;
  Prioridad: PrioridadOrdenPago;
  Estado: EstadoOrdenPago;
  Importe: number;
  Especialidad: string;
  Naturaleza: string;
  Req_Obra: string;
  Solicitante: string;
  Frente?: string | null;
  Localidad?: string | null;
  Observacion?: string | null;
  Voucher_URL?: string | null;
  // Relaciones y campos enriquecidos
  Coordinador?: string;
  Detalle_OrdenPago?: DetalleOrdenPago[];
  Orden_Pago_Archivos?: OrdenPagoArchivo[];
}

export interface OrdenPagoItemInput {
  ID_DetalleRequerimiento: number;
  Cantidad: number;
  Precio_Unitario?: number;
}

export interface OrdenPagoFormInput {
  ID_Proyecto: number;
  Moneda: MonedaSistema;
  Prioridad: PrioridadOrdenPago;
  Estado: EstadoOrdenPago;
  Observacion?: string | null;
  Voucher_URL?: string | null;
  items: OrdenPagoItemInput[];
}
