import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {
  EstadoOrdenPago,
  OrdenPagoItemInput,
  PrioridadOrdenPago,
} from '@/types/orden_pago';
import { MonedaSistema, normalizeMoneda } from '@/constants/monedas';
import { getUserFullNamesMap } from '@/lib/userProfileHelper';

export interface ExistingOpDetalleValidation {
  Cantidad: number;
  Precio_Unitario: number;
  Alerta_Metrado_Validada?: boolean;
  Alerta_Precio_Validada?: boolean;
  ID_Usuario_Validacion_Alerta?: string | null;
  Fecha_Validacion_Alerta?: string | null;
}

export interface EnrichedOpItem {
  ID_DetalleRequerimiento: number;
  Numero_Item: number;
  Numero_Requerimiento: number;
  ID_Solicitante: string;
  SolicitanteNombre: string;
  Moneda: MonedaSistema;
  EspecialidadNombre: string;
  NaturalezaNombre: string;
  UnidadNombre: string;
  Descripcion: string;
  Cantidad_RQ: number;
  Cantidad: number;
  Precio_Unitario_RQ: number;
  Precio_Unitario: number;
  Total: number;
  ProveedorNombre: string;
  ProveedorRuc: string;
  ProveedorCuenta: string;
  ProveedorBanco: string;
  Supera_Metrado: boolean;
  Supera_Precio_Unitario: boolean;
  Alerta_Metrado_Validada: boolean;
  Alerta_Precio_Validada: boolean;
  ID_Usuario_Validacion_Alerta: string | null;
  Fecha_Validacion_Alerta: string | null;
  Cantidad_Acumulada_OP: number;
}

export interface PreparedOrdenPagoData {
  proyectoNombre: string;
  coordinadorNombre: string;
  moneda: MonedaSistema;
  especialidad: string;
  naturaleza: string;
  reqObra: string;
  solicitante: string;
  importe: number;
  items: EnrichedOpItem[];
  metradoAlerts: Array<{
    ID_DetalleRequerimiento: number;
    Numero_Requerimiento: number;
    Descripcion: string;
    Cantidad_RQ: number;
    Cantidad_Acumulada_OP: number;
  }>;
  precioAlerts: Array<{
    ID_DetalleRequerimiento: number;
    Numero_Requerimiento: number;
    Descripcion: string;
    Precio_Unitario_RQ: number;
    Precio_Unitario_OP: number;
  }>;
}

// Elimina tablas nombradas con autofiltro del XML de Excel antes de cargarlo en ExcelJS (evita bug de filterButton)
async function sanitizeXlsxForExcelJS(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const zip = await JSZip.loadAsync(buffer);

  // Remover definiciones de tablas xl/tables/*
  Object.keys(zip.files).forEach((name) => {
    if (name.startsWith('xl/tables/')) {
      zip.remove(name);
    }
  });

  // Limpiar referencias <tableParts> en las hojas
  for (const name of Object.keys(zip.files)) {
    if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) {
      const xml = await zip.file(name)!.async('string');
      const cleaned = xml.replace(/<tableParts\b[^>]*>[\s\S]*?<\/tableParts>/g, '');
      zip.file(name, cleaned);
    } else if (/^xl\/worksheets\/_rels\/sheet\d+\.xml\.rels$/i.test(name)) {
      const rels = await zip.file(name)!.async('string');
      const cleaned = rels.replace(
        /<Relationship\b[^>]*Type="[^"]*\/table"[^>]*\/>/g,
        ''
      );
      zip.file(name, cleaned);
    }
  }

  // Limpiar overrides de tablas en [Content_Types].xml
  const contentTypesFile = zip.file('[Content_Types].xml');
  if (contentTypesFile) {
    const ctXml = await contentTypesFile.async('string');
    const cleanedCt = ctXml.replace(
      /<Override\b[^>]*PartName="\/xl\/tables\/[^"]*"[^>]*\/>/g,
      ''
    );
    zip.file('[Content_Types].xml', cleanedCt);
  }

  return await zip.generateAsync({ type: 'arraybuffer' });
}

