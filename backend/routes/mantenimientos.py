from fastapi import APIRouter, HTTPException, Depends
from typing import List
from models.mantenimiento import Mantenimiento, MantenimientoCreate
import services.mantenimiento_service as service
from config.supabase_client import get_supabase
from supabase import Client

router = APIRouter(prefix="/mantenimientos", tags=["Mantenimientos"])

@router.get("/material/{id_material}", response_model=List[Mantenimiento])
def get_mantenimientos(id_material: int, client: Client = Depends(get_supabase)):
    return service.get_mantenimientos_by_material(client, id_material)

@router.post("/", response_model=Mantenimiento, status_code=201)
def create_mantenimiento(mantenimiento: MantenimientoCreate, client: Client = Depends(get_supabase)):
    try:
        return service.create_mantenimiento(client, mantenimiento)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error insertando: {str(e)}")
