from config.supabase_client import get_supabase
from models.material import MaterialCreate, MaterialUpdate
from supabase import Client

def get_all_materials(client: Client, limit: int = 100, offset: int = 0):
    response = client.table('Material').select('*').range(offset, offset + limit - 1).execute()
    return response.data

def get_material_by_id(client: Client, id_material: int):
    response = client.table('Material').select('*').eq('ID_Material', id_material).execute()
    if not response.data:
        return None
    return response.data[0]

def create_material(client: Client, material: MaterialCreate):
    data = material.model_dump(exclude_unset=True)
    # Si no se proporciona CODIGO_MATERIAL, no lo enviamos para que el trigger de BD lo genere
    if not data.get('CODIGO_MATERIAL'):
        data.pop('CODIGO_MATERIAL', None)
    response = client.table('Material').insert(data).execute()
    return response.data[0] if response.data else None

def update_material(client: Client, id_material: int, material: MaterialUpdate):
    data = material.model_dump(exclude_unset=True)
    response = client.table('Material').update(data).eq('ID_Material', id_material).execute()
    return response.data[0] if response.data else None

def delete_material(client: Client, id_material: int):
    response = client.table('Material').delete().eq('ID_Material', id_material).execute()
    return response.data
