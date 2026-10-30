from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List
from models.material import Material, MaterialCreate, MaterialUpdate
import services.material_service as service
from config.supabase_client import get_supabase
from supabase import Client

router = APIRouter(prefix="/materiales", tags=["Materiales"])

@router.get("/", response_model=List[Material])
def get_materiales(limit: int = Query(100, ge=1), offset: int = Query(0, ge=0), client: Client = Depends(get_supabase)):
    return service.get_all_materials(client, limit, offset)

@router.get("/{id_material}", response_model=Material)
def get_material(id_material: int, client: Client = Depends(get_supabase)):
    material = service.get_material_by_id(client, id_material)
    if not material:
        raise HTTPException(status_code=404, detail="Material no encontrado")
    return material

@router.post("/", response_model=Material, status_code=201)
def create_material(material: MaterialCreate, client: Client = Depends(get_supabase)):
    try:
        return service.create_material(client, material)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error insertando: {str(e)}")

@router.put("/{id_material}", response_model=Material)
def update_material(id_material: int, material: MaterialUpdate, client: Client = Depends(get_supabase)):
    updated = service.update_material(client, id_material, material)
    if not updated:
        raise HTTPException(status_code=404, detail="Material no encontrado")
    return updated

@router.delete("/{id_material}", status_code=204)
def delete_material(id_material: int, client: Client = Depends(get_supabase)):
    service.delete_material(client, id_material)
    return None
