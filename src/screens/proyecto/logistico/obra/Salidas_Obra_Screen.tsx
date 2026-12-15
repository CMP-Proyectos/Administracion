'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, Paper, Chip,
  TextField, MenuItem, IconButton, Tooltip, Menu, Dialog,
  DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Divider, InputAdornment
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import InventoryIcon from '@mui/icons-material/Inventory';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FotoPreviewDialog from '@/components/shared/FotoPreviewDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { salidaObraService } from '@/services/salidaObraService';
import { guiaInternaService } from '@/services/guiaInternaService';
import { SalidaObra, DetalleSalida, StockAlmacenMaterial, SalidaObraItemForm } from '@/types/salida_obra';

export default function SalidasObraScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [salidas, setSalidas] = useState<SalidaObra[]>([]);

  const [almacenes, setAlmacenes] = useState<any[]>([]);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedSalida, setSelectedSalida] = useState<SalidaObra | null>(null);

  const [viewDetailModalOpen, setViewDetailModalOpen] = useState(false);
  const [viewingSalida, setViewingSalida] = useState<SalidaObra | null>(null);

  const [viewFotoModalOpen, setViewFotoModalOpen] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedAlmacenId, setSelectedAlmacenId] = useState<number | ''>('');
  const [codigoSalida, setCodigoSalida] = useState('');
  const [responsable, setResponsable] = useState('');
  const [fechaSalida, setFechaSalida] = useState(new Date().toISOString().split('T')[0]);
  const [fechaLlegada, setFechaLlegada] = useState(new Date().toISOString().split('T')[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stockMateriales, setStockMateriales] = useState<StockAlmacenMaterial[]>([]);
  const [loadingStock, setLoadingStock] = useState(false);

  const [salidaItems, setSalidaItems] = useState<SalidaObraItemForm[]>([
    { id: String(Date.now()), idMaterial: '', cantidad: 1, stockDisponible: 0 }
  ]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [listSalidas, listAlmacenes] = await Promise.all([
        salidaObraService.getByProject(projectId),
        guiaInternaService.getAlmacenes(projectId)
      ]);
      setSalidas(listSalidas);
      setAlmacenes(listAlmacenes || []);
      if (listAlmacenes && listAlmacenes.length > 0) {
        setSelectedAlmacenId(prev => (listAlmacenes.some((a: any) => a.ID_Almacen === prev) ? prev : listAlmacenes[0].ID_Almacen));
      }
    } catch (err: any) {
      console.error('Error fetching data in Salidas Obra:', err);
      setAlertInfo({
        severity: 'error',
        message: 'Ocurrió un error al cargar la información de salidas de obra.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  useEffect(() => {
    if (!selectedAlmacenId) {
      setStockMateriales([]);
      return;
    }

    const loadStock = async () => {
      setLoadingStock(true);
      try {
        const stock = await salidaObraService.getStockByAlmacen(Number(selectedAlmacenId));
        setStockMateriales(stock);

        setSalidaItems(prev =>
          prev.map(item => {
            if (!item.idMaterial) return item;
            const found = stock.find(s => s.ID_Material === Number(item.idMaterial));
            return {
              ...item,
              stockDisponible: found ? found.Stock_Disponible : 0
            };
          })
        );
      } catch (err) {
        console.error('Error loading stock for warehouse:', err);
      } finally {
        setLoadingStock(false);
      }
    };

    loadStock();
  }, [selectedAlmacenId]);

  const filteredSalidas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return salidas;
    return salidas.filter(s =>
      (s.Codigo || '').toLowerCase().includes(q) ||
      (s.Almacen?.Nombre_Almacen || '').toLowerCase().includes(q) ||
      (s.Responsable || '').toLowerCase().includes(q) ||
      (s.Fecha_Salida || '').toLowerCase().includes(q) ||
      (s.Fecha_Llegada || '').toLowerCase().includes(q)
    );
  }, [salidas, search]);

  const handleOpenMenu = (e: React.MouseEvent<HTMLElement>, salida: SalidaObra) => {
    setAnchorEl(e.currentTarget);
    setSelectedSalida(salida);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
    setSelectedSalida(null);
  };

  const handleOpenDetailModal = () => {
    if (selectedSalida) {
      setViewingSalida(selectedSalida);
      setViewDetailModalOpen(true);
    }
    handleCloseMenu();
  };

  const handleOpenFotoModal = () => {
    if (selectedSalida) {
      setViewingSalida(selectedSalida);
      setViewFotoModalOpen(true);
    }
    handleCloseMenu();
  };

  const handleOpenCreateModal = () => {
    const defaultAlm = almacenes.length > 0 ? almacenes[0].ID_Almacen : '';
    setSelectedAlmacenId(defaultAlm);
    setCodigoSalida('');
    setResponsable('');
    setFechaSalida(new Date().toISOString().split('T')[0]);
    setFechaLlegada(new Date().toISOString().split('T')[0]);
    setSelectedFile(null);
    setSalidaItems([{ id: String(Date.now()), idMaterial: '', cantidad: 1, stockDisponible: 0 }]);
    setCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setCreateModalOpen(false);
    setSelectedFile(null);
  };

  const handleAddItem = () => {
    setSalidaItems(prev => [
      ...prev,
      { id: String(Date.now()), idMaterial: '', cantidad: 1, stockDisponible: 0 }
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (salidaItems.length <= 1) {
      alert('Debe haber al menos un material en la salida.');
      return;
    }
    setSalidaItems(prev => prev.filter(item => item.id !== id));
  };

  const handleUpdateItemMaterial = (id: string, newMatId: number | '') => {
    const found = stockMateriales.find(s => s.ID_Material === Number(newMatId));
    const stockDisp = found ? found.Stock_Disponible : 0;

    setSalidaItems(prev =>
      prev.map(item => {
        if (item.id === id) {
          return {
            ...item,
            idMaterial: newMatId,
            stockDisponible: stockDisp,

            cantidad: item.cantidad && Number(item.cantidad) > stockDisp ? stockDisp : (item.cantidad || 1)
          };
        }
        return item;
      })
    );
  };

  const handleUpdateItemCantidad = (id: string, val: any) => {
    setSalidaItems(prev =>
      prev.map(item => (item.id === id ? { ...item, cantidad: val } : item))
    );
  };

  const handleSubmitSalida = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedAlmacenId) {
      alert('Por favor selecciona el almacén de origen.');
      return;
    }
    if (!codigoSalida.trim()) {
      alert('Por favor ingresa un código para la salida.');
      return;
    }
    if (!responsable.trim()) {
      alert('Por favor ingresa el nombre de la persona responsable del despacho.');
      return;
    }
    if (!fechaSalida || !fechaLlegada) {
      alert('Por favor completa las fechas de salida y llegada estimada.');
      return;
    }

    if (salidaItems.length === 0) {
      alert('Debe agregar al menos un material a la salida.');
      return;
    }

    const matIds = salidaItems.map(it => it.idMaterial).filter(Boolean);
    const uniqueMatIds = new Set(matIds);
    if (uniqueMatIds.size !== matIds.length) {
      alert('Hay materiales duplicados en el listado. Por favor agrupe la cantidad en una sola fila.');
      return;
    }

    for (let i = 0; i < salidaItems.length; i++) {
      const it = salidaItems[i];
      if (!it.idMaterial) {
        alert(`Selecciona el material para la fila #${i + 1}.`);
        return;
      }
      const cant = Number(it.cantidad);
      if (isNaN(cant) || cant <= 0) {
        alert(`Ingresa una cantidad mayor a 0 para la fila #${i + 1}.`);
        return;
      }

      const stockDisp = it.stockDisponible ?? 0;
      if (cant > stockDisp) {
        alert(
          `La cantidad solicitada (${cant}) supera el stock disponible (${stockDisp}) para el material en la fila #${i + 1}.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {

      let fotoUrl: string | null = null;
      if (selectedFile) {
        fotoUrl = await salidaObraService.uploadFoto(selectedFile, codigoSalida);
      }

      await salidaObraService.create(
        {
          ID_Almacen: Number(selectedAlmacenId),
          Codigo: codigoSalida,
          Responsable: responsable,
          Foto: fotoUrl,
          Fecha_Salida: fechaSalida,
          Fecha_Llegada: fechaLlegada
        },
        salidaItems.map(it => ({
          ID_Material: Number(it.idMaterial),
          Cantidad: Number(it.cantidad)
        }))
      );

      setAlertInfo({
        severity: 'success',
        message: `¡Salida "${codigoSalida}" registrada exitosamente con sus materiales descontados del stock!`
      });

      handleCloseCreateModal();
      fetchData();
    } catch (err: any) {
      console.error('Error guardando salida de obra:', err);
      alert(err.message || 'Error al guardar la salida de obra.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      id: 'Codigo',
      label: 'Código Salida',
      format: (val: string) => (
        <Typography sx={styles.inline.s126}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Almacen',
      label: 'Almacén de Origen',
      format: (_: any, row: SalidaObra) => (
        <Box sx={styles.inline.s71}>
          <WarehouseIcon sx={styles.inline.s471} />
          <Typography sx={styles.inline.s313}>
            {row.Almacen?.Nombre_Almacen || `Almacén #${row.ID_Almacen}`}
          </Typography>
        </Box>
      )
    },
    {
      id: 'Responsable',
      label: 'Responsable',
      format: (val: string) => (
        <Typography sx={styles.inline.s472}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Fecha_Salida',
      label: 'Fecha Despacho',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Fecha_Llegada',
      label: 'Est. Llegada a Frente',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Detalle_Salidas',
      label: 'Materiales Despachados',
      format: (detalles: DetalleSalida[]) => {
        if (!detalles || detalles.length === 0) {
          return <Typography sx={styles.inline.s386}>Sin materiales</Typography>;
        }
        return (
          <Typography sx={styles.inline.s448}>
            {detalles
              .map(d => `${d.Material?.Item || 'Material'} (${d.Cantidad.toLocaleString('es-PE')} ${d.Material?.Unidad || 'UND'})`)
              .join(', ')}
          </Typography>
        );
      }
    },
    {
      id: 'Foto',
      label: 'Sustento / Foto',
      format: (val: string | null) => {
        if (!val) {
          return <Typography sx={styles.inline.s210}>Sin sustento</Typography>;
        }
        return (
          <Button
            size="small"
            variant="outlined"
            startIcon={<PhotoCameraIcon sx={styles.inline.s130} />}
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            sx={styles.inline.s444}
          >
            Ver Foto
          </Button>
        );
      }
    }
  ];

  return (
    <PermissionGuard requiredRole="logistica_provincias">
      <Box sx={styles.inline.s473}>

        <Box sx={styles.inline.s474}>
          <Box sx={styles.inline.s475}>
            <IconButton onClick={() => router.back()} sx={styles.inline.s116}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Box sx={styles.inline.s4}>
                <LocalShippingIcon sx={styles.inline.s476} />
                <Typography variant="h5" sx={styles.inline.s6}>
                  Salidas de Obra (Despachos al Frente)
                </Typography>
              </Box>
              <Typography variant="body2" sx={styles.inline.s477}>
                Gestión y control de salidas de materiales desde el almacén hacia el frente de trabajo con validación de stock disponible
              </Typography>
            </Box>
          </Box>

          <Box sx={styles.inline.s285}>
            <Tooltip title="Actualizar datos">
              <IconButton onClick={fetchData} sx={styles.inline.s7}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenCreateModal}
              sx={styles.inline.s478}
            >
              Registrar Salida
            </Button>
          </Box>
        </Box>

        {alertInfo && (
          <Alert
            severity={alertInfo.severity}
            onClose={() => setAlertInfo(null)}
            sx={styles.inline.s479}
          >
            {alertInfo.message}
          </Alert>
        )}

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por código de salida, almacén, responsable..."
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            data={filteredSalidas}
            renderActions={(row: SalidaObra) => (
              <IconButton
                size="small"
                onClick={(e) => handleOpenMenu(e, row)}
                sx={styles.inline.s7}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            )}
          />
        )}

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleCloseMenu}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >
          <MenuItem onClick={handleOpenDetailModal} sx={styles.inline.s339}>
            <InventoryIcon fontSize="small" sx={styles.inline.s116} />
            Ver Detalle de Materiales
          </MenuItem>
          {selectedSalida?.Foto && (
            <MenuItem onClick={handleOpenFotoModal} sx={styles.inline.s339}>
              <PhotoCameraIcon fontSize="small" sx={styles.inline.s116} />
              Ver Foto / Sustento
            </MenuItem>
          )}
        </Menu>

        <Dialog
          open={viewDetailModalOpen}
          onClose={() => setViewDetailModalOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s340 }}
        >
          <DialogTitle
            sx={styles.inline.s220}
          >
            <Box>
              <Typography variant="subtitle1" sx={styles.inline.s6}>
                Detalle de Salida: {viewingSalida?.Codigo}
              </Typography>
              <Typography variant="caption" sx={styles.inline.s7}>
                Almacén: {viewingSalida?.Almacen?.Nombre_Almacen || '—'} | Responsable: {viewingSalida?.Responsable || '—'} | Fecha: {viewingSalida?.Fecha_Salida || '—'}
              </Typography>
            </Box>
            <IconButton size="small" onClick={() => setViewDetailModalOpen(false)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={styles.inline.s8}>
            {!viewingSalida?.Detalle_Salidas || viewingSalida.Detalle_Salidas.length === 0 ? (
              <Box sx={styles.inline.s19}>
                <Typography variant="body2" sx={styles.inline.s7}>
                  No se encontraron materiales registrados para esta salida.
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} sx={styles.inline.s325}>
                <Table size="small">
                  <TableHead sx={styles.inline.s21}>
                    <TableRow>
                      <TableCell sx={styles.inline.s230}>Código</TableCell>
                      <TableCell sx={styles.inline.s230}>Material / Ítem</TableCell>
                      <TableCell sx={styles.inline.s230}>Und</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Cantidad Despachada</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {viewingSalida.Detalle_Salidas.map((d: DetalleSalida) => (
                      <TableRow key={d.ID_DetallesSalida} hover>
                        <TableCell sx={styles.inline.s341}>
                          {d.Material?.CODIGO_MATERIAL || 'S/C'}
                        </TableCell>
                        <TableCell sx={styles.inline.s28}>
                          {d.Material?.Item || 'Material sin descripción'}
                        </TableCell>
                        <TableCell sx={styles.inline.s210}>
                          {d.Material?.Unidad || 'UND'}
                        </TableCell>
                        <TableCell sx={styles.inline.s466} align="right">
                          {d.Cantidad.toLocaleString('es-PE')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {viewingSalida?.Foto && (
              <Box sx={styles.inline.s468}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<OpenInNewIcon />}
                  href={viewingSalida.Foto}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={styles.inline.s158}
                >
                  Abrir Fotografía de Sustento en Pestaña Nueva
                </Button>
              </Box>
            )}
          </DialogContent>

          <DialogActions sx={styles.inline.s30}>
            <Button onClick={() => setViewDetailModalOpen(false)} variant="contained" sx={styles.components.buttonPrimary}>
              Cerrar
            </Button>
          </DialogActions>
        </Dialog>

        <FotoPreviewDialog
          open={viewFotoModalOpen}
          onClose={() => setViewFotoModalOpen(false)}
          title={`Fotografía / Sustento: ${viewingSalida?.Codigo || ''}`}
          fotoUrl={viewingSalida?.Foto}
          emptyMessage="No se adjuntó fotografía para esta salida."
        />

        <Dialog
          open={createModalOpen}
          onClose={handleCloseCreateModal}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s340 }}
        >
          <form onSubmit={handleSubmitSalida}>
            <DialogTitle
              sx={styles.inline.s220}
            >
              <Typography variant="subtitle1" sx={styles.inline.s6}>
                Registrar Salida de Obra (Despacho al Frente)
              </Typography>
              <IconButton size="small" onClick={handleCloseCreateModal}>
                <CloseIcon />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={styles.inline.s455}>
              <Stack spacing={2.5} sx={styles.inline.s269}>

                <Box sx={styles.inline.s12}>
                  <TextField
                    select
                    label="Almacén de Origen *"
                    value={selectedAlmacenId}
                    onChange={(e) => setSelectedAlmacenId(e.target.value === '' ? '' : Number(e.target.value))}
                    required
                    sx={styles.components.input}
                    helperText={loadingStock ? 'Cargando stock disponible...' : 'Selecciona el almacén desde el que salen los materiales'}
                  >
                    <MenuItem value="">
                      <em>Selecciona un almacén</em>
                    </MenuItem>
                    {selectedAlmacenId !== '' && !almacenes.some(a => a.ID_Almacen === selectedAlmacenId) && (
                      <MenuItem value={selectedAlmacenId} sx={styles.inline.s99}>
                        Almacén #{selectedAlmacenId}
                      </MenuItem>
                    )}
                    {almacenes.map((a) => (
                      <MenuItem key={a.ID_Almacen} value={a.ID_Almacen}>
                        {a.Nombre_Almacen}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    label="Código de la Salida *"
                    placeholder="Ej. SAL-001 o VALE-045"
                    value={codigoSalida}
                    onChange={(e) => setCodigoSalida(e.target.value)}
                    required
                    sx={styles.components.input}
                  />
                </Box>

                <Box sx={styles.inline.s12}>
                  <TextField
                    label="Responsable del Despacho *"
                    placeholder="Nombre de quien autoriza o entrega"
                    value={responsable}
                    onChange={(e) => setResponsable(e.target.value)}
                    required
                    sx={styles.components.input}
                  />

                  <Box>
                    <Typography variant="caption" sx={styles.inline.s480}>
                      Fotografía / Sustento de Salida (Opcional)
                    </Typography>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => fileInputRef.current?.click()}
                        sx={styles.inline.s158}
                      >
                        {selectedFile ? 'Cambiar Foto' : 'Adjuntar Foto'}
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        hidden
                        accept="image/*,application/pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setSelectedFile(file);
                        }}
                      />
                      {selectedFile && (
                        <Typography variant="caption" sx={styles.inline.s481}>
                          {selectedFile.name}
                        </Typography>
                      )}
                    </Stack>
                  </Box>
                </Box>

                <Box sx={styles.inline.s12}>
                  <TextField
                    type="date"
                    label="Fecha de Salida *"
                    value={fechaSalida}
                    onChange={(e) => setFechaSalida(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />

                  <TextField
                    type="date"
                    label="Fecha Estimada de Llegada al Frente *"
                    value={fechaLlegada}
                    onChange={(e) => setFechaLlegada(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />
                </Box>

                <Divider />

                <Box>
                  <Box sx={styles.inline.s255}>
                    <Box>
                      <Typography variant="subtitle2" sx={styles.inline.s378}>
                        Materiales a Despachar
                      </Typography>
                      <Typography variant="caption" sx={styles.inline.s7}>
                        La cantidad a despachar no puede superar el stock disponible en el almacén de origen
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={handleAddItem}
                      sx={styles.inline.s461}
                      disabled={stockMateriales.length === 0}
                    >
                      Agregar Material
                    </Button>
                  </Box>

                  {stockMateriales.length === 0 ? (
                    <Alert severity="info" sx={styles.inline.s340}>
                      No hay materiales con stock disponible registrado en el almacén seleccionado.
                    </Alert>
                  ) : (
                    <TableContainer component={Paper} sx={styles.inline.s325}>
                      <Table size="small">
                        <TableHead sx={styles.inline.s21}>
                          <TableRow>
                            <TableCell sx={styles.inline.s482}>
                              Material / Stock Disponible
                            </TableCell>
                            <TableCell sx={styles.inline.s483} align="right">
                              Stock Disponible
                            </TableCell>
                            <TableCell sx={styles.inline.s22} align="right">
                              Cantidad a Salir
                            </TableCell>
                            <TableCell sx={styles.inline.s464} />
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {salidaItems.map((item, idx) => {
                            const cant = Number(item.cantidad) || 0;
                            const stockDisp = item.stockDisponible ?? 0;
                            const isExceeded = cant > stockDisp;

                            return (
                              <TableRow key={item.id} hover>
                                <TableCell>
                                  <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    value={item.idMaterial}
                                    onChange={(e) =>
                                      handleUpdateItemMaterial(
                                        item.id,
                                        e.target.value === '' ? '' : Number(e.target.value)
                                      )
                                    }
                                    required
                                    sx={styles.components.input}
                                  >
                                    <MenuItem value="">
                                      <em>Selecciona un material</em>
                                    </MenuItem>
                                    {item.idMaterial !== '' && !stockMateriales.some(m => m.ID_Material === Number(item.idMaterial)) && (
                                      <MenuItem value={item.idMaterial} sx={styles.inline.s99}>
                                        Material #{item.idMaterial}
                                      </MenuItem>
                                    )}
                                    {stockMateriales.map((m) => (
                                      <MenuItem
                                        key={m.ID_Material}
                                        value={m.ID_Material}
                                        disabled={m.Stock_Disponible <= 0}
                                      >
                                        {m.CODIGO_MATERIAL} — {m.Item} ({m.Stock_Disponible.toLocaleString('es-PE')} {m.Unidad} disp.)
                                      </MenuItem>
                                    ))}
                                  </TextField>
                                </TableCell>
                                <TableCell align="right">
                                  <Chip
                                    size="small"
                                    label={`${stockDisp.toLocaleString('es-PE')} ${
                                      stockMateriales.find(s => s.ID_Material === Number(item.idMaterial))?.Unidad || 'UND'
                                    }`}
                                    sx={styles.inline.fn484(stockDisp)}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <TextField
                                    type="number"
                                    size="small"
                                    value={item.cantidad}
                                    onChange={(e) => handleUpdateItemCantidad(item.id, parseFloat(e.target.value) || '')}
                                    required
                                    error={isExceeded}
                                    helperText={isExceeded ? `Máx: ${stockDisp}` : ''}
                                    inputProps={{ min: 0.01, max: stockDisp, step: 'any' }}
                                    sx={styles.inline.s485}
                                  />
                                </TableCell>
                                <TableCell align="center">
                                  <IconButton
                                    size="small"
                                    onClick={() => handleRemoveItem(item.id)}
                                    disabled={salidaItems.length <= 1}
                                    sx={styles.inline.s117}
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Box>
              </Stack>
            </DialogContent>

            <DialogActions sx={styles.inline.s30}>
              <Button onClick={handleCloseCreateModal} sx={styles.inline.s158} disabled={submitting}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting || stockMateriales.length === 0}
                sx={styles.inline.s486}
              >
                {submitting ? 'Registrando...' : 'Registrar Salida'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Box>
    </PermissionGuard>
  );
}
