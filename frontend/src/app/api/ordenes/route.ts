import { NextResponse } from 'next/server';
import { getRequestSupabaseClient } from '@/lib/supabase';
import {
  prepararDatosOrden,
  buildDetalleOrdenPayload,
  generarYSubirExcel
} from '@/lib/ordenes/ordenCompraHelpers';
import { DetalleOrdenCompra } from '@/types/orden_compra';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    const supabase = getRequestSupabaseClient(request);
    const body = await request.json();

    const rawItems: DetalleOrdenCompra[] = Array.isArray(body.Detalle_OrdenCompra) && body.Detalle_OrdenCompra.length > 0
      ? body.Detalle_OrdenCompra
      : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'La orden de compra debe contener al menos un material.' }, { status: 400 });
    }

    const { proveedor, totales, itemsConMaterial } = await prepararDatosOrden(
      supabase,
      body.ID_Proveedor,
      rawItems
    );

    let userId = body.ID_Usuario;
    if (!userId && authHeader) {
      const token = authHeader.replace(/^Bearer\s+/i, '');
      if (token) {
        const { data: userData } = await supabase.auth.getUser(token);
        if (userData?.user?.id) {
          userId = userData.user.id;
        }
      }
    }

    if (!userId) {
      return NextResponse.json({ error: 'No se pudo identificar el usuario (ID_Usuario no proporcionado).' }, { status: 400 });
    }

    const ordenPayload = {
      FechaEmision: body.FechaEmision,
      ID_Proveedor: body.ID_Proveedor,
      Moneda: body.Moneda || 'Soles',
      Forma_Pago: body.Forma_Pago || '',
      ID_Proyecto: body.ID_Proyecto,
      ID_Usuario: userId,
      Estado: body.Estado || 'Por Aprobar',
      Costo_Total: totales.costoTotal
    };

    const { data: newOrden, error: insertError } = await supabase
      .from('Orden_Compra')
      .insert([ordenPayload])
      .select()
      .single();

    if (insertError) {
      throw new Error('Error insertando la Orden de Compra: ' + insertError.message);
    }

    const idOrden = newOrden.ID_OrdenCompra;
    const detallePayload = buildDetalleOrdenPayload(idOrden, totales.items);

    const { error: detalleError } = await supabase
      .from('Detalle_OrdenCompra')
      .insert(detallePayload);

    if (detalleError) {
      await supabase.from('Orden_Compra').delete().eq('ID_OrdenCompra', idOrden);
      throw new Error('Error insertando los detalles de la Orden: ' + detalleError.message);
    }

    const fileUrl = await generarYSubirExcel(
      supabase,
      idOrden,
      {
        FechaEmision: body.FechaEmision,
        Estado: body.Estado,
        Moneda: body.Moneda,
        Forma_Pago: body.Forma_Pago
      },
      proveedor,
      itemsConMaterial,
      totales
    );

    return NextResponse.json({
      success: true,
      orden: {
        ...newOrden,
        Detalle_OrdenCompra: itemsConMaterial
      },
      fileUrl
    });

  } catch (error: any) {
    console.error('Error en POST /api/ordenes:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
