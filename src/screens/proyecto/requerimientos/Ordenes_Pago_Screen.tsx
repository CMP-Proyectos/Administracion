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
import { useRouter } from 'next/navigation';

import PermissionGuard from '@/components/auth/PermissionGuard';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import StatsCard from '@/components/shared/StatsCard';
import OrdenPagoFormDialog from '@/components/requerimientos/OrdenPagoFormDialog';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { ordenPagoService } from '@/services/ordenPagoService';
import { requerimientoService } from '@/services/requerimientoService';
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

  const handleSaveOp = async (input: OrdenPagoFormInput, editingId?: number) => {
    setSaving(true);
    try {
      const result = editingId
        ? await ordenPagoService.update(editingId, input)
        : await ordenPagoService.create(input);

      // Descarga automáticamente la copia del Excel generado tanto al crear como al editar
      if (result?.fileUrl) {
        window.open(result.fileUrl, '_blank');
      }

      const metradoAlertsCount = Array.isArray(result?.metradoAlerts)
        ? result.metradoAlerts.length
        : 0;
      const precioAlertsCount = Array.isArray(result?.precioAlerts)
        ? result.precioAlerts.length
        : 0;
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

  const handleEstadoChange = async (op: OrdenPago, nextEstado: EstadoOrdenPago) => {
    if (!op.ID_OrdenPago || op.Estado === nextEstado) return;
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
              REQUERIMIENTOS — {projectName}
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
                        <TableCell colSpan={14} sx={{ py: 0, backgroundColor: '#F8FAFC' }}>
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
                    <TableCell colSpan={14} align="center" sx={styles.inline.s118}>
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
