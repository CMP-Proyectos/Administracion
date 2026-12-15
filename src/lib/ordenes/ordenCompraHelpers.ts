import ExcelJS from 'exceljs';
import { DetalleOrdenCompra } from '@/types/orden_compra';

export interface TotalesCalculados {
  items: DetalleOrdenCompra[];
  subtotal: number;
  igv: number;
  costoTotal: number;
}

export function calcularTotales(items: DetalleOrdenCompra[]): TotalesCalculados {
  let subtotal = 0;
  const itemsConParcial: DetalleOrdenCompra[] = items.map((item) => {
    const cantidad = Number(item.Cantidad) || 0;
    const costoUnitario = Number(item.Costo_Unitario) || 0;
    const costoParcial = Math.round(cantidad * costoUnitario * 100) / 100;
    subtotal += costoParcial;
    return {
      ...item,
      Cantidad: cantidad,
      Costo_Unitario: costoUnitario,
      Costo_Parcial: costoParcial
    };
  });

  subtotal = Math.round(subtotal * 100) / 100;
  const igv = Math.round(subtotal * 0.18 * 100) / 100;
  const costoTotal = Math.round((subtotal + igv) * 100) / 100;

  return {
    items: itemsConParcial,
    subtotal,
    igv,
    costoTotal
  };
}

export async function prepararDatosOrden(
  supabase: any,
  idProveedor: number,
  rawItems: DetalleOrdenCompra[]
) {
  const { data: proveedor, error: provError } = await supabase
    .from('Proveedor')
    .select('*')
    .eq('ID_Proveedor', idProveedor)
    .single();

  if (provError) {
    throw new Error('Error al obtener el Proveedor: ' + provError.message);
  }

  const materialIds = Array.from(new Set(rawItems.map((i) => i.ID_Material).filter(Boolean)));
  const { data: materialesData, error: matError } = await supabase
    .from('Material')
    .select('*')
    .in('ID_Material', materialIds);

  if (matError) {
    throw new Error('Error al consultar materiales: ' + matError.message);
  }

  const materialMap = new Map<number, any>((materialesData || []).map((m: any) => [m.ID_Material, m]));
  const totales = calcularTotales(rawItems);
  const itemsConMaterial = totales.items.map((it) => ({
    ...it,
    Material: materialMap.get(it.ID_Material)
  }));

  return { proveedor, totales, itemsConMaterial };
}

export function buildDetalleOrdenPayload(idOrden: number, items: DetalleOrdenCompra[]) {
  return items.map((it) => ({
    ID_OC: idOrden,
    ID_Material: it.ID_Material,
    Cantidad: it.Cantidad,
    Costo_Unitario: it.Costo_Unitario,
    Unidad: it.Unidad || '',
    Costo_Parcial: it.Costo_Parcial,
    Cantidad_PorAtender: it.Cantidad,
    Cantidad_Atendida: 0
  }));
}

export async function eliminarArchivosOrden(supabase: any, idOrden: number) {
  try {
    const { data: archivos, error: fetchErr } = await supabase
      .from('Orden_Compra_Archivos')
      .select('ID_OrdenCompra_Archivos, Nombre_Archivo')
      .eq('ID_OrdenCompra', idOrden);

    if (fetchErr) {
      console.error('Error obteniendo archivos de la OC:', idOrden, fetchErr);
      return;
    }

    if (archivos && archivos.length > 0) {
      const fileNames = archivos
        .map((a: any) => a.Nombre_Archivo)
        .filter(Boolean);

      if (fileNames.length > 0) {
        const { error: removeErr } = await supabase.storage
          .from('user-assets')
          .remove(fileNames);
        if (removeErr) {
          console.warn('Aviso: no se pudo eliminar archivo del storage:', removeErr.message);
        }
      }

      const { error: deleteErr } = await supabase
        .from('Orden_Compra_Archivos')
        .delete()
        .eq('ID_OrdenCompra', idOrden);

      if (deleteErr) {
        console.warn('Aviso: no se pudo eliminar registro de Orden_Compra_Archivos:', deleteErr.message);
      }
    }
  } catch (error) {
    console.error('Error en eliminarArchivosOrden:', error);
  }
}

