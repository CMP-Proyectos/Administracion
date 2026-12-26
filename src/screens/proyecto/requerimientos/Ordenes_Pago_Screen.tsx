'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Grid,
  Chip,
  Stack,
  TextField,
  MenuItem,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Collapse,
  Tooltip,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadIcon from '@mui/icons-material/Download';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import PaidIcon from '@mui/icons-material/Paid';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useRouter } from 'next/navigation';

import PermissionGuard from '@/components/auth/PermissionGuard';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import FotoPreviewDialog from '@/components/shared/FotoPreviewDialog';
import StatsCard from '@/components/shared/StatsCard';
import OrdenPagoFormDialog from '@/components/requerimientos/OrdenPagoFormDialog';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { ordenPagoService } from '@/services/ordenPagoService';
import { requerimientoService } from '@/services/requerimientoService';
import { getUserAssetsDownloadUrl, isImageFile } from '@/lib/storageHelper';
import {
  ESTADOS_ORDEN_PAGO,
  EstadoOrdenPago,
  OrdenPago,
  OrdenPagoFormInput,
  PRIORIDADES_ORDEN_PAGO,
  PrioridadOrdenPago,
} from '@/types/orden_pago';
import { Requerimiento } from '@/types/requerimiento';
import { MONEDAS, formatCurrency } from '@/constants/monedas';
import { formatDatePE } from '@/utils/formatters';
import { styles } from '@/theme/styles';

interface PageProps {
  params: {
    id: string;
  };
}

function getEstadoColor(estado: EstadoOrdenPago): 'warning' | 'success' | 'error' {
  switch (estado) {
    case 'Pagada':
      return 'success';
    case 'Cancelada':
      return 'error';
    case 'Por Pagar':
    default:
      return 'warning';
  }
}

function getPrioridadColor(prioridad: PrioridadOrdenPago): 'error' | 'warning' | 'default' {
  switch (prioridad) {
    case 'Urgente':
      return 'error';
    case 'Prioritaria':
      return 'warning';
    case 'Programable':
    default:
      return 'default';
  }
}

