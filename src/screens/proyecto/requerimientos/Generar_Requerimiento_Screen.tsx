'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CommentOutlinedIcon from '@mui/icons-material/CommentOutlined';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import VerifiedIcon from '@mui/icons-material/Verified';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import { useRouter } from 'next/navigation';

import PermissionGuard from '@/components/auth/PermissionGuard';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import FotoPreviewDialog from '@/components/shared/FotoPreviewDialog';
import StatsCard from '@/components/shared/StatsCard';
import RequerimientoFormDialog from '@/components/requerimientos/RequerimientoFormDialog';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { requerimientoService } from '@/services/requerimientoService';
import { proveedorService } from '@/services/proveedorService';
import { getUserAssetsDownloadUrl } from '@/lib/storageHelper';
import {
  CatalogosRequerimiento,
  DetalleRequerimiento,
  ESTADOS_COORDINADOR,
  ESTADOS_COORDINADOR_AUTOMATICOS,
  ESTADOS_REQUERIMIENTO,
  ESTADOS_REQUERIMIENTO_FORM,
  ESTADOS_SEGUIMIENTO_COORDINADOR,
  EstadoCoordinador,
  EstadoRequerimiento,
  Requerimiento,
  RequerimientoFormInput,
} from '@/types/requerimiento';
import { Proveedor } from '@/types/proveedor';
import { formatCurrency } from '@/constants/monedas';
import { formatDatePE } from '@/utils/formatters';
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
  dateFormatted: string;
}

interface CommentDialogState {
  open: boolean;
  rqNumber: number;
  item: DetalleRequerimiento | null;
  targetStatus?: EstadoCoordinador;
  requireComment: boolean;
}

function getRequerimientoStatusColor(
  status: EstadoRequerimiento
): 'default' | 'success' | 'error' {
  switch (status) {
    case 'Aprobado':
      return 'success';
    case 'Eliminado':
      return 'error';
    case 'Borrador':
    default:
      return 'default';
  }
}

function getCoordinatorStatusColor(
  status: EstadoCoordinador
): 'default' | 'info' | 'warning' | 'success' | 'secondary' {
  switch (status) {
    case 'Pagado':
      return 'success';
    case 'Tiene OP':
      return 'info';
    case 'Coordinado':
      return 'secondary';
    case 'Enviado':
      return 'default';
    case 'Pendiente':
    default:
      return 'warning';
  }
}

function getOpEstadoColor(
  status?: 'Por Pagar' | 'Pagada' | 'Cancelada' | null
): 'warning' | 'success' | 'error' | 'default' {
  switch (status) {
    case 'Pagada':
      return 'success';
    case 'Cancelada':
      return 'error';
    case 'Por Pagar':
      return 'warning';
    default:
      return 'default';
  }
}

