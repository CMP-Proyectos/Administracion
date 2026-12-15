export interface Proyecto {
  ID_Proyecto: number;
  Nombre_Proyecto?: string;
  Codigo?: string;
  Ubicacion?: string;
  Cliente?: string;
  Estado?: 'Activo' | 'En Ejecución' | 'Por Iniciar' | 'Cerrado';
  Fecha_Inicio?: string;
}
