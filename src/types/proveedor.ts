export interface Proveedor {
  ID_Proveedor?: number;
  Nombre_Proveedor: string;
  RUC: string;
  Domicilio: string;
  Atencion: string;
  'E-mail': string;
  Cuenta: string;
  Banco: string;
  CCI?: string;
  // true = Empresa, false = Persona Natural
  Tipo?: boolean | null;
}