export async function prepararDatosOrdenPago(
  supabase: any,
  projectId: number,
  coordinadorUserId: string,
  monedaSeleccionada: MonedaSistema,
  rawItems: OrdenPagoItemInput[],
  excludeOpId?: number,
  existingValidationMap?: Map<number, ExistingOpDetalleValidation>,
  options?: { skipActiveOpConflictCheck?: boolean }
): Promise<PreparedOrdenPagoData> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('La orden de pago debe contener al menos un ítem de requerimiento.');
  }

  // Impide repetir el mismo ítem de requerimiento dentro de la misma OP
  const seenItemIds = new Set<number>();
  for (const raw of rawItems) {
    const detId = Number(raw.ID_DetalleRequerimiento);
    if (!Number.isInteger(detId) || detId <= 0) {
      throw new Error('Se encontró un identificador de ítem de requerimiento inválido.');
    }
    if (seenItemIds.has(detId)) {
      throw new Error('No se puede agregar el mismo ítem de requerimiento más de una vez en la misma Orden de Pago.');
    }
    seenItemIds.add(detId);
  }

  const detalleIds = Array.from(seenItemIds);

  // Obtiene proyecto, ítems de requerimiento y OPs previas en paralelo
  const [projRes, detRes, prevOpRes] = await Promise.all([
    supabase
      .from('Proyectos')
      .select('ID_Proyecto, Nombre_Proyecto')
      .eq('ID_Proyecto', projectId)
      .single(),
    supabase
      .from('Detalle_Requerimiento')
      .select(
        `
        *,
        Requerimiento!inner(ID_Requerimiento, ID_Proyecto, Numero_Requerimiento, ID_Usuario, Moneda, Estado_Requerimiento),
        Especialidad(*),
        Naturaleza(*),
        Unidad(*),
        Proveedor(*)
      `
      )
      .in('ID_DetalleRequerimiento', detalleIds),
    supabase
      .from('Detalle_OrdenPago')
      .select('ID_DetalleRequerimiento, ID_OrdenPago, Cantidad, Orden_Pago!inner(ID_OrdenPago, Estado)')
      .in('ID_DetalleRequerimiento', detalleIds),
  ]);

  if (detRes.error) {
    throw new Error('Error consultando ítems de requerimiento: ' + detRes.error.message);
  }

  const detallesMap = new Map<number, any>();
  (detRes.data || []).forEach((row: any) => {
    detallesMap.set(Number(row.ID_DetalleRequerimiento), row);
  });

  // Consulta nombres del coordinador y todos los solicitantes en una sola lectura en lote a Detalle_Usuario
  const allUserIds = [
    coordinadorUserId,
    ...(detRes.data || []).map((row: any) => row.Requerimiento?.ID_Usuario),
  ];
  const userNamesMap = await getUserFullNamesMap(supabase, allUserIds);

  // Registra qué ítems ya pertenecen a otra OP activa (no cancelada) para impedir duplicarlos
  const usedQtyByItem = new Map<number, number>();
  const activeOpByItem = new Map<number, number>();
  if (!prevOpRes.error && prevOpRes.data) {
    prevOpRes.data.forEach((row: any) => {
      if (row.Orden_Pago?.Estado === 'Cancelada') return;
      if (excludeOpId && Number(row.ID_OrdenPago) === excludeOpId) return;
      const detId = Number(row.ID_DetalleRequerimiento);
      const opId = Number(row.ID_OrdenPago);
      const qty = Number(row.Cantidad) || 0;
      if (opId > 0 && !activeOpByItem.has(detId)) {
        activeOpByItem.set(detId, opId);
      }
      usedQtyByItem.set(detId, Math.round(((usedQtyByItem.get(detId) || 0) + qty) * 10000) / 10000);
    });
  }

  const normalizedTargetCurrency = normalizeMoneda(monedaSeleccionada);
  const enrichedItems: EnrichedOpItem[] = [];
  const metradoAlerts: PreparedOrdenPagoData['metradoAlerts'] = [];
  const precioAlerts: PreparedOrdenPagoData['precioAlerts'] = [];

  let importe = 0;

  rawItems.forEach((raw, index) => {
    const detId = Number(raw.ID_DetalleRequerimiento);
    const det = detallesMap.get(detId);
    if (!det) {
      throw new Error(`No se encontró el ítem de requerimiento #${detId}.`);
    }

    const rq = det.Requerimiento;
    if (Number(rq.ID_Proyecto) !== projectId) {
      throw new Error('Todos los ítems seleccionados deben pertenecer al proyecto actual.');
    }
    if (rq.Estado_Requerimiento !== 'Aprobado') {
      throw new Error(
        `El RQ-${rq.Numero_Requerimiento} debe estar en estado Aprobado para generar una OP.`
      );
    }

    if (!options?.skipActiveOpConflictCheck) {
      const existingActiveOpId = activeOpByItem.get(detId);
      if (existingActiveOpId) {
        throw new Error(
          `El ítem "${det.Descripcion}" (RQ-${rq.Numero_Requerimiento}) ya pertenece a la Orden de Pago activa OP-${existingActiveOpId} y no puede agregarse a otra OP.`
        );
      }
    }

    const itemMoneda = normalizeMoneda(rq.Moneda);
    if (itemMoneda !== normalizedTargetCurrency) {
      throw new Error(
        `Todos los ítems de la OP deben tener la misma moneda (${normalizedTargetCurrency}). El RQ-${rq.Numero_Requerimiento} está en ${itemMoneda}.`
      );
    }

    const cantidad = Number(raw.Cantidad);
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      throw new Error(`La cantidad del ítem #${index + 1} debe ser mayor a 0.`);
    }

    const precioRq = Number(det.Precio_Unitario) || 0;
    const precioUnitario =
      raw.Precio_Unitario !== undefined && raw.Precio_Unitario !== null
        ? Number(raw.Precio_Unitario)
        : precioRq;

    if (!Number.isFinite(precioUnitario) || precioUnitario < 0) {
      throw new Error(`El precio unitario del ítem #${index + 1} debe ser 0 o mayor.`);
    }

    const total = Math.round(cantidad * precioUnitario * 100) / 100;
    importe = Math.round((importe + total) * 100) / 100;

    const cantidadRq = Number(det.Cantidad) || 0;
    const cantidadAcumulada =
      Math.round(((usedQtyByItem.get(detId) || 0) + cantidad) * 10000) / 10000;
    const superaMetrado = cantidad > cantidadRq + 0.0001;
    const superaPrecio = precioUnitario > precioRq + 0.0001;

    // Preserva validaciones previas del administrador solo si cantidad/precio no aumentaron
    const existing = existingValidationMap?.get(detId);
    const alertaMetradoValidada = Boolean(
      superaMetrado &&
        existing?.Alerta_Metrado_Validada === true &&
        cantidad <= existing.Cantidad + 0.0001
    );
    const alertaPrecioValidada = Boolean(
      superaPrecio &&
        existing?.Alerta_Precio_Validada === true &&
        precioUnitario <= existing.Precio_Unitario + 0.0001
    );

    const keepValidationMeta = alertaMetradoValidada || alertaPrecioValidada;
    const usuarioValidacion = keepValidationMeta
      ? existing?.ID_Usuario_Validacion_Alerta || null
      : null;
    const fechaValidacion = keepValidationMeta
      ? existing?.Fecha_Validacion_Alerta || null
      : null;

    if (superaMetrado && !alertaMetradoValidada) {
      metradoAlerts.push({
        ID_DetalleRequerimiento: detId,
        Numero_Requerimiento: Number(rq.Numero_Requerimiento),
        Descripcion: det.Descripcion || '',
        Cantidad_RQ: cantidadRq,
        Cantidad_Acumulada_OP: cantidadAcumulada,
      });
    }

    if (superaPrecio && !alertaPrecioValidada) {
      precioAlerts.push({
        ID_DetalleRequerimiento: detId,
        Numero_Requerimiento: Number(rq.Numero_Requerimiento),
        Descripcion: det.Descripcion || '',
        Precio_Unitario_RQ: precioRq,
        Precio_Unitario_OP: precioUnitario,
      });
    }

    enrichedItems.push({
      ID_DetalleRequerimiento: detId,
      Numero_Item: index + 1,
      Numero_Requerimiento: Number(rq.Numero_Requerimiento),
      ID_Solicitante: rq.ID_Usuario,
      SolicitanteNombre: userNamesMap.get(rq.ID_Usuario) || 'Sin nombre registrado',
      Moneda: itemMoneda,
      EspecialidadNombre: det.Especialidad?.Nombre || '',
      NaturalezaNombre: det.Naturaleza?.Nombre || '',
      UnidadNombre: det.Unidad?.Nombre || '',
      Descripcion: det.Descripcion || '',
      Cantidad_RQ: cantidadRq,
      Cantidad: cantidad,
      Precio_Unitario_RQ: precioRq,
      Precio_Unitario: precioUnitario,
      Total: total,
      ProveedorNombre: det.Proveedor?.Nombre_Proveedor || '',
      ProveedorRuc: det.Proveedor?.RUC || '',
      ProveedorCuenta: det.Proveedor?.Cuenta || '',
      ProveedorBanco: det.Proveedor?.Banco || '',
      Supera_Metrado: superaMetrado,
      Supera_Precio_Unitario: superaPrecio,
      Alerta_Metrado_Validada: alertaMetradoValidada,
      Alerta_Precio_Validada: alertaPrecioValidada,
      ID_Usuario_Validacion_Alerta: usuarioValidacion,
      Fecha_Validacion_Alerta: fechaValidacion,
      Cantidad_Acumulada_OP: cantidadAcumulada,
    });
  });

  // Reglas de cabecera derivadas de los ítems
  const uniqueEspecialidades = Array.from(
    new Set(enrichedItems.map((i) => i.EspecialidadNombre).filter(Boolean))
  );
  const especialidad =
    uniqueEspecialidades.length === 1 ? uniqueEspecialidades[0] : 'Varios';

  const uniqueNaturalezas = Array.from(
    new Set(enrichedItems.map((i) => i.NaturalezaNombre).filter(Boolean))
  );
  const naturaleza = uniqueNaturalezas.length === 1 ? uniqueNaturalezas[0] : 'Varios';

  const uniqueRqNumbers = Array.from(
    new Set(enrichedItems.map((i) => i.Numero_Requerimiento))
  ).sort((a, b) => a - b);
  const reqObra = uniqueRqNumbers.map((num) => `RQ-${num}`).join(', ');

  const uniqueSolicitantes = Array.from(
    new Set(enrichedItems.map((i) => i.SolicitanteNombre).filter(Boolean))
  );
  const solicitante = uniqueSolicitantes.join(', ');

  const coordinadorNombre = userNamesMap.get(coordinadorUserId) || '';

  return {
    proyectoNombre: projRes.data?.Nombre_Proyecto || `Proyecto ${projectId}`,
    coordinadorNombre: coordinadorNombre || 'Sin nombre registrado',
    moneda: normalizedTargetCurrency,
    especialidad,
    naturaleza,
    reqObra,
    solicitante,
    importe,
    items: enrichedItems,
    metradoAlerts,
    precioAlerts,
  };
}

