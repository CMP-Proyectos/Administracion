from typing import Optional
from models.orden_compra import OrdenCompraCreate, OrdenCompraUpdate
from supabase import Client

def _calcular_totales_oc(detalles: list, id_oc: Optional[int] = None) -> float:
    subtotal = 0.0
    for item in detalles:
        cant = float(item.get('Cantidad') or 0)
        pu = float(item.get('Costo_Unitario') or 0)
        parcial = round(cant * pu, 2)
        item['Costo_Parcial'] = parcial
        if id_oc is not None:
            item['ID_OC'] = id_oc
        subtotal += parcial
    igv = round(subtotal * 0.18, 2)
    return round(subtotal + igv, 2)

def get_all_ordenes_compra(client: Client, limit: int = 100, offset: int = 0):
    response = client.table('Orden_Compra').select('*, Detalle_OrdenCompra(*, Material(*)), Proveedor(*), Proyectos(*)').range(offset, offset + limit - 1).execute()
    return response.data

def get_orden_compra_by_id(client: Client, id_orden_compra: int):
    response = client.table('Orden_Compra').select('*, Detalle_OrdenCompra(*, Material(*)), Proveedor(*), Proyectos(*)').eq('ID_OrdenCompra', id_orden_compra).execute()
    if not response.data:
        return None
    return response.data[0]

def create_orden_compra(client: Client, orden_compra: OrdenCompraCreate):
    data = orden_compra.model_dump(exclude_unset=True)
    detalles = data.pop('Detalle_OrdenCompra', [])

    if 'FechaEmision' in data and data['FechaEmision']:
        data['FechaEmision'] = data['FechaEmision'].isoformat()

    if detalles:
        data['Costo_Total'] = _calcular_totales_oc(detalles)

    response = client.table('Orden_Compra').insert(data).execute()
    if not response.data:
        return None
    new_orden = response.data[0]
    id_oc = new_orden['ID_OrdenCompra']

    if detalles:
        for item in detalles:
            item['ID_OC'] = id_oc
        client.table('Detalle_OrdenCompra').insert(detalles).execute()

    return get_orden_compra_by_id(client, id_oc)

def update_orden_compra(client: Client, id_orden_compra: int, orden_compra: OrdenCompraUpdate):
    data = orden_compra.model_dump(exclude_unset=True)
    detalles = data.pop('Detalle_OrdenCompra', None)

    if 'FechaEmision' in data and data['FechaEmision']:
        data['FechaEmision'] = data['FechaEmision'].isoformat()

    if detalles is not None:
        data['Costo_Total'] = _calcular_totales_oc(detalles, id_orden_compra)
        client.table('Detalle_OrdenCompra').delete().eq('ID_OC', id_orden_compra).execute()
        if detalles:
            client.table('Detalle_OrdenCompra').insert(detalles).execute()

    client.table('Orden_Compra').update(data).eq('ID_OrdenCompra', id_orden_compra).execute()
    return get_orden_compra_by_id(client, id_orden_compra)

def delete_orden_compra(client: Client, id_orden_compra: int):
    archivos = client.table('Orden_Compra_Archivos').select('Nombre_Archivo').eq('ID_OrdenCompra', id_orden_compra).execute()
    if archivos.data:
        file_names = [a['Nombre_Archivo'] for a in archivos.data if a.get('Nombre_Archivo')]
        if file_names:
            try:
                client.storage.from_('user-assets').remove(file_names)
            except Exception:
                pass
        client.table('Orden_Compra_Archivos').delete().eq('ID_OrdenCompra', id_orden_compra).execute()

    client.table('Detalle_OrdenCompra').delete().eq('ID_OC', id_orden_compra).execute()
    response = client.table('Orden_Compra').delete().eq('ID_OrdenCompra', id_orden_compra).execute()
    return response.data
