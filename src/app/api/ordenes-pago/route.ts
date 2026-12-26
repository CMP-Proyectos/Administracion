import { NextResponse } from 'next/server';
import { getRequestSupabaseClient } from '@/lib/supabase';
import {
  prepararDatosOrdenPago,
  buildDetalleOrdenPagoPayload,
  generarYSubirExcelOrdenPago,
  sincronizarEstadosItemsRequerimiento,
} from '@/lib/ordenes-pago/ordenPagoHelpers';
import { EstadoOrdenPago, OrdenPagoItemInput, PrioridadOrdenPago } from '@/types/orden_pago';
import { normalizeMoneda } from '@/constants/monedas';

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return NextResponse.json({ error: 'Token de autorización no proporcionado.' }, { status: 401 });
    }

    const supabase = getRequestSupabaseClient(request);
    const { data: userData, error: authErr } = await supabase.auth.getUser(token);
    const coordinadorUserId = userData?.user?.id;

    if (authErr || !coordinadorUserId) {
      return NextResponse.json({ error: 'No se pudo autenticar al usuario.' }, { status: 401 });
    }

    const body = await request.json();
    const projectId = Number(body.ID_Proyecto);
    if (!projectId) {
      return NextResponse.json({ error: 'ID_Proyecto inválido.' }, { status: 400 });
    }

    const rawItems: OrdenPagoItemInput[] = Array.isArray(body.items) ? body.items : [];
    const moneda = normalizeMoneda(body.Moneda);
    const prioridad: PrioridadOrdenPago = body.Prioridad || 'Programable';
    const estado: EstadoOrdenPago = body.Estado || 'Por Pagar';
    const observacion = typeof body.Observacion === 'string' ? body.Observacion.trim() : null;
    const voucherUrl =
      typeof body.Voucher_URL === 'string' && body.Voucher_URL.trim()
        ? body.Voucher_URL.trim()
        : null;
    const skipExcel = Boolean(body.skipExcel);

    if (estado === 'Pagada' && !voucherUrl) {
      return NextResponse.json(
        { error: 'Para registrar una Orden de Pago como Pagada es obligatorio subir la foto del recibo/voucher.' },
        { status: 400 }
      );
    }

    const prepared = await prepararDatosOrdenPago(
      supabase,
      projectId,
      coordinadorUserId,
      moneda,
      rawItems
    );

    const ordenPayload = {
      ID_Proyecto: projectId,
      ID_Coordinador: coordinadorUserId,
      Moneda: prepared.moneda,
      Prioridad: prioridad,
      Estado: estado,
      Importe: prepared.importe,
      Especialidad: prepared.especialidad,
      Naturaleza: prepared.naturaleza,
      Req_Obra: prepared.reqObra,
      Solicitante: prepared.solicitante,
      Frente: null,
      Localidad: null,
      Observacion: observacion || null,
      Voucher_URL: voucherUrl,
    };

    const { data: newOrden, error: insertError } = await supabase
      .from('Orden_Pago')
      .insert([ordenPayload])
      .select()
      .single();

    if (insertError) {
      throw new Error('Error insertando la Orden de Pago: ' + insertError.message);
    }

    const idOrdenPago = newOrden.ID_OrdenPago;
    const detallePayload = buildDetalleOrdenPagoPayload(idOrdenPago, prepared.items);

    const { error: detalleError } = await supabase
      .from('Detalle_OrdenPago')
      .insert(detallePayload);

    if (detalleError) {
      await supabase.from('Orden_Pago').delete().eq('ID_OrdenPago', idOrdenPago);
      throw new Error('Error insertando los ítems de la Orden de Pago: ' + detalleError.message);
    }

    await sincronizarEstadosItemsRequerimiento(
      supabase,
      prepared.items.map((it) => it.ID_DetalleRequerimiento)
    );

    const fileUrl = skipExcel
      ? null
      : await generarYSubirExcelOrdenPago(
          supabase,
          idOrdenPago,
          {
            Fecha_Solicitud: newOrden.Fecha_Solicitud,
            Moneda: prepared.moneda,
            Prioridad: prioridad,
            Estado: estado,
            Observacion: observacion,
          },
          prepared
        );

    return NextResponse.json({
      success: true,
      orden: newOrden,
      fileUrl,
      metradoAlerts: prepared.metradoAlerts,
      precioAlerts: prepared.precioAlerts,
    });
  } catch (error: any) {
    console.error('Error en POST /api/ordenes-pago:', error);
    return NextResponse.json({ error: error.message || 'Error creando la OP' }, { status: 500 });
  }
}