export default function GenerarRequerimientoScreen({ params }: PageProps) {
  const router = useRouter();
  const projectId = Number(params.id);
  const { user, fullName, getRequerimientoRole } = useAuth();
  const { currentProject, selectProjectById } = useProject();

  const reqRole = getRequerimientoRole(projectId);
  const isGeneral = reqRole === 'administracion_general';
  const isCoordinatorOnly = reqRole === 'coordinador_requerimiento';
  const canManageRq = isGeneral || reqRole === 'administracion_requerimiento';
  const canManageCoordinatorStatus = isGeneral || isCoordinatorOnly;
  // El administrador del proyecto (administracion_requerimiento) no puede ver ni editar comentarios del coordinador
  const canSeeCoordinatorComments = canManageCoordinatorStatus;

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

  // Pestaña inicial: el coordinador entra primero a Seguimiento de Ítems
  const [viewTab, setViewTab] = useState<'requerimientos' | 'items'>(
    isCoordinatorOnly ? 'items' : 'requerimientos'
  );
  const initializedTabRef = useRef<boolean>(false);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  // Filtros inspirados en el panel BI
  const [selectedNaturalezaId, setSelectedNaturalezaId] = useState<number | 'ALL'>('ALL');
  const [filterNumRq, setFilterNumRq] = useState<string>('ALL');
  const [filterEstadoReq, setFilterEstadoReq] = useState<'ALL' | EstadoRequerimiento>('ALL');
  const [filterEstadoCoord, setFilterEstadoCoord] = useState<string>('ALL');
  const [filterProveedor, setFilterProveedor] = useState<Proveedor | null>(null);
  const [filterRucDni, setFilterRucDni] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [filterOp, setFilterOp] = useState<string>('ALL');

  // Modales de cabecera
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingRq, setEditingRq] = useState<Requerimiento | null>(null);
  const [approvingRq, setApprovingRq] = useState<Requerimiento | null>(null);
  const [deletingRq, setDeletingRq] = useState<Requerimiento | null>(null);
  const [validatingAlertKey, setValidatingAlertKey] = useState<string | null>(null);
  const [previewVoucher, setPreviewVoucher] = useState<{
    open: boolean;
    title: string;
    url: string | null;
  }>({ open: false, title: '', url: null });

  // Modal de comentario del coordinador por ítem
  const [commentDialog, setCommentDialog] = useState<CommentDialogState>({
    open: false,
    rqNumber: 0,
    item: null,
    requireComment: false,
  });
  const [commentDraft, setCommentDraft] = useState<string>('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [savingComment, setSavingComment] = useState<boolean>(false);

  useEffect(() => {
    selectProjectById(projectId);
  }, [projectId, selectProjectById]);

  useEffect(() => {
    if (!initializedTabRef.current && reqRole) {
      setViewTab(reqRole === 'coordinador_requerimiento' ? 'items' : 'requerimientos');
      initializedTabRef.current = true;
    }
  }, [reqRole]);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setAlertInfo(null);
    try {
      const [rqList, catData, provList] = await Promise.all([
        requerimientoService.getByProject(projectId, {
          onlyApproved: isCoordinatorOnly,
          includeCoordinatorComments: canSeeCoordinatorComments,
        }),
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
          'No se pudieron cargar los requerimientos. Verifica que los scripts SQL de Requerimientos estén ejecutados en Supabase.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectId, isCoordinatorOnly, canSeeCoordinatorComments]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Al cambiar a Seguimiento de Ítems, restablece filtros no aplicables según el rol
  const handleTabChange = (_e: React.SyntheticEvent, nextTab: 'requerimientos' | 'items') => {
    setViewTab(nextTab);
    if (nextTab === 'items') {
      if (
        isCoordinatorOnly &&
        filterEstadoCoord !== 'ALL' &&
        !ESTADOS_SEGUIMIENTO_COORDINADOR.includes(filterEstadoCoord as EstadoCoordinador)
      ) {
        setFilterEstadoCoord('ALL');
      }
      if (filterEstadoReq !== 'ALL') {
        setFilterEstadoReq('ALL');
      }
    }
  };

  // Naturalezas presentes en los requerimientos del proyecto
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

  // OPs disponibles en el proyecto para el filtro OP
  const availableOpIds = useMemo(() => {
    const set = new Set<number>();
    requerimientos.forEach((rq) => {
      (rq.Detalle_Requerimiento || []).forEach((it) => {
        (it.OP_Ids || []).forEach((id) => set.add(id));
      });
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [requerimientos]);

  // Alertas pendientes (no validadas) por metrado o precio unitario superado en OPs activas
  const pendingOpAlerts = useMemo(() => {
    const alerts: Array<{
      key: string;
      rqNumber: number;
      itemNumber: number;
      descripcion: string;
      moneda: Requerimiento['Moneda'];
      unidad: string;
      solicitado: number;
      acumulado: number;
      precioRq: number;
      precioOp: number | null;
      alertaMetrado: boolean;
      alertaPrecio: boolean;
      metradoDetalleOpIds: number[];
      precioDetalleOpIds: number[];
      opIds: number[];
    }> = [];

    requerimientos.forEach((rq) => {
      if (rq.Estado_Requerimiento !== 'Aprobado') return;
      (rq.Detalle_Requerimiento || []).forEach((it) => {
        const alertaMetrado = Boolean(it.Alerta_Metrado_Pendiente);
        const alertaPrecio = Boolean(it.Alerta_Precio_Pendiente);
        if (alertaMetrado || alertaPrecio) {
          alerts.push({
            key: `${rq.ID_Requerimiento}-${it.ID_DetalleRequerimiento}`,
            rqNumber: rq.Numero_Requerimiento,
            itemNumber: it.Numero_Item,
            descripcion: it.Descripcion,
            moneda: rq.Moneda,
            unidad: it.Unidad?.Nombre || '',
            solicitado: Number(it.Cantidad) || 0,
            acumulado: Number(it.Cantidad_OP_Acumulada) || 0,
            precioRq: Number(it.Precio_Unitario) || 0,
            precioOp: it.Precio_Unitario_OP ?? null,
            alertaMetrado,
            alertaPrecio,
            metradoDetalleOpIds: it.Detalle_OP_Ids_Metrado_Pendiente || [],
            precioDetalleOpIds: it.Detalle_OP_Ids_Precio_Pendiente || [],
            opIds: it.OP_Ids || [],
          });
        }
      });
    });

    return alerts;
  }, [requerimientos]);

  // Aplicación de filtros sobre requerimientos e ítems
  const { filteredRequerimientos, filteredAllFlatItems, seguimientoFlatItems } = useMemo(() => {
    const rucQuery = filterRucDni.trim().toLowerCase();

    const matchedRqs: Requerimiento[] = [];
    const allFlatRows: FlatItemRow[] = [];
    const seguimientoRows: FlatItemRow[] = [];

    for (const rq of requerimientos) {
      // Defensa en cliente: el administrador no ve requerimientos eliminados y el coordinador solo ve Aprobados
      if (isCoordinatorOnly && rq.Estado_Requerimiento !== 'Aprobado') {
        continue;
      }
      if (!isGeneral && rq.Estado_Requerimiento === 'Eliminado') {
        continue;
      }
      if (isGeneral && filterEstadoReq === 'ALL' && rq.Estado_Requerimiento === 'Eliminado') {
        continue;
      }

      if (filterNumRq !== 'ALL' && String(rq.Numero_Requerimiento) !== filterNumRq) {
        continue;
      }
      if (!isCoordinatorOnly && filterEstadoReq !== 'ALL' && rq.Estado_Requerimiento !== filterEstadoReq) {
        continue;
      }

      const createdDate = rq.Fecha_Creacion ? new Date(rq.Fecha_Creacion) : null;
      const isoDate =
        createdDate && !Number.isNaN(createdDate.getTime())
          ? createdDate.toISOString().slice(0, 10)
          : '';

      if (filterDateFrom && isoDate && isoDate < filterDateFrom) {
        continue;
      }
      if (filterDateTo && isoDate && isoDate > filterDateTo) {
        continue;
      }

      const allItems = rq.Detalle_Requerimiento || [];
      const matchingItems = allItems.filter((it) => {
        const itemCoordStatus = it.Estado_Coordinador || 'Pendiente';
        if (filterEstadoCoord !== 'ALL' && itemCoordStatus !== filterEstadoCoord) {
          return false;
        }
        if (selectedNaturalezaId !== 'ALL' && it.ID_Naturaleza !== selectedNaturalezaId) {
          return false;
        }
        if (filterProveedor?.ID_Proveedor && it.ID_Proveedor !== filterProveedor.ID_Proveedor) {
          return false;
        }
        if (filterOp === 'NONE' && (it.OP_Ids || []).length > 0) {
          return false;
        }
        if (filterOp !== 'ALL' && filterOp !== 'NONE' && !(it.OP_Ids || []).includes(Number(filterOp))) {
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
        filterEstadoCoord !== 'ALL' ||
        selectedNaturalezaId !== 'ALL' ||
        filterOp !== 'ALL' ||
        Boolean(filterProveedor) ||
        Boolean(rucQuery);

      if (hasItemLevelFilter && matchingItems.length === 0) {
        continue;
      }

      const itemsToShow = hasItemLevelFilter ? matchingItems : allItems;
      const dateFormatted = formatDatePE(rq.Fecha_Creacion);

      matchedRqs.push({
        ...rq,
        Detalle_Requerimiento: itemsToShow,
      });

      itemsToShow.forEach((item) => {
        const total = (Number(item.Cantidad) || 0) * (Number(item.Precio_Unitario) || 0);
        const row: FlatItemRow = { rq, item, total, dateFormatted };
        allFlatRows.push(row);

        // Seguimiento de Ítems: siempre de requerimientos Aprobados.
        // El administrador ve todos los estados; el coordinador solo Pendiente, Coordinado y Tiene OP.
        const itemEstado = item.Estado_Coordinador || 'Pendiente';
        if (
          rq.Estado_Requerimiento === 'Aprobado' &&
          (!isCoordinatorOnly || ESTADOS_SEGUIMIENTO_COORDINADOR.includes(itemEstado))
        ) {
          seguimientoRows.push(row);
        }
      });
    }

    return {
      filteredRequerimientos: matchedRqs,
      filteredAllFlatItems: allFlatRows,
      seguimientoFlatItems: seguimientoRows,
    };
  }, [
    requerimientos,
    isGeneral,
    isCoordinatorOnly,
    selectedNaturalezaId,
    filterNumRq,
    filterEstadoReq,
    filterEstadoCoord,
    filterOp,
    filterProveedor,
    filterRucDni,
    filterDateFrom,
    filterDateTo,
  ]);

  // KPIs calculados según la pestaña activa
  const kpis = useMemo(() => {
    const activeRows = viewTab === 'items' ? seguimientoFlatItems : filteredAllFlatItems;

    let totalSoles = 0;
    let totalDolares = 0;
    let totalEuros = 0;
    const uniqueRqIds = new Set<number>();

    activeRows.forEach((row) => {
      if (filterEstadoReq !== 'Eliminado' && row.rq.Estado_Requerimiento === 'Eliminado') {
        return;
      }
      if (row.rq.ID_Requerimiento) uniqueRqIds.add(row.rq.ID_Requerimiento);
      if (row.rq.Moneda === 'Dólares') {
        totalDolares += row.total;
      } else if (row.rq.Moneda === 'Euros') {
        totalEuros += row.total;
      } else {
        totalSoles += row.total;
      }
    });

    const totalRqs =
      viewTab === 'items' ? uniqueRqIds.size : filteredRequerimientos.length;

    const aprobadosCount = filteredRequerimientos.filter(
      (r) => r.Estado_Requerimiento === 'Aprobado'
    ).length;
    const borradoresCount = filteredRequerimientos.filter(
      (r) => r.Estado_Requerimiento === 'Borrador'
    ).length;
    const eliminadosCount = requerimientos.filter(
      (r) => r.Estado_Requerimiento === 'Eliminado'
    ).length;

    const pendientesCount = seguimientoFlatItems.filter(
      (r) => r.item.Estado_Coordinador === 'Pendiente'
    ).length;
    const coordinadosCount = seguimientoFlatItems.filter(
      (r) => r.item.Estado_Coordinador === 'Coordinado'
    ).length;
    const tieneOpCount = seguimientoFlatItems.filter(
      (r) => r.item.Estado_Coordinador === 'Tiene OP'
    ).length;
    const pagadosCount = seguimientoFlatItems.filter(
      (r) => r.item.Estado_Coordinador === 'Pagado'
    ).length;

    return {
      totalRqs,
      totalSoles,
      totalDolares,
      totalEuros,
      aprobadosCount,
      borradoresCount,
      eliminadosCount,
      pendientesCount,
      coordinadosCount,
      tieneOpCount,
      pagadosCount,
    };
  }, [
    requerimientos,
    viewTab,
    filterEstadoReq,
    seguimientoFlatItems,
    filteredAllFlatItems,
    filteredRequerimientos,
  ]);

  const handleClearFilters = () => {
    setSelectedNaturalezaId('ALL');
    setFilterNumRq('ALL');
    setFilterEstadoReq('ALL');
    setFilterEstadoCoord('ALL');
    setFilterProveedor(null);
    setFilterRucDni('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setFilterOp('ALL');
  };

  const toggleExpand = (idRq: number) => {
    setExpandedIds((prev) => ({ ...prev, [idRq]: !prev[idRq] }));
  };

  const handleOpenCreate = () => {
    setEditingRq(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (rq: Requerimiento) => {
    if (rq.Estado_Requerimiento !== 'Borrador') return;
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
      await requerimientoService.updateEstadoRequerimiento(
        approvingRq.ID_Requerimiento,
        'Aprobado'
      );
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

  const handleValidateAlert = async (alertItem: (typeof pendingOpAlerts)[number]) => {
    setValidatingAlertKey(alertItem.key);
    try {
      await requerimientoService.validarAlertaItem({
        metradoDetalleOpIds: alertItem.metradoDetalleOpIds,
        precioDetalleOpIds: alertItem.precioDetalleOpIds,
      });
      setAlertInfo({
        severity: 'success',
        message: `Alerta de RQ-${alertItem.rqNumber} (Ítem #${alertItem.itemNumber}) validada correctamente.`,
      });
      await fetchAllData();
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.message || 'No se pudo validar la alerta.',
      });
    } finally {
      setValidatingAlertKey(null);
    }
  };

  // Actualiza localmente el ítem modificado para reflejar el cambio sin recargar toda la página
  const patchLocalItem = (
    idDetalle: number,
    updated: { Estado_Coordinador: EstadoCoordinador; Comentario_Coordinador: string | null }
  ) => {
    setRequerimientos((prev) =>
      prev.map((rq) => ({
        ...rq,
        Detalle_Requerimiento: (rq.Detalle_Requerimiento || []).map((it) =>
          it.ID_DetalleRequerimiento === idDetalle
            ? {
                ...it,
                Estado_Coordinador: updated.Estado_Coordinador,
                Comentario_Coordinador: updated.Comentario_Coordinador,
              }
            : it
        ),
      }))
    );
  };

  const handleOpenCommentDialog = (
    rq: Requerimiento,
    item: DetalleRequerimiento,
    options?: { targetStatus?: EstadoCoordinador; requireComment?: boolean }
  ) => {
    setCommentError(null);
    setCommentDraft(item.Comentario_Coordinador || '');
    setCommentDialog({
      open: true,
      rqNumber: rq.Numero_Requerimiento,
      item,
      targetStatus: options?.targetStatus,
      requireComment: Boolean(options?.requireComment || item.Estado_Coordinador === 'Coordinado'),
    });
  };

  const handleCloseCommentDialog = () => {
    if (savingComment) return;
    setCommentDialog({ open: false, rqNumber: 0, item: null, requireComment: false });
    setCommentDraft('');
    setCommentError(null);
  };

  const handleItemStatusChange = async (
    rq: Requerimiento,
    item: DetalleRequerimiento,
    newStatus: EstadoCoordinador
  ) => {
    if (!item.ID_DetalleRequerimiento || rq.Estado_Requerimiento !== 'Aprobado') return;
    if (newStatus === item.Estado_Coordinador) return;

    // Regla: 'Tiene OP' y 'Pagado' se actualizan únicamente de forma automática desde Órdenes de Pago
    if (ESTADOS_COORDINADOR_AUTOMATICOS.includes(newStatus)) {
      setAlertInfo({
        severity: 'warning',
        message:
          newStatus === 'Tiene OP'
            ? 'El estado "Tiene OP" no se puede asignar manualmente; cambia automáticamente cuando se genera una Orden de Pago.'
            : 'El estado "Pagado" no se puede asignar manualmente; cambia automáticamente cuando la Orden de Pago pasa a Pagada.',
      });
      return;
    }

    // Regla: cambiar manualmente a Coordinado solo se permite desde Pendiente y siempre obliga a ingresar comentario
    if (newStatus === 'Coordinado') {
      if (item.Estado_Coordinador !== 'Pendiente') {
        setAlertInfo({
          severity: 'warning',
          message: 'El cambio al estado "Coordinado" solo está permitido desde el estado "Pendiente".',
        });
        return;
      }
      handleOpenCommentDialog(rq, item, {
        targetStatus: 'Coordinado',
        requireComment: true,
      });
      return;
    }

    try {
      const updated = await requerimientoService.updateItemCoordinador(
        item.ID_DetalleRequerimiento,
        { Estado_Coordinador: newStatus }
      );
      patchLocalItem(item.ID_DetalleRequerimiento, updated);
      setAlertInfo({
        severity: 'success',
        message: `Ítem #${item.Numero_Item} de RQ-${rq.Numero_Requerimiento} actualizado a "${updated.Estado_Coordinador}".`,
      });
    } catch (err: any) {
      setAlertInfo({
        severity: 'error',
        message: err?.message || 'No se pudo actualizar el estado del ítem.',
      });
    }
  };

  const handleSaveComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetItem = commentDialog.item;
    if (!targetItem?.ID_DetalleRequerimiento) return;

    const trimmed = commentDraft.trim();
    if (commentDialog.requireComment && !trimmed) {
      setCommentError('Debes escribir un comentario para cambiar el estado a Coordinado.');
      return;
    }

    // Regla: si se agrega comentario y el ítem estaba en Pendiente, pasa automáticamente a Coordinado
    const shouldAutoCoordinate =
      targetItem.Estado_Coordinador === 'Pendiente' && trimmed.length > 0;
    const nextStatus =
      commentDialog.targetStatus ||
      (shouldAutoCoordinate ? 'Coordinado' : targetItem.Estado_Coordinador);

    setSavingComment(true);
    setCommentError(null);
    try {
      const updated = await requerimientoService.updateItemCoordinador(
        targetItem.ID_DetalleRequerimiento,
        {
          Estado_Coordinador: nextStatus,
          Comentario_Coordinador: trimmed || null,
        }
      );
      patchLocalItem(targetItem.ID_DetalleRequerimiento, updated);
      setAlertInfo({
        severity: 'success',
        message:
          updated.Estado_Coordinador === 'Coordinado' &&
          targetItem.Estado_Coordinador === 'Pendiente'
            ? `Comentario guardado. El ítem #${targetItem.Numero_Item} de RQ-${commentDialog.rqNumber} pasó automáticamente a "Coordinado".`
            : `Comentario del ítem #${targetItem.Numero_Item} de RQ-${commentDialog.rqNumber} actualizado.`,
      });
      handleCloseCommentDialog();
    } catch (err: any) {
      setCommentError(err?.message || 'No se pudo guardar el comentario.');
    } finally {
      setSavingComment(false);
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

  const nowrapHeaderCell = {
    ...styles.components.tableHeaderCell,
    whiteSpace: 'nowrap',
  };

  const nowrapCell = {
    ...styles.components.tableCell,
    whiteSpace: 'nowrap',
  };

  const coordStatusFilterOptions =
    viewTab === 'items' && isCoordinatorOnly
      ? ESTADOS_SEGUIMIENTO_COORDINADOR
      : ESTADOS_COORDINADOR;

  const estadoReqFilterOptions = isGeneral
    ? ESTADOS_REQUERIMIENTO
    : ESTADOS_REQUERIMIENTO_FORM;

  const renderOpEstadoCell = (item: DetalleRequerimiento) => {
    if (!item.OP_Estado) {
      return (
        <Typography variant="caption" color="text.secondary">
          —
        </Typography>
      );
    }
    return (
      <Chip
        size="small"
        label={item.OP_Estado}
        color={getOpEstadoColor(item.OP_Estado)}
        variant={item.OP_Estado === 'Pagada' ? 'filled' : 'outlined'}
      />
    );
  };

  const renderVoucherCell = (rq: Requerimiento, item: DetalleRequerimiento) => {
    if (!item.OP_Voucher_URL) {
      return (
        <Typography variant="caption" color="text.secondary">
          —
        </Typography>
      );
    }

    const opLabel =
      (item.OP_Ids || []).length > 0
        ? (item.OP_Ids || []).map((id) => `OP-${id}`).join(', ')
        : 'OP';

    return (
      <Stack direction="row" spacing={0.5} justifyContent="center">
        <Tooltip title="Ver voucher">
          <IconButton
            size="small"
            color="primary"
            onClick={() =>
              setPreviewVoucher({
                open: true,
                title: `Voucher de Pago — ${opLabel} (RQ-${rq.Numero_Requerimiento} Ítem #${item.Numero_Item})`,
                url: item.OP_Voucher_URL || null,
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
            href={getUserAssetsDownloadUrl(item.OP_Voucher_URL)}
            target="_blank"
            rel="noopener noreferrer"
            download
          >
            <DownloadIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    );
  };

  const renderCoordinatorStatusCell = (rq: Requerimiento, item: DetalleRequerimiento) => {
    const isApproved = rq.Estado_Requerimiento === 'Aprobado';
    const currentStatus = item.Estado_Coordinador || 'Pendiente';

    if (canManageCoordinatorStatus && isApproved) {
      return (
        <TextField
          select
          size="small"
          value={currentStatus}
          onChange={(e) =>
            handleItemStatusChange(rq, item, e.target.value as EstadoCoordinador)
          }
          sx={{ minWidth: 135 }}
        >
          {ESTADOS_COORDINADOR.map((st) => (
            <MenuItem
              key={st}
              value={st}
              disabled={
                (st === 'Coordinado' &&
                  currentStatus !== 'Pendiente' &&
                  currentStatus !== 'Coordinado') ||
                (st === 'Tiene OP' && currentStatus !== 'Tiene OP') ||
                (st === 'Pagado' && currentStatus !== 'Pagado')
              }
            >
              {st}
            </MenuItem>
          ))}
        </TextField>
      );
    }

    return (
      <Tooltip
        title={
          !isApproved && canManageCoordinatorStatus
            ? 'Solo se puede cambiar el estado cuando el RQ esté Aprobado'
            : ''
        }
      >
        <Chip
          size="small"
          label={currentStatus}
          color={getCoordinatorStatusColor(currentStatus)}
          variant={isApproved ? 'filled' : 'outlined'}
        />
      </Tooltip>
    );
  };

  const renderCoordinatorCommentCell = (rq: Requerimiento, item: DetalleRequerimiento) => {
    const isApproved = rq.Estado_Requerimiento === 'Aprobado';
    const hasComment = Boolean((item.Comentario_Coordinador || '').trim());

    return (
      <Stack direction="row" spacing={0.5} alignItems="center">
        {hasComment && (
          <Tooltip title={item.Comentario_Coordinador || ''}>
            <Typography
              variant="body2"
              sx={{
                maxWidth: 160,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {item.Comentario_Coordinador}
            </Typography>
          </Tooltip>
        )}
        {isApproved ? (
          <Tooltip title={hasComment ? 'Editar comentario' : 'Agregar comentario'}>
            <IconButton
              size="small"
              color={hasComment ? 'primary' : 'default'}
              onClick={() => handleOpenCommentDialog(rq, item)}
            >
              {hasComment ? (
                <CommentOutlinedIcon fontSize="small" />
              ) : (
                <ChatBubbleOutlineIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        ) : (
          <Typography variant="caption" color="text.secondary">
            —
          </Typography>
        )}
      </Stack>
    );
  };

  return (
    <PermissionGuard requiredRole="requerimientos" projectId={projectId}>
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
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="overline" sx={styles.inline.s159}>
                GESTIÓN DE REQUERIMIENTOS — {projectName}
              </Typography>
              {roleBadgeLabel && (
                <Chip size="small" label={roleBadgeLabel} color="secondary" variant="outlined" />
              )}
            </Stack>
            <Typography sx={styles.typography.h1}>Requerimientos</Typography>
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

        {/* Alertas pendientes (no validadas) por metrado o precio unitario superado en Órdenes de Pago */}
        {canManageRq && pendingOpAlerts.length > 0 && (
          <Alert
            severity="warning"
            icon={<WarningAmberIcon />}
            sx={{ mb: 2.5 }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
              Alertas pendientes en Órdenes de Pago ({pendingOpAlerts.length}{' '}
              {pendingOpAlerts.length === 1 ? 'ítem' : 'ítems'}):
            </Typography>
            <Stack spacing={0.75}>
              {pendingOpAlerts.map((al) => (
                <Stack
                  key={al.key}
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                >
                  <Typography variant="body2">
                    • <b>RQ-{al.rqNumber} (Ítem #{al.itemNumber})</b> — {al.descripcion}
                    {al.alertaMetrado && (
                      <>
                        {' · '}Metrado: solicitado{' '}
                        <b>
                          {al.solicitado} {al.unidad}
                        </b>
                        , en OP{' '}
                        <b>
                          {al.acumulado} {al.unidad}
                        </b>
                      </>
                    )}
                    {al.alertaPrecio && al.precioOp !== null && (
                      <>
                        {' · '}P. Unit.: RQ <b>{formatCurrency(al.precioRq, al.moneda)}</b>, OP{' '}
                        <b>{formatCurrency(al.precioOp, al.moneda)}</b>
                      </>
                    )}{' '}
                    ({al.opIds.map((id) => `OP-${id}`).join(', ')})
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    color="success"
                    disabled={validatingAlertKey === al.key}
                    onClick={() => handleValidateAlert(al)}
                    sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 700 }}
                  >
                    {validatingAlertKey === al.key ? 'Validando...' : 'Validar'}
                  </Button>
                </Stack>
              ))}
            </Stack>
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

        {/* Tarjetas KPI */}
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
              value={formatCurrency(kpis.totalSoles, 'Soles')}
              icon={<AccountBalanceWalletIcon sx={{ color: '#0284C7' }} />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatsCard
              title="Total Dólares"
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
            {isCoordinatorOnly || viewTab === 'items' ? (
              <StatsCard
                title={
                  isCoordinatorOnly
                    ? 'Pend. / Coord. / Tiene OP'
                    : 'Pend. / Tiene OP / Pagado'
                }
                value={
                  isCoordinatorOnly
                    ? `${kpis.pendientesCount} / ${kpis.coordinadosCount} / ${kpis.tieneOpCount}`
                    : `${kpis.pendientesCount} / ${kpis.tieneOpCount} / ${kpis.pagadosCount}`
                }
                icon={<VerifiedIcon sx={{ color: '#EA580C' }} />}
              />
            ) : (
              <StatsCard
                title="Aprobados / Borradores"
                value={`${kpis.aprobadosCount} / ${kpis.borradoresCount}`}
                subtitle={
                  isGeneral && kpis.eliminadosCount > 0
                    ? `Eliminados: ${kpis.eliminadosCount}`
                    : undefined
                }
                icon={<VerifiedIcon sx={{ color: '#EA580C' }} />}
              />
            )}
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
                {requerimientos
                  .filter(
                    (rq) =>
                      isGeneral
                        ? filterEstadoReq === 'Eliminado' || rq.Estado_Requerimiento !== 'Eliminado'
                        : rq.Estado_Requerimiento !== 'Eliminado'
                  )
                  .map((rq) => (
                    <MenuItem
                      key={rq.ID_Requerimiento}
                      value={String(rq.Numero_Requerimiento)}
                    >
                      RQ-{rq.Numero_Requerimiento}
                    </MenuItem>
                  ))}
              </TextField>
            </Grid>

            {!isCoordinatorOnly && viewTab !== 'items' && (
              <Grid item xs={6} sm={4} md={2}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Estado del Requerimiento"
                  value={filterEstadoReq}
                  onChange={(e) =>
                    setFilterEstadoReq(e.target.value as 'ALL' | EstadoRequerimiento)
                  }
                >
                  <MenuItem value="ALL">
                    {isGeneral ? 'Todos (Activos)' : 'Todos'}
                  </MenuItem>
                  {estadoReqFilterOptions.map((st) => (
                    <MenuItem key={st} value={st}>
                      {st}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            )}

            <Grid item xs={6} sm={4} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Estado Coordinador"
                value={filterEstadoCoord}
                onChange={(e) => setFilterEstadoCoord(e.target.value)}
              >
                <MenuItem value="ALL">
                  {viewTab === 'items' && isCoordinatorOnly
                    ? 'Pendiente, Coordinado y Tiene OP'
                    : 'Todos'}
                </MenuItem>
                {coordStatusFilterOptions.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={isCoordinatorOnly ? 4 : 3}>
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

            <Grid item xs={12} sm={6} md={isCoordinatorOnly ? 4 : 3}>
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
                select
                fullWidth
                size="small"
                label="OP (Orden de Pago)"
                value={filterOp}
                onChange={(e) => setFilterOp(e.target.value)}
              >
                <MenuItem value="ALL">Todas</MenuItem>
                <MenuItem value="NONE">Sin OP</MenuItem>
                {availableOpIds.map((opId) => (
                  <MenuItem key={opId} value={String(opId)}>
                    OP-{opId}
                  </MenuItem>
                ))}
              </TextField>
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

        {/* Selector de pestañas (Coordinador ve Seguimiento de Ítems primero) */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={viewTab} onChange={handleTabChange}>
            {isCoordinatorOnly ? (
              [
                <Tab
                  key="items"
                  label={`Seguimiento de Ítems (${seguimientoFlatItems.length})`}
                  value="items"
                />,
                <Tab
                  key="requerimientos"
                  label={`Por Requerimiento (${filteredRequerimientos.length})`}
                  value="requerimientos"
                />,
              ]
            ) : (
              [
                <Tab
                  key="requerimientos"
                  label={`Por Requerimiento (${filteredRequerimientos.length})`}
                  value="requerimientos"
                />,
                <Tab
                  key="items"
                  label={`Seguimiento de Ítems (${seguimientoFlatItems.length})`}
                  value="items"
                />,
              ]
            )}
          </Tabs>
        </Box>

        {loading ? (
          <Box sx={styles.layout.centeredLoader}>
            <CircularProgress />
          </Box>
        ) : viewTab === 'requerimientos' ? (
          <TableContainer
            component={Paper}
            sx={{ ...styles.components.tableContainer, overflowX: 'auto' }}
          >
            <Table sx={{ minWidth: 1120 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={nowrapHeaderCell} width={48} />
                  <TableCell sx={nowrapHeaderCell}>N° RQ</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Fecha</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Observación</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Solicitante</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Ítems</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Moneda</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell}>Estado del Requerimiento</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Seguimiento</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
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
                  const dateFormatted = formatDatePE(rq.Fecha_Creacion);
                  const isDraft = rq.Estado_Requerimiento === 'Borrador';
                  const canEditThisRq = canManageRq && isDraft;

                  return (
                    <React.Fragment key={idRq}>
                      <TableRow hover>
                        <TableCell sx={nowrapCell}>
                          <IconButton size="small" onClick={() => toggleExpand(idRq)}>
                            {isOpen ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                          </IconButton>
                        </TableCell>
                        <TableCell sx={{ ...nowrapCell, fontWeight: 700 }}>
                          RQ-{rq.Numero_Requerimiento}
                        </TableCell>
                        <TableCell sx={nowrapCell}>{dateFormatted}</TableCell>
                        <TableCell
                          sx={{
                            ...styles.components.tableCell,
                            maxWidth: 240,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <Tooltip title={rq.Observacion || ''}>
                            <span>{rq.Observacion || '—'}</span>
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={nowrapCell}>{rq.Solicitante || '-'}</TableCell>
                        <TableCell sx={nowrapCell}>
                          <Chip size="small" label={itemsList.length} variant="outlined" />
                        </TableCell>
                        <TableCell sx={nowrapCell}>{rq.Moneda}</TableCell>
                        <TableCell sx={{ ...nowrapCell, fontWeight: 700 }} align="right">
                          {formatCurrency(rqTotal, rq.Moneda)}
                        </TableCell>
                        <TableCell sx={nowrapCell}>
                          <Chip
                            size="small"
                            label={rq.Estado_Requerimiento}
                            color={getRequerimientoStatusColor(rq.Estado_Requerimiento)}
                            variant={isDraft ? 'outlined' : 'filled'}
                          />
                        </TableCell>
                        <TableCell sx={nowrapCell}>
                          {rq.Estado_Requerimiento === 'Aprobado' && rq.Ultima_Aprobacion ? (
                            <Box>
                              <Typography variant="caption" display="block" sx={{ fontWeight: 600 }}>
                                Aprobó: {rq.Ultima_Aprobacion.usuario}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formatDatePE(rq.Ultima_Aprobacion.fecha)}
                              </Typography>
                            </Box>
                          ) : rq.Estado_Requerimiento === 'Eliminado' && rq.Ultima_Eliminacion ? (
                            <Box>
                              <Typography
                                variant="caption"
                                display="block"
                                sx={{ fontWeight: 600, color: 'error.main' }}
                              >
                                Eliminó: {rq.Ultima_Eliminacion.usuario}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {formatDatePE(rq.Ultima_Eliminacion.fecha)}
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={nowrapCell} align="right">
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
                                <Tooltip title="Eliminar requerimiento">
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
                                {!isDraft ? 'Bloqueado' : 'Solo lectura'}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>

                      {/* Detalle desplegable de ítems del requerimiento (incluye Estado Coordinador y Comentario si aplica) */}
                      <TableRow>
                        <TableCell colSpan={11} sx={{ py: 0, backgroundColor: '#F8FAFC' }}>
                          <Collapse in={isOpen} timeout="auto" unmountOnExit>
                            <Box sx={{ p: 2 }}>
                              {(rq.Observacion || rq.Ultima_Aprobacion || rq.Ultima_Eliminacion) && (
                                <Box sx={{ mb: 1.5 }}>
                                  {rq.Observacion && (
                                    <Box sx={{ mb: 0.75 }}>
                                      <Typography
                                        variant="caption"
                                        sx={{ fontWeight: 700, color: styles.palette.slateLight }}
                                      >
                                        OBSERVACIÓN:
                                      </Typography>
                                      <Typography variant="body2">{rq.Observacion}</Typography>
                                    </Box>
                                  )}
                                  {rq.Ultima_Aprobacion && (
                                    <Typography variant="caption" color="text.secondary" sx={{ mr: 2 }}>
                                      Aprobado por <b>{rq.Ultima_Aprobacion.usuario}</b> el{' '}
                                      {formatDatePE(rq.Ultima_Aprobacion.fecha)}
                                    </Typography>
                                  )}
                                  {rq.Ultima_Eliminacion && (
                                    <Typography variant="caption" color="error.main">
                                      Eliminado por <b>{rq.Ultima_Eliminacion.usuario}</b> el{' '}
                                      {formatDatePE(rq.Ultima_Eliminacion.fecha)}
                                    </Typography>
                                  )}
                                  <Divider sx={{ mt: 1 }} />
                                </Box>
                              )}
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 700, mb: 1, color: styles.palette.navy }}
                              >
                                Detalle de Ítems — RQ-{rq.Numero_Requerimiento}
                              </Typography>
                              <Box sx={{ overflowX: 'auto' }}>
                                <Table size="small" sx={{ minWidth: canSeeCoordinatorComments ? 1480 : 1320 }}>
                                  <TableHead>
                                    <TableRow>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Item</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Estado Coordinador</TableCell>
                                      {canSeeCoordinatorComments && (
                                        <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Comentario</TableCell>
                                      )}
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Especialidad</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Naturaleza</TableCell>
                                      <TableCell sx={{ fontWeight: 700 }}>Descripción</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="right">
                                        Cant.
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
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>OP</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Estado OP</TableCell>
                                      <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }} align="center">
                                        Voucher
                                      </TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {itemsList.map((it, idx) => {
                                      const itemTotal =
                                        (Number(it.Cantidad) || 0) *
                                        (Number(it.Precio_Unitario) || 0);
                                      return (
                                        <TableRow key={it.ID_DetalleRequerimiento || idx}>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Numero_Item || idx + 1}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {renderCoordinatorStatusCell(rq, it)}
                                          </TableCell>
                                          {canSeeCoordinatorComments && (
                                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                              {renderCoordinatorCommentCell(rq, it)}
                                            </TableCell>
                                          )}
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Especialidad?.Nombre || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Naturaleza?.Nombre || '-'}
                                          </TableCell>
                                          <TableCell sx={{ minWidth: 200 }}>{it.Descripcion}</TableCell>
                                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                              <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                                <span>{it.Cantidad}</span>
                                                {it.Alerta_Metrado_Pendiente && (
                                                  <Tooltip
                                                    title={`Metrado superado en OPs: acumulado ${it.Cantidad_OP_Acumulada} vs solicitado ${it.Cantidad}`}
                                                  >
                                                    <Chip
                                                      size="small"
                                                      color="warning"
                                                      icon={<WarningAmberIcon />}
                                                      label={`OP: ${it.Cantidad_OP_Acumulada}`}
                                                    />
                                                  </Tooltip>
                                                )}
                                              </Stack>
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                              {it.Unidad?.Nombre || '-'}
                                            </TableCell>
                                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                              <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                                <span>
                                                  {Number(it.Precio_Unitario).toLocaleString('es-PE', {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                  })}
                                                </span>
                                                {it.Alerta_Precio_Pendiente &&
                                                  it.Precio_Unitario_OP !== null &&
                                                  it.Precio_Unitario_OP !== undefined && (
                                                    <Tooltip
                                                      title={`Precio unitario superado en OP: ${formatCurrency(it.Precio_Unitario_OP, rq.Moneda)} vs RQ ${formatCurrency(Number(it.Precio_Unitario) || 0, rq.Moneda)}`}
                                                    >
                                                      <Chip
                                                        size="small"
                                                        color="warning"
                                                        icon={<WarningAmberIcon />}
                                                        label={`OP: ${Number(it.Precio_Unitario_OP).toLocaleString('es-PE', {
                                                          minimumFractionDigits: 2,
                                                          maximumFractionDigits: 2,
                                                        })}`}
                                                      />
                                                    </Tooltip>
                                                  )}
                                              </Stack>
                                            </TableCell>
                                          <TableCell
                                            align="right"
                                            sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}
                                          >
                                            {formatCurrency(itemTotal, rq.Moneda)}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Proveedor?.Nombre_Proveedor || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Proveedor?.RUC || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Proveedor?.Banco || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {it.Proveedor?.Cuenta || '-'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {(it.OP_Ids || []).length > 0
                                              ? (it.OP_Ids || []).map((id) => `OP-${id}`).join(', ')
                                              : '—'}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            {renderOpEstadoCell(it)}
                                          </TableCell>
                                          <TableCell sx={{ whiteSpace: 'nowrap' }} align="center">
                                            {renderVoucherCell(rq, it)}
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
          /* Vista Seguimiento de Ítems: Admin ve todos los estados; Coordinador solo Pendiente, Coordinado y Tiene OP */
          <TableContainer
            component={Paper}
            sx={{ ...styles.components.tableContainer, overflowX: 'auto' }}
          >
            <Table size="small" sx={{ minWidth: canSeeCoordinatorComments ? 2020 : 1850 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={nowrapHeaderCell}>Fecha</TableCell>
                  <TableCell sx={nowrapHeaderCell}>N° REQ</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Estado del Requerimiento</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Estado Coordinador</TableCell>
                  {canSeeCoordinatorComments && (
                    <TableCell sx={nowrapHeaderCell}>Comentario</TableCell>
                  )}
                  <TableCell sx={nowrapHeaderCell}>OP</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Estado OP</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Especialidad</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Naturaleza</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Descripción</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Cantidad
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell}>Und.</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Precio Unit.
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell} align="right">
                    Total
                  </TableCell>
                  <TableCell sx={nowrapHeaderCell}>Moneda</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Proveedor</TableCell>
                  <TableCell sx={nowrapHeaderCell}>DNI / RUC</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Banco</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Cuenta</TableCell>
                  <TableCell sx={nowrapHeaderCell}>Solicitante</TableCell>
                  <TableCell sx={nowrapHeaderCell} align="center">
                    Voucher
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {seguimientoFlatItems.map((row, index) => (
                  <TableRow
                    key={`${row.rq.ID_Requerimiento}-${row.item.ID_DetalleRequerimiento || index}`}
                    hover
                  >
                    <TableCell sx={nowrapCell}>{row.dateFormatted}</TableCell>
                    <TableCell sx={{ ...nowrapCell, fontWeight: 700 }}>
                      RQ-{row.rq.Numero_Requerimiento}
                    </TableCell>
                    <TableCell sx={nowrapCell}>
                      <Chip
                        size="small"
                        label={row.rq.Estado_Requerimiento}
                        color={getRequerimientoStatusColor(row.rq.Estado_Requerimiento)}
                        variant={row.rq.Estado_Requerimiento === 'Borrador' ? 'outlined' : 'filled'}
                      />
                    </TableCell>
                    <TableCell sx={nowrapCell}>
                      {renderCoordinatorStatusCell(row.rq, row.item)}
                    </TableCell>
                    {canSeeCoordinatorComments && (
                      <TableCell sx={nowrapCell}>
                        {renderCoordinatorCommentCell(row.rq, row.item)}
                      </TableCell>
                    )}
                    <TableCell sx={nowrapCell}>
                      {(row.item.OP_Ids || []).length > 0
                        ? (row.item.OP_Ids || []).map((id) => `OP-${id}`).join(', ')
                        : '—'}
                    </TableCell>
                    <TableCell sx={nowrapCell}>
                      {renderOpEstadoCell(row.item)}
                    </TableCell>
                    <TableCell sx={nowrapCell}>
                      {row.item.Especialidad?.Nombre || '-'}
                    </TableCell>
                    <TableCell sx={nowrapCell}>
                      {row.item.Naturaleza?.Nombre || '-'}
                    </TableCell>
                    <TableCell sx={{ ...styles.components.tableCell, minWidth: 220 }}>
                      {row.item.Descripcion}
                    </TableCell>
                    <TableCell sx={nowrapCell} align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                        <span>
                          {Number(row.item.Cantidad).toLocaleString('es-PE', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        {row.item.Alerta_Metrado_Pendiente && (
                          <Tooltip
                            title={`Metrado superado en OPs: acumulado ${row.item.Cantidad_OP_Acumulada} vs solicitado ${row.item.Cantidad}`}
                          >
                            <Chip
                              size="small"
                              color="warning"
                              icon={<WarningAmberIcon />}
                              label={`OP: ${row.item.Cantidad_OP_Acumulada}`}
                            />
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell sx={nowrapCell}>{row.item.Unidad?.Nombre || '-'}</TableCell>
                    <TableCell sx={nowrapCell} align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                        <span>
                          {Number(row.item.Precio_Unitario).toLocaleString('es-PE', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        {row.item.Alerta_Precio_Pendiente &&
                          row.item.Precio_Unitario_OP !== null &&
                          row.item.Precio_Unitario_OP !== undefined && (
                            <Tooltip
                              title={`Precio unitario superado en OP: ${formatCurrency(row.item.Precio_Unitario_OP, row.rq.Moneda)} vs RQ ${formatCurrency(Number(row.item.Precio_Unitario) || 0, row.rq.Moneda)}`}
                            >
                              <Chip
                                size="small"
                                color="warning"
                                icon={<WarningAmberIcon />}
                                label={`OP: ${Number(row.item.Precio_Unitario_OP).toLocaleString('es-PE', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`}
                              />
                            </Tooltip>
                          )}
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ ...nowrapCell, fontWeight: 700 }} align="right">
                      {row.total.toLocaleString('es-PE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell sx={nowrapCell}>{row.rq.Moneda}</TableCell>
                    <TableCell sx={nowrapCell}>
                      {row.item.Proveedor?.Nombre_Proveedor || '-'}
                    </TableCell>
                    <TableCell sx={nowrapCell}>{row.item.Proveedor?.RUC || '-'}</TableCell>
                    <TableCell sx={nowrapCell}>{row.item.Proveedor?.Banco || '-'}</TableCell>
                    <TableCell sx={nowrapCell}>{row.item.Proveedor?.Cuenta || '-'}</TableCell>
                    <TableCell sx={nowrapCell}>{row.rq.Solicitante || '-'}</TableCell>
                    <TableCell sx={nowrapCell} align="center">
                      {renderVoucherCell(row.rq, row.item)}
                    </TableCell>
                  </TableRow>
                ))}

                {seguimientoFlatItems.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={canSeeCoordinatorComments ? 21 : 20}
                      align="center"
                      sx={styles.inline.s118}
                    >
                      {isCoordinatorOnly
                        ? 'No hay ítems en estado Pendiente, Coordinado o Tiene OP que coincidan con los filtros seleccionados.'
                        : 'No hay ítems de requerimientos aprobados que coincidan con los filtros seleccionados.'}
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

        {/* Modal de comentario del Coordinador por ítem */}
        <Dialog
          open={commentDialog.open}
          onClose={handleCloseCommentDialog}
          maxWidth="sm"
          fullWidth
        >
          <form onSubmit={handleSaveComment}>
            <DialogTitle sx={{ fontWeight: 700, color: styles.palette.navy }}>
              {commentDialog.requireComment
                ? `Comentario obligatorio — RQ-${commentDialog.rqNumber} (Ítem #${commentDialog.item?.Numero_Item ?? ''})`
                : `Comentario del Coordinador — RQ-${commentDialog.rqNumber} (Ítem #${commentDialog.item?.Numero_Item ?? ''})`}
            </DialogTitle>
            <DialogContent>
              {commentError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {commentError}
                </Alert>
              )}

              {commentDialog.item?.Estado_Coordinador === 'Pendiente' && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Al guardar un comentario sobre un ítem en estado <b>Pendiente</b>, pasará automáticamente a estado <b>Coordinado</b>.
                </Alert>
              )}

              {commentDialog.item?.Estado_Coordinador === 'Coordinado' && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Mientras el ítem esté en estado <b>Coordinado</b>, el comentario es obligatorio y no puede quedar vacío.
                </Alert>
              )}

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                Ítem: <b>{commentDialog.item?.Descripcion || ''}</b>
              </Typography>

              <TextField
                autoFocus
                fullWidth
                multiline
                minRows={3}
                label="Comentario del Coordinador"
                placeholder="Escribe el detalle o nota de coordinación..."
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                required={commentDialog.requireComment}
                sx={styles.components.input}
              />
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button
                onClick={handleCloseCommentDialog}
                disabled={savingComment}
                sx={styles.components.buttonSecondary}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingComment}
                sx={styles.components.buttonPrimary}
              >
                {savingComment ? 'Guardando...' : 'Guardar Comentario'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        {/* Confirmación de aprobación */}
        <ConfirmDialog
          open={Boolean(approvingRq)}
          title={`Aprobar RQ-${approvingRq?.Numero_Requerimiento ?? ''}`}
          message="Una vez aprobado este requerimiento, el administrador del proyecto ya no podrá editarlo ni eliminarlo y quedará habilitado para que el Coordinador gestione sus ítems. ¿Deseas aprobarlo ahora?"
          confirmText="Aprobar"
          confirmVariant="primary"
          onConfirm={handleConfirmApprove}
          onCancel={() => setApprovingRq(null)}
        />

        {/* Vista previa y descarga de voucher de OP */}
        <FotoPreviewDialog
          open={previewVoucher.open}
          onClose={() => setPreviewVoucher({ open: false, title: '', url: null })}
          title={previewVoucher.title}
          fotoUrl={previewVoucher.url}
          emptyMessage="La Orden de Pago asociada no tiene voucher adjunto."
        />

        {/* Confirmación de eliminación */}
        <ConfirmDialog
          open={Boolean(deletingRq)}
          title={`Eliminar RQ-${deletingRq?.Numero_Requerimiento ?? ''}`}
          message="¿Estás seguro de que deseas eliminar este requerimiento? Quedará registrado como Eliminado con tu usuario y fecha en el historial de seguimiento, y ya no aparecerá en tu vista."
          confirmText="Eliminar"
          confirmVariant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingRq(null)}
        />
      </Box>
    </PermissionGuard>
  );
}
