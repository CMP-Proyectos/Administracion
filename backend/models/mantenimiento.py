from pydantic import BaseModel
from typing import Optional

class MantenimientoBase(BaseModel):
    ID_Activo: Optional[int] = None
    ID_Material: Optional[int] = None
    Fecha_Mantenimiento: Optional[str] = None
    Fecha_Programada: Optional[str] = None
    Estado: Optional[str] = None
    Descripción_Mantenimiento: Optional[str] = None
    Tipo_Mantenimiento: Optional[str] = None

class MantenimientoCreate(MantenimientoBase):
    pass

class MantenimientoUpdate(MantenimientoBase):
    pass

class Mantenimiento(MantenimientoBase):
    ID_Mantenimiento: int

    class Config:
        from_attributes = True
        populate_by_name = True
