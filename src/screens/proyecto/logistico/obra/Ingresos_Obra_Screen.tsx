'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, Tabs, Tab, Paper, Chip,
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
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import InventoryIcon from '@mui/icons-material/Inventory';
import LockIcon from '@mui/icons-material/Lock';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FotoPreviewDialog from '@/components/shared/FotoPreviewDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { guiaInternaService } from '@/services/guiaInternaService';
import { compraObraService } from '@/services/compraObraService';
import { proveedorService } from '@/services/proveedorService';
import { materialService } from '@/services/materialService';
import { GuiaInterna, DetalleGuiaInterna } from '@/types/guia_interna';
import { CompraObra, CompraObraItemForm, DetalleCompraObra } from '@/types/compra_obra';

export default function IngresosObraScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [tabIndex, setTabIndex] = useState(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [guiasInternas, setGuiasInternas] = useState<GuiaInterna[]>([]);

  const [comprasObra, setComprasObra] = useState<CompraObra[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [materialesList, setMaterialesList] = useState<any[]>([]);
  const [almacenes, setAlmacenes] = useState<any[]>([]);

  const [anchorElGI, setAnchorElGI] = useState<null | HTMLElement>(null);
  const [selectedGI, setSelectedGI] = useState<GuiaInterna | null>(null);

  const [anchorElCompra, setAnchorElCompra] = useState<null | HTMLElement>(null);
  const [selectedCompra, setSelectedCompra] = useState<CompraObra | null>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [inputPassword, setInputPassword] = useState('');
  const [confirming, setConfirming] = useState(false);

  const [viewMaterialsModalOpen, setViewMaterialsModalOpen] = useState(false);
  const [viewingGI, setViewingGI] = useState<GuiaInterna | null>(null);

  const [viewFotoModalOpen, setViewFotoModalOpen] = useState(false);

  const [compraModalOpen, setCompraModalOpen] = useState(false);
  const [compraSubmitting, setCompraSubmitting] = useState(false);
  const [selectedProveedorId, setSelectedProveedorId] = useState<number | ''>('');
  const [selectedCompraAlmacenId, setSelectedCompraAlmacenId] = useState<number | ''>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [compraItems, setCompraItems] = useState<CompraObraItemForm[]>([
    { id: String(Date.now()), idMaterial: '', cantidad: 1, costoUnitario: '' }
  ]);

  const [viewCompraModalOpen, setViewCompraModalOpen] = useState(false);
  const [viewingCompra, setViewingCompra] = useState<CompraObra | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [listGuias, listCompras, listProvs, listMats, listAlmacenes] = await Promise.all([
        guiaInternaService.getByProject(projectId),
        compraObraService.getByProject(projectId),
        proveedorService.getAll(),
        materialService.getAll(),
        guiaInternaService.getAlmacenes(projectId)
      ]);
      setGuiasInternas(listGuias);
      setComprasObra(listCompras);
      setProveedores(listProvs || []);
      setMaterialesList(listMats || []);
      setAlmacenes(listAlmacenes || []);
    } catch (err: any) {
      console.error('Error fetching data in Ingresos Obra:', err);
      setAlertInfo({
        severity: 'error',
        message: 'Ocurrió un error al cargar la información de ingresos.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const filteredGuias = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guiasInternas;
    return guiasInternas.filter(g =>
      (g.Codigo || '').toLowerCase().includes(q) ||
      (g.Guia_Remision?.Codigo || '').toLowerCase().includes(q) ||
      (g.Almacen?.Nombre_Almacen || '').toLowerCase().includes(q) ||
      (g.Responsable || '').toLowerCase().includes(q) ||
      (g.Guia_Remision?.Orden_Compra?.Proveedor?.Nombre_Proveedor || '').toLowerCase().includes(q)
    );
  }, [guiasInternas, search]);

  const filteredCompras = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return comprasObra;
    return comprasObra.filter(c =>
      `cmp-${c.ID_Compra}`.includes(q) ||
      String(c.ID_Compra).includes(q) ||
      (c.Proveedor_Info?.Nombre_Proveedor || '').toLowerCase().includes(q) ||
      (c.Proveedor_Info?.RUC || '').toLowerCase().includes(q)
    );
  }, [comprasObra, search]);

  const handleOpenGIMenu = (e: React.MouseEvent<HTMLElement>, guia: GuiaInterna) => {
    setAnchorElGI(e.currentTarget);
    setSelectedGI(guia);
  };

  const handleCloseGIMenu = () => {
    setAnchorElGI(null);
    setSelectedGI(null);
  };

  const handleOpenConfirmModal = () => {
    if (selectedGI) {
      setViewingGI(selectedGI);
      setInputPassword('');
      setConfirmModalOpen(true);
    }
    handleCloseGIMenu();
  };

  const handleOpenMaterialsModal = () => {
    if (selectedGI) {
      setViewingGI(selectedGI);
      setViewMaterialsModalOpen(true);
    }
    handleCloseGIMenu();
  };

  const handleOpenFotoModal = () => {
    if (selectedGI) {
      setViewingGI(selectedGI);
      setViewFotoModalOpen(true);
    }
    handleCloseGIMenu();
  };

  const handleConfirmRecepcion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingGI || !viewingGI.ID_GuiaInterna) return;

    setConfirming(true);
    try {
      await guiaInternaService.confirmarRecepcion(viewingGI.ID_GuiaInterna, inputPassword);
      setAlertInfo({
        severity: 'success',
        message: `¡Recepción confirmada! La Guía Interna "${viewingGI.Codigo}" ingresó formalmente al almacén de obra.`
      });
      setConfirmModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Error confirmando recepcion:', err);
      alert(err.message || 'Error al validar la contraseña.');
    } finally {
      setConfirming(false);
    }
  };

  const handleOpenCompraMenu = (e: React.MouseEvent<HTMLElement>, compra: CompraObra) => {
    setAnchorElCompra(e.currentTarget);
    setSelectedCompra(compra);
  };

  const handleCloseCompraMenu = () => {
    setAnchorElCompra(null);
    setSelectedCompra(null);
  };

  const handleOpenViewCompra = () => {
    if (selectedCompra) {
      setViewingCompra(selectedCompra);
      setViewCompraModalOpen(true);
    }
    handleCloseCompraMenu();
  };

  const handleOpenCreateCompra = () => {
    setSelectedProveedorId('');
    setSelectedCompraAlmacenId(almacenes.length > 0 ? almacenes[0].ID_Almacen : '');
    setSelectedFile(null);
    setCompraItems([{ id: String(Date.now()), idMaterial: '', cantidad: 1, costoUnitario: '' }]);
    setCompraModalOpen(true);
  };

  const handleCloseCreateCompra = () => {
    setCompraModalOpen(false);
    setSelectedFile(null);
  };

  const handleAddItem = () => {
    setCompraItems(prev => [
      ...prev,
      { id: String(Date.now()), idMaterial: '', cantidad: 1, costoUnitario: '' }
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (compraItems.length <= 1) {
      alert('Debe haber al menos un material en la compra.');
      return;
    }
    setCompraItems(prev => prev.filter(item => item.id !== id));
  };

  const handleUpdateItem = (id: string, field: 'idMaterial' | 'cantidad' | 'costoUnitario', val: any) => {
    setCompraItems(prev =>
      prev.map(item => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const totalCompraModal = useMemo(() => {
    return compraItems.reduce((acc, curr) => {
      const cant = Number(curr.cantidad) || 0;
      const cu = Number(curr.costoUnitario) || 0;
      return acc + cant * cu;
    }, 0);
  }, [compraItems]);

  const handleSubmitCompra = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProveedorId) {
      alert('Por favor selecciona el proveedor local.');
      return;
    }
    if (!selectedCompraAlmacenId) {
      alert('Por favor selecciona el almacén de destino en obra.');
      return;
    }
    if (!selectedFile) {
      alert('Por favor adjunta el comprobante de pago (factura/boleta).');
      return;
    }

    for (let i = 0; i < compraItems.length; i++) {
      const it = compraItems[i];
      if (!it.idMaterial) {
        alert(`Selecciona el material para el ítem #${i + 1}.`);
        return;
      }
      if (Number(it.cantidad) <= 0) {
        alert(`Ingresa una cantidad mayor a 0 para el ítem #${i + 1}.`);
        return;
      }
      if (Number(it.costoUnitario) < 0 || it.costoUnitario === '') {
        alert(`Ingresa un costo unitario válido para el ítem #${i + 1}.`);
        return;
      }
    }

    setCompraSubmitting(true);
    try {

      const comprobanteUrl = await compraObraService.uploadComprobante(
        selectedFile,
        Number(selectedProveedorId)
      );

      await compraObraService.create(
        {
          Proveedor: Number(selectedProveedorId),
          ID_Proyecto: projectId,
          ID_Almacen: Number(selectedCompraAlmacenId),
          Comprobante: comprobanteUrl
        },
        compraItems.map(it => ({
          ID_Material: Number(it.idMaterial),
          Cantidad: Number(it.cantidad),
          Costo_Unitario: Number(it.costoUnitario)
        }))
      );

      setAlertInfo({
        severity: 'success',
        message: 'Compra en obra registrada con éxito.'
      });

      handleCloseCreateCompra();
      fetchData();
    } catch (err: any) {
      console.error('Error saving compra obra:', err);
      alert(`Error al guardar: ${err.message || err}`);
    } finally {
      setCompraSubmitting(false);
    }
  };

  const columnsGuias = [
    {
      id: 'Codigo',
      label: 'Código GI',
      format: (val: string) => (
        <Typography sx={styles.inline.s126}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Guia_Remision',
      label: 'Guía Remisión (Prov.)',
      format: (_: any, row: GuiaInterna) => (
        <Box>
          <Typography sx={styles.inline.s313}>
            {row.Guia_Remision?.Codigo || `GR-${row.ID_GuiaRemision}`}
          </Typography>
          {row.Guia_Remision?.Orden_Compra?.Proveedor?.Nombre_Proveedor && (
            <Typography variant="caption" sx={styles.inline.s276}>
              {row.Guia_Remision.Orden_Compra.Proveedor.Nombre_Proveedor}
            </Typography>
          )}
        </Box>
      )
    },
    {
      id: 'Almacen',
      label: 'Almacén Destino',
      format: (_: any, row: GuiaInterna) => (
        <Chip
          size="small"
          icon={<WarehouseIcon sx={styles.inline.s375} />}
          label={row.Almacen?.Nombre_Almacen || `Almacén #${row.ID_Almacen}`}
          sx={styles.inline.s376}
        />
      )
    },
    {
      id: 'Responsable',
      label: 'Responsable Lima',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Fecha_Envio',
      label: 'Fecha Salida',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Fecha_Estimada_Llegada',
      label: 'Est. Llegada',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Estado',
      label: 'Estado en Obra',
      format: (val: boolean | null | undefined) => {
        if (val === true) {
          return (
            <Chip
              size="small"
              icon={<CheckCircleIcon sx={styles.inline.s375} />}
              label="Recibido en Obra"
              sx={styles.inline.s317}
            />
          );
        }
        return (
          <Chip
            size="small"
            label="En Tránsito (Pendiente)"
            sx={styles.inline.s319}
          />
        );
      }
    }
  ];

  const columnsCompras = [
    {
      id: 'ID_Compra',
      label: 'Cód. Compra',
      format: (val: number) => (
        <Typography sx={styles.inline.s126}>
          CMP-{String(val).padStart(4, '0')}
        </Typography>
      )
    },
    {
      id: 'Almacen',
      label: 'Almacén de Obra',
      format: (_: any, row: CompraObra) => (
        <Typography sx={styles.inline.s313}>
          {row.Almacen?.Nombre_Almacen || '—'}
        </Typography>
      )
    },
    {
      id: 'Proveedor_Info',
      label: 'Proveedor Local',
      format: (_: any, row: CompraObra) => (
        <Box>
          <Typography sx={styles.inline.s313}>
            {row.Proveedor_Info?.Nombre_Proveedor || 'Proveedor no especificado'}
          </Typography>
          {row.Proveedor_Info?.RUC && (
            <Typography variant="caption" sx={styles.inline.s7}>
              RUC: {row.Proveedor_Info.RUC}
            </Typography>
          )}
        </Box>
      )
    },
    {
      id: 'Detalle_CompraObra',
      label: 'Materiales Adquiridos',
      format: (detalles: DetalleCompraObra[]) => {
        if (!detalles || detalles.length === 0) return <Typography sx={styles.inline.s386}>Sin materiales</Typography>;
        return (
          <Typography sx={styles.inline.s448}>
            {detalles.map(d => `${d.Material?.Item || 'Material'} (${d.Cantidad} ${d.Material?.Unidad || 'UND'})`).join(', ')}
          </Typography>
        );
      }
    },
    {
      id: 'Total_Compra',
      label: 'Total Compra',
      format: (val: number) => (
        <Typography sx={styles.inline.s449}>
          S/ {(val || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Typography>
      )
    },
    {
      id: 'Comprobante',
      label: 'Comprobante',
      format: (val: string | null) => {
        if (!val) {
          return <Typography sx={styles.inline.s210}>Sin comprobante</Typography>;
        }
        return (
          <Button
            size="small"
            variant="outlined"
            startIcon={<OpenInNewIcon sx={styles.inline.s130} />}
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            sx={styles.inline.s444}
          >
            Ver Archivo
          </Button>
        );
      }
    }
  ];

  return (
    <PermissionGuard requiredRole="logistica_provincias">
      <Box sx={styles.inline.s211}>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}`)}
            sx={styles.inline.s198}
          >
            Volver a Proyecto {projectId}
          </Button>
        </Box>

        <Box sx={styles.inline.s323}>
          <Box>
            <Typography variant="h5" sx={styles.inline.s324}>
              Ingresos al Almacén de Obra
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Recepción y conformidad de suministros desde Lima y registro de compras locales directas en obra
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={fetchData}
              sx={styles.inline.s158}
            >
              Actualizar
            </Button>
            {tabIndex === 1 && (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                onClick={handleOpenCreateCompra}
                sx={styles.inline.s450}
              >
                Registrar Compra en Obra
              </Button>
            )}
          </Stack>
        </Box>

        {alertInfo && (
          <Alert severity={alertInfo.severity} sx={styles.inline.s139} onClose={() => setAlertInfo(null)}>
            {alertInfo.message}
          </Alert>
        )}

        <Paper elevation={0} sx={styles.inline.s445}>
          <Tabs
            value={tabIndex}
            onChange={(_, val) => {
              setTabIndex(val);
              setSearch('');
            }}
            indicatorColor="primary"
            textColor="primary"
          >
            <Tab
              icon={<WarehouseIcon />}
              iconPosition="start"
              label={`1. Ingresos desde Lima (${guiasInternas.length})`}
              sx={styles.inline.s446}
            />
            <Tab
              icon={<ShoppingCartIcon />}
              iconPosition="start"
              label={`2. Compras en Obra (${comprasObra.length})`}
              sx={styles.inline.s446}
            />
          </Tabs>
        </Paper>

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={
              tabIndex === 0
                ? 'Buscar por código de guía interna, guía remisión, almacén o responsable...'
                : 'Buscar por código de compra, proveedor local o RUC...'
            }
          />
        </Box>

        {tabIndex === 0 && (
          <>
            {loading ? (
              <Box sx={styles.inline.s287}>
                <CircularProgress />
              </Box>
            ) : (
              <DataTable
                columns={columnsGuias}
                data={filteredGuias}
                renderActions={(row: GuiaInterna) => (
                  <IconButton
                    size="small"
                    onClick={(e) => handleOpenGIMenu(e, row)}
                    sx={styles.inline.s7}
                  >
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                )}
              />
            )}

            <Menu
              anchorEl={anchorElGI}
              open={Boolean(anchorElGI)}
              onClose={handleCloseGIMenu}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem onClick={handleOpenMaterialsModal} sx={styles.inline.s339}>
                <InventoryIcon fontSize="small" sx={styles.inline.s116} />
                Ver Materiales Despachados
              </MenuItem>
              <MenuItem onClick={handleOpenFotoModal} sx={styles.inline.s339}>
                <PhotoCameraIcon fontSize="small" sx={styles.inline.s288} />
                Ver Foto de Lima
              </MenuItem>
              {selectedGI?.Estado !== true && (
                <MenuItem
                  onClick={handleOpenConfirmModal}
                  sx={styles.inline.s451}
                >
                  <LockIcon fontSize="small" />
                  Confirmar Recepción en Obra
                </MenuItem>
              )}
            </Menu>

            <Dialog
              open={confirmModalOpen}
              onClose={() => setConfirmModalOpen(false)}
              maxWidth="xs"
              fullWidth
              PaperProps={{ sx: styles.inline.s340 }}
            >
              <form onSubmit={handleConfirmRecepcion}>
                <DialogTitle
                  sx={styles.inline.s452}
                >
                  <LockIcon sx={styles.inline.s453} />
                  <Box>
                    <Typography variant="subtitle1" sx={styles.inline.s6}>
                      Confirmar Llegada a Obra
                    </Typography>
                    <Typography variant="caption" sx={styles.inline.s7}>
                      Guía Interna: {viewingGI?.Codigo}
                    </Typography>
                  </Box>
                </DialogTitle>

                <DialogContent sx={styles.inline.s8}>
                  <Typography variant="body2" sx={styles.inline.s454}>
                    Ingresa la contraseña asignada a esta Guía Interna para garantizar y conformar la recepción física de los materiales en el almacén de obra:
                  </Typography>

                  <TextField
                    type="password"
                    fullWidth
                    label="Contraseña de la Guía"
                    value={inputPassword}
                    onChange={(e) => setInputPassword(e.target.value)}
                    required
                    placeholder="••••••"
                    autoFocus
                    sx={styles.components.input}
                  />
                </DialogContent>

                <DialogActions sx={styles.inline.s30}>
                  <Button onClick={() => setConfirmModalOpen(false)} sx={styles.inline.s158} disabled={confirming}>
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={confirming}
                    sx={styles.inline.s450}
                  >
                    {confirming ? 'Validando...' : 'Confirmar Recepción'}
                  </Button>
                </DialogActions>
              </form>
            </Dialog>

            <Dialog
              open={viewMaterialsModalOpen}
              onClose={() => setViewMaterialsModalOpen(false)}
              maxWidth="md"
              fullWidth
              PaperProps={{ sx: styles.inline.s340 }}
            >
              <DialogTitle
                sx={styles.inline.s220}
              >
                <Box>
                  <Typography variant="subtitle1" sx={styles.inline.s6}>
                    Materiales Despachados — Guía {viewingGI?.Codigo}
                  </Typography>
                  <Typography variant="caption" sx={styles.inline.s7}>
                    Almacén Destino: {viewingGI?.Almacen?.Nombre_Almacen || '—'}
                  </Typography>
                </Box>
                <IconButton size="small" onClick={() => setViewMaterialsModalOpen(false)}>
                  <CloseIcon />
                </IconButton>
              </DialogTitle>

              <DialogContent sx={styles.inline.s8}>
                {!viewingGI?.Detalle_GuiaInterna || viewingGI.Detalle_GuiaInterna.length === 0 ? (
                  <Box sx={styles.inline.s19}>
                    <Typography variant="body2" sx={styles.inline.s7}>
                      No se encontraron detalles de materiales para esta guía.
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
                          <TableCell sx={styles.inline.s230} align="right">Cantidad Recibida</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewingGI.Detalle_GuiaInterna.map((d: DetalleGuiaInterna) => {
                          const mat = d.Detalle_GuiaRemision?.Detalle_OrdenCompra?.Material;
                          return (
                            <TableRow key={d.ID_DetalleGI} hover>
                              <TableCell sx={styles.inline.s341}>
                                {mat?.CODIGO_MATERIAL || 'S/C'}
                              </TableCell>
                              <TableCell sx={styles.inline.s28}>
                                {mat?.Item || 'Material sin descripción'}
                              </TableCell>
                              <TableCell sx={styles.inline.s210}>
                                {mat?.Unidad || 'UND'}
                              </TableCell>
                              <TableCell sx={styles.inline.s389} align="right">
                                {Number(d.Cantidad).toLocaleString('es-PE')}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </DialogContent>

              <DialogActions sx={styles.inline.s30}>
                <Button onClick={() => setViewMaterialsModalOpen(false)} variant="contained" sx={styles.components.buttonPrimary}>
                  Cerrar
                </Button>
              </DialogActions>
            </Dialog>

            <FotoPreviewDialog
              open={viewFotoModalOpen}
              onClose={() => setViewFotoModalOpen(false)}
              title={`Foto de Comprobante (Lima): ${viewingGI?.Codigo || ''}`}
              fotoUrl={viewingGI?.Foto}
              emptyMessage="No se adjuntó foto para esta guía interna."
            />
          </>
        )}

        {tabIndex === 1 && (
          <>
            {loading ? (
              <Box sx={styles.inline.s287}>
                <CircularProgress />
              </Box>
            ) : (
              <DataTable
                columns={columnsCompras}
                data={filteredCompras}
                renderActions={(row: CompraObra) => (
                  <IconButton
                    size="small"
                    onClick={(e) => handleOpenCompraMenu(e, row)}
                    sx={styles.inline.s7}
                  >
                    <MoreVertIcon fontSize="small" />
                  </IconButton>
                )}
              />
            )}

            <Menu
              anchorEl={anchorElCompra}
              open={Boolean(anchorElCompra)}
              onClose={handleCloseCompraMenu}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem onClick={handleOpenViewCompra} sx={styles.inline.s339}>
                <ReceiptLongIcon fontSize="small" sx={styles.inline.s116} />
                Ver Detalle de Compra
              </MenuItem>
            </Menu>

            <Dialog
              open={compraModalOpen}
              onClose={handleCloseCreateCompra}
              maxWidth="md"
              fullWidth
              PaperProps={{ sx: styles.inline.s340 }}
            >
              <form onSubmit={handleSubmitCompra}>
                <DialogTitle
                  sx={styles.inline.s220}
                >
                  <Typography variant="subtitle1" sx={styles.inline.s6}>
                    Registrar Compra Directa en Obra
                  </Typography>
                  <IconButton size="small" onClick={handleCloseCreateCompra}>
                    <CloseIcon />
                  </IconButton>
                </DialogTitle>

                <DialogContent sx={styles.inline.s455}>
                  <Stack spacing={3}>

                    <Box sx={styles.inline.s456}>
                      <TextField
                        select
                        label="Almacén de Destino *"
                        value={selectedCompraAlmacenId}
                        onChange={(e) => setSelectedCompraAlmacenId(e.target.value === '' ? '' : Number(e.target.value))}
                        required
                        sx={styles.components.input}
                      >
                        <MenuItem value="">
                          <em>Selecciona un almacén</em>
                        </MenuItem>
                        {almacenes.map((a) => (
                          <MenuItem key={a.ID_Almacen} value={a.ID_Almacen}>
                            {a.Nombre_Almacen}
                          </MenuItem>
                        ))}
                      </TextField>

                      <TextField
                        select
                        label="Proveedor Local *"
                        value={selectedProveedorId}
                        onChange={(e) => setSelectedProveedorId(e.target.value === '' ? '' : Number(e.target.value))}
                        required
                        sx={styles.components.input}
                      >
                        <MenuItem value="">
                          <em>Selecciona un proveedor</em>
                        </MenuItem>
                        {proveedores.map((p) => (
                          <MenuItem key={p.ID_Proveedor} value={p.ID_Proveedor}>
                            {p.Nombre_Proveedor} {p.RUC ? `(RUC: ${p.RUC})` : ''}
                          </MenuItem>
                        ))}
                      </TextField>

                      <Box sx={styles.inline.s457}>
                        <Typography variant="caption" sx={styles.inline.s458}>
                          Comprobante de Pago *
                        </Typography>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Button
                            variant="outlined"
                            onClick={() => fileInputRef.current?.click()}
                            sx={styles.inline.s459}
                          >
                            {selectedFile ? 'Cambiar' : 'Subir Archivo'}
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
                            <Typography variant="caption" sx={styles.inline.s460}>
                              {selectedFile.name}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </Box>

                    <Divider />

                    <Box>
                      <Box sx={styles.inline.s255}>
                        <Typography variant="subtitle2" sx={styles.inline.s378}>
                          Materiales de la Compra
                        </Typography>
                        <Button
                          size="small"
                          startIcon={<AddIcon />}
                          onClick={handleAddItem}
                          sx={styles.inline.s461}
                        >
                          Agregar Material
                        </Button>
                      </Box>

                      <TableContainer component={Paper} sx={styles.inline.s325}>
                        <Table size="small">
                          <TableHead sx={styles.inline.s21}>
                            <TableRow>
                              <TableCell sx={styles.inline.s462}>Material</TableCell>
                              <TableCell sx={styles.inline.s22} align="right">Cantidad</TableCell>
                              <TableCell sx={styles.inline.s22} align="right">C.U. (S/)</TableCell>
                              <TableCell sx={styles.inline.s463} align="right">Subtotal</TableCell>
                              <TableCell sx={styles.inline.s464} />
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {compraItems.map((item, idx) => {
                              const cant = Number(item.cantidad) || 0;
                              const cu = Number(item.costoUnitario) || 0;
                              const subtotal = cant * cu;
                              return (
                                <TableRow key={item.id} hover>
                                  <TableCell>
                                    <TextField
                                      select
                                      fullWidth
                                      size="small"
                                      value={item.idMaterial}
                                      onChange={(e) => handleUpdateItem(item.id, 'idMaterial', e.target.value === '' ? '' : Number(e.target.value))}
                                      required
                                      sx={styles.components.input}
                                    >
                                      <MenuItem value="">
                                        <em>Selecciona un material</em>
                                      </MenuItem>
                                      {materialesList.map((m) => (
                                        <MenuItem key={m.ID_Material} value={m.ID_Material}>
                                          {m.CODIGO_MATERIAL} — {m.Item} ({m.Unidad || 'UND'})
                                        </MenuItem>
                                      ))}
                                    </TextField>
                                  </TableCell>
                                  <TableCell align="right">
                                    <TextField
                                      type="number"
                                      size="small"
                                      value={item.cantidad}
                                      onChange={(e) => handleUpdateItem(item.id, 'cantidad', parseFloat(e.target.value) || '')}
                                      required
                                      inputProps={{ min: 0.01, step: 'any' }}
                                      sx={styles.inline.s465}
                                    />
                                  </TableCell>
                                  <TableCell align="right">
                                    <TextField
                                      type="number"
                                      size="small"
                                      value={item.costoUnitario}
                                      onChange={(e) => handleUpdateItem(item.id, 'costoUnitario', parseFloat(e.target.value) || '')}
                                      required
                                      inputProps={{ min: 0, step: 'any' }}
                                      sx={styles.inline.s465}
                                    />
                                  </TableCell>
                                  <TableCell align="right">
                                    <Typography sx={styles.inline.s466}>
                                      S/ {subtotal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="center">
                                    <IconButton
                                      size="small"
                                      onClick={() => handleRemoveItem(item.id)}
                                      disabled={compraItems.length <= 1}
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

                      <Box sx={styles.inline.s467}>
                        <Typography variant="subtitle1" sx={styles.inline.s6}>
                          Total de la Compra:{' '}
                          <span style={styles.inline.s453}>
                            S/ {totalCompraModal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </Typography>
                      </Box>
                    </Box>
                  </Stack>
                </DialogContent>

                <DialogActions sx={styles.inline.s30}>
                  <Button onClick={handleCloseCreateCompra} sx={styles.inline.s158} disabled={compraSubmitting}>
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={compraSubmitting}
                    sx={styles.inline.s450}
                  >
                    {compraSubmitting ? 'Guardando...' : 'Guardar Compra en Obra'}
                  </Button>
                </DialogActions>
              </form>
            </Dialog>

            <Dialog
              open={viewCompraModalOpen}
              onClose={() => setViewCompraModalOpen(false)}
              maxWidth="md"
              fullWidth
              PaperProps={{ sx: styles.inline.s340 }}
            >
              <DialogTitle
                sx={styles.inline.s220}
              >
                <Box>
                  <Typography variant="subtitle1" sx={styles.inline.s6}>
                    Detalle de Compra: CMP-{String(viewingCompra?.ID_Compra || '').padStart(4, '0')}
                  </Typography>
                  <Typography variant="caption" sx={styles.inline.s7}>
                    Almacén: {viewingCompra?.Almacen?.Nombre_Almacen || '—'} | Proveedor: {viewingCompra?.Proveedor_Info?.Nombre_Proveedor || 'Sin Proveedor'} | Total: S/{' '}
                    {(viewingCompra?.Total_Compra || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                  </Typography>
                </Box>
                <IconButton size="small" onClick={() => setViewCompraModalOpen(false)}>
                  <CloseIcon />
                </IconButton>
              </DialogTitle>

              <DialogContent sx={styles.inline.s8}>
                {!viewingCompra?.Detalle_CompraObra || viewingCompra.Detalle_CompraObra.length === 0 ? (
                  <Box sx={styles.inline.s19}>
                    <Typography variant="body2" sx={styles.inline.s7}>
                      No se encontraron ítems para esta compra.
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
                          <TableCell sx={styles.inline.s230} align="right">Cantidad</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Costo Unitario</TableCell>
                          <TableCell sx={styles.inline.s230} align="right">Subtotal</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewingCompra.Detalle_CompraObra.map((d: DetalleCompraObra) => {
                          const subtotal = d.Cantidad * d.Costo_Unitario;
                          return (
                            <TableRow key={d.ID_DetalleCompraObra} hover>
                              <TableCell sx={styles.inline.s341}>
                                {d.Material?.CODIGO_MATERIAL || 'S/C'}
                              </TableCell>
                              <TableCell sx={styles.inline.s28}>
                                {d.Material?.Item || 'Material sin descripción'}
                              </TableCell>
                              <TableCell sx={styles.inline.s210}>
                                {d.Material?.Unidad || 'UND'}
                              </TableCell>
                              <TableCell sx={styles.inline.s342} align="right">
                                {d.Cantidad.toLocaleString('es-PE')}
                              </TableCell>
                              <TableCell sx={styles.inline.s385} align="right">
                                S/ {d.Costo_Unitario.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                              </TableCell>
                              <TableCell sx={styles.inline.s389} align="right">
                                S/ {subtotal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}

                {viewingCompra?.Comprobante && (
                  <Box sx={styles.inline.s468}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<OpenInNewIcon />}
                      href={viewingCompra.Comprobante}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={styles.inline.s158}
                    >
                      Abrir Comprobante de Pago en Pestaña Nueva
                    </Button>
                  </Box>
                )}
              </DialogContent>

              <DialogActions sx={styles.inline.s30}>
                <Button onClick={() => setViewCompraModalOpen(false)} variant="contained" sx={styles.components.buttonPrimary}>
                  Cerrar
                </Button>
              </DialogActions>
            </Dialog>
          </>
        )}
      </Box>
    </PermissionGuard>
  );
}
