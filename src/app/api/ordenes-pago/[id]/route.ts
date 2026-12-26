import { NextResponse } from 'next/server';
import { getRequestSupabaseClient } from '@/lib/supabase';
import { removeFromUserAssetsByUrl } from '@/lib/storageHelper';
import {
  ExistingOpDetalleValidation,
  prepararDatosOrdenPago,
  buildDetalleOrdenPagoPayload,
  generarYSubirExcelOrdenPago,
  eliminarArchivosOrdenPago,
  sincronizarEstadosItemsRequerimiento,
} from '@/lib/ordenes-pago/ordenPagoHelpers';
import { EstadoOrdenPago, OrdenPagoItemInput, PrioridadOrdenPago } from '@/types/orden_pago';
import { normalizeMoneda } from '@/constants/monedas';

function extractBearerToken(request: Request): string {
  const authHeader = request.headers.get('Authorization') || '';
  return authHeader.replace(/^Bearer\s+/i, '').trim();
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const idOrdenPago = Number(params.id);
    if (!idOrdenPago) {
      return NextResponse.json({ error: 'ID de Orden de Pago inválido.' }, { status: 400 });
    }

    if (!extractBearerToken(request)) {
      return NextResponse.json({ error: 'Token de autorización no proporcionado.' }, { status: 401 });
    }

    const supabase = getRequestSupabaseClient(request);
    const { data: existingOp, error: fetchErr } = await supabase
      .from('Orden_Pago')
      .select(
        '*, Detalle_OrdenPago(ID_DetalleRequerimiento, Cantidad, Precio_Unitario, Alerta_Metrado_Validada, Alerta_Precio_Validada, ID_Usuario_Validacion_Alerta, Fecha_Validacion_Alerta)'
      )
      .eq('ID_OrdenPago', idOrdenPago)
      .single();

    if (fetchErr || !existingOp) {
      return NextResponse.json({ error: 'Orden de Pago no encontrada.' }, { status: 404 });
    }

    const previousItemIds: number[] = (existingOp.Detalle_OrdenPago || [])
      .map((d: any) => Number(d.ID_DetalleRequerimiento))
      .filter((id: number) => id > 0);

    const existingValidationMap = new Map<number, ExistingOpDetalleValidation>();
    (existingOp.Detalle_OrdenPago || []).forEach((d: any) => {
      const detId = Number(d.ID_DetalleRequerimiento);
      if (detId > 0) {
        existingValidationMap.set(detId, {
          Cantidad: Number(d.Cantidad) || 0,
          Precio_Unitario: Number(d.Precio_Unitario) || 0,
          Alerta_Metrado_Validada: Boolean(d.Alerta_Metrado_Validada),
          Alerta_Precio_Validada: Boolean(d.Alerta_Precio_Validada),
          ID_Usuario_Validacion_Alerta: d.ID_Usuario_Validacion_Alerta || null,
          Fecha_Validacion_Alerta: d.Fecha_Validacion_Alerta || null,
        });
      }
    });

    const body = await request.json();
    const projectId = Number(body.ID_Proyecto || existingOp.ID_Proyecto);
    const rawItems: OrdenPagoItemInput[] = Array.isArray(body.items) ? body.items : [];
    const moneda = normalizeMoneda(body.Moneda || existingOp.Moneda);
    const prioridad: PrioridadOrdenPago = body.Prioridad || existingOp.Prioridad || 'Programable';
    const estado: EstadoOrdenPago = body.Estado || existingOp.Estado || 'Por Pagar';
    const observacion = typeof body.Observacion === 'string' ? body.Observacion.trim() : null;
    // Conserva el voucher previo si no se envía uno nuevo o al cambiar de estado
    const nextVoucherUrl =
      body.Voucher_URL !== undefined
        ? typeof body.Voucher_URL === 'string' && body.Voucher_URL.trim()
          ? body.Voucher_URL.trim()
          : null
        : existingOp.Voucher_URL || null;

    if (estado === 'Pagada' && !nextVoucherUrl) {
      return NextResponse.json(
        { error: 'Para marcar una Orden de Pago como Pagada es obligatorio subir la foto del recibo/voucher.' },
        { status: 400 }
      );
    }

    const prepared = await prepararDatosOrdenPago(
      supabase,
      projectId,
      existingOp.ID_Coordinador,
      moneda,
      rawItems,
      idOrdenPago,
      existingValidationMap,
      { skipActiveOpConflictCheck: estado === 'Cancelada' }
    );

    const { data: updatedOrden, error: updateError } = await supabase
      .from('Orden_Pago')
      .update({
        Moneda: prepared.moneda,
        Prioridad: prioridad,
        Estado: estado,
        Importe: prepared.importe,
        Especialidad: prepared.especialidad,
        Naturaleza: prepared.naturaleza,
        Req_Obra: prepared.reqObra,
        Solicitante: prepared.solicitante,
        Observacion: observacion || null,
        Voucher_URL: nextVoucherUrl,
      })
      .eq('ID_OrdenPago', idOrdenPago)
      .select()
      .single();

    if (updateError) {
      throw new Error('Error actualizando la Orden de Pago: ' + updateError.message);
    }

    if (
      existingOp.Voucher_URL &&
      nextVoucherUrl &&
      existingOp.Voucher_URL !== nextVoucherUrl
    ) {
      await removeFromUserAssetsByUrl(existingOp.Voucher_URL, supabase);
    }

    const { error: delDetErr } = await supabase
      .from('Detalle_OrdenPago')
      .delete()
      .eq('ID_OrdenPago', idOrdenPago);

    if (delDetErr) {
      throw new Error('Error limpiando ítems anteriores de la OP: ' + delDetErr.message);
    }

    const detallePayload = buildDetalleOrdenPagoPayload(idOrdenPago, prepared.items);
    const { error: insDetErr } = await supabase
      .from('Detalle_OrdenPago')
      .insert(detallePayload);

    if (insDetErr) {
      throw new Error('Error guardando los nuevos ítems de la OP: ' + insDetErr.message);
    }

    const affectedItemIds = [
      ...previousItemIds,
      ...prepared.items.map((it) => it.ID_DetalleRequerimiento),
    ];
    await sincronizarEstadosItemsRequerimiento(supabase, affectedItemIds);

    await eliminarArchivosOrdenPago(supabase, idOrdenPago);
    const fileUrl = await generarYSubirExcelOrdenPago(
      supabase,
      idOrdenPago,
      {
        Fecha_Solicitud: updatedOrden.Fecha_Solicitud,
        Moneda: prepared.moneda,
        Prioridad: prioridad,
        Estado: estado,
        Observacion: observacion,
      },
      prepared
    );

    return NextResponse.json({
      success: true,
      orden: updatedOrden,
      fileUrl,
      metradoAlerts: prepared.metradoAlerts,
      precioAlerts: prepared.precioAlerts,
    });
  } catch (error: any) {
    console.error('Error en PUT /api/ordenes-pago/[id]:', error);
    return NextResponse.json({ error: error.message || 'Error actualizando la OP' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const idOrdenPago = Number(params.id);
    if (!idOrdenPago) {
      return NextResponse.json({ error: 'ID de Orden de Pago inválido.' }, { status: 400 });
    }

    if (!extractBearerToken(request)) {
      return NextResponse.json({ error: 'Token de autorización no proporcionado.' }, { status: 401 });
    }

    const supabase = getRequestSupabaseClient(request);
    const body = await request.json();
    const hasEstado =
      body.Estado !== undefined && body.Estado !== null && body.Estado !== '';
    const hasVoucherInput = typeof body.Voucher_URL === 'string';

    // Caso 1: reemplazo únicamente del voucher (sin regenerar Excel)
    if (!hasEstado && hasVoucherInput) {
      const nextVoucherUrl = body.Voucher_URL.trim();
      if (!nextVoucherUrl) {
        return NextResponse.json(
          { error: 'La URL del voucher no puede estar vacía.' },
          { status: 400 }
        );
      }

      const { data: currentOp, error: currentErr } = await supabase
        .from('Orden_Pago')
        .select('ID_OrdenPago, Voucher_URL')
        .eq('ID_OrdenPago', idOrdenPago)
        .single();

      if (currentErr || !currentOp) {
        return NextResponse.json({ error: 'Orden de Pago no encontrada.' }, { status: 404 });
      }

      const { data: updatedOp, error: updVoucherErr } = await supabase
        .from('Orden_Pago')
        .update({ Voucher_URL: nextVoucherUrl })
        .eq('ID_OrdenPago', idOrdenPago)
        .select()
        .single();

      if (updVoucherErr) {
        throw new Error('Error actualizando el voucher de la OP: ' + updVoucherErr.message);
      }

      if (currentOp.Voucher_URL && currentOp.Voucher_URL !== nextVoucherUrl) {
        await removeFromUserAssetsByUrl(currentOp.Voucher_URL, supabase);
      }

      return NextResponse.json({
        success: true,
        orden: updatedOp,
      });
    }

    // Caso 2: cambio de estado de la OP (opcionalmente adjuntando/reemplazando voucher)
    const nextEstado = body.Estado as EstadoOrdenPago;

    if (!['Por Pagar', 'Pagada', 'Cancelada'].includes(nextEstado)) {
      return NextResponse.json({ error: 'Estado de Orden de Pago inválido.' }, { status: 400 });
    }

    const { data: existingOp, error: fetchErr } = await supabase
      .from('Orden_Pago')
      .select(
        '*, Detalle_OrdenPago(ID_DetalleRequerimiento, Cantidad, Precio_Unitario, Alerta_Metrado_Validada, Alerta_Precio_Validada, ID_Usuario_Validacion_Alerta, Fecha_Validacion_Alerta)'
      )
      .eq('ID_OrdenPago', idOrdenPago)
      .single();

    if (fetchErr || !existingOp) {
      return NextResponse.json({ error: 'Orden de Pago no encontrada.' }, { status: 404 });
    }

    // Conserva el voucher previo si no se envía uno nuevo al cambiar de estado
    const nextVoucherUrl =
      hasVoucherInput && body.Voucher_URL.trim()
        ? body.Voucher_URL.trim()
        : existingOp.Voucher_URL || null;

    if (nextEstado === 'Pagada' && !nextVoucherUrl) {
      return NextResponse.json(
        { error: 'Para marcar una Orden de Pago como Pagada es obligatorio subir la foto del recibo/voucher.' },
        { status: 400 }
      );
    }

    const rawItems: OrdenPagoItemInput[] = (existingOp.Detalle_OrdenPago || []).map((d: any) => ({
      ID_DetalleRequerimiento: Number(d.ID_DetalleRequerimiento),
      Cantidad: Number(d.Cantidad),
      Precio_Unitario: Number(d.Precio_Unitario),
    }));

    const existingValidationMap = new Map<number, ExistingOpDetalleValidation>();
    (existingOp.Detalle_OrdenPago || []).forEach((d: any) => {
      const detId = Number(d.ID_DetalleRequerimiento);
      if (detId > 0) {
        existingValidationMap.set(detId, {
          Cantidad: Number(d.Cantidad) || 0,
          Precio_Unitario: Number(d.Precio_Unitario) || 0,
          Alerta_Metrado_Validada: Boolean(d.Alerta_Metrado_Validada),
          Alerta_Precio_Validada: Boolean(d.Alerta_Precio_Validada),
          ID_Usuario_Validacion_Alerta: d.ID_Usuario_Validacion_Alerta || null,
          Fecha_Validacion_Alerta: d.Fecha_Validacion_Alerta || null,
        });
      }
    });

    // Valida conflictos con otras OPs activas antes de reactivar y preserva el Precio_Unitario guardado en la OP
    const prepared = await prepararDatosOrdenPago(
      supabase,
      Number(existingOp.ID_Proyecto),
      existingOp.ID_Coordinador,
      normalizeMoneda(existingOp.Moneda),
      rawItems,
      idOrdenPago,
      existingValidationMap,
      { skipActiveOpConflictCheck: nextEstado === 'Cancelada' }
    );

    const { data: updatedOp, error: updErr } = await supabase
      .from('Orden_Pago')
      .update({ Estado: nextEstado, Voucher_URL: nextVoucherUrl })
      .eq('ID_OrdenPago', idOrdenPago)
      .select()
      .single();

    if (updErr) {
      throw new Error('Error actualizando el estado de la OP: ' + updErr.message);
    }

    if (
      existingOp.Voucher_URL &&
      nextVoucherUrl &&
      existingOp.Voucher_URL !== nextVoucherUrl
    ) {
      await removeFromUserAssetsByUrl(existingOp.Voucher_URL, supabase);
    }

    await sincronizarEstadosItemsRequerimiento(
      supabase,
      rawItems.map((it) => it.ID_DetalleRequerimiento)
    );

    // Regenera el Excel para que refleje el nuevo Estado en la celda K6 y conserve los precios unitarios de la OP
    await eliminarArchivosOrdenPago(supabase, idOrdenPago);
    const fileUrl = await generarYSubirExcelOrdenPago(
      supabase,
      idOrdenPago,
      {
        Fecha_Solicitud: updatedOp.Fecha_Solicitud,
        Moneda: prepared.moneda,
        Prioridad: updatedOp.Prioridad as PrioridadOrdenPago,
        Estado: nextEstado,
        Observacion: updatedOp.Observacion,
      },
      prepared
    );

    return NextResponse.json({
      success: true,
      orden: updatedOp,
      fileUrl,
    });
  } catch (error: any) {
    console.error('Error en PATCH /api/ordenes-pago/[id]:', error);
    return NextResponse.json({ error: error.message || 'Error cambiando estado de OP' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const idOrdenPago = Number(params.id);
    if (!idOrdenPago) {
      return NextResponse.json({ error: 'ID de Orden de Pago inválido.' }, { status: 400 });
    }

    if (!extractBearerToken(request)) {
      return NextResponse.json({ error: 'Token de autorización no proporcionado.' }, { status: 401 });
    }

    const supabase = getRequestSupabaseClient(request);

    const { data: existingOp } = await supabase
      .from('Orden_Pago')
      .select('Voucher_URL, Detalle_OrdenPago(ID_DetalleRequerimiento)')
      .eq('ID_OrdenPago', idOrdenPago)
      .maybeSingle();

    const affectedItemIds: number[] = (existingOp?.Detalle_OrdenPago || [])
      .map((d: any) => Number(d.ID_DetalleRequerimiento))
      .filter((id: number) => id > 0);

    await eliminarArchivosOrdenPago(supabase, idOrdenPago);
    if (existingOp?.Voucher_URL) {
      await removeFromUserAssetsByUrl(existingOp.Voucher_URL, supabase);
    }

    const { error: deleteErr } = await supabase
      .from('Orden_Pago')
      .delete()
      .eq('ID_OrdenPago', idOrdenPago);

    if (deleteErr) {
      throw new Error('Error eliminando la Orden de Pago: ' + deleteErr.message);
    }

    await sincronizarEstadosItemsRequerimiento(supabase, affectedItemIds);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error en DELETE /api/ordenes-pago/[id]:', error);
    return NextResponse.json({ error: error.message || 'Error eliminando la OP' }, { status: 500 });
  }
}