export function buildDetalleOrdenPagoPayload(idOrdenPago: number, items: EnrichedOpItem[]) {
  return items.map((it, idx) => ({
    ID_OrdenPago: idOrdenPago,
    ID_DetalleRequerimiento: it.ID_DetalleRequerimiento,
    Numero_Item: idx + 1,
    Cantidad: it.Cantidad,
    Precio_Unitario: it.Precio_Unitario,
    Total: it.Total,
    Supera_Metrado: it.Supera_Metrado,
    Supera_Precio_Unitario: it.Supera_Precio_Unitario,
    Alerta_Metrado_Validada: it.Alerta_Metrado_Validada,
    Alerta_Precio_Validada: it.Alerta_Precio_Validada,
    ID_Usuario_Validacion_Alerta: it.ID_Usuario_Validacion_Alerta,
    Fecha_Validacion_Alerta: it.Fecha_Validacion_Alerta,
  }));
}

export async function eliminarArchivosOrdenPago(supabase: any, idOrdenPago: number) {
  try {
    const { data: archivos, error: fetchErr } = await supabase
      .from('Orden_Pago_Archivos')
      .select('ID_OrdenPago_Archivos, Nombre_Archivo')
      .eq('ID_OrdenPago', idOrdenPago);

    if (fetchErr) {
      console.error('Error obteniendo archivos de la OP:', idOrdenPago, fetchErr);
      return;
    }

    if (archivos && archivos.length > 0) {
      const fileNames = archivos.map((a: any) => a.Nombre_Archivo).filter(Boolean);

      if (fileNames.length > 0) {
        const { error: removeErr } = await supabase.storage
          .from('user-assets')
          .remove(fileNames);
        if (removeErr) {
          console.warn('Aviso: no se pudo eliminar archivo de OP del storage:', removeErr.message);
        }
      }

      const { error: deleteErr } = await supabase
        .from('Orden_Pago_Archivos')
        .delete()
        .eq('ID_OrdenPago', idOrdenPago);

      if (deleteErr) {
        console.warn('Aviso: no se pudo eliminar registro de Orden_Pago_Archivos:', deleteErr.message);
      }
    }
  } catch (error) {
    console.error('Error en eliminarArchivosOrdenPago:', error);
  }
}

