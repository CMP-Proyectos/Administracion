from config.supabase_client import get_supabase
from models.proveedor import ProveedorCreate, ProveedorUpdate
from supabase import Client

def get_all_proveedores(client: Client, limit: int = 100, offset: int = 0):
    response = client.table('Proveedor').select('*').range(offset, offset + limit - 1).execute()
    return response.data

def get_proveedor_by_id(client: Client, id_proveedor: int):
    response = client.table('Proveedor').select('*').eq('ID_Proveedor', id_proveedor).execute()
    if not response.data:
        return None
    return response.data[0]

def create_proveedor(client: Client, proveedor: ProveedorCreate):
    data = proveedor.model_dump(exclude_unset=True, by_alias=True)
    response = client.table('Proveedor').insert(data).execute()
    return response.data[0] if response.data else None

def update_proveedor(client: Client, id_proveedor: int, proveedor: ProveedorUpdate):
    data = proveedor.model_dump(exclude_unset=True, by_alias=True)
    response = client.table('Proveedor').update(data).eq('ID_Proveedor', id_proveedor).execute()
    return response.data[0] if response.data else None

def delete_proveedor(client: Client, id_proveedor: int):
    response = client.table('Proveedor').delete().eq('ID_Proveedor', id_proveedor).execute()
    return response.data
