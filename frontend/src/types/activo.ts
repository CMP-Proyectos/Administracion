import { Material } from './material';

export interface Activo {
  ID_Activos?: number;
  ID_Proyecto?: number | null;
  Modelo?: string | null;
  Numero_Serie?: string | null;
  'Numero de Serie'?: string | null;
  Serie?: string | null;
  Archivo?: string | null;
  Caracteristicas?: any;
  ID_Material?: number | null;
  Material?: Material | null;
  Proyectos?: {
    ID_Proyecto: number;
    Nombre_Proyecto: string;
  } | null;
}
