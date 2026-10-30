import { Material } from './material';
import { Proveedor } from './proveedor';
import { MaterialProyecto } from './material_proyecto';

export type MonedaTipo = 'Soles' | 'Dólares' | 'Dolares' | 'Euros';

export interface DetalleCotizacion {
  ID_DetalleCotizacion?: number;
  ID_Cotizacion?: number;
  ID_Material: number;
  Precio_Unitario: number;
  Unidad: string;
  Moneda: string;
  Caracteristicas?: Record<string, any> | null;

  Material?: Material;
}

export interface DetalleCotizacionConCalculo extends DetalleCotizacion {
  CU_Contractual?: number;
  Metrado_Contractual?: number;
  Utilidad_Porcentaje?: number;
  Utilidad_General?: number;
}

export interface Cotizacion {
  ID_Cotizacion?: number;
  ID_Proyectos: number;
  ID_Proveedor: number;
  Fecha_Cotizacion?: string | null;
  Condicion_Mercado?: string | null;
  Foto?: string | null;
  Archivo?: string | null;
  ID_Usuario?: string | null;

  Proveedor?: Proveedor;
  Detalle_Cotizacion?: DetalleCotizacion[];
}

export interface CotizacionViewRow {
  ID_Cotizacion: number;
  ID_Proyectos: number;
  ID_Proveedor: number;
  Nombre_Proveedor: string;
  Fecha_Cotizacion?: string | null;
  Condicion_Mercado?: string | null;
  Foto?: string | null;
  Archivo?: string | null;
  ID_Usuario?: string | null;
  Detalle_Cotizacion: DetalleCotizacionConCalculo[];
  totalMateriales: number;
}
