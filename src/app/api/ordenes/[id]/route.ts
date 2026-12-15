import { NextResponse } from 'next/server';
import { getRequestSupabaseClient } from '@/lib/supabase';
import {
  prepararDatosOrden,
  buildDetalleOrdenPayload,
  generarYSubirExcel,
  eliminarArchivosOrden
} from '@/lib/ordenes/ordenCompraHelpers';
import { DetalleOrdenCompra } from '@/types/orden_compra';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const idOrden = Number(params.id);
    if (!idOrden) {
      return NextResponse.json({ error: 'ID de orden inválido' }, { status: 400 });
    }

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

    const updatePayload = {
      FechaEmision: body.FechaEmision,
      ID_Proveedor: body.ID_Proveedor,
      Moneda: body.Moneda || 'Soles',
      Forma_Pago: body.Forma_Pago || '',
      ID_Proyecto: body.ID_Proyecto,
      Estado: body.Estado || 'Por Aprobar',
      Costo_Total: totales.costoTotal
    };

    const { data: updatedOrden, error: updateError } = await supabase
      .from('Orden_Compra')
      .update(updatePayload)
      .eq('ID_OrdenCompra', idOrden)
      .select()
      .single();

    if (updateError) {
      throw new Error('Error actualizando la Orden de Compra: ' + updateError.message);
    }

    const { error: deleteDetailError } = await supabase
      .from('Detalle_OrdenCompra')
      .delete()
      .eq('ID_OC', idOrden);

    if (deleteDetailError) {
      throw new Error('Error limpiando detalles anteriores: ' + deleteDetailError.message);
    }

    const detallePayload = buildDetalleOrdenPayload(idOrden, totales.items);

    const { error: insertDetailError } = await supabase
      .from('Detalle_OrdenCompra')
      .insert(detallePayload);

    if (insertDetailError) {
      throw new Error('Error insertando los nuevos detalles: ' + insertDetailError.message);
    }

    await eliminarArchivosOrden(supabase, idOrden);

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
        ...updatedOrden,
        Detalle_OrdenCompra: itemsConMaterial
      },
      fileUrl
    });

  } catch (error: any) {
    console.error('Error en PUT /api/ordenes/[id]:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const idOrden = Number(params.id);
    if (!idOrden) {
      return NextResponse.json({ error: 'ID de orden inválido' }, { status: 400 });
    }

    const supabase = getRequestSupabaseClient(request);

    await eliminarArchivosOrden(supabase, idOrden);

    const { error: deleteOrderError } = await supabase
      .from('Orden_Compra')
      .delete()
      .eq('ID_OrdenCompra', idOrden);

    if (deleteOrderError) {
      throw new Error('Error eliminando la Orden de Compra: ' + deleteOrderError.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error en DELETE /api/ordenes/[id]:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
