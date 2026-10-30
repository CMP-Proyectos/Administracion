import { Material } from './material';

export interface MaterialProyecto {
  ID_MaterialProyecto?: number;
  ID_Proyecto: number;
  ID_Material: number;
  CU_Contractual: number;
  Metrado_Contractual: number;
  Caracteristicas?: Record<string, string> | null;

  Material?: Material;
}
