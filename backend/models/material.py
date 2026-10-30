from pydantic import BaseModel
from typing import Optional

class MaterialBase(BaseModel):
    Familia: Optional[str] = None
    Item: Optional[str] = None
    Tipo: Optional[str] = None
    Metrado_Contractual: Optional[str] = None
    CU_Contractual: Optional[str] = None
    CODIGO_MATERIAL: Optional[str] = None
    Unidad: Optional[str] = None

class MaterialCreate(MaterialBase):
    pass

class MaterialUpdate(MaterialBase):
    pass

class Material(MaterialBase):
    ID_Material: int

    class Config:
        from_attributes = True
