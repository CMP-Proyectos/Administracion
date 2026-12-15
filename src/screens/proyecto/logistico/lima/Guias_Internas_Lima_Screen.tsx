'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Menu, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, CircularProgress, Paper, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Stack, InputAdornment,
  Divider
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import InventoryIcon from '@mui/icons-material/Inventory';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FotoPreviewDialog from '@/components/shared/FotoPreviewDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { guiaInternaService } from '@/services/guiaInternaService';
import { activoService } from '@/services/activoService';
import {
  GuiaInterna,
  DetalleGuiaInterna,
  Almacen,
  MaterialGuiaRemisionDisponible
} from '@/types/guia_interna';
import { Activo } from '@/types/activo';

export default function GuiasInternasLimaScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [guias, setGuias] = useState<GuiaInterna[]>([]);
  const [almacenes, setAlmacenes] = useState<Almacen[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [guiasRemisionDisponibles, setGuiasRemisionDisponibles] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const activoMaterialIds = useMemo(() => {
    return new Set(activos.filter(a => a.ID_Material).map(a => a.ID_Material!));
  }, [activos]);

  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [codigoGI, setCodigoGI] = useState('');
  const [selectedGRId, setSelectedGRId] = useState<number | ''>('');
  const [selectedAlmacenId, setSelectedAlmacenId] = useState<number | ''>('');
  const [responsable, setResponsable] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [fechaEnvio, setFechaEnvio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaEstimadaLlegada, setFechaEstimadaLlegada] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [materialesForm, setMaterialesForm] = useState<MaterialGuiaRemisionDisponible[]>([]);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedGuia, setSelectedGuia] = useState<GuiaInterna | null>(null);

  const [fotoModalOpen, setFotoModalOpen] = useState(false);
  const [materialesModalOpen, setMaterialesModalOpen] = useState(false);
  const [viewingGuia, setViewingGuia] = useState<GuiaInterna | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [listGuias, listAlmacenes, listGRs, listActivos] = await Promise.all([
        guiaInternaService.getByProject(projectId),
        guiaInternaService.getAlmacenes(projectId),
        guiaInternaService.getGuiasRemisionDisponibles(projectId),
        activoService.getAll()
      ]);
      setGuias(listGuias);
      setAlmacenes(listAlmacenes);
      setGuiasRemisionDisponibles(listGRs);
      setActivos(listActivos || []);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setAlertInfo({
        severity: 'error',
        message: 'No se pudieron cargar los datos de guías internas.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const handleSelectGR = (grId: number | '') => {
    setSelectedGRId(grId);
    if (!grId) {
      setMaterialesForm([]);
      return;
    }
    const grFound = guiasRemisionDisponibles.find(g => g.ID_GuiaRemision === Number(grId));
    if (grFound && grFound.Materiales) {
      setMaterialesForm(
        grFound.Materiales.map((m: MaterialGuiaRemisionDisponible) => ({
          ...m,
          Cantidad_Enviar: 0
        }))
      );
    } else {
      setMaterialesForm([]);
    }
  };

  const handleUpdateCantidadEnviar = (detalleGuiaId: number, cant: number) => {
    setMaterialesForm(prev =>
      prev.map(m =>
        m.ID_DetalleGuia === detalleGuiaId
          ? { ...m, Cantidad_Enviar: isNaN(cant) ? 0 : cant }
          : m
      )
    );
  };

  const handleOpenCreate = () => {
    setCodigoGI(`GI-${Date.now().toString().slice(-6)}`);
    setSelectedGRId('');
    setSelectedAlmacenId(almacenes.length > 0 ? almacenes[0].ID_Almacen : '');
    setResponsable('');
    setContrasena('');
    setFechaEnvio(new Date().toISOString().split('T')[0]);
    setFechaEstimadaLlegada(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setSelectedFile(null);
    setMaterialesForm([]);
    setFormOpen(true);
  };

  const handleCloseCreate = () => {
    setFormOpen(false);
    setSelectedFile(null);
    setMaterialesForm([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!codigoGI.trim()) {
      alert('Por favor ingresa el Código de la Guía Interna.');
      return;
    }
    if (!selectedGRId) {
      alert('Por favor selecciona una Guía de Remisión.');
      return;
    }
    if (!selectedAlmacenId) {
      alert('Por favor selecciona el Almacén de Destino.');
      return;
    }
    if (!responsable.trim()) {
      alert('Por favor ingresa el nombre del Responsable del envío.');
      return;
    }
    if (!selectedFile) {
      alert('Por favor adjunta la foto o comprobante de la Guía Interna.');
      return;
    }

    const detallesValidos = materialesForm.filter(m => m.Cantidad_Enviar > 0);
    if (detallesValidos.length === 0) {
      alert('Debes ingresar al menos una cantidad mayor a 0 para alguno de los materiales a enviar.');
      return;
    }

    for (const d of detallesValidos) {
      if (d.Cantidad_Enviar > d.Saldo_Disponible) {
        alert(
          `La cantidad a enviar para "${d.Item}" (${d.Cantidad_Enviar} ${d.Unidad}) supera el saldo disponible (${d.Saldo_Disponible} ${d.Unidad}).`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const grSelected = guiasRemisionDisponibles.find(g => g.ID_GuiaRemision === Number(selectedGRId));
      const codigoGR = grSelected?.Codigo || `GR-${selectedGRId}`;

      const fotoUrl = await guiaInternaService.uploadFoto(selectedFile, codigoGI, codigoGR);

      await guiaInternaService.create(
        {
          Codigo: codigoGI.trim(),
          ID_GuiaRemision: Number(selectedGRId),
          ID_Almacen: Number(selectedAlmacenId),
          Responsable: responsable.trim(),
          Contrasena: contrasena.trim() || null,
          Fecha_Envio: fechaEnvio,
          Fecha_Estimada_Llegada: fechaEstimadaLlegada,
          Foto: fotoUrl
        },
        detallesValidos.map(d => ({
          ID_DetalleGR: d.ID_DetalleGuia,
          Cantidad: d.Cantidad_Enviar
        }))
      );

      setAlertInfo({
        severity: 'success',
        message: `Guía Interna "${codigoGI}" registrada con éxito.`
      });

      handleCloseCreate();
      fetchData();
    } catch (err: any) {
      console.error('Error saving Guia Interna:', err);
      alert(`Error al guardar: ${err.message || err}`);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guias;

    return guias.filter(g =>
      (g.Codigo || '').toLowerCase().includes(q) ||
      (g.Guia_Remision?.Codigo || '').toLowerCase().includes(q) ||
      (g.Almacen?.Nombre_Almacen || '').toLowerCase().includes(q) ||
      (g.Responsable || '').toLowerCase().includes(q) ||
      (g.Guia_Remision?.Orden_Compra?.Proveedor?.Nombre_Proveedor || '').toLowerCase().includes(q)
    );
  }, [guias, search]);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, guia: GuiaInterna) => {
    setAnchorEl(event.currentTarget);
    setSelectedGuia(guia);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
    setSelectedGuia(null);
  };

  const handleOpenFoto = () => {
    if (selectedGuia) {
      setViewingGuia(selectedGuia);
      setFotoModalOpen(true);
    }
    handleCloseMenu();
  };

  const handleOpenMateriales = () => {
    if (selectedGuia) {
      setViewingGuia(selectedGuia);
      setMaterialesModalOpen(true);
    }
    handleCloseMenu();
  };

  const columns = [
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
      label: 'Guía de Remisión (Prov.)',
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
      label: 'Responsable',
      format: (val: string) => (
        <Typography sx={styles.inline.s377}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Fecha_Envio',
      label: 'Fecha Envío',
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
      label: 'Estado de Tránsito',
      format: (val: boolean | null | undefined) => {
        if (val === true) {
          return (
            <Chip
              size="small"
              label="En Almacén"
              sx={styles.inline.s317}
            />
          );
        }
        return (
          <Chip
            size="small"
            label="En Tránsito"
            sx={styles.inline.s319}
          />
        );
      }
    }
  ];

  return (
    <PermissionGuard requiredRole="logistica_lima">
      <Box sx={styles.inline.s211}>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}/logistico/lima`)}
            sx={styles.inline.s322}
          >
            Volver a Logística Lima
          </Button>
        </Box>

        <Box sx={styles.inline.s323}>
          <Box>
            <Typography variant="h5" sx={styles.inline.s324}>
              Guías Internas (Lima a Provincia)
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Control y despacho de materiales recibidos en Lima hacia los almacenes del proyecto en provincia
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
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleOpenCreate}
              sx={styles.inline.s136}
            >
              Registrar Guía Interna
            </Button>
          </Stack>
        </Box>

        {alertInfo && (
          <Alert severity={alertInfo.severity} sx={styles.inline.s139} onClose={() => setAlertInfo(null)}>
            {alertInfo.message}
          </Alert>
        )}

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por código de guía interna, guía de remisión, almacén o responsable..."
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            renderActions={(row: GuiaInterna) => (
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
          <MenuItem onClick={handleOpenMateriales} sx={styles.inline.s339}>
            <InventoryIcon fontSize="small" sx={styles.inline.s116} />
            Ver Materiales Despachados
          </MenuItem>
          <MenuItem onClick={handleOpenFoto} sx={styles.inline.s339}>
            <PhotoCameraIcon fontSize="small" sx={styles.inline.s288} />
            Ver Foto / Comprobante
          </MenuItem>
        </Menu>

        <Dialog
          open={formOpen}
          onClose={handleCloseCreate}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s340 }}
        >
          <form onSubmit={handleSubmit}>
            <DialogTitle
              sx={styles.inline.s220}
            >
              <Typography variant="subtitle1" sx={styles.inline.s6}>
                Registrar Nueva Guía Interna
              </Typography>
              <IconButton size="small" onClick={handleCloseCreate}>
                <CloseIcon />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={styles.inline.s8}>
              <Stack spacing={2.5}>

                <Typography variant="subtitle2" sx={styles.inline.s378}>
                  1. Información del Envío
                </Typography>

                <Box sx={styles.inline.s12}>
                  <TextField
                    label="Código Guía Interna"
                    value={codigoGI}
                    onChange={(e) => setCodigoGI(e.target.value)}
                    required
                    placeholder="Ej: GI-001"
                    sx={styles.components.input}
                  />

                  <TextField
                    select
                    label="Guía de Remisión (Proveedor)"
                    value={selectedGRId}
                    onChange={(e) => handleSelectGR(e.target.value === '' ? '' : Number(e.target.value))}
                    required
                    sx={styles.components.input}
                    helperText={guiasRemisionDisponibles.length === 0 ? 'No hay guías de remisión disponibles' : 'Selecciona la guía recibida en Lima'}
                  >
                    <MenuItem value="">
                      <em>Selecciona una Guía</em>
                    </MenuItem>
                    {guiasRemisionDisponibles.map((g) => (
                      <MenuItem key={g.ID_GuiaRemision} value={g.ID_GuiaRemision}>
                        {g.Codigo} — {g.Proveedor} ({g.Fecha_Guia || 'Sin fecha'})
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>

                <Box sx={styles.inline.s12}>
                  <TextField
                    select
                    label="Almacén Destino (Provincia)"
                    value={selectedAlmacenId}
                    onChange={(e) => setSelectedAlmacenId(e.target.value === '' ? '' : Number(e.target.value))}
                    required
                    sx={styles.components.input}
                  >
                    <MenuItem value="">
                      <em>Selecciona un Almacén</em>
                    </MenuItem>
                    {almacenes.map((a) => (
                      <MenuItem key={a.ID_Almacen} value={a.ID_Almacen}>
                        {a.Nombre_Almacen}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    label="Responsable del Envío"
                    value={responsable}
                    onChange={(e) => setResponsable(e.target.value)}
                    required
                    placeholder="Ej: Juan Pérez / Transportista"
                    sx={styles.components.input}
                  />
                </Box>

                <Box sx={styles.inline.s379}>
                  <TextField
                    type="date"
                    label="Fecha de Envío"
                    value={fechaEnvio}
                    onChange={(e) => setFechaEnvio(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />

                  <TextField
                    type="date"
                    label="Fecha Estimada de Llegada"
                    value={fechaEstimadaLlegada}
                    onChange={(e) => setFechaEstimadaLlegada(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />

                  <TextField
                    type="password"
                    label="Contraseña de Seguridad"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    placeholder="Opcional / Control interno"
                    sx={styles.components.input}
                  />
                </Box>

                <Box>
                  <Typography variant="body2" sx={styles.inline.s380}>
                    Foto de la Guía Interna / Despacho *
                  </Typography>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Button
                      variant="outlined"
                      startIcon={<PhotoCameraIcon />}
                      onClick={() => fileInputRef.current?.click()}
                      sx={styles.inline.s158}
                    >
                      {selectedFile ? 'Cambiar Foto' : 'Seleccionar Foto'}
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
                      <Typography variant="body2" sx={styles.inline.s381}>
                        {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </Typography>
                    )}
                  </Stack>
                </Box>

                <Divider sx={styles.inline.s100} />

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s382}>
                    2. Materiales a Despachar hacia Provincia
                  </Typography>
                  <Typography variant="caption" sx={styles.inline.s251}>
                    Ingresa la cantidad a enviar para cada ítem. La cantidad no puede superar el saldo neto disponible de la guía de remisión.
                  </Typography>

                  {materialesForm.length === 0 ? (
                    <Box sx={styles.inline.s383}>
                      <Typography variant="body2" sx={styles.inline.s7}>
                        {selectedGRId
                          ? 'Esta guía de remisión no cuenta con materiales disponibles o ya fueron despachados en su totalidad.'
                          : 'Selecciona primero una Guía de Remisión arriba para listar los materiales.'}
                      </Typography>
                    </Box>
                  ) : (
                    <TableContainer component={Paper} sx={styles.inline.s325}>
                      <Table size="small">
                        <TableHead sx={styles.inline.s21}>
                          <TableRow>
                            <TableCell sx={styles.inline.s230}>Código</TableCell>
                            <TableCell sx={styles.inline.s230}>Material</TableCell>
                            <TableCell sx={styles.inline.s230}>Und</TableCell>
                            <TableCell sx={styles.inline.s230} align="right">Cant. Neta GR</TableCell>
                            <TableCell sx={styles.inline.s230} align="right">Ya Enviado</TableCell>
                            <TableCell sx={styles.inline.s230} align="right">Saldo Disp.</TableCell>
                            <TableCell sx={styles.inline.s384} align="right">Cant. a Enviar</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {materialesForm.map((m) => {
                            const isExceeded = m.Cantidad_Enviar > m.Saldo_Disponible;
                            const isActivo = Boolean(m.ID_Material && activoMaterialIds.has(m.ID_Material));
                            return (
                              <TableRow key={m.ID_DetalleGuia} hover>
                                <TableCell sx={styles.inline.s341}>
                                  <Box sx={styles.inline.s231}>
                                    <span>{m.CODIGO_MATERIAL}</span>
                                    {isActivo && (
                                      <Chip
                                        label="ACTIVO"
                                        size="small"
                                        sx={styles.inline.s233}
                                      />
                                    )}
                                  </Box>
                                </TableCell>
                                <TableCell sx={styles.inline.s28}>
                                  {m.Item}
                                </TableCell>
                                <TableCell sx={styles.inline.s210}>
                                  {m.Unidad}
                                </TableCell>
                                <TableCell sx={styles.inline.s385} align="right">
                                  {m.Cantidad_Neta.toLocaleString('es-PE')}
                                </TableCell>
                                <TableCell sx={styles.inline.s386} align="right">
                                  {m.Cantidad_Ya_Enviada.toLocaleString('es-PE')}
                                </TableCell>
                                <TableCell sx={styles.inline.fn387(m)} align="right">
                                  {m.Saldo_Disponible.toLocaleString('es-PE')}
                                </TableCell>
                                <TableCell align="right">
                                  <TextField
                                    type="number"
                                    size="small"
                                    disabled={m.Saldo_Disponible <= 0}
                                    value={m.Cantidad_Enviar === 0 ? '' : m.Cantidad_Enviar}
                                    onChange={(e) => handleUpdateCantidadEnviar(m.ID_DetalleGuia, parseFloat(e.target.value) || 0)}
                                    placeholder="0"
                                    error={isExceeded}
                                    inputProps={{ min: 0, max: m.Saldo_Disponible, step: 'any' }}
                                    sx={styles.inline.s388}
                                  />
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
              <Button onClick={handleCloseCreate} sx={styles.inline.s158} disabled={submitting}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting}
                sx={styles.inline.s136}
              >
                {submitting ? 'Guardando...' : 'Confirmar Envío'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <Dialog
          open={materialesModalOpen}
          onClose={() => setMaterialesModalOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s340 }}
        >
          <DialogTitle
            sx={styles.inline.s220}
          >
            <Box>
              <Typography variant="subtitle1" sx={styles.inline.s6}>
                Materiales Despachados — Guía Interna: {viewingGuia?.Codigo || ''}
              </Typography>
              <Typography variant="caption" sx={styles.inline.s7}>
                Destino: {viewingGuia?.Almacen?.Nombre_Almacen || 'Sin Almacén'} | Responsable: {viewingGuia?.Responsable || '—'}
              </Typography>
            </Box>
            <IconButton size="small" onClick={() => setMaterialesModalOpen(false)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={styles.inline.s8}>
            {!viewingGuia?.Detalle_GuiaInterna || viewingGuia.Detalle_GuiaInterna.length === 0 ? (
              <Box sx={styles.inline.s19}>
                <Typography variant="body2" sx={styles.inline.s7}>
                  No hay detalles de materiales registrados para esta guía.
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
                      <TableCell sx={styles.inline.s230} align="right">Cantidad Enviada</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {viewingGuia.Detalle_GuiaInterna.map((d: DetalleGuiaInterna) => {
                      const mat = d.Detalle_GuiaRemision?.Detalle_OrdenCompra?.Material;
                      const isActivo = mat?.Tipo?.toLowerCase() === 'activo' || (mat?.ID_Material && activoMaterialIds.has(mat.ID_Material));
                      return (
                        <TableRow key={d.ID_DetalleGI} hover>
                          <TableCell sx={styles.inline.s341}>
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
            <Button onClick={() => setMaterialesModalOpen(false)} variant="contained" sx={styles.components.buttonPrimary}>
              Cerrar
            </Button>
          </DialogActions>
        </Dialog>

        <FotoPreviewDialog
          open={fotoModalOpen}
          onClose={() => setFotoModalOpen(false)}
          title={`Comprobante de Guía Interna: ${viewingGuia?.Codigo || ''}`}
          fotoUrl={viewingGuia?.Foto}
          emptyMessage="No se adjuntó foto para esta guía interna."
        />
      </Box>
    </PermissionGuard>
  );
}
