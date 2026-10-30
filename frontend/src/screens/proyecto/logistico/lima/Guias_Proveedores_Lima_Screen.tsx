'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Menu, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, CircularProgress, Paper, Grid, Card, CardContent,
  Divider, InputAdornment, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { guiaRemisionService } from '@/services/guiaRemisionService';
import { activoService } from '@/services/activoService';
import { DetalleGuiaViewRow, ObservacionGuia } from '@/types/guia_remision';
import { Activo } from '@/types/activo';

export default function GuiasProveedoresLimaScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [detalles, setDetalles] = useState<DetalleGuiaViewRow[]>([]);
  const [ordenesCompra, setOrdenesCompra] = useState<any[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const activoMaterialIds = useMemo(() => {
    return new Set(activos.filter(a => a.ID_Material).map(a => a.ID_Material!));
  }, [activos]);

  const [unlockedGuias, setUnlockedGuias] = useState<Set<number>>(new Set());

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [pendingAnchorEl, setPendingAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<DetalleGuiaViewRow | null>(null);

  const [passwordDialogOpen, setPasswordDialogOpen] = useState<boolean>(false);
  const [inputPassword, setInputPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [submittingGuia, setSubmittingGuia] = useState(false);
  const [newCodigoGuia, setNewCodigoGuia] = useState('');
  const [newFechaGuia, setNewFechaGuia] = useState(new Date().toISOString().split('T')[0]);
  const [selectedOcId, setSelectedOcId] = useState<number | ''>('');
  const [newContrasena, setNewContrasena] = useState('');

  const [cantidadesRecibidas, setCantidadesRecibidas] = useState<{ [idDetalleOC: number]: string }>({});

  const [observacionOpen, setObservacionOpen] = useState(false);
  const [submittingObs, setSubmittingObs] = useState(false);
  const [obsCantidad, setObsCantidad] = useState<string>('');
  const [obsTexto, setObsTexto] = useState<string>('');
  const [obsFile, setObsFile] = useState<File | null>(null);
  const [obsFilePreview, setObsFilePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [verObservacionesOpen, setVerObservacionesOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [detallesData, ordenesData, activosData] = await Promise.all([
        guiaRemisionService.getDetallesGuia(projectId),
        guiaRemisionService.getOrdenesParaProyecto(projectId),
        activoService.getAll()
      ]);
      setDetalles(detallesData);
      setOrdenesCompra(ordenesData);
      setActivos(activosData || []);
    } catch (err: any) {
      console.error('Error al cargar datos de guías:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al cargar guías de remisión.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return detalles;
    return detalles.filter(d =>
      d.Codigo_Guia.toLowerCase().includes(term) ||
      d.Codigo_Material.toLowerCase().includes(term) ||
      d.Item_Material.toLowerCase().includes(term) ||
      d.Nombre_Proveedor?.toLowerCase().includes(term)
    );
  }, [detalles, search]);

  const handleThreeDotsClick = (event: React.MouseEvent<HTMLElement>, row: DetalleGuiaViewRow) => {
    setSelectedRow(row);

    if (row.Contrasena && row.Contrasena.trim() !== '' && !unlockedGuias.has(row.ID_GuiaRemision)) {
      setPendingAnchorEl(event.currentTarget);
      setInputPassword('');
      setPasswordError(null);
      setPasswordDialogOpen(true);
    } else {
      setAnchorEl(event.currentTarget);
    }
  };

  const handleVerifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRow) return;

    if (inputPassword === selectedRow.Contrasena) {
      setUnlockedGuias(prev => new Set(prev).add(selectedRow.ID_GuiaRemision));
      setPasswordDialogOpen(false);

      setAnchorEl(pendingAnchorEl);
      setPendingAnchorEl(null);
    } else {
      setPasswordError('Contraseña incorrecta. Solo personal autorizado puede analizar o gestionar esta guía.');
    }
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenRegistrarObservacion = () => {
    if (!selectedRow) return;
    setObsCantidad('');
    setObsTexto('');
    setObsFile(null);
    setObsFilePreview(null);
    setObservacionOpen(true);
    handleMenuClose();
  };

  const handleOpenVerObservaciones = () => {
    if (!selectedRow) return;
    setVerObservacionesOpen(true);
    handleMenuClose();
  };

  const handleOpenDelete = () => {
    if (!selectedRow) return;
    setDeleteOpen(true);
    handleMenuClose();
  };

  const handleSaveObservacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRow) return;

    const cantNum = Number(obsCantidad);
    if (isNaN(cantNum) || cantNum <= 0) {
      setAlertInfo({ severity: 'error', message: 'La cantidad observada debe ser un número mayor a 0.' });
      return;
    }

    if (cantNum > selectedRow.Cantidad_Neta) {
      setAlertInfo({
        severity: 'error',
        message: `La cantidad observada (${cantNum}) no puede superar la cantidad neta disponible (${selectedRow.Cantidad_Neta}).`
      });
      return;
    }

    if (!obsTexto.trim()) {
      setAlertInfo({ severity: 'error', message: 'Debes ingresar una descripción de la falla o problema.' });
      return;
    }

    setSubmittingObs(true);
    try {
      await guiaRemisionService.addObservacion(
        selectedRow.ID_DetalleGuia,
        selectedRow.Codigo_Guia,
        obsTexto.trim(),
        cantNum,
        obsFile || undefined
      );

      setAlertInfo({ severity: 'success', message: 'Observación registrada exitosamente.' });
      setObservacionOpen(false);

      await loadData();
    } catch (err: any) {
      console.error('Error al registrar observación:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al registrar observación.' });
    } finally {
      setSubmittingObs(false);
    }
  };

  const handleSaveGuia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCodigoGuia.trim()) {
      setAlertInfo({ severity: 'error', message: 'El código de la guía de remisión es obligatorio.' });
      return;
    }
    if (!selectedOcId) {
      setAlertInfo({ severity: 'error', message: 'Debes seleccionar una Orden de Compra asociada.' });
      return;
    }

    // Preparar detalles: solo aquellos con Cantidad_Base > 0
    const itemsPayload = Object.entries(cantidadesRecibidas)
      .map(([idDetOC, cantStr]) => ({
        ID_DetalleOC: Number(idDetOC),
        Cantidad_Base: Number(cantStr) || 0
      }))
      .filter(item => item.Cantidad_Base > 0);

    if (itemsPayload.length === 0) {
      setAlertInfo({
        severity: 'error',
        message: 'Debes ingresar la cantidad recibida (> 0) de al menos un material de la Orden de Compra.'
      });
      return;
    }

    setSubmittingGuia(true);
    try {
      await guiaRemisionService.createGuiaConDetalles(
        {
          Codigo: newCodigoGuia.trim(),
          ID_OrdenCompra: Number(selectedOcId),
          Fecha_Guia: newFechaGuia,
          Contrasena: newContrasena.trim() || null
        },
        itemsPayload
      );

      setAlertInfo({ severity: 'success', message: 'Guía de remisión e ítems registrados correctamente.' });
      setFormOpen(false);

      setNewCodigoGuia('');
      setSelectedOcId('');
      setNewContrasena('');
      setCantidadesRecibidas({});
      await loadData();
    } catch (err: any) {
      console.error('Error al registrar guía de remisión:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al guardar la guía.' });
    } finally {
      setSubmittingGuia(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedRow) return;
    setSubmittingDelete(true);
    try {
      await guiaRemisionService.deleteGuia(selectedRow.ID_GuiaRemision);
      setAlertInfo({ severity: 'success', message: `Guía "${selectedRow.Codigo_Guia}" eliminada con éxito.` });
      setDeleteOpen(false);
      setSelectedRow(null);
      await loadData();
    } catch (err: any) {
      console.error('Error al eliminar guía:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al eliminar la guía.' });
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setObsFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setObsFilePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const selectedOC = useMemo(() => {
    if (!selectedOcId) return null;
    return ordenesCompra.find(oc => oc.ID_OrdenCompra === selectedOcId) || null;
  }, [selectedOcId, ordenesCompra]);

  const columns = [
    {
      id: 'Codigo_Guia',
      label: 'Código de la Guía',
      format: (val: string, row: DetalleGuiaViewRow) => (
        <Box sx={styles.inline.s231}>
          <Typography sx={styles.inline.s126}>
            {val}
          </Typography>
          {row.Contrasena && (
            <Tooltip title={unlockedGuias.has(row.ID_GuiaRemision) ? 'Guía Desbloqueada' : 'Guía Protegida con Contraseña'}>
              <LockIcon sx={styles.inline.fn390(unlockedGuias, row)} />
            </Tooltip>
          )}
        </Box>
      )
    },
    {
      id: 'Codigo_Material',
      label: 'Código del Material',
      format: (val: string, row: DetalleGuiaViewRow) => {
        const isActivo = Boolean(row.ID_Material && activoMaterialIds.has(row.ID_Material));
        return (
          <Box>
            <Box sx={styles.inline.s231}>
              <Typography sx={styles.inline.s391}>
                {val}
              </Typography>
              {isActivo && (
                <Chip
                  label="ACTIVO"
                  size="small"
                  sx={styles.inline.s233}
                />
              )}
            </Box>
            <Typography variant="caption" sx={styles.inline.s392}>
              {row.Item_Material}
            </Typography>
          </Box>
        );
      }
    },
    {
      id: 'Cantidad_Colocada',
      label: 'Cantidad Colocada',
      format: (val: number, row: DetalleGuiaViewRow) => (
        <Typography sx={styles.inline.s393}>
          {val.toFixed(2)} <span style={styles.inline.s394}>{row.Unidad}</span>
        </Typography>
      )
    },
    {
      id: 'Cantidad_Base',
      label: 'Cantidad Base',
      format: (val: number, row: DetalleGuiaViewRow) => (
        <Typography sx={styles.inline.s395}>
          {val.toFixed(2)} <span style={styles.inline.s394}>{row.Unidad}</span>
        </Typography>
      )
    },
    {
      id: 'Cantidad_Observada',
      label: 'Cantidad Observada',
      format: (val: number, row: DetalleGuiaViewRow) => (
        <Typography
          sx={styles.inline.fn396(val)}
        >
          {val.toFixed(2)} <span style={styles.inline.s397}>{row.Unidad}</span>
        </Typography>
      )
    },
    {
      id: 'Cantidad_Neta',
      label: 'Cantidad Neta',
      format: (val: number, row: DetalleGuiaViewRow) => (
        <Typography sx={styles.inline.s372}>
          {val.toFixed(2)} <span style={styles.inline.s394}>{row.Unidad}</span>
        </Typography>
      )
    },
    {
      id: 'Estado',
      label: 'Estado',
      format: (estadoConforme: boolean) => (
        estadoConforme ? (
          <Chip
            size="small"
            label="OK"
            sx={styles.inline.s281}
          />
        ) : (
          <Chip
            size="small"
            label="Observado"
            sx={styles.inline.s282}
          />
        )
      )
    }
  ];

  return (
    <PermissionGuard requiredRole="logistica_lima">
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

        <Box sx={styles.layout.pageHeader}>
          <Box>
            <Typography variant="caption" sx={styles.inline.s398}>
              Logística Lima
            </Typography>
            <Typography sx={styles.typography.h1}>
              Guías de Remisión de Proveedores
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Recepción física de materiales por Orden de Compra, control de cantidades recibidas e inspección con observaciones.
            </Typography>
          </Box>
          <Box sx={styles.inline.s285}>
            <Button
              startIcon={<RefreshIcon />}
              onClick={loadData}
              variant="outlined"
              sx={styles.components.buttonSecondary}
              disabled={loading}
            >
              Actualizar
            </Button>
            <Button
              startIcon={<AddIcon />}
              sx={styles.inline.s399}
              onClick={() => {
                setNewCodigoGuia('');
                setSelectedOcId('');
                setNewContrasena('');
                setCantidadesRecibidas({});
                setFormOpen(true);
              }}
            >
              Registrar Ingreso de Guía
            </Button>
          </Box>
        </Box>

        {alertInfo && (
          <Alert
            severity={alertInfo.severity}
            onClose={() => setAlertInfo(null)}
            sx={styles.inline.s286}
          >
            {alertInfo.message}
          </Alert>
        )}

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por código de guía, código de material, descripción o proveedor..."
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress sx={styles.inline.s161} />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            renderActions={(row: DetalleGuiaViewRow) => (
              <IconButton
                size="small"
                onClick={(e) => handleThreeDotsClick(e, row)}
                sx={styles.inline.s400}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            )}
          />
        )}

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          PaperProps={{
            sx: styles.inline.s290
          }}
        >
          <MenuItem onClick={handleOpenRegistrarObservacion} sx={styles.inline.s291}>
            <AddCircleOutlineIcon fontSize="small" sx={styles.inline.s401} />
            <Typography variant="body2" sx={styles.inline.s293}>Registrar Observación</Typography>
          </MenuItem>

          <MenuItem onClick={handleOpenVerObservaciones} sx={styles.inline.s291}>
            <VisibilityIcon fontSize="small" sx={styles.inline.s296} />
            <Typography variant="body2" sx={styles.inline.s293}>
              Ver Observaciones ({selectedRow?.Observaciones?.length || 0})
            </Typography>
          </MenuItem>

          <Divider sx={styles.inline.s295} />

          <MenuItem onClick={handleOpenDelete} sx={styles.inline.s297}>
            <DeleteIcon fontSize="small" sx={styles.inline.s298} />
            <Typography variant="body2" sx={styles.inline.s293}>Eliminar Guía Completa</Typography>
          </MenuItem>
        </Menu>

        <Dialog
          open={passwordDialogOpen}
          onClose={() => setPasswordDialogOpen(false)}
          maxWidth="xs"
          fullWidth
          PaperProps={{ sx: styles.inline.s402 }}
        >
          <form onSubmit={handleVerifyPassword}>
            <DialogTitle sx={styles.inline.s403}>
              <LockIcon sx={styles.inline.s5} />
              Guía Protegida
            </DialogTitle>
            <DialogContent>
              <Typography variant="body2" sx={styles.inline.s157}>
                La guía <strong>{selectedRow?.Codigo_Guia}</strong> está protegida. Ingresa la contraseña asignada para acceder al menú de acciones y observaciones:
              </Typography>

              {passwordError && (
                <Alert severity="error" sx={styles.inline.s404}>
                  {passwordError}
                </Alert>
              )}

              <TextField
                fullWidth
                autoFocus
                type={showPassword ? 'text' : 'password'}
                label="Contraseña de la Guía"
                value={inputPassword}
                onChange={(e) => setInputPassword(e.target.value)}
                required
                sx={styles.components.input}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
              />
            </DialogContent>
            <DialogActions sx={styles.inline.s114}>
              <Button onClick={() => setPasswordDialogOpen(false)} sx={styles.inline.s322}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                sx={styles.inline.s399}
              >
                Desbloquear y Continuar
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog
          open={formOpen}
          onClose={() => !submittingGuia && setFormOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s2 }}
        >
          <form onSubmit={handleSaveGuia}>
            <DialogTitle sx={styles.inline.s299}>
              Registrar Ingreso de Guía de Remisión
            </DialogTitle>
            <DialogContent sx={styles.inline.s269}>
              <Typography variant="body2" sx={styles.inline.s36}>
                Vincula una Orden de Compra e ingresa las cantidades recibidas físicamente del proveedor.
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Código de la Guía de Remisión"
                    placeholder="Ej. T001-0004523"
                    value={newCodigoGuia}
                    onChange={(e) => setNewCodigoGuia(e.target.value)}
                    required
                    sx={styles.components.input}
                    helperText="Identificador manual proporcionado por el proveedor o transportista"
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Fecha de la Guía"
                    value={newFechaGuia}
                    onChange={(e) => setNewFechaGuia(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    label="Orden de Compra Asociada"
                    value={selectedOcId}
                    onChange={(e) => {
                      const ocId = Number(e.target.value);
                      setSelectedOcId(ocId);
                      setCantidadesRecibidas({});
                    }}
                    required
                    sx={styles.components.input}
                  >
                    <MenuItem value="">
                      <em>Selecciona una Orden de Compra</em>
                    </MenuItem>
                    {ordenesCompra.map((oc) => (
                      <MenuItem key={oc.ID_OrdenCompra} value={oc.ID_OrdenCompra}>
                        OC #{oc.ID_OrdenCompra} — {oc.Proveedor?.Nombre_Proveedor || 'Sin Proveedor'} ({oc.FechaEmision || 'Sin fecha'})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="password"
                    label="Contraseña de Seguridad (Opcional)"
                    placeholder="Clave para analizar/gestionar la guía"
                    value={newContrasena}
                    onChange={(e) => setNewContrasena(e.target.value)}
                    sx={styles.components.input}
                    helperText="Si se define, se solicitará al presionar los 3 puntos en la tabla"
                  />
                </Grid>
              </Grid>

              {selectedOC && (
                <Box sx={styles.inline.s405}>
                  <Typography sx={styles.inline.s11}>
                    Materiales de la Orden de Compra #{selectedOC.ID_OrdenCompra}
                  </Typography>

                  <TableContainer component={Paper} sx={styles.inline.s406}>
                    <Table size="small">
                      <TableHead sx={styles.inline.s407}>
                        <TableRow>
                          <TableCell sx={styles.inline.s17}>Código</TableCell>
                          <TableCell sx={styles.inline.s17}>Material / Ítem</TableCell>
                          <TableCell sx={styles.inline.s17} align="right">Cant. Colocada (OC)</TableCell>
                          <TableCell sx={styles.inline.s408} align="right">
                            Cant. Recibida (Base)
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(selectedOC.Detalle_OrdenCompra || []).map((det: any) => {
                          const idDet = det.ID_DetalleOC;
                          const mat = det.Material;
                          const unidad = det.Unidad || mat?.Unidad || 'UND';
                          const cantOC = Number(det.Cantidad) || 0;
                          const isActivo = mat?.Tipo?.toLowerCase() === 'activo' || (mat?.ID_Material && activoMaterialIds.has(mat.ID_Material));

                          return (
                            <TableRow key={idDet} hover>
                              <TableCell sx={styles.inline.s409}>
                                <Box sx={styles.inline.s231}>
                                  <span>{mat?.CODIGO_MATERIAL || 'S/C'}</span>
                                  {isActivo && (
                                    <Chip
                                      label="ACTIVO"
                                      size="small"
                                      sx={styles.inline.s233}
                                    />
                                  )}
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={styles.inline.s293}>
                                  {mat?.Item || 'Material sin descripción'}
                                </Typography>
                                <Typography variant="caption" sx={styles.inline.s7}>
                                  Unidad: {unidad}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" sx={styles.inline.s293}>
                                {cantOC.toFixed(2)} {unidad}
                              </TableCell>
                              <TableCell align="right">
                                <TextField
                                  type="number"
                                  size="small"
                                  placeholder="0.00"
                                  value={cantidadesRecibidas[idDet] || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCantidadesRecibidas(prev => ({
                                      ...prev,
                                      [idDet]: val
                                    }));
                                  }}
                                  inputProps={{ min: 0, step: 'any', style: styles.inline.s410 }}
                                  sx={styles.inline.s411}
                                />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </DialogContent>
            <DialogActions sx={styles.inline.s412}>
              <Button onClick={() => setFormOpen(false)} disabled={submittingGuia} sx={styles.inline.s158}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submittingGuia || !selectedOcId}
                sx={styles.inline.s399}
              >
                {submittingGuia ? <CircularProgress size={22} color="inherit" /> : 'Guardar Guía e Ítems'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog
          open={observacionOpen}
          onClose={() => !submittingObs && setObservacionOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: styles.inline.s2 }}
        >
          <form onSubmit={handleSaveObservacion}>
            <DialogTitle sx={styles.inline.s299}>
              Registrar Observación de Material
            </DialogTitle>
            <DialogContent>
              {selectedRow && (
                <Box sx={styles.inline.s413}>
                  <Typography variant="caption" sx={styles.inline.s414}>
                    Guía: {selectedRow.Codigo_Guia}
                  </Typography>
                  <Typography sx={styles.inline.s415}>
                    {selectedRow.Item_Material}
                  </Typography>
                  <Typography variant="body2" sx={styles.inline.s416}>
                    Código: {selectedRow.Codigo_Material}
                  </Typography>

                  <Stack direction="row" spacing={2} sx={styles.inline.s224}>
                    <Chip
                      size="small"
                      label={`Recibido Base: ${selectedRow.Cantidad_Base} ${selectedRow.Unidad}`}
                      sx={styles.inline.s417}
                    />
                    <Chip
                      size="small"
                      label={`Ya Observado: ${selectedRow.Cantidad_Observada} ${selectedRow.Unidad}`}
                      sx={styles.inline.s418}
                    />
                    <Chip
                      size="small"
                      label={`Disponible: ${selectedRow.Cantidad_Neta} ${selectedRow.Unidad}`}
                      sx={styles.inline.s419}
                    />
                  </Stack>
                </Box>
              )}

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Cantidad con Falla / Observada"
                    placeholder="Ej. 1.00"
                    value={obsCantidad}
                    onChange={(e) => setObsCantidad(e.target.value)}
                    required
                    inputProps={{ min: 0.01, max: selectedRow?.Cantidad_Neta || 999999, step: 'any' }}
                    sx={styles.components.input}
                    helperText={`Máximo disponible para observar: ${selectedRow?.Cantidad_Neta || 0} ${selectedRow?.Unidad || ''}`}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Descripción de la Observación o Daño"
                    placeholder="Describe detalladamente el daño, rotura o inconformidad..."
                    value={obsTexto}
                    onChange={(e) => setObsTexto(e.target.value)}
                    required
                    sx={styles.components.input}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box sx={styles.inline.s420}>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      style={styles.inline.s99}
                      onChange={handleFileChange}
                    />

                    {obsFilePreview ? (
                      <Box sx={styles.inline.s301}>
                        <img
                          src={obsFilePreview}
                          alt="Evidencia preview"
                          style={styles.inline.s421}
                        />
                        <Typography variant="caption" sx={styles.inline.s293}>
                          {obsFile?.name}
                        </Typography>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            setObsFile(null);
                            setObsFilePreview(null);
                          }}
                          sx={styles.inline.s158}
                        >
                          Quitar Foto
                        </Button>
                      </Box>
                    ) : (
                      <Box>
                        <PhotoCameraIcon sx={styles.inline.s305} />
                        <Typography variant="body2" sx={styles.inline.s306}>
                          Adjuntar Foto de Evidencia
                        </Typography>
                        <Typography variant="caption" sx={styles.inline.s422}>
                          Formatos JPG, PNG. Se guardará en Observaciones_Guias_Remision/{selectedRow?.Codigo_Guia}
                        </Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => fileInputRef.current?.click()}
                          sx={styles.inline.s225}
                        >
                          Seleccionar Foto
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={styles.inline.s423}>
              <Button onClick={() => setObservacionOpen(false)} disabled={submittingObs} sx={styles.inline.s158}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submittingObs}
                sx={styles.inline.s424}
              >
                {submittingObs ? <CircularProgress size={22} color="inherit" /> : 'Guardar Observación'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog
          open={verObservacionesOpen}
          onClose={() => setVerObservacionesOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: styles.inline.s2 }}
        >
          <DialogTitle sx={styles.inline.s425}>
            Historial de Observaciones
          </DialogTitle>
          <DialogContent>
            {selectedRow && (
              <Box sx={styles.inline.s426}>
                <Typography variant="caption" sx={styles.inline.s179}>
                  Guía: {selectedRow.Codigo_Guia} | OC #{selectedRow.ID_OrdenCompra}
                </Typography>
                <Typography sx={styles.inline.s17}>
                  {selectedRow.Item_Material} ({selectedRow.Codigo_Material})
                </Typography>
                <Typography variant="body2" sx={styles.inline.s135}>
                  Recibido: <strong>{selectedRow.Cantidad_Base} {selectedRow.Unidad}</strong> | Total Observado: <strong style={styles.inline.s427}>{selectedRow.Cantidad_Observada} {selectedRow.Unidad}</strong> | Conforme Neto: <strong style={styles.inline.s428}>{selectedRow.Cantidad_Neta} {selectedRow.Unidad}</strong>
                </Typography>
              </Box>
            )}

            {selectedRow?.Observaciones && selectedRow.Observaciones.length > 0 ? (
              <Stack spacing={2}>
                {selectedRow.Observaciones.map((obs, idx) => (
                  <Card key={obs.ID_Observacion || idx} variant="outlined" sx={styles.inline.s429}>
                    <CardContent sx={styles.inline.s430}>
                      <Box sx={styles.inline.s365}>
                        <Chip
                          size="small"
                          label={`Observación #${idx + 1}`}
                          sx={styles.inline.s431}
                        />
                        <Typography sx={styles.inline.s432}>
                          Cantidad Observada: {obs.Cantidad} {selectedRow.Unidad}
                        </Typography>
                      </Box>

                      <Typography variant="body2" sx={styles.inline.s433}>
                        {obs.Observacion || 'Sin descripción'}
                      </Typography>

                      {obs.Foto ? (
                        <Box sx={styles.inline.s434}>
                          <img
                            src={obs.Foto}
                            alt="Evidencia fotográfica"
                            style={styles.inline.s435}
                          />
                          <Box>
                            <Typography variant="caption" sx={styles.inline.s436}>
                              Evidencia Fotográfica
                            </Typography>
                            <Button
                              size="small"
                              startIcon={<OpenInNewIcon fontSize="small" />}
                              href={obs.Foto}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={styles.inline.s437}
                            >
                              Ver Foto en Tamaño Completo
                            </Button>
                          </Box>
                        </Box>
                      ) : (
                        <Typography variant="caption" sx={styles.inline.s129}>
                          Sin foto de evidencia adjunta
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            ) : (
              <Box sx={styles.inline.s438}>
                <CheckCircleOutlineIcon sx={styles.inline.s439} />
                <Typography sx={styles.inline.s17}>
                  Material Conforme (OK)
                </Typography>
                <Typography variant="body2" sx={styles.inline.s135}>
                  No se han registrado observaciones ni defectos para este material en esta guía.
                </Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={styles.inline.s440}>
            <Button onClick={() => setVerObservacionesOpen(false)} sx={styles.inline.s158}>
              Cerrar
            </Button>
            <Button
              variant="contained"
              startIcon={<AddCircleOutlineIcon />}
              onClick={() => {
                setVerObservacionesOpen(false);
                handleOpenRegistrarObservacion();
              }}
              sx={styles.inline.s424}
            >
              Registrar Nueva Observación
            </Button>
          </DialogActions>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar Guía de Remisión"
          message={`¿Estás seguro de que deseas eliminar la guía "${selectedRow?.Codigo_Guia}"? Se eliminarán todos sus ítems registrados y las observaciones y fotos asociadas en la base de datos.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      </Box>
    </PermissionGuard>
  );
}
