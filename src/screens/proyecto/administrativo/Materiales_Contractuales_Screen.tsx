'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem,
  IconButton, Tooltip, Stack, Alert, Chip, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, Paper
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { materialProyectoService } from '@/services/materialProyectoService';
import { proyectoService } from '@/services/proyectoService';
import { MaterialProyecto } from '@/types/material_proyecto';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';
import { getUnidadesOptions, normalizeUnidad } from '@/constants/unidades';

const TIPOS_MATERIAL_PROYECTO = ["Contractual", "Herramientas", "Otros Materiales"];

interface CaracteristicaRow {
  id: string;
  key: string;
  value: string;
}

export default function MaterialesContractualesScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);
  const [project, setProject] = useState<Proyecto | null>(null);
  const [projectMaterials, setProjectMaterials] = useState<MaterialProyecto[]>([]);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MaterialProyecto | null>(null);
  const [deletingItem, setDeletingItem] = useState<MaterialProyecto | null>(null);

  const [familia, setFamilia] = useState('');
  const [item, setItem] = useState('');
  const [tipo, setTipo] = useState('Contractual');
  const [unidad, setUnidad] = useState('');

  const [metrado, setMetrado] = useState<number | ''>('');
  const [cu, setCu] = useState<number | ''>('');

  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaRow[]>([]);

  const fetchProjectData = async () => {
    try {
      const [proy, materials] = await Promise.all([
        proyectoService.getById(projectId),
        materialProyectoService.getByProject(projectId)
      ]);
      setProject(proy);
      setProjectMaterials(materials);
    } catch (err) {
      console.error('Error fetching project materials:', err);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [projectId]);

  const filtered = useMemo(() => {
    return projectMaterials.filter(m => {
      const desc = (m.Material?.Item || '').toLowerCase();
      const code = (m.Material?.CODIGO_MATERIAL || '').toLowerCase();
      const fam = (m.Material?.Familia || '').toLowerCase();
      const q = search.toLowerCase();
      return desc.includes(q) || code.includes(q) || fam.includes(q);
    });
  }, [projectMaterials, search]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFamilia('');
    setItem('');
    setTipo('Contractual');
    setUnidad('Unidad (UND)');
    setMetrado('');
    setCu('');
    setCaracteristicas([{ id: String(Date.now()), key: '', value: '' }]);
    setFormOpen(true);
  };

  const handleOpenEdit = (mp: MaterialProyecto) => {
    setEditingItem(mp);
    setFamilia(mp.Material?.Familia || '');
    setItem(mp.Material?.Item || '');
    setTipo(mp.Material?.Tipo || 'Contractual');
    setUnidad(normalizeUnidad(mp.Material?.Unidad) || 'Unidad (UND)');
    setMetrado(mp.Metrado_Contractual ?? '');
    setCu(mp.CU_Contractual ?? '');

    if (mp.Caracteristicas && typeof mp.Caracteristicas === 'object') {
      const rows: CaracteristicaRow[] = Object.entries(mp.Caracteristicas).map(([k, v], idx) => ({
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
    setEditingItem(null);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!familia.trim() || !item.trim()) {
      alert('Por favor complete la Familia y Descripción del material.');
      return;
    }

    if (metrado === '' || cu === '') {
      alert('El Metrado Contractual y el CU Contractual son obligatorios.');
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
        alert(`La Característica #${i + 1} está incompleta. Por favor ingresa tanto el Nombre como el Valor, o elimina la fila.`);
        return;
      }

      finalCaracteristicas[k] = v;
    }

    try {
      const payload = {
        material: {
          Familia: familia.trim(),
          Item: item.trim(),
          Tipo: tipo,
          Unidad: unidad || undefined,
        },
        proyecto: {
          Metrado_Contractual: Number(metrado),
          CU_Contractual: Number(cu),
          Caracteristicas: finalCaracteristicas,
        }
      };

      if (editingItem?.ID_MaterialProyecto && editingItem.ID_Material) {
        await materialProyectoService.update(
          editingItem.ID_MaterialProyecto,
          editingItem.ID_Material,
          payload
        );
      } else {
        await materialProyectoService.create(projectId, payload);
      }

      fetchProjectData();
      handleCloseForm();
    } catch (err: any) {
      console.error('Error saving project material:', err);
      alert(`Error al guardar: ${err.message || err}`);
    }
  };

  const handleDeleteClick = (mp: MaterialProyecto) => {
    setDeletingItem(mp);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (deletingItem?.ID_MaterialProyecto) {
      try {
        await materialProyectoService.delete(
          deletingItem.ID_MaterialProyecto,
          deletingItem.ID_Material
        );
        fetchProjectData();
      } catch (err: any) {
        console.error('Error deleting material:', err);
        alert(`Error al eliminar: ${err.message || err}`);
      }
    }
    setDeleteOpen(false);
    setDeletingItem(null);
  };

  const activeValidCaracteristicasCount = caracteristicas.filter(c => c.key.trim() || c.value.trim()).length;

  const columns = [
    {
      id: 'CODIGO_MATERIAL',
      label: 'Código',
      format: (_: any, row: MaterialProyecto) => (
        <Typography sx={styles.inline.s348}>
          {row.Material?.CODIGO_MATERIAL || '—'}
        </Typography>
      )
    },
    {
      id: 'Familia',
      label: 'Familia',
      format: (_: any, row: MaterialProyecto) => row.Material?.Familia || '—'
    },
    {
      id: 'Item',
      label: 'Descripción',
      format: (_: any, row: MaterialProyecto) => (
        <Typography sx={styles.inline.s349}>
          {row.Material?.Item || '—'}
        </Typography>
      )
    },
    {
      id: 'Tipo',
      label: 'Tipo',
      format: (_: any, row: MaterialProyecto) => (
        <Chip
          size="small"
          label={row.Material?.Tipo || 'Contractual'}
          sx={styles.inline.fn350(row)}
        />
      )
    },
    {
      id: 'Unidad',
      label: 'Unidad',
      format: (_: any, row: MaterialProyecto) => row.Material?.Unidad || '—'
    },
    {
      id: 'Metrado_Contractual',
      label: 'Metrado',
      format: (val: number) => (
        <Typography sx={styles.inline.s351}>
          {val?.toLocaleString('es-PE')}
        </Typography>
      )
    },
    {
      id: 'CU_Contractual',
      label: 'C.U. (S/)',
      format: (val: number) => `S/ ${val?.toFixed(2)}`
    },
    {
      id: 'Total_Contractual',
      label: 'Total Contractual',
      format: (_: any, row: MaterialProyecto) => {
        const total = (Number(row.Metrado_Contractual) || 0) * (Number(row.CU_Contractual) || 0);
        return (
          <Typography sx={styles.inline.s352}>
            S/ {total.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
        );
      }
    },
    {
      id: 'Caracteristicas',
      label: 'Características Técnicas',
      format: (_: any, row: MaterialProyecto) => {
        const car = row.Caracteristicas;
        if (!car || typeof car !== 'object' || Object.keys(car).length === 0) {
          return (
            <Typography variant="caption" sx={styles.inline.s129}>
              Sin características
            </Typography>
          );
        }
        return (
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={styles.inline.s353}>
            {Object.entries(car).map(([k, v]) => (
              <Chip
                key={k}
                size="small"
                label={`${k}: ${v}`}
                sx={styles.inline.s354}
              />
            ))}
          </Stack>
        );
      }
    }
  ];

  const renderActions = (row: MaterialProyecto) => (
    <Stack direction="row" spacing={1} justifyContent="flex-end">
      <Tooltip title="Editar material y características">
        <IconButton size="small" onClick={() => handleOpenEdit(row)}>
          <EditIcon fontSize="small" sx={styles.inline.s116} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Eliminar material del proyecto">
        <IconButton size="small" color="error" onClick={() => handleDeleteClick(row)}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );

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
              Área Administrativa • Materiales
            </Typography>
            <Typography sx={styles.typography.h1}>
              Materiales Contractuales del Proyecto
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Administra los materiales y especificaciones contractuales para {project?.Nombre_Proyecto || `Proyecto ${projectId}`}.
            </Typography>
          </Box>
          <Button
            startIcon={<AddIcon />}
            sx={styles.inline.s136}
            onClick={handleOpenCreate}
          >
            Nuevo Material de Proyecto
          </Button>
        </Box>

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por código de material, descripción o familia..."
          />
        </Box>

        <DataTable
          columns={columns}
          data={filtered}
          renderActions={renderActions}
        />

        <Dialog
          open={formOpen}
          onClose={handleCloseForm}
          maxWidth="md"
          fullWidth
          PaperProps={{
            sx: styles.inline.s355
          }}
        >
          <DialogTitle sx={styles.inline.s119}>
            {editingItem ? 'Editar Material de Proyecto' : 'Nuevo Material de Proyecto'}
          </DialogTitle>

          <form onSubmit={handleSave}>
            <DialogContent sx={styles.inline.s356}>
              <Stack spacing={3}>

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s357}>
                    1. Información del Material
                  </Typography>
                  <Stack spacing={2}>
                    <Box sx={styles.inline.s12}>
                      <TextField
                        label="Familia"
                        value={familia}
                        onChange={(e) => setFamilia(e.target.value)}
                        required
                        placeholder="Ej. Postes, Conductores, Equipos..."
                        sx={styles.components.input}
                      />
                      <TextField
                        select
                        label="Tipo"
                        value={tipo}
                        onChange={(e) => setTipo(e.target.value)}
                        required
                        sx={styles.components.input}
                      >
                        {TIPOS_MATERIAL_PROYECTO.map((t) => (
                          <MenuItem key={t} value={t}>
                            {t}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Box>

                    <TextField
                      label="Descripción / Item"
                      value={item}
                      onChange={(e) => setItem(e.target.value)}
                      required
                      placeholder="Descripción detallada del material..."
                      sx={styles.components.input}
                    />

                    <TextField
                      select
                      label="Unidad de Medida"
                      value={unidad}
                      onChange={(e) => setUnidad(e.target.value)}
                      required
                      sx={styles.components.input}
                    >
                      {getUnidadesOptions(unidad).map((u) => (
                        <MenuItem key={u} value={u}>
                          {u}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s357}>
                    2. Datos Contractuales de Obra
                  </Typography>
                  <Box sx={styles.inline.s358}>
                    <TextField
                      label="Metrado Contractual"
                      type="number"
                      value={metrado}
                      onChange={(e) => setMetrado(e.target.value === '' ? '' : Number(e.target.value))}
                      required
                      inputProps={{ step: "0.01", min: "0" }}
                      placeholder="0.00"
                      sx={styles.components.input}
                    />
                    <TextField
                      label="Costo Unitario Contractual (S/)"
                      type="number"
                      value={cu}
                      onChange={(e) => setCu(e.target.value === '' ? '' : Number(e.target.value))}
                      required
                      inputProps={{ step: "0.01", min: "0" }}
                      placeholder="0.00"
                      sx={styles.components.input}
                    />
                  </Box>

                  {metrado !== '' && cu !== '' && (
                    <Box sx={styles.inline.s359}>
                      <Typography variant="body2" sx={styles.inline.s144}>
                        Total Contractual Calculado:
                      </Typography>
                      <Typography variant="h6" sx={styles.inline.s360}>
                        S/ {(Number(metrado) * Number(cu)).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Typography>
                    </Box>
                  )}
                </Box>

                <Divider />

                <Box>
                  <Box sx={styles.inline.s361}>
                    <Typography variant="subtitle2" sx={styles.inline.s362}>
                      Características Técnicas
                    </Typography>
                    <Typography variant="caption" sx={styles.inline.s363}>
                      {activeValidCaracteristicasCount} {activeValidCaracteristicasCount === 1 ? 'característica agregada' : 'características agregadas'}
                    </Typography>
                  </Box>

                  <Stack spacing={2} sx={styles.inline.s15}>
                    {caracteristicas.map((car, index) => (
                      <Paper
                        key={car.id}
                        elevation={0}
                        sx={styles.inline.s364}
                      >
                        <Box sx={styles.inline.s365}>
                          <Typography variant="caption" sx={styles.inline.s366}>
                            Característica #{index + 1}
                          </Typography>
                          {caracteristicas.length > 1 && (
                            <Tooltip title="Eliminar fila">
                              <IconButton
                                size="small"
                                onClick={() => handleRemoveCaracteristica(car.id)}
                                sx={styles.inline.s259}
                              >
                                <DeleteIcon sx={styles.inline.s169} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                        <Box sx={styles.inline.s12}>
                          <TextField
                            size="small"
                            label="Nombre de la Característica"
                            placeholder="ej: altura, ancho, peso..."
                            value={car.key}
                            onChange={(e) => handleUpdateCaracteristica(car.id, 'key', e.target.value)}
                            sx={styles.components.input}
                          />
                          <TextField
                            size="small"
                            label="Valor"
                            placeholder="ej: 34 m, 15 cm, 200 kg..."
                            value={car.value}
                            onChange={(e) => handleUpdateCaracteristica(car.id, 'value', e.target.value)}
                            sx={styles.components.input}
                          />
                        </Box>
                      </Paper>
                    ))}
                  </Stack>

                  <Box sx={styles.inline.s367}>
                    <Button
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={handleAddCaracteristica}
                      sx={styles.inline.s368}
                    >
                      + Añadir Característica
                    </Button>
                  </Box>
                </Box>
              </Stack>
            </DialogContent>

            <DialogActions sx={styles.inline.s369}>
              <Button onClick={handleCloseForm} sx={styles.components.buttonSecondary}>
                Cancelar
              </Button>
              <Button
                type="submit"
                sx={styles.inline.s136}
              >
                Guardar Material
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar Material del Proyecto"
          message={`¿Estás seguro de que deseas eliminar "${deletingItem?.Material?.Item || 'este material'}" del proyecto? Esta acción eliminará el registro de la obra y de la base de datos.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      </Box>
    </PermissionGuard>
  );
}
