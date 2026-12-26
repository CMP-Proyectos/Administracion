'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Box,
  Typography,
  IconButton,
  Divider,
  Grid,
  Paper,
  Alert,
  Stack,
  Autocomplete,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

import {
  ESTADOS_ORDEN_PAGO,
  EstadoOrdenPago,
  OrdenPago,
  OrdenPagoFormInput,
  PRIORIDADES_ORDEN_PAGO,
  PrioridadOrdenPago,
} from '@/types/orden_pago';
import { DetalleRequerimiento, Requerimiento } from '@/types/requerimiento';
import {
  MONEDAS,
  MonedaSistema,
  formatCurrency,
  getCurrencySymbol,
  normalizeMoneda,
} from '@/constants/monedas';
import { isImageFile } from '@/lib/storageHelper';
import { styles } from '@/theme/styles';

export interface SelectableRqItem {
  ID_DetalleRequerimiento: number;
  Numero_Requerimiento: number;
  Numero_Item: number;
  Moneda: MonedaSistema;
  Solicitante: string;
  EspecialidadNombre: string;
  NaturalezaNombre: string;
  UnidadNombre: string;
  Descripcion: string;
  Cantidad_RQ: number;
  Cantidad_Usada_Otras_OP: number;
  Precio_Unitario: number;
  Tiene_OP_Activa_Otra: boolean;
  ProveedorNombre: string;
  ProveedorRuc: string;
  ProveedorBanco: string;
  ProveedorCuenta: string;
}

interface SelectedOpItemDraft {
  item: SelectableRqItem;
  cantidad: string;
  precioUnitario: string;
}

interface OrdenPagoFormDialogProps {
  open: boolean;
  projectId: number;
  projectName: string;
  coordinadorName: string;
  approvedRequerimientos: Requerimiento[];
  editingOp: OrdenPago | null;
  saving: boolean;
  onClose: () => void;
  onSave: (
    input: OrdenPagoFormInput,
    editingId?: number,
    voucherFile?: File | null
  ) => Promise<void>;
}

