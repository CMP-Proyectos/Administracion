'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Menu, Dialog, DialogTitle, DialogContent,
  DialogActions, Paper, Grid, Card, CardContent, Divider, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  InputAdornment
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import VisibilityIcon from '@mui/icons-material/Visibility';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import CloseIcon from '@mui/icons-material/Close';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { cotizacionService } from '@/services/cotizacionService';
import { materialProyectoService } from '@/services/materialProyectoService';
import { proveedorService } from '@/services/proveedorService';
import { activoService } from '@/services/activoService';
import { CotizacionViewRow, DetalleCotizacion, DetalleCotizacionConCalculo } from '@/types/cotizacion';
import { MaterialProyecto } from '@/types/material_proyecto';
import { Proveedor } from '@/types/proveedor';
import { Activo } from '@/types/activo';
import { getUnidadesOptions } from '@/constants/unidades';
import { getCurrencySymbol } from '@/utils/formatters';

interface ItemFormState {
  ID_DetalleCotizacion?: number;
  ID_Material: number | '';
  Precio_Unitario: string;
  Unidad: string;
  Moneda: string;
  Caracteristicas: Record<string, string>;
}

export default function CotizacionesScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [cotizaciones, setCotizaciones] = useState<CotizacionViewRow[]>([]);
  const [materialesProyecto, setMaterialesProyecto] = useState<MaterialProyecto[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const activoMaterialIds = useMemo(() => {
    return new Set(activos.filter(a => a.ID_Material).map(a => a.ID_Material!));
  }, [activos]);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<CotizacionViewRow | null>(null);

  const [detalleDialogOpen, setDetalleDialogOpen] = useState<boolean>(false);
  const [viewingCotizacion, setViewingCotizacion] = useState<CotizacionViewRow | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  const [selectedProveedorId, setSelectedProveedorId] = useState<number | ''>('');
  const [fechaCotizacion, setFechaCotizacion] = useState<string>(new Date().toISOString().split('T')[0]);
  const [condicionMercado, setCondicionMercado] = useState<string>('');

  const [formItems, setFormItems] = useState<ItemFormState[]>([
    { ID_Material: '', Precio_Unitario: '', Unidad: 'UND', Moneda: 'Soles', Caracteristicas: {} }
  ]);

  const [caracteristicasModalIndex, setCaracteristicasModalIndex] = useState<number | null>(null);
  const [tempCaracteristicas, setTempCaracteristicas] = useState<Array<{ id: string; key: string; value: string }>>([]);

  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [existingFotoUrl, setExistingFotoUrl] = useState<string | null>(null);
  const [existingDocUrl, setExistingDocUrl] = useState<string | null>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const [fotoZoomUrl, setFotoZoomUrl] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cotsData, matsData, provsData, activosData] = await Promise.all([
        cotizacionService.getByProject(projectId),
        materialProyectoService.getByProject(projectId),
        proveedorService.getAll(),
        activoService.getAll()
      ]);
      setCotizaciones(cotsData);
      setMaterialesProyecto(matsData);
      setProveedores(provsData || []);
      setActivos(activosData || []);
    } catch (err: any) {
      console.error('Error cargando cotizaciones:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al cargar cotizaciones.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return cotizaciones;
    return cotizaciones.filter(c => {
      const provMatch = c.Nombre_Proveedor.toLowerCase().includes(term);
      const condMatch = (c.Condicion_Mercado || '').toLowerCase().includes(term);
      const matsMatch = c.Detalle_Cotizacion.some(d =>
        (d.Material?.Item || '').toLowerCase().includes(term) ||
        (d.Material?.CODIGO_MATERIAL || '').toLowerCase().includes(term)
      );
      return provMatch || condMatch || matsMatch;
    });
  }, [cotizaciones, search]);

  const totalCotizaciones = cotizaciones.length;
  const totalMaterialesCotizados = useMemo(() => {
    return cotizaciones.reduce((acc, c) => acc + c.totalMateriales, 0);
  }, [cotizaciones]);
  const proveedoresCount = useMemo(() => {
    return new Set(cotizaciones.map(c => c.ID_Proveedor)).size;
  }, [cotizaciones]);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: CotizacionViewRow) => {
    setSelectedRow(row);
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenDetalle = (row: CotizacionViewRow) => {
    setViewingCotizacion(row);
    setDetalleDialogOpen(true);
    handleMenuClose();
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setSelectedProveedorId('');
    setFechaCotizacion(new Date().toISOString().split('T')[0]);
    setCondicionMercado('');
    setFormItems([
      { ID_Material: '', Precio_Unitario: '', Unidad: 'UND', Moneda: 'Soles', Caracteristicas: {} }
    ]);
    setFotoFile(null);
    setFotoPreview(null);
    setDocFile(null);
    setExistingFotoUrl(null);
    setExistingDocUrl(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (row: CotizacionViewRow) => {
    setEditingId(row.ID_Cotizacion);
    setSelectedProveedorId(row.ID_Proveedor);
    setFechaCotizacion(row.Fecha_Cotizacion || new Date().toISOString().split('T')[0]);
    setCondicionMercado(row.Condicion_Mercado || '');

    const loadedItems: ItemFormState[] = row.Detalle_Cotizacion.map(d => ({
      ID_DetalleCotizacion: d.ID_DetalleCotizacion,
      ID_Material: d.ID_Material,
      Precio_Unitario: d.Precio_Unitario.toString(),
      Unidad: d.Unidad || 'UND',
      Moneda: d.Moneda || 'Soles',
      Caracteristicas: (d.Caracteristicas && typeof d.Caracteristicas === 'object') ? d.Caracteristicas : {}
    }));

    setFormItems(loadedItems.length > 0 ? loadedItems : [
      { ID_Material: '', Precio_Unitario: '', Unidad: 'UND', Moneda: 'Soles', Caracteristicas: {} }
    ]);

    setFotoFile(null);
    setFotoPreview(row.Foto || null);
    setDocFile(null);
    setExistingFotoUrl(row.Foto || null);
    setExistingDocUrl(row.Archivo || null);
    setFormOpen(true);
    handleMenuClose();
  };

  const handleAddItem = () => {
    setFormItems(prev => [
      ...prev,
      { ID_Material: '', Precio_Unitario: '', Unidad: 'UND', Moneda: 'Soles', Caracteristicas: {} }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setFormItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleItemFieldChange = (index: number, field: keyof ItemFormState, value: any) => {
    setFormItems(prev => {
      const next = [...prev];
      const updated = { ...next[index], [field]: value };

      if (field === 'ID_Material' && value !== '') {
        const mp = materialesProyecto.find(m => m.ID_Material === Number(value));
        if (mp) {
          updated.Unidad = mp.Material?.Unidad || 'UND';
          if (!updated.Precio_Unitario && mp.CU_Contractual) {
            updated.Precio_Unitario = mp.CU_Contractual.toString();
          }
        }
      }

      next[index] = updated;
      return next;
    });
  };

  const handleOpenCaracteristicas = (index: number) => {
    setCaracteristicasModalIndex(index);
    const item = formItems[index];
    const entries = Object.entries(item.Caracteristicas || {});
    if (entries.length > 0) {
      setTempCaracteristicas(entries.map(([k, v], i) => ({ id: `${i}-${Date.now()}`, key: k, value: String(v) })));
    } else {
      setTempCaracteristicas([{ id: String(Date.now()), key: '', value: '' }]);
    }
  };

  const handleSaveCaracteristicas = () => {
    if (caracteristicasModalIndex === null) return;
    const finalMap: Record<string, string> = {};
    for (const row of tempCaracteristicas) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) {
        finalMap[k] = v;
      }
    }
    setFormItems(prev => {
      const next = [...prev];
      next[caracteristicasModalIndex] = {
        ...next[caracteristicasModalIndex],
        Caracteristicas: finalMap
      };
      return next;
    });
    setCaracteristicasModalIndex(null);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProveedorId) {
      alert('Debes seleccionar un proveedor.');
      return;
    }

    if (formItems.length === 0) {
      alert('Debes agregar al menos un material a la cotización.');
      return;
    }

    for (let i = 0; i < formItems.length; i++) {
      const it = formItems[i];
      if (!it.ID_Material) {
        alert(`Por favor selecciona un material en la fila #${i + 1}.`);
        return;
      }
      const pu = Number(it.Precio_Unitario);
      if (isNaN(pu) || pu < 0) {
        alert(`Por favor ingresa un precio unitario válido en la fila #${i + 1}.`);
        return;
      }
    }

    setSubmittingForm(true);
    try {
      const headerPayload = {
        ID_Proyectos: projectId,
        ID_Proveedor: Number(selectedProveedorId),
        Fecha_Cotizacion: fechaCotizacion,
        Condicion_Mercado: condicionMercado.trim() || null,
        Foto: existingFotoUrl,
        Archivo: existingDocUrl
      };

      const itemsPayload: Partial<DetalleCotizacion>[] = formItems.map(it => ({
        ID_Material: Number(it.ID_Material),
        Precio_Unitario: Number(it.Precio_Unitario) || 0,
        Unidad: it.Unidad || 'UND',
        Moneda: it.Moneda || 'Soles',
        Caracteristicas: Object.keys(it.Caracteristicas).length > 0 ? it.Caracteristicas : null
      }));

      if (editingId) {
        await cotizacionService.update(
          editingId,
          headerPayload,
          itemsPayload,
          fotoFile || undefined,
          docFile || undefined
        );
        setAlertInfo({ severity: 'success', message: 'Cotización actualizada exitosamente.' });
      } else {
        await cotizacionService.create(
          headerPayload,
          itemsPayload,
          fotoFile || undefined,
          docFile || undefined
        );
        setAlertInfo({ severity: 'success', message: 'Cotización registrada exitosamente con sus materiales.' });
      }

      setFormOpen(false);
      await loadData();
    } catch (err: any) {
      console.error('Error guardando cotización:', err);
      alert(`Error al guardar: ${err.message || err}`);
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedRow) return;
    setSubmittingDelete(true);
    try {
      await cotizacionService.delete(selectedRow.ID_Cotizacion);
      setAlertInfo({ severity: 'success', message: 'Cotización eliminada correctamente.' });
      setDeleteOpen(false);
      setSelectedRow(null);
      await loadData();
    } catch (err: any) {
      console.error('Error eliminando cotización:', err);
      alert(`Error al eliminar: ${err.message || err}`);
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const columns = [
    {
      id: 'ID_Cotizacion',
      label: 'N° Cotiz.',
      format: (val: number) => (
        <Typography sx={styles.inline.s201}>
          #{val}
        </Typography>
      )
    },
    {
      id: 'Nombre_Proveedor',
      label: 'Proveedor',
      format: (val: string) => (
        <Typography sx={styles.inline.s202}>
          {val}
        </Typography>
      )
    },
    {
      id: 'Detalle_Cotizacion',
      label: 'Materiales Cotizados',
      format: (_: any, row: CotizacionViewRow) => {
        const total = row.Detalle_Cotizacion.length;
        const firstTwo = row.Detalle_Cotizacion.slice(0, 2);
        return (
          <Box>
            <Chip
              label={`${total} ${total === 1 ? 'material' : 'materiales'}`}
              size="small"
              sx={styles.inline.s203}
            />
            <Typography variant="caption" sx={styles.inline.s204}>
              {firstTwo.map(d => `${d.Material?.Item || d.Material?.CODIGO_MATERIAL || 'Item'} (${getCurrencySymbol(d.Moneda)} ${d.Precio_Unitario})`).join(', ')}
              {total > 2 ? ` y ${total - 2} más...` : ''}
            </Typography>
          </Box>
        );
      }
    },
    {
      id: 'Condicion_Mercado',
      label: 'Condición de Mercado',
      format: (val: string) => (
        <Typography variant="body2" sx={styles.inline.s205}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Foto',
      label: 'Foto',
      format: (val: string) => (
        val ? (
          <Button
            size="small"
            variant="outlined"
            onClick={() => setFotoZoomUrl(val)}
            startIcon={<ImageIcon sx={styles.inline.s206} />}
            sx={styles.inline.s207}
          >
            Ver Foto
          </Button>
        ) : (
          <Typography variant="caption" sx={styles.inline.s129}>
            Sin foto
          </Typography>
        )
      )
    },
    {
      id: 'Archivo',
      label: 'Documento / PDF',
      format: (val: string) => (
        val ? (
          <Button
            size="small"
            variant="outlined"
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<PictureAsPdfIcon sx={styles.inline.s208} />}
            endIcon={<OpenInNewIcon sx={styles.inline.s209} />}
            sx={styles.inline.s207}
          >
            Ver Archivo
          </Button>
        ) : (
          <Typography variant="caption" sx={styles.inline.s129}>
            Sin archivo
          </Typography>
        )
      )
    },
    {
      id: 'Fecha_Cotizacion',
      label: 'Fecha',
      format: (val: string) => (
        <Typography sx={styles.inline.s210}>
          {val || '—'}
        </Typography>
      )
    }
  ];

  return (
    <PermissionGuard requiredRole="administracion">
      <Box sx={styles.inline.s211}>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}`)}
            sx={styles.inline.s198}
          >
            Volver a Proyecto #{projectId}
          </Button>
        </Box>

        <Box sx={styles.layout.pageHeader}>
          <Box>
            <Typography variant="caption" sx={styles.inline.s134}>
              Área Administrativa • Compras & Cotizaciones
            </Typography>
            <Typography sx={styles.typography.h1}>
              Cotizaciones de Materiales
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Registro de presupuestos por proveedor, desglose de múltiples materiales con características técnicas y análisis comparativo con CU contractual.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadData}
              sx={styles.inline.s212}
            >
              Actualizar
            </Button>
            <Button
              startIcon={<AddIcon />}
              sx={styles.inline.s136}
              onClick={handleOpenCreate}
            >
              Nueva Cotización
            </Button>
          </Stack>
        </Box>

        <Grid container spacing={2.5} sx={styles.inline.s139}>
          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s213}>
              <CardContent sx={styles.inline.s214}>
                <Typography variant="caption" sx={styles.inline.s179}>
                  Total Cotizaciones
                </Typography>
                <Typography variant="h4" sx={styles.inline.s215}>
                  {totalCotizaciones}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s213}>
              <CardContent sx={styles.inline.s214}>
                <Typography variant="caption" sx={styles.inline.s199}>
                  Materiales Cotizados
                </Typography>
                <Typography variant="h4" sx={styles.inline.s145}>
                  {totalMaterialesCotizados}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s213}>
              <CardContent sx={styles.inline.s214}>
                <Typography variant="caption" sx={styles.inline.s216}>
                  Proveedores Cotizantes
                </Typography>
                <Typography variant="h4" sx={styles.inline.s217}>
                  {proveedoresCount}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por proveedor, código, material o condición de mercado..."
          />
        </Box>

        <DataTable
          columns={columns}
          data={filtered}
          renderActions={(row: CotizacionViewRow) => (
            <IconButton
              size="small"
              onClick={(e) => handleMenuOpen(e, row)}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )}
        />

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={() => selectedRow && handleOpenDetalle(selectedRow)}>
            <VisibilityIcon fontSize="small" sx={styles.inline.s218} /> Ver Detalle Completo
          </MenuItem>
          <MenuItem onClick={() => selectedRow && handleOpenEdit(selectedRow)}>
            <EditIcon fontSize="small" sx={styles.inline.s152} /> Editar Cotización
          </MenuItem>
          <MenuItem
            onClick={() => {
              setDeleteOpen(true);
              handleMenuClose();
            }}
            sx={styles.inline.s154}
          >
            <DeleteIcon fontSize="small" sx={styles.inline.s155} /> Eliminar
          </MenuItem>
        </Menu>

        <Dialog
          open={detalleDialogOpen}
          onClose={() => setDetalleDialogOpen(false)}
          maxWidth="lg"
          fullWidth
          PaperProps={{ sx: styles.inline.s219 }}
        >
          <DialogTitle
            sx={styles.inline.s220}
          >
            <Box sx={styles.inline.s4}>
              <RequestQuoteIcon sx={styles.inline.s221} />
              <Box>
                <Typography variant="h6" sx={styles.inline.s6}>
                  Cotización #{viewingCotizacion?.ID_Cotizacion} — {viewingCotizacion?.Nombre_Proveedor}
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Fecha: {viewingCotizacion?.Fecha_Cotizacion || 'No especificada'}
                </Typography>
              </Box>
            </Box>
            <IconButton size="small" onClick={() => setDetalleDialogOpen(false)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={styles.inline.s8}>
            {viewingCotizacion && (
              <Stack spacing={3}>

                <Paper elevation={0} sx={styles.inline.s222}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={styles.inline.s179}>
                        Condición de Mercado / Notas
                      </Typography>
                      <Typography variant="body2" sx={styles.inline.s223}>
                        {viewingCotizacion.Condicion_Mercado || 'Sin condiciones o términos especificados.'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={styles.inline.s179}>
                        Comprobantes Adjuntos
                      </Typography>
                      <Stack direction="row" spacing={1.5} sx={styles.inline.s224}>
                        {viewingCotizacion.Foto && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => setFotoZoomUrl(viewingCotizacion.Foto || null)}
                            startIcon={<ImageIcon sx={styles.inline.s161} />}
                            sx={styles.inline.s225}
                          >
                            Ver Foto
                          </Button>
                        )}
                        {viewingCotizacion.Archivo && (
                          <Button
                            size="small"
                            variant="outlined"
                            href={viewingCotizacion.Archivo}
                            target="_blank"
                            rel="noopener noreferrer"
                            startIcon={<PictureAsPdfIcon sx={styles.inline.s29} />}
                            endIcon={<OpenInNewIcon sx={styles.inline.s226} />}
                            sx={styles.inline.s225}
                          >
                            Ver Archivo/PDF
                          </Button>
                        )}
                        {!viewingCotizacion.Foto && !viewingCotizacion.Archivo && (
                          <Typography variant="caption" sx={styles.inline.s227}>
                            No se adjuntaron archivos para esta cotización.
                          </Typography>
                        )}
                      </Stack>
                    </Grid>
                  </Grid>
                </Paper>

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s228}>
                    Materiales Cotizados y Comparativo Contractual ({viewingCotizacion.Detalle_Cotizacion.length})
                  </Typography>

                  <TableContainer component={Paper} sx={styles.inline.s229}>
                    <Table size="small">
                      <TableHead sx={styles.inline.s21}>
                        <TableRow>
                          <TableCell sx={styles.inline.s230}>Código / Ítem</TableCell>
                          <TableCell sx={styles.inline.s230}>Características Técnicas</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Precio Cotizado</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">CU Contractual</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Metrado Cont.</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Utilidad (%)</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Utilidad General</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewingCotizacion.Detalle_Cotizacion.map((det) => {
                          const sym = getCurrencySymbol(det.Moneda);
                          const isActivo = det.Material?.Tipo?.toLowerCase() === 'activo' || (det.ID_Material && activoMaterialIds.has(det.ID_Material));
                          const utilPorc = det.Utilidad_Porcentaje ?? 0;
                          const utilGen = det.Utilidad_General ?? 0;
                          const isPositive = utilPorc >= 0;

                          return (
                            <TableRow key={det.ID_DetalleCotizacion} hover>
                              <TableCell>
                                <Box sx={styles.inline.s231}>
                                  <Typography sx={styles.inline.s232}>
                                    {det.Material?.CODIGO_MATERIAL || 'S/C'}
                                  </Typography>
                                  {isActivo && (
                                    <Chip
                                      label="ACTIVO"
                                      size="small"
                                      sx={styles.inline.s233}
                                    />
                                  )}
                                </Box>
                                <Typography variant="caption" sx={styles.inline.s128}>
                                  {det.Material?.Item || 'Material sin descripción'}
                                </Typography>
                              </TableCell>
                              <TableCell sx={styles.inline.s234}>
                                {det.Caracteristicas && Object.keys(det.Caracteristicas).length > 0 ? (
                                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={styles.inline.s235}>
                                    {Object.entries(det.Caracteristicas).map(([k, v]) => (
                                      <Chip
                                        key={k}
                                        size="small"
                                        label={`${k}: ${v}`}
                                        sx={styles.inline.s236}
                                      />
                                    ))}
                                  </Stack>
                                ) : (
                                  <Typography variant="caption" sx={styles.inline.s129}>
                                    Sin características
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell align="right" sx={styles.inline.s237}>
                                {sym} {det.Precio_Unitario.toFixed(2)} <span style={styles.inline.s238}>/ {det.Unidad}</span>
                              </TableCell>
                              <TableCell align="right" sx={styles.inline.s239}>
                                {det.CU_Contractual ? `${sym} ${det.CU_Contractual.toFixed(2)}` : '—'}
                              </TableCell>
                              <TableCell align="right" sx={styles.inline.s239}>
                                {det.Metrado_Contractual ? Number(det.Metrado_Contractual).toLocaleString('es-PE') : '—'}
                              </TableCell>
                              <TableCell align="right">
                                {det.CU_Contractual && det.CU_Contractual > 0 ? (
                                  <Box sx={styles.inline.s240}>
                                    {isPositive ? <TrendingUpIcon sx={styles.inline.s241} /> : <TrendingDownIcon sx={styles.inline.s242} />}
                                    <Typography sx={styles.inline.fn243(isPositive)}>
                                      {isPositive ? `+${utilPorc.toFixed(2)}%` : `${utilPorc.toFixed(2)}%`}
                                    </Typography>
                                  </Box>
                                ) : (
                                  <Typography variant="caption" sx={styles.inline.s7}>—</Typography>
                                )}
                              </TableCell>
                              <TableCell align="right">
                                {det.Metrado_Contractual ? (
                                  <Typography sx={styles.inline.fn244(isPositive)}>
                                    {isPositive ? `+${sym} ${utilGen.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `-${sym} ${Math.abs(utilGen).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                                  </Typography>
                                ) : (
                                  <Typography variant="caption" sx={styles.inline.s7}>—</Typography>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              </Stack>
            )}
          </DialogContent>

          <DialogActions sx={styles.inline.s30}>
            <Button onClick={() => setDetalleDialogOpen(false)} variant="contained" sx={styles.components.buttonPrimary}>
              Cerrar Detalle
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={formOpen}
          onClose={() => setFormOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s245 }}
        >
          <DialogTitle sx={styles.inline.s246}>
            <Typography variant="h6" sx={styles.inline.s6}>
              {editingId ? `Editar Cotización #${editingId}` : 'Registrar Nueva Cotización'}
            </Typography>
            <Typography variant="caption" sx={styles.inline.s7}>
              Define el proveedor, términos comerciales y la lista de materiales a cotizar.
            </Typography>
          </DialogTitle>

          <form onSubmit={handleSaveForm}>
            <DialogContent sx={styles.inline.s247}>
              <Stack spacing={3}>

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s248}>
                    1. Proveedor y Fechas
                  </Typography>

                  <Box sx={styles.inline.s12}>
                    <TextField
                      select
                      label="Proveedor *"
                      value={selectedProveedorId}
                      onChange={(e) => setSelectedProveedorId(e.target.value === '' ? '' : Number(e.target.value))}
                      required
                      sx={styles.components.input}
                    >
                      <MenuItem value="">
                        <em>Seleccionar un proveedor</em>
                      </MenuItem>
                      {proveedores.map((p) => (
                        <MenuItem key={p.ID_Proveedor} value={p.ID_Proveedor}>
                          {p.Nombre_Proveedor} {p.RUC ? `(RUC: ${p.RUC})` : ''}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      type="date"
                      label="Fecha de la Cotización *"
                      value={fechaCotizacion}
                      onChange={(e) => setFechaCotizacion(e.target.value)}
                      required
                      InputLabelProps={{ shrink: true }}
                      sx={styles.components.input}
                    />
                  </Box>

                  <Box sx={styles.inline.s249}>
                    <TextField
                      label="Condición de Mercado / Términos de Entrega"
                      placeholder="Ej: Entrega en obra en 3 días hábiles, pago contraentrega, flete incluido..."
                      value={condicionMercado}
                      onChange={(e) => setCondicionMercado(e.target.value)}
                      multiline
                      rows={2}
                      fullWidth
                      sx={styles.components.input}
                    />
                  </Box>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s250}>
                    2. Documento o Comprobante de Cotización
                  </Typography>
                  <Typography variant="caption" sx={styles.inline.s251}>
                    Adjunta la proforma o documento oficial del proveedor (PDF o Imagen).
                  </Typography>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <Box sx={styles.inline.s252}>
                      <input
                        type="file"
                        ref={fotoInputRef}
                        accept="image/*"
                        style={styles.inline.s99}
                        onChange={handleFotoChange}
                      />
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<PhotoCameraIcon />}
                        onClick={() => fotoInputRef.current?.click()}
                        sx={styles.inline.s225}
                      >
                        {fotoFile ? 'Cambiar Foto' : (existingFotoUrl ? 'Reemplazar Foto' : 'Subir Foto')}
                      </Button>
                      {fotoFile && (
                        <Typography variant="caption" sx={styles.inline.s253}>
                          {fotoFile.name}
                        </Typography>
                      )}
                      {!fotoFile && existingFotoUrl && (
                        <Typography variant="caption" sx={styles.inline.s254}>
                          Foto ya registrada
                        </Typography>
                      )}
                    </Box>

                    <Box sx={styles.inline.s252}>
                      <input
                        type="file"
                        ref={docInputRef}
                        accept="application/pdf"
                        style={styles.inline.s99}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setDocFile(e.target.files[0]);
                          }
                        }}
                      />
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<AttachFileIcon />}
                        onClick={() => docInputRef.current?.click()}
                        sx={styles.inline.s225}
                      >
                        {docFile ? 'Cambiar PDF' : (existingDocUrl ? 'Reemplazar PDF' : 'Subir Documento (PDF)')}
                      </Button>
                      {docFile && (
                        <Typography variant="caption" sx={styles.inline.s253}>
                          {docFile.name}
                        </Typography>
                      )}
                      {!docFile && existingDocUrl && (
                        <Typography variant="caption" sx={styles.inline.s254}>
                          PDF ya registrado
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                </Box>

                <Divider />

                <Box>
                  <Box sx={styles.inline.s255}>
                    <Box>
                      <Typography variant="subtitle2" sx={styles.inline.s256}>
                        3. Desglose de Materiales a Cotizar
                      </Typography>
                      <Typography variant="caption" sx={styles.inline.s7}>
                        {formItems.length} {formItems.length === 1 ? 'material agregado' : 'materiales agregados'}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={handleAddItem}
                      sx={styles.inline.s257}
                    >
                      + Agregar Material
                    </Button>
                  </Box>

                  <Stack spacing={2}>
                    {formItems.map((item, index) => {
                      const carCount = Object.keys(item.Caracteristicas || {}).length;
                      return (
                        <Paper
                          key={index}
                          elevation={0}
                          sx={styles.inline.s258}
                        >
                          <Box sx={styles.inline.s255}>
                            <Typography variant="caption" sx={styles.inline.s6}>
                              Material #{index + 1}
                            </Typography>
                            {formItems.length > 1 && (
                              <Tooltip title="Quitar este material">
                                <IconButton
                                  size="small"
                                  onClick={() => handleRemoveItem(index)}
                                  sx={styles.inline.s259}
                                >
                                  <CloseIcon sx={styles.inline.s169} />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>

                          <Grid container spacing={2}>

                            <Grid item xs={12} sm={6}>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                label="Material *"
                                value={item.ID_Material}
                                onChange={(e) => handleItemFieldChange(index, 'ID_Material', e.target.value === '' ? '' : Number(e.target.value))}
                                required
                                sx={styles.components.input}
                              >
                                <MenuItem value="">
                                  <em>Selecciona un material</em>
                                </MenuItem>
                                {materialesProyecto.map((mp) => {
                                  const isActivo = mp.Material?.Tipo?.toLowerCase() === 'activo' || (mp.ID_Material && activoMaterialIds.has(mp.ID_Material));
                                  return (
                                    <MenuItem key={mp.ID_Material} value={mp.ID_Material}>
                                      <Box sx={styles.inline.s106}>
                                        <span>{mp.Material?.CODIGO_MATERIAL} — {mp.Material?.Item}</span>
                                        {isActivo && (
                                          <Chip
                                            label="ACTIVO"
                                            size="small"
                                            sx={styles.inline.s260}
                                          />
                                        )}
                                      </Box>
                                    </MenuItem>
                                  );
                                })}
                              </TextField>
                            </Grid>

                            <Grid item xs={12} sm={3}>
                              <TextField
                                fullWidth
                                size="small"
                                type="number"
                                label="Precio Unitario *"
                                inputProps={{ min: 0, step: 'any' }}
                                value={item.Precio_Unitario}
                                onChange={(e) => handleItemFieldChange(index, 'Precio_Unitario', e.target.value)}
                                InputProps={{
                                  startAdornment: <InputAdornment position="start">{getCurrencySymbol(item.Moneda)}</InputAdornment>
                                }}
                                required
                                sx={styles.components.input}
                              />
                            </Grid>

                            <Grid item xs={6} sm={1.5}>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                label="Moneda"
                                value={item.Moneda}
                                onChange={(e) => handleItemFieldChange(index, 'Moneda', e.target.value)}
                                sx={styles.components.input}
                              >
                                <MenuItem value="Soles">Soles</MenuItem>
                                <MenuItem value="Dólares">Dólares</MenuItem>
                                <MenuItem value="Euros">Euros</MenuItem>
                              </TextField>
                            </Grid>

                            <Grid item xs={6} sm={1.5}>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                label="Unidad"
                                value={item.Unidad}
                                onChange={(e) => handleItemFieldChange(index, 'Unidad', e.target.value)}
                                sx={styles.components.input}
                              >
                                {getUnidadesOptions(item.Unidad).map((u) => (
                                  <MenuItem key={u} value={u}>{u}</MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                          </Grid>

                          <Box sx={styles.inline.s261}>
                            <Button
                              size="small"
                              variant="text"
                              onClick={() => handleOpenCaracteristicas(index)}
                              sx={styles.inline.s262}
                            >
                              {carCount > 0 ? `Editar características técnicas (${carCount})` : 'Añadir características técnicas'}
                            </Button>
                            {carCount > 0 && (
                              <Stack direction="row" spacing={0.5} flexWrap="wrap">
                                {Object.entries(item.Caracteristicas).slice(0, 3).map(([k, v]) => (
                                  <Chip
                                    key={k}
                                    size="small"
                                    label={`${k}: ${v}`}
                                    sx={styles.inline.s263}
                                  />
                                ))}
                                {carCount > 3 && (
                                  <Chip
                                    size="small"
                                    label={`+${carCount - 3} más`}
                                    sx={styles.inline.s264}
                                  />
                                )}
                              </Stack>
                            )}
                          </Box>
                        </Paper>
                      );
                    })}
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>

            <DialogActions sx={styles.inline.s265}>
              <Button onClick={() => setFormOpen(false)} sx={styles.components.buttonSecondary} disabled={submittingForm}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submittingForm}
                sx={styles.inline.s136}
              >
                {submittingForm ? 'Guardando...' : (editingId ? 'Actualizar Cotización' : 'Guardar Cotización')}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog
          open={caracteristicasModalIndex !== null}
          onClose={() => setCaracteristicasModalIndex(null)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: styles.inline.s266 }}
        >
          <DialogTitle sx={styles.inline.s246}>
            <Typography variant="subtitle1" sx={styles.inline.s6}>
              Características Técnicas del Material
            </Typography>
            <Typography variant="caption" sx={styles.inline.s7}>
              Ingresa especificaciones clave (ej: Marca, Grosor, Potencia, Garantía).
            </Typography>
          </DialogTitle>

          <DialogContent sx={styles.inline.s214}>
            <Stack spacing={2} sx={styles.inline.s224}>
              {tempCaracteristicas.map((row, idx) => (
                <Box key={row.id} sx={styles.inline.s267}>
                  <TextField
                    size="small"
                    label="Propiedad / Nombre"
                    placeholder="ej: Marca, Voltaje..."
                    value={row.key}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTempCaracteristicas(prev => prev.map(r => r.id === row.id ? { ...r, key: val } : r));
                    }}
                    sx={styles.inline.s268}
                  />
                  <TextField
                    size="small"
                    label="Valor"
                    placeholder="ej: Bosch, 220V..."
                    value={row.value}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTempCaracteristicas(prev => prev.map(r => r.id === row.id ? { ...r, value: val } : r));
                    }}
                    sx={styles.inline.s268}
                  />
                  {tempCaracteristicas.length > 1 && (
                    <IconButton
                      size="small"
                      onClick={() => setTempCaracteristicas(prev => prev.filter(r => r.id !== row.id))}
                      sx={styles.inline.s29}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              ))}

              <Box sx={styles.inline.s269}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => setTempCaracteristicas(prev => [...prev, { id: String(Date.now()), key: '', value: '' }])}
                  sx={styles.inline.s225}
                >
                  + Agregar Fila
                </Button>
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions sx={styles.inline.s30}>
            <Button onClick={() => setCaracteristicasModalIndex(null)} sx={styles.inline.s158}>
              Cancelar
            </Button>
            <Button
              variant="contained"
              onClick={handleSaveCaracteristicas}
              sx={styles.inline.s136}
            >
              Guardar Características
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={Boolean(fotoZoomUrl)} onClose={() => setFotoZoomUrl(null)} maxWidth="md">
          <DialogTitle sx={styles.inline.s270}>
            <Typography variant="subtitle1" sx={styles.inline.s271}>Foto de la Cotización</Typography>
            <IconButton size="small" onClick={() => setFotoZoomUrl(null)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={styles.inline.s272}>
            {fotoZoomUrl && (
              <Box
                component="img"
                src={fotoZoomUrl}
                alt="Foto de la Cotización"
                sx={styles.inline.s273}
              />
            )}
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar Cotización"
          message={`¿Confirmas que deseas eliminar la cotización #${selectedRow?.ID_Cotizacion} del proveedor "${selectedRow?.Nombre_Proveedor}"? Se eliminarán todos sus materiales asociados.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      </Box>
    </PermissionGuard>
  );
}
