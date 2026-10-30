from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List
from models.orden_compra import OrdenCompra, OrdenCompraCreate, OrdenCompraUpdate
import services.orden_compra_service as service
from config.supabase_client import get_supabase
from supabase import Client

router = APIRouter(prefix="/ordenes-compra", tags=["Ordenes de Compra"])

@router.get("/", response_model=List[OrdenCompra])
def get_ordenes_compra(limit: int = Query(100, ge=1), offset: int = Query(0, ge=0), client: Client = Depends(get_supabase)):
    return service.get_all_ordenes_compra(client, limit, offset)

@router.get("/{id_orden_compra}", response_model=OrdenCompra)
def get_orden_compra(id_orden_compra: int, client: Client = Depends(get_supabase)):
    orden = service.get_orden_compra_by_id(client, id_orden_compra)
    if not orden:
        raise HTTPException(status_code=404, detail="Orden de Compra no encontrada")
    return orden

@router.post("/", response_model=OrdenCompra, status_code=201)
def create_orden_compra(orden_compra: OrdenCompraCreate, client: Client = Depends(get_supabase)):
    try:
        return service.create_orden_compra(client, orden_compra)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error insertando: {str(e)}")

@router.put("/{id_orden_compra}", response_model=OrdenCompra)
def update_orden_compra(id_orden_compra: int, orden_compra: OrdenCompraUpdate, client: Client = Depends(get_supabase)):
    updated = service.update_orden_compra(client, id_orden_compra, orden_compra)
    if not updated:
        raise HTTPException(status_code=404, detail="Orden de Compra no encontrada")
    return updated

@router.delete("/{id_orden_compra}", status_code=204)
def delete_orden_compra(id_orden_compra: int, client: Client = Depends(get_supabase)):
    service.delete_orden_compra(client, id_orden_compra)
    return None
