from models.mantenimiento import MantenimientoCreate
from supabase import Client

def get_mantenimientos_by_material(client: Client, id_material: int):
    response = client.table('Mantenimientos').select('*').eq('ID_Activo', id_material).execute()
    return response.data

def create_mantenimiento(client: Client, mantenimiento: MantenimientoCreate):
    data = mantenimiento.model_dump(exclude_unset=True)
    response = client.table('Mantenimientos').insert(data).execute()
    return response.data[0] if response.data else None
