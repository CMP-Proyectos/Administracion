from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List
from models.proveedor import Proveedor, ProveedorCreate, ProveedorUpdate
import services.proveedor_service as service
from config.supabase_client import get_supabase
from supabase import Client

router = APIRouter(prefix="/proveedores", tags=["Proveedores"])

@router.get("/", response_model=List[Proveedor])
def get_proveedores(limit: int = Query(100, ge=1), offset: int = Query(0, ge=0), client: Client = Depends(get_supabase)):
    return service.get_all_proveedores(client, limit, offset)

@router.get("/{id_proveedor}", response_model=Proveedor)
def get_proveedor(id_proveedor: int, client: Client = Depends(get_supabase)):
    proveedor = service.get_proveedor_by_id(client, id_proveedor)
    if not proveedor:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return proveedor

@router.post("/", response_model=Proveedor, status_code=201)
def create_proveedor(proveedor: ProveedorCreate, client: Client = Depends(get_supabase)):
    try:
        return service.create_proveedor(client, proveedor)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error insertando: {str(e)}")

@router.put("/{id_proveedor}", response_model=Proveedor)
def update_proveedor(id_proveedor: int, proveedor: ProveedorUpdate, client: Client = Depends(get_supabase)):
    updated = service.update_proveedor(client, id_proveedor, proveedor)
    if not updated:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return updated

@router.delete("/{id_proveedor}", status_code=204)
def delete_proveedor(id_proveedor: int, client: Client = Depends(get_supabase)):
    service.delete_proveedor(client, id_proveedor)
    return None