export async function generarYSubirExcel(
  supabase: any,
  idOrden: number,
  cabecera: {
    FechaEmision?: string;
    Estado?: string;
    Moneda?: string;
    Forma_Pago?: string;
  },
  proveedor: any,
  itemsConMaterial: Array<DetalleOrdenCompra & { Material?: any }>,
  totales: { subtotal: number; igv: number; costoTotal: number }
): Promise<string> {

  const { data: templateBlob, error: templateError } = await supabase.storage
    .from('Plantillas')
    .download('Plantilla Ordenes de Compra.xlsx');

  if (templateError) {
    throw new Error('Error descargando la plantilla de Excel: ' + templateError.message);
  }

  const arrayBuffer = await templateBlob.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);
  const ws = workbook.worksheets[0];

  const n = itemsConMaterial.length;
  const k = Math.max(0, n - 1);

  if (k > 0) {
    try { ws.unMergeCells('E13:F13'); } catch (_) {}
    try { ws.unMergeCells('E14:F14'); } catch (_) {}
    try { ws.unMergeCells('E15:F15'); } catch (_) {}

    const dummyRows = Array(k).fill([]);
    ws.spliceRows(13, 0, ...dummyRows);

    const templateRow = ws.getRow(12);
    for (let i = 1; i <= k; i++) {
      const targetRow = ws.getRow(12 + i);
      targetRow.height = templateRow.height;
      for (let c = 1; c <= 7; c++) {
        const srcCell = templateRow.getCell(c);
        const tgtCell = targetRow.getCell(c);
        tgtCell.style = Object.assign({}, srcCell.style);
      }
    }

    ws.mergeCells(`E${13 + k}:F${13 + k}`);
    ws.mergeCells(`E${14 + k}:F${14 + k}`);
    ws.mergeCells(`E${15 + k}:F${15 + k}`);

    ws.getImages().forEach((img: any) => {
      if (img.range && img.range.tl && img.range.tl.nativeRow >= 12) {
        img.range.tl.nativeRow += k;
        if (img.range.br) {
          img.range.br.nativeRow += k;
        }
      }
    });
  }

  ws.getCell('G1').value = idOrden;
  ws.getCell('C2').value = cabecera.FechaEmision || '';
  if (proveedor) {
    ws.getCell('C4').value = proveedor.Nombre_Proveedor || '';
    ws.getCell('C5').value = proveedor.RUC || '';
    ws.getCell('C6').value = proveedor.Domicilio || '';
    ws.getCell('C7').value = proveedor.Atencion || '';
    ws.getCell('C8').value = proveedor['E-mail'] || proveedor.email || '';
    ws.getCell('C9').value = proveedor.Cuenta
      ? (proveedor.CCI ? `${proveedor.Cuenta} (CCI: ${proveedor.CCI})` : proveedor.Cuenta)
      : (proveedor.CCI || '');
    ws.getCell('F9').value = proveedor.Banco || '';
  }

  ws.getCell('F6').value = cabecera.Estado || 'Por Aprobar';
  ws.getCell('F7').value = cabecera.Moneda || 'Soles';

  for (let i = 0; i < n; i++) {
    const item = itemsConMaterial[i];
    const rowNum = 12 + i;
    const mat = item.Material || {};

    ws.getCell(`A${rowNum}`).value = mat.CODIGO_MATERIAL || mat.ID_Material || item.ID_Material;
    ws.getCell(`C${rowNum}`).value = mat.Item || mat.Tipo || 'Material';
    ws.getCell(`D${rowNum}`).value = item.Unidad || mat.Unidad || '';
    ws.getCell(`E${rowNum}`).value = item.Cantidad;
    ws.getCell(`F${rowNum}`).value = item.Costo_Unitario;
    ws.getCell(`G${rowNum}`).value = item.Costo_Parcial;
  }

  const rowSubtotal = 13 + k;
  const rowIgv = 14 + k;
  const rowTotal = 15 + k;

  ws.getCell(`G${rowSubtotal}`).value = totales.subtotal;
  ws.getCell(`G${rowIgv}`).value = totales.igv;
  ws.getCell(`G${rowTotal}`).value = totales.costoTotal;

  const rowMoneda = 17 + k;
  const rowFormaPago = 18 + k;

  ws.getCell(`C${rowMoneda}`).value = cabecera.Moneda || 'SOLES';
  ws.getCell(`C${rowFormaPago}`).value = cabecera.Forma_Pago || '';

  // 7. Polyfill para evitar error con reglas condicionales vacías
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

  const filePath = `Ordenes_Compra/Orden_Compra_${idOrden}_${Date.now()}.xlsx`;
  const { error: uploadError } = await supabase.storage
    .from('user-assets')
    .upload(filePath, outBuffer, {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      upsert: false
    });

  if (uploadError) {
    throw new Error('Error subiendo el archivo generado: ' + uploadError.message);
  }

  const { data: publicUrlData } = supabase.storage
    .from('user-assets')
    .getPublicUrl(filePath);

  const fileUrl = publicUrlData.publicUrl;

  const { error: archivoError } = await supabase
    .from('Orden_Compra_Archivos')
    .insert([{
      ID_OrdenCompra: idOrden,
      Nombre_Archivo: filePath,
      URL_Archivo: fileUrl
    }]);

  if (archivoError) {
    throw new Error('Error guardando el registro del archivo en la BD: ' + archivoError.message);
  }

  return fileUrl;
}
