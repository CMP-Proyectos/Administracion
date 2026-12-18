import { Proveedor } from './proveedor';

export type MonedaRequerimiento = 'Soles' | 'Dólares';

export type EstadoRequerimiento = 'Borrador' | 'Aprobado' | 'Rechazado';

export type EstadoCoordinador = 'Enviado' | 'Tiene OP' | 'Pagado';

export const MONEDAS_REQUERIMIENTO: MonedaRequerimiento[] = ['Soles', 'Dólares'];

export const ESTADOS_REQUERIMIENTO: EstadoRequerimiento[] = [
  'Borrador',
  'Aprobado',
  'Rechazado',
];

export const ESTADOS_COORDINADOR: EstadoCoordinador[] = [
  'Enviado',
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
  Estado_Coordinador: EstadoCoordinador;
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
