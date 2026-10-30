from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import date, datetime

class DetalleOrdenCompraBase(BaseModel):
    ID_Material: Optional[int] = None
    Costo_Unitario: Optional[float] = None
    Cantidad: Optional[float] = None
    Unidad: Optional[str] = None
    Costo_Parcial: Optional[float] = None

class DetalleOrdenCompraCreate(DetalleOrdenCompraBase):
    pass

class DetalleOrdenCompra(DetalleOrdenCompraBase):
    ID_DetalleOC: Optional[int] = None
    ID_OC: Optional[int] = None
    Material: Optional[Any] = None

    class Config:
        from_attributes = True

class OrdenCompraBase(BaseModel):
    FechaEmision: Optional[date] = None
    ID_Proveedor: Optional[int] = None
    Moneda: Optional[str] = 'Soles'
    Forma_Pago: Optional[str] = None
    Cantidad_Recibidad: Optional[int] = None
    Cantidad_Atender: Optional[int] = None
    ID_Proyecto: Optional[int] = None
    ID_Usuario: Optional[str] = None # uuid
    Estado: Optional[str] = 'Por Aprobar'
    Costo_Total: Optional[float] = None

class OrdenCompraCreate(OrdenCompraBase):
    Detalle_OrdenCompra: Optional[List[DetalleOrdenCompraCreate]] = []

class OrdenCompraUpdate(OrdenCompraBase):
    Detalle_OrdenCompra: Optional[List[DetalleOrdenCompraCreate]] = None

class OrdenCompra(OrdenCompraBase):
    ID_OrdenCompra: int
    FechaRegistro: Optional[datetime] = None
    Detalle_OrdenCompra: Optional[List[DetalleOrdenCompra]] = []
    Proveedor: Optional[Any] = None
    Proyectos: Optional[Any] = None

    class Config:
        from_attributes = True
