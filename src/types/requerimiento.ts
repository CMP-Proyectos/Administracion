import { Proveedor } from './proveedor';
import { MONEDAS, MonedaSistema } from '@/constants/monedas';

export type MonedaRequerimiento = MonedaSistema;

export type EstadoRequerimiento = 'Borrador' | 'Aprobado' | 'Rechazado';

export type EstadoCoordinador =
  | 'Pendiente'
  | 'Coordinado'
  | 'Enviado'
  | 'Tiene OP'
  | 'Pagado';

export const MONEDAS_REQUERIMIENTO: readonly MonedaRequerimiento[] = MONEDAS;

export const ESTADOS_REQUERIMIENTO: EstadoRequerimiento[] = [
  'Borrador',
  'Aprobado',
  'Rechazado',
];

export const ESTADOS_COORDINADOR: EstadoCoordinador[] = [
  'Pendiente',
  'Coordinado',
  'Enviado',
  'Tiene OP',
  'Pagado',
];

// Estados permitidos exclusivamente en la pestaña Seguimiento de Ítems
export const ESTADOS_SEGUIMIENTO_ITEMS: EstadoCoordinador[] = [
  'Pendiente',
  'Tiene OP',
];

export interface CatalogoEspecialidad {
  ID_Especialidad: number;
  Nombre: string;
}

export interface CatalogoNaturaleza {
  ID_Naturaleza: number;
  Nombre: string;
}

export interface CatalogoUnidad {
  ID_Unidad: number;
  Nombre: string;
}

export interface CatalogosRequerimiento {
  especialidades: CatalogoEspecialidad[];
  naturalezas: CatalogoNaturaleza[];
  unidades: CatalogoUnidad[];
}

export interface DetalleRequerimiento {
  ID_DetalleRequerimiento?: number;
  ID_Requerimiento?: number;
  Numero_Item: number;
  Frente?: string | null;
  Localidad?: string | null;
  ID_Especialidad: number;
  ID_Naturaleza: number;
  ID_Unidad: number;
  ID_Proveedor: number;
  Descripcion: string;
  Cantidad: number;
  Precio_Unitario: number;
  Estado_Coordinador: EstadoCoordinador;
  Comentario_Coordinador?: string | null;
  // Trazabilidad acumulada desde Órdenes de Pago activas (no canceladas)
  OP_Ids?: number[];
  Cantidad_OP_Acumulada?: number;
  Supera_Metrado?: boolean;
  // Relaciones expandidas
  Especialidad?: CatalogoEspecialidad;
  Naturaleza?: CatalogoNaturaleza;
  Unidad?: CatalogoUnidad;
  Proveedor?: Proveedor;
}

export interface Requerimiento {
  ID_Requerimiento?: number;
  ID_Proyecto: number;
  Numero_Requerimiento: number;
  ID_Usuario: string;
  Fecha_Creacion: string;
  Moneda: MonedaRequerimiento;
  Estado_Requerimiento: EstadoRequerimiento;
  Observacion?: string | null;
  // Datos calculados / enriquecidos
  Solicitante?: string;
  Detalle_Requerimiento?: DetalleRequerimiento[];
}

export interface DetalleRequerimientoInput {
  ID_Especialidad: number;
  ID_Naturaleza: number;
  ID_Unidad: number;
  ID_Proveedor: number;
  Descripcion: string;
  Cantidad: number;
  Precio_Unitario: number;
  Frente?: string | null;
  Localidad?: string | null;
}

export interface RequerimientoFormInput {
  ID_Proyecto: number;
  ID_Usuario: string;
  Moneda: MonedaRequerimiento;
  Estado_Requerimiento: EstadoRequerimiento;
  Observacion?: string | null;
  items: DetalleRequerimientoInput[];
}
