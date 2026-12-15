export interface ReporteMaterialContractual {
  ID_Proyecto: number;
  ID_MaterialProyecto?: number;
  ID_Material: number;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Metrado_Contractual: number;
  Colocado_OC: number;
  En_Almacen: number;
  Por_Entregar: number;
  En_Transito: number;
  Stock_Fisico_Lima: number;
}

export interface ReporteOtroMaterial {
  ID_Proyecto: number;
  ID_Material: number;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Colocado_OC: number;
  En_Almacen: number;
  Por_Entregar: number;
  En_Transito: number;
  Stock_Fisico_Lima: number;
}

export interface ReporteActivoLima {
  ID_Activos: number;
  Numero_Serie: string;
  Modelo: string;
  Serie: string;
  Archivo?: string | null;
  Caracteristicas?: any;
}

export interface ReporteEnvioAlmacen {
  ID_Proyecto: number;
  ID_Almacen: number;
  Nombre_Almacen: string;
  ID_Material?: number | null;
  CODIGO_MATERIAL: string;
  Item: string;
  Unidad: string;
  Cantidad_Total_Enviada: number;
  Cantidad_En_Almacen: number;
  Cantidad_En_Transito: number;
  Ultimo_Envio?: string | null;
  Total_Guias: number;
}