export default function OrdenPagoFormDialog({
  open,
  projectId,
  projectName,
  coordinadorName,
  approvedRequerimientos,
  editingOp,
  saving,
  onClose,
  onSave,
}: OrdenPagoFormDialogProps) {
  const [moneda, setMoneda] = useState<MonedaSistema>('Soles');
  const [prioridad, setPrioridad] = useState<PrioridadOrdenPago>('Programable');
  const [estado, setEstado] = useState<EstadoOrdenPago>('Por Pagar');
  const [observacion, setObservacion] = useState<string>('');
  const [selectedItems, setSelectedItems] = useState<SelectedOpItemDraft[]>([]);
  const [pickerValue, setPickerValue] = useState<SelectableRqItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Filtros para agregar varios ítems de una sola vez
  const [bulkRqNumber, setBulkRqNumber] = useState<string>('ALL');
  const [bulkEspecialidad, setBulkEspecialidad] = useState<string>('ALL');
  const [bulkNaturaleza, setBulkNaturaleza] = useState<string>('ALL');

  // Foto de recibo/voucher (obligatoria si el estado es 'Pagada')
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [voucherPreviewUrl, setVoucherPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!voucherFile) {
      setVoucherPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(voucherFile);
    setVoucherPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [voucherFile]);

  // Construye el catálogo de ítems seleccionables a partir de requerimientos Aprobados del proyecto
  const allSelectableItems = useMemo<SelectableRqItem[]>(() => {
    const editingOpId = editingOp?.ID_OrdenPago;
    // Si estamos editando una OP, restamos su propia cantidad para calcular correctamente lo usado en OTRAS OPs
    const currentEditingQtyMap = new Map<number, number>();
    if (editingOp && editingOp.Estado !== 'Cancelada') {
      (editingOp.Detalle_OrdenPago || []).forEach((d) => {
        const detId = Number(d.ID_DetalleRequerimiento);
        currentEditingQtyMap.set(
          detId,
          (currentEditingQtyMap.get(detId) || 0) + (Number(d.Cantidad) || 0)
        );
      });
    }

    const list: SelectableRqItem[] = [];

    approvedRequerimientos.forEach((rq) => {
      if (rq.Estado_Requerimiento !== 'Aprobado') return;
      const rqMoneda = normalizeMoneda(rq.Moneda);

      (rq.Detalle_Requerimiento || []).forEach((it: DetalleRequerimiento) => {
        if (!it.ID_DetalleRequerimiento) return;
        const detId = it.ID_DetalleRequerimiento;
        const totalUsed = Number(it.Cantidad_OP_Acumulada) || 0;
        const ownQty = currentEditingQtyMap.get(detId) || 0;
        const usedInOtherOps = Math.max(0, Math.round((totalUsed - ownQty) * 10000) / 10000);
        const otherActiveOpIds = (it.OP_Ids || []).filter((opId) =>
          editingOpId ? opId !== editingOpId : true
        );

        list.push({
          ID_DetalleRequerimiento: detId,
          Numero_Requerimiento: rq.Numero_Requerimiento,
          Numero_Item: it.Numero_Item,
          Moneda: rqMoneda,
          Solicitante: rq.Solicitante || 'Sin nombre registrado',
          EspecialidadNombre: it.Especialidad?.Nombre || '',
          NaturalezaNombre: it.Naturaleza?.Nombre || '',
          UnidadNombre: it.Unidad?.Nombre || '',
          Descripcion: it.Descripcion || '',
          Cantidad_RQ: Number(it.Cantidad) || 0,
          Cantidad_Usada_Otras_OP: usedInOtherOps,
          Precio_Unitario: Number(it.Precio_Unitario) || 0,
          Tiene_OP_Activa_Otra: otherActiveOpIds.length > 0,
          ProveedorNombre: it.Proveedor?.Nombre_Proveedor || '',
          ProveedorRuc: it.Proveedor?.RUC || '',
          ProveedorBanco: it.Proveedor?.Banco || '',
          ProveedorCuenta: it.Proveedor?.Cuenta || '',
        });
      });
    });

    return list;
  }, [approvedRequerimientos, editingOp]);

  const selectableById = useMemo(() => {
    const map = new Map<number, SelectableRqItem>();
    allSelectableItems.forEach((it) => map.set(it.ID_DetalleRequerimiento, it));
    return map;
  }, [allSelectableItems]);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setPickerValue(null);
    setBulkRqNumber('ALL');
    setBulkEspecialidad('ALL');
    setBulkNaturaleza('ALL');
    setVoucherFile(null);

    if (editingOp) {
      setMoneda(normalizeMoneda(editingOp.Moneda));
      setPrioridad(editingOp.Prioridad || 'Programable');
      setEstado(editingOp.Estado || 'Por Pagar');
      setObservacion(editingOp.Observacion || '');

      const drafts: SelectedOpItemDraft[] = [];
      (editingOp.Detalle_OrdenPago || []).forEach((det) => {
        const found = selectableById.get(Number(det.ID_DetalleRequerimiento));
        if (found) {
          drafts.push({
            item: found,
            cantidad: String(det.Cantidad ?? found.Cantidad_RQ),
            precioUnitario: String(det.Precio_Unitario ?? found.Precio_Unitario),
          });
        }
      });
      setSelectedItems(drafts);
    } else {
      setMoneda('Soles');
      setPrioridad('Programable');
      setEstado('Por Pagar');
      setObservacion('');
      setSelectedItems([]);
    }
  }, [open, editingOp, selectableById]);

  // Solo ítems de la misma moneda, que no estén en otra OP activa y aún no agregados a esta OP
  const availableOptions = useMemo(() => {
    const chosenIds = new Set(selectedItems.map((s) => s.item.ID_DetalleRequerimiento));
    return allSelectableItems.filter(
      (it) =>
        it.Moneda === moneda &&
        !it.Tiene_OP_Activa_Otra &&
        !chosenIds.has(it.ID_DetalleRequerimiento)
    );
  }, [allSelectableItems, moneda, selectedItems]);

  const bulkFilterOptions = useMemo(() => {
    const rqSet = new Set<number>();
    const espSet = new Set<string>();
    const natSet = new Set<string>();

    availableOptions.forEach((it) => {
      rqSet.add(it.Numero_Requerimiento);
      if (it.EspecialidadNombre) espSet.add(it.EspecialidadNombre);
      if (it.NaturalezaNombre) natSet.add(it.NaturalezaNombre);
    });

    return {
      rqNumbers: Array.from(rqSet).sort((a, b) => a - b),
      especialidades: Array.from(espSet).sort((a, b) => a.localeCompare(b)),
      naturalezas: Array.from(natSet).sort((a, b) => a.localeCompare(b)),
    };
  }, [availableOptions]);

  const bulkMatchingItems = useMemo(() => {
    return availableOptions.filter((it) => {
      if (bulkRqNumber !== 'ALL' && String(it.Numero_Requerimiento) !== bulkRqNumber) {
        return false;
      }
      if (bulkEspecialidad !== 'ALL' && it.EspecialidadNombre !== bulkEspecialidad) {
        return false;
      }
      if (bulkNaturaleza !== 'ALL' && it.NaturalezaNombre !== bulkNaturaleza) {
        return false;
      }
      return true;
    });
  }, [availableOptions, bulkRqNumber, bulkEspecialidad, bulkNaturaleza]);

  const handleCurrencyChange = (nextCurrency: MonedaSistema) => {
    if (nextCurrency === moneda) return;
    setMoneda(nextCurrency);
    setPickerValue(null);
    setBulkRqNumber('ALL');
    setBulkEspecialidad('ALL');
    setBulkNaturaleza('ALL');
    if (selectedItems.length > 0) {
      // Mantiene consistencia de moneda dentro de una misma OP
      setSelectedItems([]);
      setFormError(
        `Al cambiar la moneda a ${nextCurrency} se limpiaron los ítems anteriores para mantener una sola moneda por OP.`
      );
    }
  };

  const handleAddItem = (item: SelectableRqItem | null) => {
    if (!item) return;
    setFormError(null);
    setSelectedItems((prev) => [
      ...prev,
      {
        item,
        cantidad: String(item.Cantidad_RQ),
        precioUnitario: String(item.Precio_Unitario),
      },
    ]);
    setPickerValue(null);
  };

  const handleBulkAdd = () => {
    if (bulkMatchingItems.length === 0) return;
    setFormError(null);
    setSelectedItems((prev) => [
      ...prev,
      ...bulkMatchingItems.map((item) => ({
        item,
        cantidad: String(item.Cantidad_RQ),
        precioUnitario: String(item.Precio_Unitario),
      })),
    ]);
    setBulkRqNumber('ALL');
    setBulkEspecialidad('ALL');
    setBulkNaturaleza('ALL');
  };

  const handleQuantityChange = (detId: number, value: string) => {
    setSelectedItems((prev) =>
      prev.map((row) =>
        row.item.ID_DetalleRequerimiento === detId ? { ...row, cantidad: value } : row
      )
    );
  };

  const handleUnitPriceChange = (detId: number, value: string) => {
    setSelectedItems((prev) =>
      prev.map((row) =>
        row.item.ID_DetalleRequerimiento === detId ? { ...row, precioUnitario: value } : row
      )
    );
  };

  const handleRemoveItem = (detId: number) => {
    setSelectedItems((prev) =>
      prev.filter((row) => row.item.ID_DetalleRequerimiento !== detId)
    );
  };

  // Valores calculados en vivo según las reglas del negocio
  const computedSummary = useMemo(() => {
    const uniqueEsp = Array.from(
      new Set(selectedItems.map((s) => s.item.EspecialidadNombre).filter(Boolean))
    );
    const uniqueNat = Array.from(
      new Set(selectedItems.map((s) => s.item.NaturalezaNombre).filter(Boolean))
    );
    const uniqueRqs = Array.from(
      new Set(selectedItems.map((s) => s.item.Numero_Requerimiento))
    ).sort((a, b) => a - b);
    const uniqueSol = Array.from(
      new Set(selectedItems.map((s) => s.item.Solicitante).filter(Boolean))
    );

    let importe = 0;
    const overMetradoList: Array<{
      rqNum: number;
      desc: string;
      solicitado: number;
      acumulado: number;
      unidad: string;
    }> = [];
    const overPrecioList: Array<{
      rqNum: number;
      desc: string;
      precioRq: number;
      precioOp: number;
    }> = [];

    selectedItems.forEach((s) => {
      const qty = parseFloat(s.cantidad) || 0;
      const unitPrice = parseFloat(s.precioUnitario) || 0;
      importe += qty * unitPrice;

      if (qty > s.item.Cantidad_RQ + 0.0001) {
        overMetradoList.push({
          rqNum: s.item.Numero_Requerimiento,
          desc: s.item.Descripcion,
          solicitado: s.item.Cantidad_RQ,
          acumulado: qty,
          unidad: s.item.UnidadNombre,
        });
      }

      if (unitPrice > s.item.Precio_Unitario + 0.0001) {
        overPrecioList.push({
          rqNum: s.item.Numero_Requerimiento,
          desc: s.item.Descripcion,
          precioRq: s.item.Precio_Unitario,
          precioOp: unitPrice,
        });
      }
    });

    return {
      especialidad:
        uniqueEsp.length === 0 ? '—' : uniqueEsp.length === 1 ? uniqueEsp[0] : 'Varios',
      naturaleza:
        uniqueNat.length === 0 ? '—' : uniqueNat.length === 1 ? uniqueNat[0] : 'Varios',
      reqObra: uniqueRqs.length === 0 ? '—' : uniqueRqs.map((n) => `RQ-${n}`).join(', '),
      solicitante: uniqueSol.length === 0 ? '—' : uniqueSol.join(', '),
      importe: Math.round(importe * 100) / 100,
      overMetradoList,
      overPrecioList,
    };
  }, [selectedItems]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (selectedItems.length === 0) {
      setFormError('Debes seleccionar al menos un ítem de requerimiento aprobado.');
      return;
    }

    const parsedItems = [];
    for (let i = 0; i < selectedItems.length; i++) {
      const row = selectedItems[i];
      const qty = parseFloat(row.cantidad);
      const unitPrice = parseFloat(row.precioUnitario);

      if (Number.isNaN(qty) || qty <= 0) {
        setFormError(
          `La cantidad del ítem #${i + 1} (${row.item.Descripcion}) debe ser mayor a 0.`
        );
        return;
      }
      if (Number.isNaN(unitPrice) || unitPrice < 0) {
        setFormError(
          `El precio unitario del ítem #${i + 1} (${row.item.Descripcion}) debe ser 0 o mayor.`
        );
        return;
      }

      parsedItems.push({
        ID_DetalleRequerimiento: row.item.ID_DetalleRequerimiento,
        Cantidad: qty,
        Precio_Unitario: unitPrice,
      });
    }

    if (estado === 'Pagada' && !voucherFile && !editingOp?.Voucher_URL) {
      setFormError(
        'Para guardar la Orden de Pago como Pagada es obligatorio subir la foto del recibo/voucher.'
      );
      return;
    }

    const payload: OrdenPagoFormInput = {
      ID_Proyecto: projectId,
      Moneda: moneda,
      Prioridad: prioridad,
      Estado: estado,
      Observacion: observacion.trim() || null,
      Voucher_URL: editingOp?.Voucher_URL ?? null,
      items: parsedItems,
    };

    try {
      await onSave(payload, editingOp?.ID_OrdenPago, voucherFile);
    } catch (err: any) {
      const detail = err?.response?.data?.error || err?.message || 'Error guardando la Orden de Pago.';
      setFormError(detail);
    }
  };

  const currencySymbol = getCurrencySymbol(moneda);

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="xl" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #E2E8F0',
          pb: 1.5,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: styles.palette.navy }}>
            {editingOp
              ? `Editar Orden de Pago OP-${editingOp.ID_OrdenPago}`
              : 'Nueva Orden de Pago'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Proyecto: <b>{projectName}</b> · Coordinador: <b>{coordinadorName}</b>
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={saving} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 2.5 }}>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}

          {/* Cabecera editable de la OP */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Coordinador"
                value={coordinadorName}
                InputProps={{ readOnly: true }}
                sx={styles.components.input}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Moneda"
                value={moneda}
                onChange={(e) => handleCurrencyChange(e.target.value as MonedaSistema)}
                required
                sx={styles.components.input}
              >
                {MONEDAS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m} ({getCurrencySymbol(m)})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Prioridad"
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as PrioridadOrdenPago)}
                required
                sx={styles.components.input}
              >
                {PRIORIDADES_ORDEN_PAGO.map((p) => (
                  <MenuItem key={p} value={p}>
                    {p}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado"
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoOrdenPago)}
                required
                sx={styles.components.input}
              >
                {ESTADOS_ORDEN_PAGO.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                size="small"
                label="Observación (opcional)"
                placeholder="Notas u observaciones para la Orden de Pago y el archivo Excel..."
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                sx={styles.components.input}
              />
            </Grid>

            {(estado === 'Pagada' || Boolean(editingOp?.Voucher_URL)) && (
              <Grid item xs={12}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: '12px',
                    backgroundColor: estado === 'Pagada' ? '#F0FDF4' : '#F8FAFC',
                    borderColor: estado === 'Pagada' ? '#86EFAC' : '#E2E8F0',
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                  >
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: styles.palette.navy }}>
                        Foto del recibo / voucher de pago{' '}
                        {estado === 'Pagada' ? '(obligatorio)' : '(conservado)'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Solo archivos de imagen (JPG, PNG, WEBP, etc.). Se conservará si cambias el estado de la OP.
                      </Typography>
                      {voucherFile && (
                        <Typography variant="caption" color="success.main" display="block" sx={{ mt: 0.5 }}>
                          Nueva imagen seleccionada: <b>{voucherFile.name}</b>
                        </Typography>
                      )}
                      {!voucherFile && editingOp?.Voucher_URL && (
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                          Esta OP ya tiene un voucher adjunto (puedes conservarlo o subir una nueva foto para reemplazarlo).
                        </Typography>
                      )}
                    </Box>

                    <Stack direction="row" spacing={1.5} alignItems="center">
                      {(voucherPreviewUrl || editingOp?.Voucher_URL) && (
                        <Box
                          component="img"
                          src={voucherPreviewUrl || editingOp?.Voucher_URL || ''}
                          alt="Vista previa de voucher"
                          sx={{
                            width: 64,
                            height: 64,
                            objectFit: 'cover',
                            borderRadius: '8px',
                            border: '1px solid #CBD5E1',
                          }}
                        />
                      )}
                      <Button
                        component="label"
                        variant="outlined"
                        size="small"
                        startIcon={<CloudUploadIcon />}
                        disabled={saving}
                        sx={styles.components.buttonSecondary}
                      >
                        {voucherFile || editingOp?.Voucher_URL ? 'Cambiar foto' : 'Subir foto'}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const selected = e.target.files?.[0] || null;
                            e.target.value = '';
                            if (!selected) return;
                            if (!isImageFile(selected)) {
                              setFormError(
                                'El voucher debe ser un archivo de imagen (JPG, PNG, WEBP, etc.).'
                              );
                              return;
                            }
                            setFormError(null);
                            setVoucherFile(selected);
                          }}
                        />
                      </Button>
                      {voucherFile && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => setVoucherFile(null)}
                          disabled={saving}
                        >
                          Quitar
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              </Grid>
            )}
          </Grid>

          {/* Resumen calculado automáticamente de los ítems */}
          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 2.5, borderRadius: '14px', backgroundColor: '#F8FAFC' }}
          >
            <Grid container spacing={1.5}>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary" display="block">
                  ESPECIALIDAD
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {computedSummary.especialidad}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary" display="block">
                  NATURALEZA
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {computedSummary.naturaleza}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary" display="block">
                  REQ. OBRA
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {computedSummary.reqObra}
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary" display="block">
                  SOLICITANTE
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {computedSummary.solicitante}
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          {/* Alertas en vivo si algún ítem supera metrado o precio unitario del requerimiento */}
          {(computedSummary.overMetradoList.length > 0 ||
            computedSummary.overPrecioList.length > 0) && (
            <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                Aviso de valores superados (se permitirá guardar y se notificará al Administrador):
              </Typography>
              <Stack spacing={0.25}>
                {computedSummary.overMetradoList.map((al, idx) => (
                  <Typography key={`m-${idx}`} variant="body2">
                    • [Metrado] <b>RQ-{al.rqNum}</b> — {al.desc}: solicitado{' '}
                    <b>
                      {al.solicitado} {al.unidad}
                    </b>
                    , en OP{' '}
                    <b>
                      {al.acumulado} {al.unidad}
                    </b>
                  </Typography>
                ))}
                {computedSummary.overPrecioList.map((al, idx) => (
                  <Typography key={`p-${idx}`} variant="body2">
                    • [P. Unit.] <b>RQ-{al.rqNum}</b> — {al.desc}: RQ{' '}
                    <b>{formatCurrency(al.precioRq, moneda)}</b>, en OP{' '}
                    <b>{formatCurrency(al.precioOp, moneda)}</b>
                  </Typography>
                ))}
              </Stack>
            </Alert>
          )}

          <Divider sx={{ my: 2 }} />

          {/* Carga masiva de ítems por Requerimiento, Especialidad o Naturaleza */}
          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 2, borderRadius: '14px', backgroundColor: '#F8FAFC' }}
          >
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: 700, color: styles.palette.navy, mb: 1.5 }}
            >
              Agregar varios ítems por filtro ({moneda})
            </Typography>
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} sm={4} md={3}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Requerimiento (RQ)"
                  value={bulkRqNumber}
                  onChange={(e) => setBulkRqNumber(e.target.value)}
                  sx={{ backgroundColor: '#FFFFFF' }}
                >
                  <MenuItem value="ALL">Todos los RQ</MenuItem>
                  {bulkFilterOptions.rqNumbers.map((num) => (
                    <MenuItem key={num} value={String(num)}>
                      RQ-{num}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Especialidad"
                  value={bulkEspecialidad}
                  onChange={(e) => setBulkEspecialidad(e.target.value)}
                  sx={{ backgroundColor: '#FFFFFF' }}
                >
                  <MenuItem value="ALL">Todas</MenuItem>
                  {bulkFilterOptions.especialidades.map((esp) => (
                    <MenuItem key={esp} value={esp}>
                      {esp}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Naturaleza"
                  value={bulkNaturaleza}
                  onChange={(e) => setBulkNaturaleza(e.target.value)}
                  sx={{ backgroundColor: '#FFFFFF' }}
                >
                  <MenuItem value="ALL">Todas</MenuItem>
                  {bulkFilterOptions.naturalezas.map((nat) => (
                    <MenuItem key={nat} value={nat}>
                      {nat}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<PlaylistAddIcon />}
                  disabled={saving || bulkMatchingItems.length === 0}
                  onClick={handleBulkAdd}
                  sx={styles.components.buttonSecondary}
                >
                  Agregar ({bulkMatchingItems.length})
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Buscador individual de ítems aprobados sin OP activa en la misma moneda */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: styles.palette.navy, mb: 1 }}>
              Seleccionar Ítem Individual de Requerimientos Aprobados ({moneda})
            </Typography>
            <Autocomplete
              size="small"
              options={availableOptions}
              value={pickerValue}
              onChange={(_e, val) => handleAddItem(val)}
              getOptionLabel={(opt) =>
                `RQ-${opt.Numero_Requerimiento} (Ítem #${opt.Numero_Item}) — ${opt.Descripcion} · ${opt.ProveedorNombre}`
              }
              isOptionEqualToValue={(opt, val) =>
                opt.ID_DetalleRequerimiento === val.ID_DetalleRequerimiento
              }
              filterOptions={(options, state) => {
                const q = state.inputValue.trim().toLowerCase();
                if (!q) return options;
                return options.filter(
                  (opt) =>
                    `rq-${opt.Numero_Requerimiento}`.includes(q) ||
                    opt.Descripcion.toLowerCase().includes(q) ||
                    opt.ProveedorNombre.toLowerCase().includes(q) ||
                    opt.ProveedorRuc.toLowerCase().includes(q) ||
                    opt.EspecialidadNombre.toLowerCase().includes(q) ||
                    opt.NaturalezaNombre.toLowerCase().includes(q)
                );
              }}
              renderOption={(props, opt) => (
                <li {...props} key={opt.ID_DetalleRequerimiento}>
                  <Box sx={{ width: '100%' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      RQ-{opt.Numero_Requerimiento} · Ítem #{opt.Numero_Item} — {opt.Descripcion}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {opt.EspecialidadNombre} · {opt.NaturalezaNombre} · Proveedor:{' '}
                      <b>{opt.ProveedorNombre}</b> ({opt.ProveedorRuc || 'Sin doc.'}) · P. Unit:{' '}
                      {formatCurrency(opt.Precio_Unitario, opt.Moneda)} · Cant. RQ:{' '}
                      {opt.Cantidad_RQ} {opt.UnidadNombre}
                    </Typography>
                  </Box>
                </li>
              )}
              noOptionsText={`No hay más ítems aprobados sin OP activa en ${moneda}.`}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={`Buscar ítem por RQ, descripción, proveedor o DNI/RUC (${availableOptions.length} disponibles)`}
                  placeholder="Selecciona un ítem para agregarlo a la Orden de Pago..."
                />
              )}
            />
          </Box>

          {/* Tabla de ítems agregados a la OP */}
          <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 1180 }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#F1F5F9' }}>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>N° RQ</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Especialidad</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Naturaleza</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Descripción</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Und.</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Cantidad OP</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                    P. Unit. ({currencySymbol})
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Proveedor</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>DNI / RUC</TableCell>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Banco / Cuenta</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">
                    Quitar
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedItems.map((row, idx) => {
                  const qty = parseFloat(row.cantidad) || 0;
                  const unitPrice = parseFloat(row.precioUnitario) || 0;
                  const rowTotal = Math.round(qty * unitPrice * 100) / 100;
                  const exceedsQty = qty > row.item.Cantidad_RQ + 0.0001;
                  const exceedsPrice = unitPrice > row.item.Precio_Unitario + 0.0001;

                  return (
                    <TableRow key={row.item.ID_DetalleRequerimiento}>
                      <TableCell>{idx + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        RQ-{row.item.Numero_Requerimiento}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {row.item.EspecialidadNombre}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {row.item.NaturalezaNombre}
                      </TableCell>
                      <TableCell sx={{ minWidth: 180 }}>{row.item.Descripcion}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.item.UnidadNombre}</TableCell>
                      <TableCell sx={{ minWidth: 140 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ min: 0.01, step: 'any' }}
                          value={row.cantidad}
                          onChange={(e) =>
                            handleQuantityChange(row.item.ID_DetalleRequerimiento, e.target.value)
                          }
                          error={exceedsQty}
                          helperText={
                            exceedsQty
                              ? `Supera RQ (${row.item.Cantidad_RQ})`
                              : `RQ: ${row.item.Cantidad_RQ}`
                          }
                          sx={{ width: 135 }}
                        />
                      </TableCell>
                      <TableCell sx={{ minWidth: 145 }}>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ min: 0, step: 'any' }}
                          value={row.precioUnitario}
                          onChange={(e) =>
                            handleUnitPriceChange(row.item.ID_DetalleRequerimiento, e.target.value)
                          }
                          error={exceedsPrice}
                          helperText={
                            exceedsPrice
                              ? `Supera RQ (${row.item.Precio_Unitario.toLocaleString('es-PE', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })})`
                              : `RQ: ${row.item.Precio_Unitario.toLocaleString('es-PE', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                          }
                          sx={{ width: 140 }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {formatCurrency(rowTotal, moneda)}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {row.item.ProveedorNombre}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {row.item.ProveedorRuc || '-'}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {row.item.ProveedorBanco || '-'} / {row.item.ProveedorCuenta || '-'}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveItem(row.item.ID_DetalleRequerimiento)}
                          disabled={saving}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {selectedItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={13} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      Usa el buscador superior para agregar ítems de requerimientos aprobados a esta Orden de Pago.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid #E2E8F0',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: styles.palette.navy }}>
            Importe Total de la OP: {formatCurrency(computedSummary.importe, moneda)}
          </Typography>

          <Stack direction="row" spacing={1.5}>
            <Button onClick={onClose} disabled={saving} sx={styles.components.buttonSecondary}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} sx={styles.components.buttonPrimary}>
              {saving
                ? 'Generando OP y Excel...'
                : editingOp
                ? 'Guardar Cambios y Regenerar Excel'
                : 'Generar Orden de Pago'}
            </Button>
          </Stack>
        </DialogActions>
      </form>
    </Dialog>
  );
}