// Sincroniza Estado_Coordinador en Detalle_Requerimiento y banderas Supera_Metrado / Supera_Precio_Unitario en Detalle_OrdenPago
export async function sincronizarEstadosItemsRequerimiento(
  supabase: any,
  detalleRequerimientoIds: number[]
) {
  const uniqueIds = Array.from(new Set(detalleRequerimientoIds.filter((id) => id > 0)));
  if (uniqueIds.length === 0) return;

  const [detRqRes, opDetRes] = await Promise.all([
    supabase
      .from('Detalle_Requerimiento')
      .select('ID_DetalleRequerimiento, Cantidad, Precio_Unitario, Estado_Coordinador')
      .in('ID_DetalleRequerimiento', uniqueIds),
    supabase
      .from('Detalle_OrdenPago')
      .select('ID_DetalleOP, ID_DetalleRequerimiento, Cantidad, Precio_Unitario, Orden_Pago!inner(ID_OrdenPago, Estado)')
      .in('ID_DetalleRequerimiento', uniqueIds),
  ]);

  if (detRqRes.error || opDetRes.error) return;

  const groupedByItem = new Map<number, any[]>();
  (opDetRes.data || []).forEach((row: any) => {
    const detId = Number(row.ID_DetalleRequerimiento);
    const list = groupedByItem.get(detId) || [];
    list.push(row);
    groupedByItem.set(detId, list);
  });

  // Agrupa los IDs por actualización para ejecutar todo en una sola ronda paralela (evita escrituras N+1)
  const rqIdsToPendiente: number[] = [];
  const rqIdsToTieneOp: number[] = [];
  const rqIdsToPagado: number[] = [];
  const detalleOpIdsSuperaTrue: number[] = [];
  const detalleOpIdsSuperaFalse: number[] = [];
  const detalleOpIdsPrecioTrue: number[] = [];
  const detalleOpIdsPrecioFalse: number[] = [];

  for (const detRq of detRqRes.data || []) {
    const detId = Number(detRq.ID_DetalleRequerimiento);
    const metradoRq = Number(detRq.Cantidad) || 0;
    const precioRq = Number(detRq.Precio_Unitario) || 0;
    const currentStatus = detRq.Estado_Coordinador;
    const allLinks = groupedByItem.get(detId) || [];
    const activeLinks = allLinks.filter((l) => l.Orden_Pago?.Estado !== 'Cancelada');

    let targetStatus: string | null = null;
    if (activeLinks.length === 0) {
      if (currentStatus === 'Tiene OP' || currentStatus === 'Pagado') {
        targetStatus = 'Pendiente';
      }
    } else if (activeLinks.every((l) => l.Orden_Pago?.Estado === 'Pagada')) {
      targetStatus = 'Pagado';
    } else {
      targetStatus = 'Tiene OP';
    }

    if (targetStatus && targetStatus !== currentStatus) {
      if (targetStatus === 'Pendiente') rqIdsToPendiente.push(detId);
      else if (targetStatus === 'Tiene OP') rqIdsToTieneOp.push(detId);
      else if (targetStatus === 'Pagado') rqIdsToPagado.push(detId);
    }

    const totalActivo =
      Math.round(
        activeLinks.reduce((acc, l) => acc + (Number(l.Cantidad) || 0), 0) * 10000
      ) / 10000;
    const superaMetrado = totalActivo > metradoRq + 0.0001;

    activeLinks.forEach((l) => {
      if (!l.ID_DetalleOP) return;
      if (superaMetrado) detalleOpIdsSuperaTrue.push(l.ID_DetalleOP);
      else detalleOpIdsSuperaFalse.push(l.ID_DetalleOP);

      const precioOp = Number(l.Precio_Unitario) || 0;
      if (precioOp > precioRq + 0.0001) detalleOpIdsPrecioTrue.push(l.ID_DetalleOP);
      else detalleOpIdsPrecioFalse.push(l.ID_DetalleOP);
    });

    allLinks
      .filter((l) => l.Orden_Pago?.Estado === 'Cancelada')
      .forEach((l) => {
        if (l.ID_DetalleOP) {
          detalleOpIdsSuperaFalse.push(l.ID_DetalleOP);
          detalleOpIdsPrecioFalse.push(l.ID_DetalleOP);
        }
      });
  }

  const updatePromises: Promise<any>[] = [];

  if (rqIdsToPendiente.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_Requerimiento')
        .update({ Estado_Coordinador: 'Pendiente' })
        .in('ID_DetalleRequerimiento', rqIdsToPendiente)
    );
  }
  if (rqIdsToTieneOp.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_Requerimiento')
        .update({ Estado_Coordinador: 'Tiene OP' })
        .in('ID_DetalleRequerimiento', rqIdsToTieneOp)
    );
  }
  if (rqIdsToPagado.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_Requerimiento')
        .update({ Estado_Coordinador: 'Pagado' })
        .in('ID_DetalleRequerimiento', rqIdsToPagado)
    );
  }
  if (detalleOpIdsSuperaTrue.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_OrdenPago')
        .update({ Supera_Metrado: true })
        .in('ID_DetalleOP', detalleOpIdsSuperaTrue)
    );
  }
  if (detalleOpIdsSuperaFalse.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_OrdenPago')
        .update({ Supera_Metrado: false })
        .in('ID_DetalleOP', detalleOpIdsSuperaFalse)
    );
  }
  if (detalleOpIdsPrecioTrue.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_OrdenPago')
        .update({ Supera_Precio_Unitario: true })
        .in('ID_DetalleOP', detalleOpIdsPrecioTrue)
    );
  }
  if (detalleOpIdsPrecioFalse.length > 0) {
    updatePromises.push(
      supabase
        .from('Detalle_OrdenPago')
        .update({ Supera_Precio_Unitario: false })
        .in('ID_DetalleOP', detalleOpIdsPrecioFalse)
    );
  }

  if (updatePromises.length > 0) {
    await Promise.all(updatePromises);
  }
}