export default function OrdenesPagoScreen({ params }: PageProps) {
  const router = useRouter();
  const projectId = Number(params.id);
  const { user, fullName } = useAuth();
  const { currentProject, selectProjectById } = useProject();

  const [ordenesPago, setOrdenesPago] = useState<OrdenPago[]>([]);
  const [approvedRqs, setApprovedRqs] = useState<Requerimiento[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [alertInfo, setAlertInfo] = useState<{
    severity: 'success' | 'error' | 'warning' | 'info';
    message: string;
  } | null>(null);

  // Filtros
  const [filterEstado, setFilterEstado] = useState<string>('ALL');
  const [filterPrioridad, setFilterPrioridad] = useState<string>('ALL');
  const [filterMoneda, setFilterMoneda] = useState<string>('ALL');
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  // Modales
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingOp, setEditingOp] = useState<OrdenPago | null>(null);
  const [deletingOp, setDeletingOp] = useState<OrdenPago | null>(null);

  // Modal de subida/reemplazo de voucher (obligatorio al pasar a Pagada)
  const [voucherModal, setVoucherModal] = useState<{
    open: boolean;
    op: OrdenPago | null;
    mode: 'mark_paid' | 'replace_voucher';
  }>({ open: false, op: null, mode: 'mark_paid' });
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [voucherPreviewUrl, setVoucherPreviewUrl] = useState<string | null>(null);
  const [voucherModalError, setVoucherModalError] = useState<string | null>(null);
  const [savingVoucher, setSavingVoucher] = useState<boolean>(false);

  // Vista previa del voucher guardado
  const [previewVoucher, setPreviewVoucher] = useState<{
    open: boolean;
    title: string;
    url: string | null;
  }>({ open: false, title: '', url: null });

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

  useEffect(() => {
    selectProjectById(projectId);
  }, [projectId, selectProjectById]);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setAlertInfo(null);
    try {
      const [opList, rqList] = await Promise.all([
        ordenPagoService.getByProject(projectId),
        requerimientoService.getByProject(projectId, {
          onlyApproved: true,
          includeCoordinatorComments: true,
        }),
      ]);
      setOrdenesPago(opList);
      setApprovedRqs(rqList);
    } catch (err: any) {
      console.error('Error cargando órdenes de pago:', err);
      setAlertInfo({
        severity: 'error',
        message:
          err?.message ||
          'No se pudieron cargar las Órdenes de Pago. Verifica haber ejecutado ordenes_pago.sql en Supabase.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const filteredOps = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();

    return ordenesPago.filter((op) => {
      if (filterEstado !== 'ALL' && op.Estado !== filterEstado) return false;
      if (filterPrioridad !== 'ALL' && op.Prioridad !== filterPrioridad) return false;
      if (filterMoneda !== 'ALL' && op.Moneda !== filterMoneda) return false;

      const d = op.Fecha_Solicitud ? new Date(op.Fecha_Solicitud) : null;
      const iso = d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : '';
      if (filterDateFrom && iso && iso < filterDateFrom) return false;
      if (filterDateTo && iso && iso > filterDateTo) return false;

      if (q) {
        const opCode = `op-${op.ID_OrdenPago}`;
        const matchesHeader =
          opCode.includes(q) ||
          (op.Req_Obra || '').toLowerCase().includes(q) ||
          (op.Coordinador || '').toLowerCase().includes(q) ||
          (op.Solicitante || '').toLowerCase().includes(q) ||
          (op.Especialidad || '').toLowerCase().includes(q) ||
          (op.Naturaleza || '').toLowerCase().includes(q);

        const matchesItem = (op.Detalle_OrdenPago || []).some((det) => {
          const rqDet = det.Detalle_Requerimiento;
          return (
            (rqDet?.Descripcion || '').toLowerCase().includes(q) ||
            (rqDet?.Proveedor?.Nombre_Proveedor || '').toLowerCase().includes(q) ||
            (rqDet?.Proveedor?.RUC || '').toLowerCase().includes(q)
          );
        });

        if (!matchesHeader && !matchesItem) return false;
      }

      return true;
    });
  }, [
    ordenesPago,
    filterEstado,
    filterPrioridad,
    filterMoneda,
    filterSearch,
    filterDateFrom,
    filterDateTo,
  ]);

  const kpis = useMemo(() => {
    let totalSoles = 0;
    let totalDolares = 0;
    let totalEuros = 0;
    let porPagar = 0;
    let pagadas = 0;

    filteredOps.forEach((op) => {
      if (op.Estado === 'Por Pagar') porPagar++;
      if (op.Estado === 'Pagada') pagadas++;
      if (op.Estado === 'Cancelada') return;

      const imp = Number(op.Importe) || 0;
      if (op.Moneda === 'Dólares') totalDolares += imp;
      else if (op.Moneda === 'Euros') totalEuros += imp;
      else totalSoles += imp;
    });

    return {
      totalOps: filteredOps.length,
      totalSoles,
      totalDolares,
      totalEuros,
      porPagar,
      pagadas,
    };
  }, [filteredOps]);

  const handleClearFilters = () => {
    setFilterEstado('ALL');
    setFilterPrioridad('ALL');
    setFilterMoneda('ALL');
    setFilterSearch('');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  const toggleExpand = (idOp: number) => {
    setExpandedIds((prev) => ({ ...prev, [idOp]: !prev[idOp] }));
  };

  const handleSaveOp = async (
    input: OrdenPagoFormInput,
    editingId?: number,
    selectedVoucherFile?: File | null
  ) => {
    setSaving(true);
    try {
      let result: any;
      let metradoAlertsCount = 0;
      let precioAlertsCount = 0;

      if (!editingId && input.Estado === 'Pagada' && selectedVoucherFile) {
        // Primero crea la OP para obtener el ID real y poder nombrar el voucher Orden_Pago_Recibos_<ID>_<timestamp>.<ext>
        const created = await ordenPagoService.create({
          ...input,
          Estado: 'Por Pagar',
          Voucher_URL: null,
          skipExcel: true,
        });
        const newOpId = Number(created?.orden?.ID_OrdenPago);
        metradoAlertsCount = Array.isArray(created?.metradoAlerts)
          ? created.metradoAlerts.length
          : 0;
        precioAlertsCount = Array.isArray(created?.precioAlerts)
          ? created.precioAlerts.length
          : 0;

        const uploadedVoucherUrl = await ordenPagoService.uploadVoucher(
          selectedVoucherFile,
          newOpId
        );
        result = await ordenPagoService.updateEstado(newOpId, 'Pagada', uploadedVoucherUrl);
      } else if (editingId && selectedVoucherFile) {
        const uploadedVoucherUrl = await ordenPagoService.uploadVoucher(
          selectedVoucherFile,
          editingId
        );
        result = await ordenPagoService.update(editingId, {
          ...input,
          Voucher_URL: uploadedVoucherUrl,
        });
        metradoAlertsCount = Array.isArray(result?.metradoAlerts)
          ? result.metradoAlerts.length
          : 0;
        precioAlertsCount = Array.isArray(result?.precioAlerts)
          ? result.precioAlerts.length
          : 0;
      } else {
        result = editingId
          ? await ordenPagoService.update(editingId, input)
          : await ordenPagoService.create(input);
        metradoAlertsCount = Array.isArray(result?.metradoAlerts)
          ? result.metradoAlerts.length
          : 0;
        precioAlertsCount = Array.isArray(result?.precioAlerts)
          ? result.precioAlerts.length
          : 0;
      }

      // Descarga automáticamente la copia del Excel generado tanto al crear como al editar
      if (result?.fileUrl) {
        window.open(result.fileUrl, '_blank');
      }

      const hasAlerts = metradoAlertsCount > 0 || precioAlertsCount > 0;
      const alertParts: string[] = [];
      if (metradoAlertsCount > 0) {
        alertParts.push(`${metradoAlertsCount} ítem(s) superan metrado`);
      }
      if (precioAlertsCount > 0) {
        alertParts.push(`${precioAlertsCount} ítem(s) superan precio unitario`);
      }

      setAlertInfo({
        severity: hasAlerts ? 'warning' : 'success',
        message: hasAlerts
          ? `Orden de Pago guardada y Excel generado correctamente. Aviso: ${alertParts.join(' y ')} (se notificó al Administrador).`
          : editingId
          ? `OP-${editingId} actualizada y archivo Excel regenerado correctamente.`
          : `OP-${result?.orden?.ID_OrdenPago ?? ''} creada y archivo Excel generado correctamente.`,
      });

      setFormOpen(false);
      setEditingOp(null);
      await fetchAllData();
    } finally {
      setSaving(false);
    }
  };

  const openVoucherModal = (op: OrdenPago, mode: 'mark_paid' | 'replace_voucher') => {
    setVoucherFile(null);
    setVoucherModalError(null);
    setVoucherModal({ open: true, op, mode });
  };

  const closeVoucherModal = () => {
    if (savingVoucher) return;
    setVoucherModal({ open: false, op: null, mode: 'mark_paid' });
    setVoucherFile(null);
    setVoucherModalError(null);
  };

  const handleConfirmVoucherModal = async () => {
    const targetOp = voucherModal.op;
    if (!targetOp?.ID_OrdenPago) return;

    if (voucherModal.mode === 'replace_voucher' && !voucherFile) {
      setVoucherModalError('Selecciona una nueva imagen para reemplazar el voucher actual.');
      return;
    }

    if (
      voucherModal.mode === 'mark_paid' &&
      !voucherFile &&
      !targetOp.Voucher_URL
    ) {
      setVoucherModalError(
        'Para cambiar el estado a Pagada es obligatorio subir la foto del recibo/voucher.'
      );
      return;
    }

    setSavingVoucher(true);
    setVoucherModalError(null);
    try {
      const uploadedUrl = voucherFile
        ? await ordenPagoService.uploadVoucher(voucherFile, targetOp.ID_OrdenPago)
        : targetOp.Voucher_URL || null;

      if (voucherModal.mode === 'replace_voucher' && uploadedUrl) {
        await ordenPagoService.updateVoucher(targetOp.ID_OrdenPago, uploadedUrl);
        setAlertInfo({
          severity: 'success',
          message: `Voucher de OP-${targetOp.ID_OrdenPago} actualizado correctamente.`,
        });
      } else {
        await ordenPagoService.updateEstado(targetOp.ID_OrdenPago, 'Pagada', uploadedUrl);
        setAlertInfo({
          severity: 'success',
          message: `Estado de OP-${targetOp.ID_OrdenPago} actualizado a "Pagada", voucher guardado y Excel regenerado.`,
        });
      }

      closeVoucherModal();
      await fetchAllData();
    } catch (err: any) {
      setVoucherModalError(
        err?.response?.data?.error || err?.message || 'Error guardando el voucher.'
      );
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleEstadoChange = async (op: OrdenPago, nextEstado: EstadoOrdenPago) => {
    if (!op.ID_OrdenPago || op.Estado === nextEstado) return;

    // Al cambiar a Pagada siempre abre el modal para subir/confirmar la foto del recibo
    if (nextEstado === 'Pagada') {
      openVoucherModal(op, 'mark_paid');
      return;
    }

    setUpdatingStatusId(op.ID_OrdenPago);
    try {
      await ordenPagoService.updateEstado(op.ID_OrdenPago, nextEstado);
      setAlertInfo({
        severity: 'success',
        message: `Estado de OP-${op.ID_OrdenPago} actualizado a "${nextEstado}" y archivo Excel regenerado.`,
      });
      await fetchAllData();
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.response?.data?.error || err?.message || 'Error actualizando el estado de la OP.',
      });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingOp?.ID_OrdenPago) return;
    try {
      await ordenPagoService.delete(deletingOp.ID_OrdenPago);
      setAlertInfo({
        severity: 'success',
        message: `OP-${deletingOp.ID_OrdenPago} eliminada correctamente.`,
      });
      await fetchAllData();
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.response?.data?.error || err?.message || 'No se pudo eliminar la OP.',
      });
    } finally {
      setDeletingOp(null);
    }
  };

  const projectName = currentProject?.Nombre_Proyecto || `Proyecto ${projectId}`;
  const coordinadorDisplay = fullName || user?.email || 'Sin nombre en Detalle_Usuario';

  const nowrapHeaderCell = {
    ...styles.components.tableHeaderCell,
    whiteSpace: 'nowrap',
  };

  const nowrapCell = {
    ...styles.components.tableCell,
    whiteSpace: 'nowrap',
  };

  return (
    <PermissionGuard requiredRole="coordinador_requerimiento" projectId={projectId}>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={styles.inline.s361}>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}`)}
            sx={styles.inline.s198}
          >
            Volver al Proyecto
          </Button>
        </Box>

        <Box sx={styles.layout.pageHeader}>
          <Box>
            <Typography variant="overline" sx={styles.inline.s159}>
              GESTIÓN DE REQUERIMIENTOS — {projectName}
            </Typography>
            <Typography sx={styles.typography.h1}>Órdenes de Pago</Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={fetchAllData}
              disabled={loading}
              sx={styles.components.buttonSecondary}
            >
              Actualizar
            </Button>
            <Button
              startIcon={<AddIcon />}
              onClick={() => {
                setEditingOp(null);
                setFormOpen(true);
              }}
              sx={styles.components.buttonPrimary}
            >
              Nueva Orden de Pago
            </Button>
          </Stack>
        </Box>

        {alertInfo && (
          <Alert
            severity={alertInfo.severity}
            onClose={() => setAlertInfo(null)}
            sx={{ mb: 2.5 }}
          >
            {alertInfo.message}
          </Alert>
        )}

        {/* KPIs */}
        <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Total OPs"
              value={kpis.totalOps}
              icon={<ReceiptLongIcon sx={{ color: '#7C3AED' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Importe Soles (Activas)"
              value={formatCurrency(kpis.totalSoles, 'Soles')}
              icon={<AccountBalanceWalletIcon sx={{ color: '#0284C7' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Importe Dólares (Activas)"
              value={formatCurrency(kpis.totalDolares, 'Dólares')}
              subtitle={
                kpis.totalEuros > 0
                  ? `Euros: ${formatCurrency(kpis.totalEuros, 'Euros')}`
                  : undefined
              }
              icon={<AttachMoneyIcon sx={{ color: '#16A34A' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Por Pagar / Pagadas"
              value={`${kpis.porPagar} / ${kpis.pagadas}`}
              icon={<PaidIcon sx={{ color: '#EA580C' }} />}
            />
          </Grid>
        </Grid>

        {/* Filtros */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3,
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF',
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Buscar OP, RQ, Proveedor o DNI/RUC"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
              />
            </Grid>

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado"
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
              >
                <MenuItem value="ALL">Todos</MenuItem>
                {ESTADOS_ORDEN_PAGO.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Prioridad"
                value={filterPrioridad}
                onChange={(e) => setFilterPrioridad(e.target.value)}
              >
                <MenuItem value="ALL">Todas</MenuItem>
                {PRIORIDADES_ORDEN_PAGO.map((p) => (
                  <MenuItem key={p} value={p}>
                    {p}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Moneda"
                value={filterMoneda}
                onChange={(e) => setFilterMoneda(e.target.value)}
              >
                <MenuItem value="ALL">Todas</MenuItem>
                {MONEDAS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6} sm={6} md={1.5}>
              <TextField
                fullWidth
                size="small"
                label="Desde"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
              />
            </Grid>

            <Grid item xs={6} sm={6} md={1.5}>
              <TextField
                fullWidth
                size="small"
                label="Hasta"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<FilterAltOffIcon />}
                onClick={handleClearFilters}
                sx={styles.components.buttonSecondary}
              >
                Limpiar Filtros
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Tabla de Órdenes de Pago */}
        {loading ? (
          <Box sx={styles.layout.centeredLoader}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer
            component={Paper}
            sx={{ ...styles.components.tableContainer, overflowX: 'auto' }}
          >
            <Table sx={{ minWidth: 1380 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={nowrapHeaderCell} width={48} />
                  <TableCell sx={nowrapHeaderCell}>N° OP</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Fecha Solicitud</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Req. Obra</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Coordinador</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Solicitante</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Especialidad</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Naturaleza</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Prioridad</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Moneda</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Importe
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell}>Estado</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="center">
                    Excel
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell} align="center">
                    Voucher
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Acciones
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredOps.map((op) => {
                  const idOp = op.ID_OrdenPago || 0;
                  const isOpen = Boolean(expandedIds[idOp]);
                  const itemsList = op.Detalle_OrdenPago || [];
                  const latestFileUrl = op.Orden_Pago_Archivos?.[0]?.URL_Archivo || null;
                  const isActiveOp = op.Estado !== 'Cancelada';
                  const hasPendingAlert =
                    isActiveOp &&
                    itemsList.some(
                      (it) =>
                        (Boolean(it.Supera_Metrado) && !it.Alerta_Metrado_Validada) ||
                        (Boolean(it.Supera_Precio_Unitario) && !it.Alerta_Precio_Validada)
                    );

                  return (
                    <React.Fragment key={idOp}>
                      <TableRow hover>
                        <TableCell sx={nowrapCell}>
                          <IconButton size="small" onClick={() => toggleExpand(idOp)}>
                            {isOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                          </IconButton>
                        </TableCell>
                        <TableCell sx={{ ...nowrapCell, fontWeight: 700 }}>
                          <Stack direction="row" spacing={0.5} alignItems="center">
                            <span>OP-{idOp}</span>
                            {hasPendingAlert && (
                              <Tooltip title="Uno o más ítems de esta OP superan el metrado o precio unitario del requerimiento (pendiente de validación)">
                                <WarningAmberIcon fontSize="small" color="warning" />
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell sx={nowrapCell}>{formatDatePE(op.Fecha_Solicitud)}</TableCell>
                        <TableCell sx={{ ...nowrapCell, fontWeight: 600 }}>
                          {op.Req_Obra || '—'}
                        </TableCell>
                        <TableCell sx={nowrapCell}>{op.Coordinador || '-'}</TableCell>
                        <TableCell sx={nowrapCell}>{op.Solicitante || '-'}</TableCell>
                        <TableCell sx={nowrapCell}>{op.Especialidad}</TableCell>
                        <TableCell sx={nowrapCell}>{op.Naturaleza}</TableCell>
                        <TableCell sx={nowrapCell}>
                          <Chip
                            size="small"
                            label={op.Prioridad}
                            color={getPrioridadColor(op.Prioridad)}
                            variant={op.Prioridad === 'Programable' ? 'outlined' : 'filled'}
                          />
                        </TableCell>
                        <TableCell sx={nowrapCell}>{op.Moneda}</TableCell>
                        <TableCell sx={{ ...nowrapCell, fontWeight: 700 }} align="right">
                          {formatCurrency(Number(op.Importe) || 0, op.Moneda)}
                        </TableCell>
                        <TableCell sx={nowrapCell}>
                          <TextField
                            select
                            size="small"
                            value={op.Estado}
                            disabled={updatingStatusId === idOp}
                            onChange={(e) =>
                              handleEstadoChange(op, e.target.value as EstadoOrdenPago)
                            }
                            sx={{ minWidth: 130 }}
                          >
                            {ESTADOS_ORDEN_PAGO.map((st) => (
                              <MenuItem key={st} value={st}>
                                <Chip
                                  size="small"
                                  label={st}
                                  color={getEstadoColor(st)}
                                  variant="outlined"
                                />
                              </MenuItem>
                            ))}
                          </TextField>
                        </TableCell>
                        <TableCell sx={nowrapCell} align="center">
                          {latestFileUrl ? (
                            <Tooltip title="Descargar Excel de Orden de Pago">
                              <IconButton
                                size="small"
                                color="primary"
                                component="a"
                                href={latestFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <DownloadIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={nowrapCell} align="center">
                          {op.Voucher_URL ? (
                            <Stack direction="row" spacing={0.5} justifyContent="center">
                              <Tooltip title="Ver voucher">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() =>
                                    setPreviewVoucher({
                                      open: true,
                                      title: `Voucher de Pago — OP-${idOp}`,
                                      url: op.Voucher_URL || null,
                                    })
                                  }
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Descargar voucher">
                                <IconButton
                                  size="small"
                                  color="success"
                                  component="a"
                                  href={getUserAssetsDownloadUrl(op.Voucher_URL)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download
                                >
                                  <DownloadIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Cambiar foto de voucher">
                                <IconButton
                                  size="small"
                                  color="secondary"
                                  onClick={() => openVoucherModal(op, 'replace_voucher')}
                                >
                                  <CloudUploadIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={nowrapCell} align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Editar OP">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => {
                                  setEditingOp(op);
                                  setFormOpen(true);
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Eliminar OP">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setDeletingOp(op)}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>

                      {/* Detalle desplegable de ítems de la OP */}
                      <TableRow>
                        <TableCell colSpan={15} sx={{ py: 0, backgroundColor: '#F8FAFC' }}>
                          <Collapse in={isOpen} timeout="auto" unmountOnExit>
                            <Box sx={{ p: 2 }}>
                              {op.Observacion && (
                                <Box sx={{ mb: 1.5 }}>
                                  <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: styles.palette.slateLight }}
                                  >
                                    OBSERVACIÓN:
                                  </Typography>
                                  <Typography variant="body2">{op.Observacion}</Typography>
                                  <Divider sx={{ mt: 1 }} />
                                </Box>
                              )}
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 700, mb: 1, color: styles.palette.navy }}
                              >
                                Ítems de la Orden de Pago — OP-{idOp}
                              </Typography>
                              <Box sx={{ overflowX: 'auto' }}>
                                <Table size="small" sx={{ minWidth: 1220 }}>
                                  <TableHead>
                                    <TableRow>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Item</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>N° RQ</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Especialidad</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Naturaleza</TableCell>
                                      <TableCell sx={{ fontWeight: 700 }}>Descripción</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                                        Cantidad
                                      </TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Und.</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                                        P. Unit.
                                      </TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                                        Total
                                      </TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Proveedor</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>DNI / RUC</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Banco</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Cuenta</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {itemsList.map((det, idx) => {
                                      const rqDet = det.Detalle_Requerimiento;
                                      return (
                                        <TableRow key={det.ID_DetalleOP || idx}>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {det.Numero_Item || idx + 1}
                                          </TableCell>
                                          <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                            {rqDet?.Requerimiento?.Numero_Requerimiento
                                              ? `RQ-${rqDet.Requerimiento.Numero_Requerimiento}`
                                              : '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Especialidad?.Nombre || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Naturaleza?.Nombre || '-'}
                                          </TableCell>
                                          <TableCell sx={{ minWidth: 200 }}>
                                            {rqDet?.Descripcion || '-'}
                                          </TableCell>
                                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                              <span>{det.Cantidad}</span>
                                              {isActiveOp &&
                                                det.Supera_Metrado &&
                                                !det.Alerta_Metrado_Validada && (
                                                  <Tooltip
                                                    title={`Supera el metrado del requerimiento (${rqDet?.Cantidad ?? '-'})`}
                                                  >
                                                    <Chip
                                                      size="small"
                                                      color="warning"
                                                      icon={<WarningAmberIcon />}
                                                      label="Excede RQ"
                                                    />
                                                  </Tooltip>
                                                )}
                                            </Stack>
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Unidad?.Nombre || '-'}
                                          </TableCell>
                                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                              <span>
                                                {Number(det.Precio_Unitario).toLocaleString('es-PE', {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 2,
                                                })}
                                              </span>
                                              {isActiveOp &&
                                                det.Supera_Precio_Unitario &&
                                                !det.Alerta_Precio_Validada && (
                                                  <Tooltip
                                                    title={`Supera el precio unitario del requerimiento (${formatCurrency(Number(rqDet?.Precio_Unitario) || 0, op.Moneda)})`}
                                                  >
                                                    <Chip
                                                      size="small"
                                                      color="warning"
                                                      icon={<WarningAmberIcon />}
                                                      label="Excede RQ"
                                                    />
                                                  </Tooltip>
                                                )}
                                            </Stack>
                                          </TableCell>
                                          <TableCell
                                            align="right"
                                            sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}
                                          >
                                            {formatCurrency(Number(det.Total) || 0, op.Moneda)}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Proveedor?.Nombre_Proveedor || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Proveedor?.RUC || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Proveedor?.Banco || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {rqDet?.Proveedor?.Cuenta || '-'}
                                          </TableCell>
                                        </TableRow>
                                      );
                                    })}
                                  </TableBody>
                                </Table>
                              </Box>
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  );
                })}

                {filteredOps.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={15} align="center" sx={styles.inline.s118}>
                      No hay órdenes de pago registradas que coincidan con los filtros actuales.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Modal de creación / edición de OP */}
        <OrdenPagoFormDialog
          open={formOpen}
          projectId={projectId}
          projectName={projectName}
          coordinadorName={coordinadorDisplay}
          approvedRequerimientos={approvedRqs}
          editingOp={editingOp}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setEditingOp(null);
          }}
          onSave={handleSaveOp}
        />

        {/* Modal para subir/reemplazar foto de voucher de la OP */}
        <Dialog open={voucherModal.open} onClose={closeVoucherModal} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700, color: styles.palette.navy }}>
            {voucherModal.mode === 'replace_voucher'
              ? `Cambiar voucher — OP-${voucherModal.op?.ID_OrdenPago ?? ''}`
              : `Marcar como Pagada — OP-${voucherModal.op?.ID_OrdenPago ?? ''}`}
          </DialogTitle>
          <DialogContent>
            {voucherModalError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {voucherModalError}
              </Alert>
            )}

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {voucherModal.mode === 'replace_voucher'
                ? 'Selecciona una nueva foto (solo imagen) para reemplazar el voucher actual de esta Orden de Pago.'
                : voucherModal.op?.Voucher_URL
                ? 'Esta Orden de Pago ya cuenta con un voucher guardado. Puedes conservarlo o subir una nueva foto para reemplazarlo.'
                : 'Para marcar esta Orden de Pago como Pagada es obligatorio adjuntar la foto del recibo/voucher (solo imágenes).'}
            </Typography>

            <Stack spacing={2} alignItems="center">
              {(voucherPreviewUrl || voucherModal.op?.Voucher_URL) && (
                <Box
                  component="img"
                  src={voucherPreviewUrl || voucherModal.op?.Voucher_URL || ''}
                  alt="Vista previa del voucher"
                  sx={{
                    width: '100%',
                    maxHeight: 280,
                    objectFit: 'contain',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#F8FAFC',
                  }}
                />
              )}

              <Button
                component="label"
                variant="outlined"
                startIcon={<CloudUploadIcon />}
                disabled={savingVoucher}
                sx={styles.components.buttonSecondary}
              >
                {voucherFile ? 'Seleccionar otra imagen' : 'Subir foto de recibo'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null;
                    e.target.value = '';
                    if (!selected) return;
                    if (!isImageFile(selected)) {
                      setVoucherModalError(
                        'El voucher debe ser un archivo de imagen (JPG, PNG, WEBP, etc.).'
                      );
                      return;
                    }
                    setVoucherModalError(null);
                    setVoucherFile(selected);
                  }}
                />
              </Button>

              {voucherFile && (
                <Typography variant="caption" color="success.main">
                  Imagen seleccionada: <b>{voucherFile.name}</b>
                </Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={closeVoucherModal}
              disabled={savingVoucher}
              sx={styles.components.buttonSecondary}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmVoucherModal}
              disabled={savingVoucher}
              sx={styles.components.buttonPrimary}
            >
              {savingVoucher
                ? 'Guardando...'
                : voucherModal.mode === 'replace_voucher'
                ? 'Guardar Voucher'
                : 'Confirmar y Marcar Pagada'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Vista previa de voucher */}
        <FotoPreviewDialog
          open={previewVoucher.open}
          onClose={() => setPreviewVoucher({ open: false, title: '', url: null })}
          title={previewVoucher.title}
          fotoUrl={previewVoucher.url}
          emptyMessage="Esta Orden de Pago no tiene voucher adjunto."
        />

        {/* Confirmación de eliminación */}
        <ConfirmDialog
          open={Boolean(deletingOp)}
          title={`Eliminar OP-${deletingOp?.ID_OrdenPago ?? ''}`}
          message="¿Estás seguro de que deseas eliminar esta Orden de Pago y su archivo Excel? Los estados de los ítems de requerimiento asociados se actualizarán automáticamente."
          confirmText="Eliminar"
          confirmVariant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingOp(null)}
        />
      </Box>
    </PermissionGuard>
  );
}
