'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Stack, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Paper, Menu
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import CloseIcon from '@mui/icons-material/Close';
import BuildIcon from '@mui/icons-material/Build';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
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

export default function ActivosProyectoScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);
  const [project, setProject] = useState<Proyecto | null>(null);
  const [activos, setActivos] = useState<Activo[]>([]);
  const [availableActivos, setAvailableActivos] = useState<Activo[]>([]);
  const [familiaActivo, setFamiliaActivo] = useState<string>('Equipos');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [assignCentralOpen, setAssignCentralOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingActivo, setDeletingActivo] = useState<Activo | null>(null);
  const [selectedCentralId, setSelectedCentralId] = useState<number | ''>('');
  const [mantenimientosOpen, setMantenimientosOpen] = useState(false);
  const [activoForMantenimiento, setActivoForMantenimiento] = useState<Activo | null>(null);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<Activo | null>(null);

  const [currentActivo, setCurrentActivo] = useState<Partial<Activo>>({
    Modelo: '',
    Numero_Serie: '',
    'Numero de Serie': '',
    Serie: '',
    ID_Material: null,
    Archivo: null
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaRow[]>([]);

  const fetchProjectAndActivos = async () => {
    try {
      const [proy, projectActivos, unassignedActivos] = await Promise.all([
        proyectoService.getById(projectId),
        activoService.getByProject(projectId),
        activoService.getUnassigned()
      ]);
      setProject(proy);
      setActivos(projectActivos);
      setAvailableActivos(unassignedActivos);
    } catch (err) {
      console.error('Error fetching project activos:', err);
    }
  };

  useEffect(() => {
    fetchProjectAndActivos();
  }, [projectId]);

  const filtered = useMemo(() => {
    return activos.filter(a => {
      const numSerie = (a.Numero_Serie || a['Numero de Serie'] || '').toLowerCase();
      const modelo = (a.Modelo || '').toLowerCase();
      const serie = (a.Serie || '').toLowerCase();
      const q = search.toLowerCase();
      return numSerie.includes(q) || modelo.includes(q) || serie.includes(q);
    });
  }, [activos, search]);

  const handleOpenCreate = () => {
    setCurrentActivo({
      Modelo: '',
      Numero_Serie: '',
      'Numero de Serie': '',
      Serie: '',
      ID_Proyecto: projectId,
      ID_Material: null,
      Archivo: null
    });
    setFamiliaActivo('Equipos');
    setSelectedFile(null);
    setCaracteristicas([{ id: String(Date.now()), key: '', value: '' }]);
    setFormOpen(true);
  };

  const handleOpenEdit = (act: Activo) => {
    setCurrentActivo({ ...act });
    setFamiliaActivo(act.Material?.Familia || 'Equipos');
    setSelectedFile(null);

    if (act.Caracteristicas && typeof act.Caracteristicas === 'object') {
      const rows: CaracteristicaRow[] = Object.entries(act.Caracteristicas).map(([k, v], idx) => ({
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
        ID_Proyecto: projectId,
        ID_Material: currentActivo.ID_Material ? Number(currentActivo.ID_Material) : null,
        Archivo: archivoUrl,
        Caracteristicas: Object.keys(finalCaracteristicas).length > 0 ? finalCaracteristicas : null
      };

      if (currentActivo.ID_Activos) {
        await activoService.update(currentActivo.ID_Activos, payload, familiaActivo);
      } else {
        await activoService.create(payload, familiaActivo);
      }

      fetchProjectAndActivos();
      handleCloseForm();
    } catch (err: any) {
      console.error('Error saving activo in project:', err);
      alert(`Error al guardar: ${err.message || err}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleAssignCentralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCentralId) return;
    try {
      await activoService.assignProject(Number(selectedCentralId), projectId);
      fetchProjectAndActivos();
      setAssignCentralOpen(false);
      setSelectedCentralId('');
    } catch (err: any) {
      console.error('Error assigning central asset:', err);
      alert(`Error al asignar activo: ${err.message || err}`);
    }
  };

  const handleUnassign = async (id: number) => {
    if (confirm('¿Confirmas que deseas retirar este activo de este proyecto y devolverlo al Almacén Central?')) {
      try {
        await activoService.assignProject(id, null);
        fetchProjectAndActivos();
      } catch (err: any) {
        alert(`Error al desasignar: ${err.message || err}`);
      }
    }
  };

  const confirmDelete = async () => {
    if (deletingActivo?.ID_Activos) {
      try {
        await activoService.delete(deletingActivo.ID_Activos, deletingActivo.Archivo, deletingActivo.ID_Material);
        fetchProjectAndActivos();
      } catch (err: any) {
        console.error('Error deleting activo:', err);
        alert(`Error al eliminar: ${err.message || err}`);
      }
    }
    setDeleteOpen(false);
    setDeletingActivo(null);
  };

  const renderFileCell = renderActivoFileCell;
  const renderCaracteristicasCell = renderActivoCaracteristicasCell;

  const columns = [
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
    { id: 'Serie', label: 'Serie / Placa' },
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
      label: 'Ficha / Documento',
      format: (val: string) => renderFileCell(val)
    }
  ];

  const activeValidCaracteristicasCount = caracteristicas.filter(c => c.key.trim() || c.value.trim()).length;

  return (
    <PermissionGuard requiredRole="administracion">
      <Box>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}`)}
            sx={styles.inline.s198}
          >
            Volver a {project?.Nombre_Proyecto || `Proyecto ${projectId}`}
          </Button>
        </Box>

        <Box sx={styles.layout.pageHeader}>
          <Box>
            <Typography variant="caption" sx={styles.inline.s199}>
              Área Administrativa • Activos por Proyecto
            </Typography>
            <Typography sx={styles.typography.h1}>
              Activos: {project?.Nombre_Proyecto || `Proyecto ${projectId}`}
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Equipos mayores, vehículos y maquinaria asignada a esta obra.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            {availableActivos.length > 0 && (
              <Button
                variant="outlined"
                startIcon={<AssignmentIcon />}
                onClick={() => setAssignCentralOpen(true)}
                sx={styles.inline.s150}
              >
                Asignar desde Almacén Central ({availableActivos.length})
              </Button>
            )}
            <Button
              startIcon={<AddIcon />}
              sx={styles.inline.s136}
              onClick={handleOpenCreate}
            >
              Nuevo Activo
            </Button>
          </Stack>
        </Box>

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por número de serie, modelo o serie..."
          />
        </Box>

        <DataTable
          columns={columns}
          data={filtered}
          renderActions={(row: Activo) => (
            <IconButton
              size="small"
              onClick={(e) => {
                setAnchorEl(e.currentTarget);
                setMenuRow(row);
              }}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          )}
        />

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          <MenuItem
            onClick={() => {
              if (menuRow) {
                setActivoForMantenimiento(menuRow);
                setMantenimientosOpen(true);
              }
              setAnchorEl(null);
            }}
          >
            <BuildIcon fontSize="small" sx={styles.inline.s151} /> Historial de Mantenimientos
          </MenuItem>
          <MenuItem
            onClick={() => {
              if (menuRow) handleOpenEdit(menuRow);
              setAnchorEl(null);
            }}
          >
            <EditIcon fontSize="small" sx={styles.inline.s152} /> Editar Activo
          </MenuItem>
          <MenuItem
            onClick={() => {
              if (menuRow?.ID_Activos) handleUnassign(menuRow.ID_Activos);
              setAnchorEl(null);
            }}
          >
            <SwapHorizIcon fontSize="small" sx={styles.inline.s200} /> Retirar a Almacén Central
          </MenuItem>
          <MenuItem
            onClick={() => {
              if (menuRow) {
                setDeletingActivo(menuRow);
                setDeleteOpen(true);
              }
              setAnchorEl(null);
            }}
            sx={styles.inline.s154}
          >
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

        <Dialog open={assignCentralOpen} onClose={() => setAssignCentralOpen(false)} maxWidth="sm" fullWidth>
          <form onSubmit={handleAssignCentralSubmit}>
            <DialogTitle sx={styles.inline.s17}>
              Asignar Activo desde Almacén Central
            </DialogTitle>
            <DialogContent sx={styles.inline.s156}>
              <Typography variant="body2" sx={styles.inline.s157}>
                Selecciona un activo que se encuentre sin asignar en el Almacén Central para asignarlo a esta obra:
              </Typography>
              <TextField
                select
                fullWidth
                label="Activo Disponible"
                value={selectedCentralId}
                onChange={(e) => setSelectedCentralId(Number(e.target.value))}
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
              <Button onClick={() => setAssignCentralOpen(false)} sx={styles.inline.s158}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={!selectedCentralId}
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
    </PermissionGuard>
  );
}
