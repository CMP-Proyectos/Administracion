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
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Collapse,
  Tooltip,
  Autocomplete,
  Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import VerifiedIcon from '@mui/icons-material/Verified';
import { useRouter } from 'next/navigation';

import PermissionGuard from '@/components/auth/PermissionGuard';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import StatsCard from '@/components/shared/StatsCard';
import RequerimientoFormDialog from '@/components/requerimientos/RequerimientoFormDialog';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { requerimientoService } from '@/services/requerimientoService';
import { proveedorService } from '@/services/proveedorService';
import {
  CatalogosRequerimiento,
  DetalleRequerimiento,
  ESTADOS_COORDINADOR,
  EstadoCoordinador,
  Requerimiento,
  RequerimientoFormInput,
} from '@/types/requerimiento';
import { Proveedor } from '@/types/proveedor';
import { styles } from '@/theme/styles';

interface PageProps {
  params: {
    id: string;
  };
}

interface FlatItemRow {
  rq: Requerimiento;
  item: DetalleRequerimiento;
  total: number;
  year: string;
  month: string;
}

const MONTH_NAMES_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function getCoordinatorStatusColor(
  status: EstadoCoordinador
): 'default' | 'info' | 'warning' | 'success' | 'error' {
  switch (status) {
    case 'Pagado':
      return 'success';
    case 'Tiene OP':
      return 'info';
    case 'Rechazado':
      return 'error';
    case 'Enviado':
    default:
      return 'warning';
  }
}

