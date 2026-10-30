'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Tabs, Tab,
  Chip, IconButton, Menu, Paper, Grid, Card, CardContent, Tooltip, Stack,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import BusinessIcon from '@mui/icons-material/Business';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import CloseIcon from '@mui/icons-material/Close';
import BuildIcon from '@mui/icons-material/Build';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FormDialog from '@/components/shared/FormDialog';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import MantenimientosDialog from '@/components/activos/MantenimientosDialog';
import ActivoFormModal, {
  CaracteristicaRow,
  renderActivoFileCell,
  renderActivoCaracteristicasCell
} from '@/components/activos/ActivoFormModal';
import { activoService } from '@/services/activoService';
import { proyectoService } from '@/services/proyectoService';
import { Activo } from '@/types/activo';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';

export default function ActivosScreen() {
  const [tabIndex, setTabIndex] = useState(0);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | ''>('');
  const [familiaActivo, setFamiliaActivo] = useState<string>('Equipos');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [assignAvailableOpen, setAssignAvailableOpen] = useState(false);
  const [mantenimientosOpen, setMantenimientosOpen] = useState(false);
  const [activoForMantenimiento, setActivoForMantenimiento] = useState<Activo | null>(null);
  const [selectedAvailableId, setSelectedAvailableId] = useState<number | ''>('');

  const [currentActivo, setCurrentActivo] = useState<Partial<Activo>>({});
  const [deletingActivo, setDeletingActivo] = useState<Activo | null>(null);
  const [targetProjectId, setTargetProjectId] = useState<number | ''>('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaRow[]>([]);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<Activo | null>(null);

  const fetchActivos = async () => {
    try {
      const data = await activoService.getAll();
      setActivos(data);
    } catch (err) {
      console.error('Error fetching activos:', err);
    }
  };

  const fetchProyectos = async () => {
    try {
      const data = await proyectoService.getAll();
      setProyectos(data);
      if (data.length > 0 && selectedProjectId === '') {
        setSelectedProjectId(data[0].ID_Proyecto);
      }
    } catch (err) {
      console.error('Error fetching proyectos:', err);
    }
  };

  useEffect(() => {
    fetchActivos();
    fetchProyectos();
  }, []);

  const filteredGeneral = useMemo(() => {
    return activos.filter(a => {
      const numSerie = (a.Numero_Serie || a['Numero de Serie'] || '').toLowerCase();
      const modelo = (a.Modelo || '').toLowerCase();
      const serie = (a.Serie || '').toLowerCase();
      const proy = (a.Proyectos?.Nombre_Proyecto || '').toLowerCase();
      const q = search.toLowerCase();
      return numSerie.includes(q) || modelo.includes(q) || serie.includes(q) || proy.includes(q);
    });
  }, [activos, search]);

  const filteredPorProyecto = useMemo(() => {
    if (!selectedProjectId) return [];
    return activos.filter(a => {
      const matchesProject = a.ID_Proyecto === selectedProjectId;
      if (!matchesProject) return false;
      const numSerie = (a.Numero_Serie || a['Numero de Serie'] || '').toLowerCase();
      const modelo = (a.Modelo || '').toLowerCase();
      const serie = (a.Serie || '').toLowerCase();
      const q = search.toLowerCase();
      return numSerie.includes(q) || modelo.includes(q) || serie.includes(q);
    });
  }, [activos, selectedProjectId, search]);

  const availableActivos = useMemo(() => {
    return activos.filter(a => a.ID_Proyecto == null);
  }, [activos]);

  const totalActivos = activos.length;
  const asignadosCount = activos.filter(a => a.ID_Proyecto != null).length;
  const centralCount = totalActivos - asignadosCount;

  const handleOpenCreate = (presetProjectId?: number | null) => {
    setCurrentActivo({
      Modelo: '',
      Numero_Serie: '',
      'Numero de Serie': '',
      Serie: '',
      ID_Material: null,
      ID_Proyecto: presetProjectId !== undefined ? presetProjectId : (tabIndex === 1 && selectedProjectId ? Number(selectedProjectId) : null),
      Archivo: null
    });
    setFamiliaActivo('Equipos');
    setSelectedFile(null);
    setCaracteristicas([{ id: String(Date.now()), key: '', value: '' }]);
    setFormOpen(true);
  };

  const handleOpenEdit = (activo: Activo) => {
    setCurrentActivo({ ...activo });
    setFamiliaActivo(activo.Material?.Familia || 'Equipos');
    setSelectedFile(null);

    if (activo.Caracteristicas && typeof activo.Caracteristicas === 'object') {
      const rows: CaracteristicaRow[] = Object.entries(activo.Caracteristicas).map(([k, v], idx) => ({
        id: `${idx}-${Date.now()}`,
        key: k,
        value: String(v)
      }));
      setCaracteristicas(rows.length > 0 ? rows : [{ id: String(Date.now()), key: '', value: '' }]);
    } else {
      setCaracteristicas([{ id: String(Date.now()), key: '', value: '' }]);
    }

    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setCurrentActivo({});
    setSelectedFile(null);
    setCaracteristicas([]);
  };

  const handleAddCaracteristica = () => {
    setCaracteristicas(prev => [...prev, { id: String(Date.now()), key: '', value: '' }]);
  };

  const handleRemoveCaracteristica = (id: string) => {
    setCaracteristicas(prev => prev.filter(c => c.id !== id));
  };

  const handleUpdateCaracteristica = (id: string, field: 'key' | 'value', val: string) => {
    setCaracteristicas(prev => prev.map(c => c.id === id ? { ...c, [field]: val } : c));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
      if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp|gif|pdf)$/i)) {
        alert('Por favor selecciona una imagen válida (JPG, PNG, WEBP) o un documento PDF.');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const numeroSerie = (currentActivo.Numero_Serie || currentActivo['Numero de Serie'] || '').trim();
    if (!numeroSerie) {
      alert('El Número de Serie es obligatorio.');
      return;
    }

    if (!familiaActivo.trim() || familiaActivo.trim().length < 3) {
      alert('La Familia del activo debe tener al menos 3 caracteres para generar el código en el catálogo.');
      return;
    }

    const finalCaracteristicas: Record<string, string> = {};

    for (let i = 0; i < caracteristicas.length; i++) {
      const row = caracteristicas[i];
      const k = row.key.trim();
      const v = row.value.trim();

      if (!k && !v) {
        continue;
      }

      if (!k || !v) {
        alert(`La Característica #${i + 1} está incompleta. Por favor ingresa tanto el Nombre como el Valor, o elimina la fila si no la necesitas.`);
        return;
      }

      finalCaracteristicas[k] = v;
    }

    setIsUploading(true);
    try {
      let archivoUrl = currentActivo.Archivo || null;

      if (selectedFile) {
        archivoUrl = await activoService.uploadArchivo(selectedFile, numeroSerie);
      }

      const payload: Partial<Activo> = {
        Modelo: currentActivo.Modelo ? currentActivo.Modelo.trim() : null,
        Numero_Serie: numeroSerie,
        'Numero de Serie': numeroSerie,
        Serie: currentActivo.Serie ? currentActivo.Serie.trim() : null,
        ID_Proyecto: currentActivo.ID_Proyecto ? Number(currentActivo.ID_Proyecto) : null,
        ID_Material: currentActivo.ID_Material ? Number(currentActivo.ID_Material) : null,
        Archivo: archivoUrl,
        Caracteristicas: Object.keys(finalCaracteristicas).length > 0 ? finalCaracteristicas : null
      };

      if (currentActivo.ID_Activos) {
        await activoService.update(currentActivo.ID_Activos, payload, familiaActivo);
      } else {
        await activoService.create(payload, familiaActivo);
      }

      fetchActivos();
      handleCloseForm();
    } catch (err: any) {
      console.error('Error saving activo:', err);
      alert(`Error al guardar activo: ${err.message || err}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteClick = (activo: Activo) => {
    setDeletingActivo(activo);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (deletingActivo?.ID_Activos) {
      try {
        await activoService.delete(deletingActivo.ID_Activos, deletingActivo.Archivo, deletingActivo.ID_Material);
        fetchActivos();
      } catch (err: any) {
        console.error('Error deleting activo:', err);
        alert(`Error al eliminar: ${err.message || err}`);
      }
    }
    setDeleteOpen(false);
    setDeletingActivo(null);
  };

  const handleOpenReassign = (activo: Activo) => {
    setMenuRow(activo);
    setTargetProjectId(activo.ID_Proyecto || '');
    setReassignOpen(true);
  };

  const handleConfirmReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuRow?.ID_Activos) return;
    try {
      await activoService.assignProject(
        menuRow.ID_Activos,
        targetProjectId ? Number(targetProjectId) : null
      );
      fetchActivos();
      setReassignOpen(false);
      setMenuRow(null);
    } catch (err: any) {
      console.error('Error reassigning activo:', err);
      alert(`Error al reasignar: ${err.message || err}`);
    }
  };

  const handleConfirmAssignAvailable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAvailableId || !selectedProjectId) return;
    try {
      await activoService.assignProject(Number(selectedAvailableId), Number(selectedProjectId));
      fetchActivos();
      setAssignAvailableOpen(false);
      setSelectedAvailableId('');
    } catch (err: any) {
      console.error('Error assigning asset to project:', err);
      alert(`Error al asignar activo: ${err.message || err}`);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: Activo) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const renderFileCell = renderActivoFileCell;
  const renderCaracteristicasCell = renderActivoCaracteristicasCell;

  const columnsGeneral = [
    {
      id: 'Numero_Serie',
      label: 'N° de Serie',
      format: (val: string, row: Activo) => (
        <Typography sx={styles.inline.s126}>
          {val || row.Numero_Serie || (row as any)['Numero de Serie'] || '—'}
        </Typography>
      )
    },
    { id: 'Modelo', label: 'Modelo' },
    { id: 'Serie', label: 'Serie' },
    {
      id: 'Material',
      label: 'Código de Catálogo',
      format: (_: any, row: Activo) => (
        row.Material ? (
          <Box>
            <Typography sx={styles.inline.s127}>
              {row.Material.CODIGO_MATERIAL}
            </Typography>
            <Typography variant="caption" sx={styles.inline.s128}>
              {row.Material.Familia || 'Activo'}
            </Typography>
          </Box>
        ) : (
          <Typography variant="caption" sx={styles.inline.s129}>
            Sin código
          </Typography>
        )
      )
    },
    {
      id: 'Proyectos',
      label: 'Ubicación / Proyecto',
      format: (_: any, row: Activo) => {
        if (row.Proyectos?.Nombre_Proyecto) {
          return (
            <Chip
              size="small"
              icon={<BusinessIcon sx={styles.inline.s130} />}
              label={row.Proyectos.Nombre_Proyecto}
              sx={styles.inline.s131}
            />
          );
        }
        return (
          <Chip
            size="small"
            label="Almacén Central (Sin asignar)"
            sx={styles.inline.s132}
          />
        );
      }
    },
    {
      id: 'Caracteristicas',
      label: 'Características Técnicas',
      format: (val: any) => renderCaracteristicasCell(val)
    },
    {
      id: 'Archivo',
      label: 'Archivo',
      format: (val: string) => renderFileCell(val)
    }
  ];

  const columnsPorProyecto = [
    {
      id: 'Numero_Serie',
      label: 'N° de Serie',
      format: (val: string, row: Activo) => (
        <Typography sx={styles.inline.s126}>
          {val || row.Numero_Serie || (row as any)['Numero de Serie'] || '—'}
        </Typography>
      )
    },
    { id: 'Modelo', label: 'Modelo' },
    { id: 'Serie', label: 'Serie' },
    {
      id: 'Material',
      label: 'Código de Catálogo',
      format: (_: any, row: Activo) => (
        row.Material ? (
          <Box>
            <Typography sx={styles.inline.s127}>
              {row.Material.CODIGO_MATERIAL}
            </Typography>
            <Typography variant="caption" sx={styles.inline.s128}>
              {row.Material.Familia || 'Activo'}
            </Typography>
          </Box>
        ) : (
          <Typography variant="caption" sx={styles.inline.s129}>
            Sin código
          </Typography>
        )
      )
    },
    {
      id: 'Caracteristicas',
      label: 'Características Técnicas',
      format: (val: any) => renderCaracteristicasCell(val)
    },
    {
      id: 'Archivo',
      label: 'Archivo',
      format: (val: string) => renderFileCell(val)
    }
  ];

  const renderActionsGeneral = (row: Activo) => (
    <IconButton size="small" onClick={(e) => handleMenuOpen(e, row)}>
      <MoreVertIcon />
    </IconButton>
  );

  const renderActionsPorProyecto = (row: Activo) => (
    <Stack direction="row" spacing={1} justifyContent="flex-end">
      <Tooltip title="Editar activo">
        <IconButton size="small" onClick={() => handleOpenEdit(row)}>
          <EditIcon fontSize="small" sx={styles.inline.s116} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Desasignar del proyecto (Devolver a Almacén Central)">
        <IconButton
          size="small"
          onClick={async () => {
            if (row.ID_Activos && confirm(`¿Deseas desasignar este activo del proyecto y devolverlo al Almacén Central?`)) {
              await activoService.assignProject(row.ID_Activos, null);
              fetchActivos();
            }
          }}
          sx={styles.inline.s133}
        >
          <SwapHorizIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Eliminar activo de la base de datos">
        <IconButton size="small" color="error" onClick={() => handleDeleteClick(row)}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );

  const activeValidCaracteristicasCount = caracteristicas.filter(c => c.key.trim() || c.value.trim()).length;

  return (
    <Box>

      <Box sx={styles.layout.pageHeader}>
        <Box>
          <Typography variant="caption" sx={styles.inline.s134}>
            1. General • Equipos y Maquinaria
          </Typography>
          <Typography sx={styles.typography.h1}>
            Gestión de Activos
          </Typography>
          <Typography variant="body2" sx={styles.inline.s135}>
            Control de inventario central de activos, ficha técnica (PDF/imagen) y asignaciones a obras.
          </Typography>
        </Box>
        <Button
          startIcon={<AddIcon />}
          sx={styles.inline.s136}
          onClick={() => handleOpenCreate()}
        >
          Nuevo Activo
        </Button>
      </Box>

      <Paper elevation={0} sx={styles.inline.s137}>
        <Tabs
          value={tabIndex}
          onChange={(_, val) => {
            setTabIndex(val);
            setSearch('');
          }}
          indicatorColor="primary"
          textColor="primary"
          sx={styles.inline.s138}
        >
          <Tab
            icon={<PrecisionManufacturingIcon />}
            iconPosition="start"
            label="Activos General"
          />
          <Tab
            icon={<BusinessIcon />}
            iconPosition="start"
            label="Activos por Proyecto"
          />
        </Tabs>
      </Paper>

      {tabIndex === 0 && (
        <Box>

          <Grid container spacing={2} sx={styles.inline.s139}>
            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s140}>
                <CardContent sx={styles.inline.s141}>
                  <Typography variant="caption" sx={styles.inline.s142}>
                    Total Activos Registrados
                  </Typography>
                  <Typography variant="h5" sx={styles.inline.s143}>
                    {totalActivos}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s140}>
                <CardContent sx={styles.inline.s141}>
                  <Typography variant="caption" sx={styles.inline.s144}>
                    Asignados a Proyectos
                  </Typography>
                  <Typography variant="h5" sx={styles.inline.s145}>
                    {asignadosCount}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s140}>
                <CardContent sx={styles.inline.s141}>
                  <Typography variant="caption" sx={styles.inline.s146}>
                    Almacén Central / Disponibles
                  </Typography>
                  <Typography variant="h5" sx={styles.inline.s147}>
                    {centralCount}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Box sx={styles.inline.s139}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Buscar por número de serie, modelo, serie o proyecto asignado..."
            />
          </Box>

          <DataTable
            columns={columnsGeneral}
            data={filteredGeneral}
            renderActions={renderActionsGeneral}
          />
        </Box>
      )}

      {tabIndex === 1 && (
        <Box>

          <Paper
            elevation={0}
            sx={styles.inline.s148}
          >
            <Box sx={styles.inline.s149}>
              <TextField
                select
                fullWidth
                size="small"
                label="Seleccionar Proyecto"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                sx={styles.components.input}
              >
                {proyectos.map((p) => (
                  <MenuItem key={p.ID_Proyecto} value={p.ID_Proyecto}>
                    {p.Nombre_Proyecto}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Stack direction="row" spacing={1.5}>
              {availableActivos.length > 0 && (
                <Button
                  variant="outlined"
                  startIcon={<AssignmentIcon />}
                  onClick={() => setAssignAvailableOpen(true)}
                  sx={styles.inline.s150}
                >
                  Asignar Activo Disponible ({availableActivos.length})
                </Button>
              )}
              <Button
                startIcon={<AddIcon />}
                sx={styles.inline.s136}
                onClick={() => handleOpenCreate(selectedProjectId ? Number(selectedProjectId) : null)}
              >
                Nuevo Activo
              </Button>
            </Stack>
          </Paper>

          <Box sx={styles.inline.s139}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Buscar activo en este proyecto por serie, modelo..."
            />
          </Box>

          <DataTable
            columns={columnsPorProyecto}
            data={filteredPorProyecto}
            renderActions={renderActionsPorProyecto}
          />
        </Box>
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => { if (menuRow) { setActivoForMantenimiento(menuRow); setMantenimientosOpen(true); } handleMenuClose(); }}>
          <BuildIcon fontSize="small" sx={styles.inline.s151} /> Historial de Mantenimientos
        </MenuItem>
        <MenuItem onClick={() => { if (menuRow) handleOpenEdit(menuRow); handleMenuClose(); }}>
          <EditIcon fontSize="small" sx={styles.inline.s152} /> Editar
        </MenuItem>
        <MenuItem onClick={() => { if (menuRow) handleOpenReassign(menuRow); handleMenuClose(); }}>
          <SwapHorizIcon fontSize="small" sx={styles.inline.s153} /> Asignar / Cambiar Proyecto
        </MenuItem>
        <MenuItem onClick={() => { if (menuRow) handleDeleteClick(menuRow); handleMenuClose(); }} sx={styles.inline.s154}>
          <DeleteIcon fontSize="small" sx={styles.inline.s155} /> Eliminar
        </MenuItem>
      </Menu>

      <ActivoFormModal
        open={formOpen}
        onClose={handleCloseForm}
        onSubmit={handleSave}
        currentActivo={currentActivo}
        setCurrentActivo={setCurrentActivo}
        familiaActivo={familiaActivo}
        setFamiliaActivo={setFamiliaActivo}
        proyectos={proyectos}
        showProjectSelect
        fileInputRef={fileInputRef}
        handleFileChange={handleFileChange}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        caracteristicas={caracteristicas}
        handleAddCaracteristica={handleAddCaracteristica}
        handleRemoveCaracteristica={handleRemoveCaracteristica}
        handleUpdateCaracteristica={handleUpdateCaracteristica}
        isUploading={isUploading}
      />

      <FormDialog
        open={reassignOpen}
        title={`Asignar Proyecto al Activo: ${menuRow?.Numero_Serie || (menuRow as any)?.['Numero de Serie'] || menuRow?.Modelo || ''}`}
        onClose={() => setReassignOpen(false)}
        onSubmit={handleConfirmReassign}
      >
        <TextField
          select
          label="Seleccionar Proyecto Destino"
          value={targetProjectId}
          onChange={(e) => setTargetProjectId(e.target.value === '' ? '' : Number(e.target.value))}
          sx={styles.components.input}
        >
          <MenuItem value="">
            <em>Almacén Central (Sin Asignar)</em>
          </MenuItem>
          {proyectos.map((p) => (
            <MenuItem key={p.ID_Proyecto} value={p.ID_Proyecto}>
              {p.Nombre_Proyecto}
            </MenuItem>
          ))}
        </TextField>
      </FormDialog>

      <Dialog open={assignAvailableOpen} onClose={() => setAssignAvailableOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleConfirmAssignAvailable}>
          <DialogTitle sx={styles.inline.s17}>
            Asignar Activo a este Proyecto
          </DialogTitle>
          <DialogContent sx={styles.inline.s156}>
            <Typography variant="body2" sx={styles.inline.s157}>
              Selecciona un activo del Almacén Central (sin proyecto asignado) para vincularlo a este proyecto:
            </Typography>
            <TextField
              select
              fullWidth
              label="Activo Disponible"
              value={selectedAvailableId}
              onChange={(e) => setSelectedAvailableId(Number(e.target.value))}
              required
              sx={styles.components.input}
            >
              {availableActivos.map((a) => (
                <MenuItem key={a.ID_Activos} value={a.ID_Activos}>
                  {a.Numero_Serie || (a as any)['Numero de Serie'] || 'S/N'} — {a.Modelo || 'Sin Modelo'} {a.Serie ? `(${a.Serie})` : ''}
                </MenuItem>
              ))}
            </TextField>
          </DialogContent>
          <DialogActions sx={styles.inline.s141}>
            <Button onClick={() => setAssignAvailableOpen(false)} sx={styles.inline.s158}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!selectedAvailableId}
              sx={styles.inline.s136}
            >
              Confirmar Asignación
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <MantenimientosDialog
        open={mantenimientosOpen}
        onClose={() => {
          setMantenimientosOpen(false);
          setActivoForMantenimiento(null);
        }}
        activo={activoForMantenimiento}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Eliminar Activo"
        message={`¿Estás seguro de que deseas eliminar el activo "${deletingActivo?.Numero_Serie || (deletingActivo as any)?.['Numero de Serie'] || deletingActivo?.Modelo || ''}" de la base de datos? Esta acción no se puede deshacer.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Box>
  );
}