export async function generarYSubirExcelOrdenPago(
  supabase: any,
  idOrdenPago: number,
  cabecera: {
    Fecha_Solicitud: string;
    Moneda: MonedaSistema;
    Prioridad: PrioridadOrdenPago;
    Estado: EstadoOrdenPago;
    Observacion?: string | null;
  },
  prepared: PreparedOrdenPagoData
): Promise<string> {
  // Descarga la plantilla desde el bucket 'Plantillas' de Supabase Storage
  const { data: templateBlob, error: templateError } = await supabase.storage
    .from('Plantillas')
    .download('Plantilla Ordenes de Pago.xlsx');

  if (templateError) {
    throw new Error(
      'Error descargando "Plantilla Ordenes de Pago.xlsx" del bucket Plantillas: ' +
        templateError.message
    );
  }

  const rawBuffer = await templateBlob.arrayBuffer();
  const cleanBuffer = await sanitizeXlsxForExcelJS(rawBuffer);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(cleanBuffer);
  const ws = workbook.worksheets[0];

  const baseTemplateRows = 11; // Filas 11..21 pre-formateadas en la plantilla
  const itemCount = prepared.items.length;
  const extraRows = Math.max(0, itemCount - baseTemplateRows);

  if (extraRows > 0) {
    try {
      ws.unMergeCells('C23:P27');
    } catch (_) {}

    const dummyRows = Array(extraRows).fill([]);
    ws.spliceRows(22, 0, ...dummyRows);

    const templateRow = ws.getRow(11);
    for (let i = 0; i < extraRows; i++) {
      const targetRow = ws.getRow(22 + i);
      targetRow.height = templateRow.height;
      for (let c = 1; c <= 16; c++) {
        const srcCell = templateRow.getCell(c);
        const tgtCell = targetRow.getCell(c);
        tgtCell.style = Object.assign({}, srcCell.style);
      }
    }

    try {
      ws.mergeCells(`C${23 + extraRows}:P${27 + extraRows}`);
    } catch (_) {}

    ws.getImages().forEach((img: any) => {
      if (img.range && img.range.tl && img.range.tl.nativeRow >= 21) {
        img.range.tl.nativeRow += extraRows;
        if (img.range.br) {
          img.range.br.nativeRow += extraRows;
        }
      }
    });
  }

  const solicitudDate = cabecera.Fecha_Solicitud
    ? new Date(cabecera.Fecha_Solicitud)
    : new Date();
  const safeDate = Number.isNaN(solicitudDate.getTime()) ? new Date() : solicitudDate;
  const year = safeDate.getFullYear();

  const monedaUpper = cabecera.Moneda.toUpperCase();
  const prioridadUpper = cabecera.Prioridad.toUpperCase();
  const estadoUpper = cabecera.Estado.toUpperCase();
  const naturalezaUpper = prepared.naturaleza.toUpperCase();
  const especialidadUpper = prepared.especialidad.toUpperCase();
  const shortCode = `OP-${idOrdenPago}_${year}_${prioridadUpper}_${estadoUpper}___${naturalezaUpper}_${monedaUpper}`;
  const fullCode = `OP-${idOrdenPago}_${year}_${prioridadUpper}_${estadoUpper}___${especialidadUpper}_${naturalezaUpper}_${monedaUpper}_${safeDate.toLocaleDateString('es-PE')}_${prepared.reqObra}_${prepared.coordinadorNombre}_${prepared.solicitante}`;

  // Encabezado de documento
  ws.getCell('A2').value = shortCode;
  ws.getCell('F2').value = shortCode;
  ws.getCell('A3').value = fullCode;

  // Fila 4: C4 y G4 conservan la Empresa/RUC de la organización definidos en la plantilla; I4 lleva el proyecto
  if (prepared.proyectoNombre) {
    ws.getCell('I4').value = prepared.proyectoNombre;
  }

  // Cabecera de la OP (filas 5..8)
  ws.getCell('C5').value = prepared.coordinadorNombre;
  ws.getCell('G5').value = prepared.importe;
  ws.getCell('I5').value = monedaUpper;
  ws.getCell('K5').value = prioridadUpper;
  ws.getCell('M5').value = idOrdenPago;

  ws.getCell('C6').value = ''; // Frente (pendiente)
  ws.getCell('G6').value = safeDate;
  ws.getCell('K6').value = estadoUpper;
  ws.getCell('M6').value = naturalezaUpper;

  ws.getCell('C7').value = ''; // Localidad (pendiente)
  ws.getCell('M7').value = prepared.reqObra;

  ws.getCell('C8').value = especialidadUpper;
  ws.getCell('M8').value = prepared.solicitante;

  // Filas de ítems (desde fila 11)
  const totalSlots = Math.max(baseTemplateRows, itemCount);
  for (let i = 0; i < totalSlots; i++) {
    const rowNum = 11 + i;
    if (i < itemCount) {
      const it = prepared.items[i];
      ws.getCell(`A${rowNum}`).value = fullCode;
      ws.getCell(`B${rowNum}`).value = i + 1;
      ws.getCell(`C${rowNum}`).value = ''; // Frente (pendiente)
      ws.getCell(`D${rowNum}`).value = it.EspecialidadNombre;
      ws.getCell(`E${rowNum}`).value = it.NaturalezaNombre;
      ws.getCell(`F${rowNum}`).value = ''; // Localidad (pendiente)
      ws.getCell(`G${rowNum}`).value = it.Descripcion;
      ws.getCell(`H${rowNum}`).value = it.Cantidad;
      ws.getCell(`I${rowNum}`).value = it.UnidadNombre;
      ws.getCell(`J${rowNum}`).value = it.Precio_Unitario;
      ws.getCell(`K${rowNum}`).value = it.Total;
      ws.getCell(`L${rowNum}`).value = it.ProveedorNombre;
      ws.getCell(`M${rowNum}`).value = it.ProveedorRuc;
      ws.getCell(`N${rowNum}`).value = ''; // Cargo (pendiente)
      ws.getCell(`O${rowNum}`).value = it.ProveedorCuenta;
      ws.getCell(`P${rowNum}`).value = it.ProveedorBanco;
    } else {
      // Limpia filas sobrantes pre-formateadas de la plantilla
      for (let c = 1; c <= 16; c++) {
        ws.getRow(rowNum).getCell(c).value = null;
      }
    }
  }

  // Observación general de la OP
  ws.getCell(`C${23 + extraRows}`).value = cabecera.Observacion?.trim() || '';

  // Polyfill para evitar error con reglas condicionales vacías en ExcelJS
  workbook.worksheets.forEach((sheet: any) => {
    if (sheet.conditionalFormattings) {
      sheet.conditionalFormattings.forEach((cf: any) => {
        if (cf.rules) {
          cf.rules.forEach((rule: any) => {
            if (rule.type === 'cellIs' && !rule.formulae) {
              rule.formulae = [''];
            }
          });
        }
      });
    }
  });

  const outBuffer = await workbook.xlsx.writeBuffer();

  // Guarda el archivo con el mismo formato que Órdenes de Compra (Orden_Pago en vez de Orden_Compra)
  const filePath = `Ordenes_Pago/Orden_Pago_${idOrdenPago}_${Date.now()}.xlsx`;
  const { error: uploadError } = await supabase.storage
    .from('user-assets')
    .upload(filePath, outBuffer, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      upsert: false,
    });

  if (uploadError) {
    throw new Error('Error subiendo el archivo Excel de OP: ' + uploadError.message);
  }

  const { data: publicUrlData } = supabase.storage
    .from('user-assets')
    .getPublicUrl(filePath);

  const fileUrl = publicUrlData.publicUrl;

  const { error: archivoError } = await supabase.from('Orden_Pago_Archivos').insert([
    {
      ID_OrdenPago: idOrdenPago,
      Nombre_Archivo: filePath,
      URL_Archivo: fileUrl,
    },
  ]);

  if (archivoError) {
    throw new Error('Error guardando el registro del archivo de OP: ' + archivoError.message);
  }

  return fileUrl;
}