function formatMoney(amount: number, moneda: string): string {
  const symbol = moneda === 'Dólares' ? 'US$' : 'S/';
  return `${symbol} ${amount.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function GenerarRequerimientoScreen({ params }: PageProps) {
  const router = useRouter();
  const projectId = Number(params.id);
  const { user, fullName, getRequerimientoRole } = useAuth();
  const { currentProject, selectProjectById } = useProject();

  const reqRole = getRequerimientoRole(projectId);
  const isGeneral = reqRole === 'administracion_general';
  const canManageRq = isGeneral || reqRole === 'administracion_requerimiento';
  const canManageCoordinatorStatus = isGeneral || reqRole === 'coordinador_requerimiento';

  // Datos principales
  const [requerimientos, setRequerimientos] = useState<Requerimiento[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosRequerimiento>({
    especialidades: [],
    naturalezas: [],
    unidades: [],
  });
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [alertInfo, setAlertInfo] = useState<{
    severity: 'success' | 'error' | 'info' | 'warning';
    message: string;
  } | null>(null);

  // Navegación interna y expansión
  const [viewTab, setViewTab] = useState<'requerimientos' | 'items'>('requerimientos');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  // Filtros inspirados en el panel BI
  const [selectedNaturalezaId, setSelectedNaturalezaId] = useState<number | 'ALL'>('ALL');
  const [filterNumRq, setFilterNumRq] = useState<string>('ALL');
  const [filterEstadoAdmin, setFilterEstadoAdmin] = useState<'ALL' | 'borrador' | 'aprobado'>('ALL');
  const [filterEstadoCoord, setFilterEstadoCoord] = useState<string>('ALL');
  const [filterProveedor, setFilterProveedor] = useState<Proveedor | null>(null);
  const [filterRucDni, setFilterRucDni] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  // Modales
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingRq, setEditingRq] = useState<Requerimiento | null>(null);
  const [approvingRq, setApprovingRq] = useState<Requerimiento | null>(null);
  const [deletingRq, setDeletingRq] = useState<Requerimiento | null>(null);

  useEffect(() => {
    selectProjectById(projectId);
  }, [projectId, selectProjectById]);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setAlertInfo(null);
    try {
      const [rqList, catData, provList] = await Promise.all([
        requerimientoService.getByProject(projectId),
        requerimientoService.getCatalogos(),
        proveedorService.getAll(),
      ]);
      setRequerimientos(rqList);
      setCatalogos(catData);
      setProveedores(provList);
    } catch (err: any) {
      console.error('Error cargando requerimientos:', err);
      setAlertInfo({
        severity: 'error',
        message:
          err?.message ||
          'No se pudieron cargar los requerimientos. Verifica que los scripts SQL de Requerimientos y RLS estén ejecutados en Supabase.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Naturalezas presentes en los requerimientos del proyecto (si no hay aún, muestra el catálogo completo)
  const naturalezasFiltro = useMemo(() => {
    const usedIds = new Set<number>();
    requerimientos.forEach((rq) => {
      (rq.Detalle_Requerimiento || []).forEach((it) => {
        if (it.ID_Naturaleza) usedIds.add(it.ID_Naturaleza);
      });
    });

    if (usedIds.size === 0) return catalogos.naturalezas;
    return catalogos.naturalezas.filter((n) => usedIds.has(n.ID_Naturaleza));
  }, [requerimientos, catalogos.naturalezas]);

  // Aplicación de filtros sobre requerimientos y sus ítems
  const { filteredRequerimientos, filteredFlatItems } = useMemo(() => {
    const rucQuery = filterRucDni.trim().toLowerCase();

    const matchedRqs: Requerimiento[] = [];
    const flatRows: FlatItemRow[] = [];

    for (const rq of requerimientos) {
      // Filtros de cabecera
      if (filterNumRq !== 'ALL' && String(rq.Numero_Requerimiento) !== filterNumRq) {
        continue;
      }
      if (filterEstadoAdmin === 'borrador' && rq.Estado_Admin !== false) {
        continue;
      }
      if (filterEstadoAdmin === 'aprobado' && rq.Estado_Admin !== true) {
        continue;
      }
      if (filterEstadoCoord !== 'ALL' && rq.Estado_Coordinador !== filterEstadoCoord) {
        continue;
      }

      const createdDate = rq.Fecha_Creacion ? new Date(rq.Fecha_Creacion) : null;
      const isoDate = createdDate && !Number.isNaN(createdDate.getTime())
        ? createdDate.toISOString().slice(0, 10)
        : '';

      if (filterDateFrom && isoDate && isoDate < filterDateFrom) {
        continue;
      }
      if (filterDateTo && isoDate && isoDate > filterDateTo) {
        continue;
      }

      // Filtros de ítems (Naturaleza, Proveedor, RUC/DNI)
      const allItems = rq.Detalle_Requerimiento || [];
      const matchingItems = allItems.filter((it) => {
        if (selectedNaturalezaId !== 'ALL' && it.ID_Naturaleza !== selectedNaturalezaId) {
          return false;
        }
        if (filterProveedor?.ID_Proveedor && it.ID_Proveedor !== filterProveedor.ID_Proveedor) {
          return false;
        }
        if (rucQuery) {
          const provRuc = (it.Proveedor?.RUC || '').toLowerCase();
          const provName = (it.Proveedor?.Nombre_Proveedor || '').toLowerCase();
          if (!provRuc.includes(rucQuery) && !provName.includes(rucQuery)) {
            return false;
          }
        }
        return true;
      });

      const hasItemLevelFilter =
        selectedNaturalezaId !== 'ALL' || Boolean(filterProveedor) || Boolean(rucQuery);

      if (hasItemLevelFilter && matchingItems.length === 0) {
        continue;
      }

      const itemsToShow = hasItemLevelFilter ? matchingItems : allItems;
      matchedRqs.push({
        ...rq,
        Detalle_Requerimiento: itemsToShow,
      });

      const year =
        createdDate && !Number.isNaN(createdDate.getTime())
          ? String(createdDate.getFullYear())
          : '-';
      const month =
        createdDate && !Number.isNaN(createdDate.getTime())
          ? MONTH_NAMES_ES[createdDate.getMonth()] || '-'
          : '-';

      itemsToShow.forEach((item) => {
        const total = (Number(item.Cantidad) || 0) * (Number(item.Precio_Unitario) || 0);
        flatRows.push({ rq, item, total, year, month });
      });
    }

    return {
      filteredRequerimientos: matchedRqs,
      filteredFlatItems: flatRows,
    };
  }, [
    requerimientos,
    selectedNaturalezaId,
    filterNumRq,
    filterEstadoAdmin,
    filterEstadoCoord,
    filterProveedor,
    filterRucDni,
    filterDateFrom,
    filterDateTo,
  ]);

  // KPIs calculados sobre la selección filtrada
  const kpis = useMemo(() => {
    let totalSoles = 0;
    let totalDolares = 0;

    filteredFlatItems.forEach((row) => {
      if (row.rq.Moneda === 'Dólares') {
        totalDolares += row.total;
      } else {
        totalSoles += row.total;
      }
    });

    const aprobadosCount = filteredRequerimientos.filter((r) => r.Estado_Admin).length;
    const borradoresCount = filteredRequerimientos.length - aprobadosCount;

    return {
      totalRqs: filteredRequerimientos.length,
      totalSoles,
      totalDolares,
      aprobadosCount,
      borradoresCount,
    };
  }, [filteredRequerimientos, filteredFlatItems]);

  const handleClearFilters = () => {
    setSelectedNaturalezaId('ALL');
    setFilterNumRq('ALL');
    setFilterEstadoAdmin('ALL');
    setFilterEstadoCoord('ALL');
    setFilterProveedor(null);
    setFilterRucDni('');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  const toggleExpand = (idRq: number) => {
    setExpandedIds((prev) => ({ ...prev, [idRq]: !prev[idRq] }));
  };

  const handleOpenCreate = () => {
    setEditingRq(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (rq: Requerimiento) => {
    if (rq.Estado_Admin && !isGeneral) return;
    setEditingRq(rq);
    setFormOpen(true);
  };

  const handleSaveRq = async (input: RequerimientoFormInput, editingId?: number) => {
    setSaving(true);
    try {
      if (editingId) {
        await requerimientoService.update(editingId, input);
        setAlertInfo({
          severity: 'success',
          message: 'Requerimiento actualizado correctamente.',
        });
      } else {
        await requerimientoService.create(input);
        setAlertInfo({
          severity: 'success',
          message: 'Requerimiento creado correctamente.',
        });
      }
      setFormOpen(false);
      setEditingRq(null);
      await fetchAllData();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmApprove = async () => {
    if (!approvingRq?.ID_Requerimiento) return;
    try {
      await requerimientoService.approve(approvingRq.ID_Requerimiento);
      setAlertInfo({
        severity: 'success',
        message: `RQ-${approvingRq.Numero_Requerimiento} aprobado. Quedó bloqueado para edición y disponible para el Coordinador.`,
      });
      await fetchAllData();
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.message || 'No se pudo aprobar el requerimiento.',
      });
    } finally {
      setApprovingRq(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRq?.ID_Requerimiento) return;
    try {
      await requerimientoService.delete(deletingRq.ID_Requerimiento);
      setAlertInfo({
        severity: 'success',
        message: `RQ-${deletingRq.Numero_Requerimiento} eliminado correctamente.`,
      });
      await fetchAllData();
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.message || 'No se pudo eliminar el requerimiento.',
      });
    } finally {
      setDeletingRq(null);
    }
  };

  const handleChangeCoordinatorStatus = async (
    rq: Requerimiento,
    newStatus: EstadoCoordinador
  ) => {
    if (!rq.ID_Requerimiento || !rq.Estado_Admin) return;
    try {
      await requerimientoService.updateEstadoCoordinador(rq.ID_Requerimiento, newStatus);
      setRequerimientos((prev) =>
        prev.map((item) =>
          item.ID_Requerimiento === rq.ID_Requerimiento
            ? { ...item, Estado_Coordinador: newStatus }
            : item
        )
      );
      setAlertInfo({
        severity: 'success',
        message: `Estado de RQ-${rq.Numero_Requerimiento} actualizado a "${newStatus}".`,
      });
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.message || 'No se pudo actualizar el estado del coordinador.',
      });
    }
  };

  const roleBadgeLabel =
    reqRole === 'administracion_general'
      ? 'Administración General'
      : reqRole === 'administracion_requerimiento'
      ? 'Admin. de Requerimiento'
      : reqRole === 'coordinador_requerimiento'
      ? 'Coordinador de Requerimiento'
      : '';

  const projectName = currentProject?.Nombre_Proyecto || `Proyecto ${projectId}`;
  const solicitanteDisplay = fullName || user?.email || 'Sin nombre en Detalle_Usuario';

  return (
    <PermissionGuard requiredRole="requerimientos" projectId={projectId}>
      <Box>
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
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="overline" sx={styles.inline.s159}>
                REQUERIMIENTOS — {projectName}
              </Typography>
              {roleBadgeLabel && (
                <Chip size="small" label={roleBadgeLabel} color="secondary" variant="outlined" />
              )}
            </Stack>
            <Typography sx={styles.typography.h1}>Generar Requerimiento</Typography>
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
            {canManageRq && (
              <Button
                startIcon={<AddIcon />}
                onClick={handleOpenCreate}
                sx={styles.components.buttonPrimary}
              >
                Nuevo Requerimiento
              </Button>
            )}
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

        {canManageRq && !fullName && (
          <Alert severity="warning" sx={{ mb: 2.5 }}>
            Tu cuenta aún no tiene Nombre y Apellido en <b>Detalle_Usuario</b>. Registra tu perfil en esa tabla para que aparezca tu nombre completo como Solicitante.
          </Alert>
        )}

        {/* Barra superior de filtros rápidos por Naturaleza (estilo BI) */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF',
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontWeight: 700, color: styles.palette.slateLight, display: 'block', mb: 1 }}
          >
            NATURALEZA
          </Typography>
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              overflowX: 'auto',
              pb: 0.5,
            }}
          >
            <Chip
              label="TODAS"
              clickable
              color={selectedNaturalezaId === 'ALL' ? 'primary' : 'default'}
              variant={selectedNaturalezaId === 'ALL' ? 'filled' : 'outlined'}
              onClick={() => setSelectedNaturalezaId('ALL')}
              sx={{ fontWeight: 700, flexShrink: 0 }}
            />
            {naturalezasFiltro.map((nat) => {
              const active = selectedNaturalezaId === nat.ID_Naturaleza;
              return (
                <Chip
                  key={nat.ID_Naturaleza}
                  label={nat.Nombre}
                  clickable
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  onClick={() =>
                    setSelectedNaturalezaId(active ? 'ALL' : nat.ID_Naturaleza)
                  }
                  sx={{ fontWeight: active ? 700 : 500, flexShrink: 0 }}
                />
              );
            })}
          </Box>
        </Paper>

        {/* Tarjetas KPI (N° de RQ, Total Soles, Total Dólares, Aprobados/Borradores) */}
        <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="N° de RQ"
              value={kpis.totalRqs}
              icon={<AssignmentIcon sx={{ color: '#7C3AED' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Total Soles"
              value={`S/ ${kpis.totalSoles.toLocaleString('es-PE', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              icon={<AccountBalanceWalletIcon sx={{ color: '#0284C7' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Total Dólares"
              value={`US$ ${kpis.totalDolares.toLocaleString('es-PE', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              icon={<AttachMoneyIcon sx={{ color: '#16A34A' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Aprobados / Borradores"
              value={`${kpis.aprobadosCount} / ${kpis.borradoresCount}`}
              icon={<VerifiedIcon sx={{ color: '#EA580C' }} />}
            />
          </Grid>
        </Grid>

        {/* Panel de filtros detallados (estilo BI) */}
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
            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="N° RQ"
                value={filterNumRq}
                onChange={(e) => setFilterNumRq(e.target.value)}
              >
                <MenuItem value="ALL">Todos</MenuItem>
                {requerimientos.map((rq) => (
                  <MenuItem
                    key={rq.ID_Requerimiento}
                    value={String(rq.Numero_Requerimiento)}
                  >
                    RQ-{rq.Numero_Requerimiento}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado Admin"
                value={filterEstadoAdmin}
                onChange={(e) => setFilterEstadoAdmin(e.target.value as any)}
              >
                <MenuItem value="ALL">Todos</MenuItem>
                <MenuItem value="borrador">Borrador</MenuItem>
                <MenuItem value="aprobado">Aprobado</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado Coordinador"
                value={filterEstadoCoord}
                onChange={(e) => setFilterEstadoCoord(e.target.value)}
              >
                <MenuItem value="ALL">Todos</MenuItem>
                {ESTADOS_COORDINADOR.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Autocomplete
                size="small"
                options={proveedores}
                value={filterProveedor}
                onChange={(_e, val) => setFilterProveedor(val)}
                getOptionLabel={(opt) =>
                  `${opt.Nombre_Proveedor}${opt.RUC ? ` (${opt.RUC})` : ''}`
                }
                isOptionEqualToValue={(opt, val) => opt.ID_Proveedor === val.ID_Proveedor}
                filterOptions={(options, state) => {
                  const q = state.inputValue.trim().toLowerCase();
                  if (!q) return options;
                  return options.filter(
                    (opt) =>
                      (opt.Nombre_Proveedor || '').toLowerCase().includes(q) ||
                      (opt.RUC || '').toLowerCase().includes(q)
                  );
                }}
                renderInput={(params) => (
                  <TextField {...params} label="Proveedor (Nombre o DNI/RUC)" />
                )}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="RUC / DNI"
                placeholder="Buscar por documento..."
                value={filterRucDni}
                onChange={(e) => setFilterRucDni(e.target.value)}
              />
            </Grid>

            <Grid item xs={6} sm={4} md={2.5}>
              <TextField
                fullWidth
                size="small"
                label="Fecha Desde"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
              />
            </Grid>

            <Grid item xs={6} sm={4} md={2.5}>
              <TextField
                fullWidth
                size="small"
                label="Fecha Hasta"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
              />
            </Grid>

            <Grid item xs={6} sm={4} md={2.5}>
              <TextField
                fullWidth
                size="small"
                label="OP (Orden de Pago)"
                value="Próximamente"
                disabled
              />
            </Grid>

            <Grid item xs={6} sm={12} md={4.5} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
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

        {/* Selector de vista: por Requerimiento vs tabla plana de Ítems (BI) */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={viewTab} onChange={(_e, val) => setViewTab(val)}>
            <Tab
              label={`Por Requerimiento (${filteredRequerimientos.length})`}
              value="requerimientos"
            />
            <Tab
              label={`Seguimiento de Ítems (${filteredFlatItems.length})`}
              value="items"
            />
          </Tabs>
        </Box>

        {loading ? (
          <Box sx={styles.layout.centeredLoader}>
            <CircularProgress />
          </Box>
        ) : viewTab === 'requerimientos' ? (
          <TableContainer component={Paper} sx={styles.components.tableContainer}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={styles.components.tableHeaderCell} width={48} />
                  <TableCell sx={styles.components.tableHeaderCell}>N° RQ</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Fecha</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Solicitante</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Ítems</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Moneda</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Estado Admin</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Estado Coordinador</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Observación</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell} align="right">
                    Acciones
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRequerimientos.map((rq) => {
                  const idRq = rq.ID_Requerimiento || 0;
                  const isOpen = Boolean(expandedIds[idRq]);
                  const itemsList = rq.Detalle_Requerimiento || [];
                  const rqTotal = itemsList.reduce(
                    (sum, it) => sum + (Number(it.Cantidad) || 0) * (Number(it.Precio_Unitario) || 0),
                    0
                  );
                  const dateFormatted = rq.Fecha_Creacion
                    ? new Date(rq.Fecha_Creacion).toLocaleDateString('es-PE')
                    : '-';
                  const canEditThisRq = canManageRq && !rq.Estado_Admin;

                  return (
                    <React.Fragment key={idRq}>
                      <TableRow hover>
                        <TableCell sx={styles.components.tableCell}>
                          <IconButton size="small" onClick={() => toggleExpand(idRq)}>
                            {isOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                          </IconButton>
                        </TableCell>
                        <TableCell sx={{ ...styles.components.tableCell, fontWeight: 700 }}>
                          RQ-{rq.Numero_Requerimiento}
                        </TableCell>
                        <TableCell sx={styles.components.tableCell}>{dateFormatted}</TableCell>
                        <TableCell sx={styles.components.tableCell}>
                          {rq.Solicitante || '-'}
                        </TableCell>
                        <TableCell sx={styles.components.tableCell}>
                          <Chip size="small" label={itemsList.length} variant="outlined" />
                        </TableCell>
                        <TableCell sx={styles.components.tableCell}>{rq.Moneda}</TableCell>
                        <TableCell
                          sx={{ ...styles.components.tableCell, fontWeight: 700 }}
                          align="right"
                        >
                          {formatMoney(rqTotal, rq.Moneda)}
                        </TableCell>
                        <TableCell sx={styles.components.tableCell}>
                          <Chip
                            size="small"
                            label={rq.Estado_Admin ? 'Aprobado' : 'Borrador'}
                            color={rq.Estado_Admin ? 'success' : 'default'}
                            variant={rq.Estado_Admin ? 'filled' : 'outlined'}
                          />
                        </TableCell>
                        <TableCell sx={styles.components.tableCell}>
                          {canManageCoordinatorStatus && rq.Estado_Admin ? (
                            <TextField
                              select
                              size="small"
                              value={rq.Estado_Coordinador}
                              onChange={(e) =>
                                handleChangeCoordinatorStatus(
                                  rq,
                                  e.target.value as EstadoCoordinador
                                )
                              }
                              sx={{ minWidth: 135 }}
                            >
                              {ESTADOS_COORDINADOR.map((st) => (
                                <MenuItem key={st} value={st}>
                                  {st}
                                </MenuItem>
                              ))}
                            </TextField>
                          ) : (
                            <Tooltip
                              title={
                                !rq.Estado_Admin && canManageCoordinatorStatus
                                  ? 'Solo se puede cambiar el estado cuando el RQ esté Aprobado'
                                  : ''
                              }
                            >
                              <Chip
                                size="small"
                                label={rq.Estado_Coordinador}
                                color={getCoordinatorStatusColor(rq.Estado_Coordinador)}
                                variant={rq.Estado_Admin ? 'filled' : 'outlined'}
                              />
                            </Tooltip>
                          )}
                        </TableCell>
                        <TableCell
                          sx={{
                            ...styles.components.tableCell,
                            maxWidth: 220,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <Tooltip title={rq.Observacion || ''}>
                            <span>{rq.Observacion || '—'}</span>
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={styles.components.tableCell} align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            {canEditThisRq && (
                              <>
                                <Tooltip title="Editar borrador">
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    onClick={() => handleOpenEdit(rq)}
                                  >
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Aprobar requerimiento">
                                  <IconButton
                                    size="small"
                                    color="success"
                                    onClick={() => setApprovingRq(rq)}
                                  >
                                    <CheckCircleOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Eliminar borrador">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => setDeletingRq(rq)}
                                  >
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                            {!canEditThisRq && (
                              <Typography variant="caption" color="text.secondary">
                                {rq.Estado_Admin ? 'Bloqueado' : 'Solo lectura'}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>

                      {/* Detalle desplegable de ítems del requerimiento */}
                      <TableRow>
                        <TableCell colSpan={11} sx={{ py: 0, backgroundColor: '#F8FAFC' }}>
                          <Collapse in={isOpen} timeout="auto" unmountOnExit>
                            <Box sx={{ p: 2 }}>
                              {rq.Observacion && (
                                <Box sx={{ mb: 1.5 }}>
                                  <Typography
                                    variant="caption"
                                    sx={{ fontWeight: 700, color: styles.palette.slateLight }}
                                  >
                                    OBSERVACIÓN:
                                  </Typography>
                                  <Typography variant="body2">{rq.Observacion}</Typography>
                                  <Divider sx={{ mt: 1 }} />
                                </Box>
                              )}
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 700, mb: 1, color: styles.palette.navy }}
                              >
                                Detalle de Ítems — RQ-{rq.Numero_Requerimiento}
                              </Typography>
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Especialidad</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Naturaleza</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Descripción</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }} align="right">
                                      Cant.
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Und.</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }} align="right">
                                      P. Unit.
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }} align="right">
                                      Total
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>Proveedor</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>DNI / RUC</TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>OP</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {itemsList.map((it, idx) => {
                                    const itemTotal =
                                      (Number(it.Cantidad) || 0) *
                                      (Number(it.Precio_Unitario) || 0);
                                    return (
                                      <TableRow key={it.ID_DetalleRequerimiento || idx}>
                                        <TableCell>{it.Numero_Item || idx + 1}</TableCell>
                                        <TableCell>{it.Especialidad?.Nombre || '-'}</TableCell>
                                        <TableCell>{it.Naturaleza?.Nombre || '-'}</TableCell>
                                        <TableCell>{it.Descripcion}</TableCell>
                                        <TableCell align="right">{it.Cantidad}</TableCell>
                                        <TableCell>{it.Unidad?.Nombre || '-'}</TableCell>
                                        <TableCell align="right">
                                          {Number(it.Precio_Unitario).toLocaleString('es-PE', {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                          })}
                                        </TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                                          {formatMoney(itemTotal, rq.Moneda)}
                                        </TableCell>
                                        <TableCell>
                                          {it.Proveedor?.Nombre_Proveedor || '-'}
                                        </TableCell>
                                        <TableCell>{it.Proveedor?.RUC || '-'}</TableCell>
                                        <TableCell>—</TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  );
                })}

                {filteredRequerimientos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={styles.inline.s118}>
                      No hay requerimientos registrados que coincidan con los filtros actuales.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          /* Vista plana de ítems (estilo tabla Power BI) */
          <TableContainer component={Paper} sx={styles.components.tableContainer}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={styles.components.tableHeaderCell}>N° REQ</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Estado Admin</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Estado Coord.</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>OP</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Especialidad</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Naturaleza</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Descripción</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell} align="right">
                    Cantidad
                  </TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Und.</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell} align="right">
                    Precio Unit.
                  </TableCell>
                  <TableCell sx={styles.components.tableHeaderCell} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Moneda</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Proveedor</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>DNI / RUC</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Solicitante</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Año</TableCell>
                  <TableCell sx={styles.components.tableHeaderCell}>Mes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredFlatItems.map((row, index) => (
                  <TableRow
                    key={`${row.rq.ID_Requerimiento}-${row.item.ID_DetalleRequerimiento || index}`}
                    hover
                  >
                    <TableCell sx={{ ...styles.components.tableCell, fontWeight: 700 }}>
                      RQ-{row.rq.Numero_Requerimiento}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      <Chip
                        size="small"
                        label={row.rq.Estado_Admin ? 'Aprobado' : 'Borrador'}
                        color={row.rq.Estado_Admin ? 'success' : 'default'}
                        variant={row.rq.Estado_Admin ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      <Chip
                        size="small"
                        label={row.rq.Estado_Coordinador}
                        color={getCoordinatorStatusColor(row.rq.Estado_Coordinador)}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>—</TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.item.Especialidad?.Nombre || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.item.Naturaleza?.Nombre || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>{row.item.Descripcion}</TableCell>
                    <TableCell sx={styles.components.tableCell} align="right">
                      {Number(row.item.Cantidad).toLocaleString('es-PE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.item.Unidad?.Nombre || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell} align="right">
                      {Number(row.item.Precio_Unitario).toLocaleString('es-PE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell
                      sx={{ ...styles.components.tableCell, fontWeight: 700 }}
                      align="right"
                    >
                      {row.total.toLocaleString('es-PE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>{row.rq.Moneda}</TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.item.Proveedor?.Nombre_Proveedor || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.item.Proveedor?.RUC || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>
                      {row.rq.Solicitante || '-'}
                    </TableCell>
                    <TableCell sx={styles.components.tableCell}>{row.year}</TableCell>
                    <TableCell sx={styles.components.tableCell}>{row.month}</TableCell>
                  </TableRow>
                ))}

                {filteredFlatItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={17} align="center" sx={styles.inline.s118}>
                      No hay ítems que coincidan con los filtros seleccionados.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Modal de creación / edición de Requerimiento */}
        <RequerimientoFormDialog
          open={formOpen}
          projectId={projectId}
          projectName={projectName}
          userId={user?.id || ''}
          solicitanteName={solicitanteDisplay}
          catalogos={catalogos}
          proveedores={proveedores}
          editingRq={editingRq}
          saving={saving}
          onClose={() => {
            setFormOpen(false);
            setEditingRq(null);
          }}
          onSave={handleSaveRq}
        />

        {/* Confirmación de aprobación */}
        <ConfirmDialog
          open={Boolean(approvingRq)}
          title={`Aprobar RQ-${approvingRq?.Numero_Requerimiento ?? ''}`}
          message="Una vez aprobado este requerimiento, el administrador del proyecto ya no podrá editarlo ni eliminarlo y quedará habilitado para que el Coordinador gestione su estado. ¿Deseas aprobarlo ahora?"
          onConfirm={handleConfirmApprove}
          onCancel={() => setApprovingRq(null)}
        />

        {/* Confirmación de eliminación */}
        <ConfirmDialog
          open={Boolean(deletingRq)}
          title={`Eliminar RQ-${deletingRq?.Numero_Requerimiento ?? ''}`}
          message="¿Estás seguro de que deseas eliminar este borrador de requerimiento y todos sus ítems? Esta acción no se puede deshacer."
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingRq(null)}
        />
      </Box>
    </PermissionGuard>
  );
}
