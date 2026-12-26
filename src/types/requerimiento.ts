import { Proveedor } from './proveedor';
import { MONEDAS, MonedaSistema } from '@/constants/monedas';

export type MonedaRequerimiento = MonedaSistema;

export type EstadoRequerimiento = 'Borrador' | 'Aprobado' | 'Eliminado';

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
  'Eliminado',
];

// Estados seleccionables al crear o editar un requerimiento
export const ESTADOS_REQUERIMIENTO_FORM: EstadoRequerimiento[] = [
  'Borrador',
  'Aprobado',
];

export const ESTADOS_COORDINADOR: EstadoCoordinador[] = [
  'Pendiente',
  'Coordinado',
  'Enviado',
  'Tiene OP',
  'Pagado',
];

// Estados permitidos para el Coordinador en Seguimiento de Ítems
export const ESTADOS_SEGUIMIENTO_ITEMS: EstadoCoordinador[] = [
  'Pendiente',
  'Coordinado',
  'Tiene OP',
];

export const ESTADOS_SEGUIMIENTO_COORDINADOR: EstadoCoordinador[] = [
  'Pendiente',
  'Coordinado',
  'Tiene OP',
];

// Estados que solo pueden actualizarse automáticamente desde Órdenes de Pago
export const ESTADOS_COORDINADOR_AUTOMATICOS: EstadoCoordinador[] = [
  'Tiene OP',
  'Pagado',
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
  OP_Estado?: 'Por Pagar' | 'Pagada' | 'Cancelada' | null;
  OP_Voucher_URL?: string | null;
  Cantidad_OP_Acumulada?: number;
  Precio_Unitario_OP?: number | null;
  Supera_Metrado?: boolean;
  Supera_Precio_Unitario?: boolean;
  // Alertas aún pendientes de validación por el administrador
  Alerta_Metrado_Pendiente?: boolean;
  Alerta_Precio_Pendiente?: boolean;
  Detalle_OP_Ids_Metrado_Pendiente?: number[];
  Detalle_OP_Ids_Precio_Pendiente?: number[];
  // Relaciones expandidas
  Especialidad?: CatalogoEspecialidad;
  Naturaleza?: CatalogoNaturaleza;
  Unidad?: CatalogoUnidad;
  Proveedor?: Proveedor;
}

export interface RequerimientoAccion {
  ID_Accion?: number;
  ID_Requerimiento: number;
  ID_Usuario: string;
  Accion: string;
  Fecha: string;
  // Nombre completo resuelto desde Detalle_Usuario
  Usuario_Nombre?: string;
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
  Requerimiento_Acciones?: RequerimientoAccion[];
  Ultima_Aprobacion?: { usuario: string; fecha: string } | null;
  Ultima_Eliminacion?: { usuario: string; fecha: string } | null;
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
