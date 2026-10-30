from pydantic import BaseModel, Field
from typing import Optional

class ProveedorBase(BaseModel):
    Nombre_Proveedor: Optional[str] = None
    RUC: Optional[str] = None
    Domicilio: Optional[str] = None
    Atencion: Optional[str] = None
    E_mail: Optional[str] = Field(default=None, alias="E-mail")
    Cuenta: Optional[str] = None
    Banco: Optional[str] = None
    CCI: Optional[str] = None

class ProveedorCreate(ProveedorBase):
    pass

class ProveedorUpdate(ProveedorBase):
    pass

class Proveedor(ProveedorBase):
    ID_Proveedor: int

    class Config:
        from_attributes = True
        populate_by_name = True
