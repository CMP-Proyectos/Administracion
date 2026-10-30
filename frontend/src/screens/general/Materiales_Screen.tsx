'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Button, TextField, MenuItem, Menu, IconButton } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';

const TIPOS_MATERIAL = ["Herramientas", "Otros Materiales"];

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FormDialog from '@/components/shared/FormDialog';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { materialService } from '@/services/materialService';
import { Material } from '@/types/material';
import { styles } from '@/theme/styles';
import { getUnidadesOptions, normalizeUnidad } from '@/constants/unidades';

export default function MaterialesScreen() {
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [currentMaterial, setCurrentMaterial] = useState<Partial<Material>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuRow, setMenuRow] = useState<Material | null>(null);

  const fetchMateriales = async () => {
    try {
      const data = await materialService.getAll();
      setMateriales(data);
    } catch (error) {
      console.error('Error fetching materiales:', error);
    }
  };

  useEffect(() => {
    fetchMateriales();
  }, []);

  const filteredMateriales = useMemo(() => {
    return materiales.filter(m =>
      (m.Item || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.Familia || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.CODIGO_MATERIAL || '').toLowerCase().includes(search.toLowerCase())
    );
  }, [materiales, search]);

  const handleOpenForm = (material?: Material) => {
    setCurrentMaterial(material ? {
      ...material,
      Unidad: normalizeUnidad(material.Unidad)
    } : { Familia: '', Item: '', Tipo: '', Unidad: '' });
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setCurrentMaterial({});
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const materialToSave = { ...currentMaterial };

      if (!materialToSave.ID_Material) {
        delete (materialToSave as any).CODIGO_MATERIAL;
      }

      if (materialToSave.ID_Material) {
        await materialService.update(materialToSave.ID_Material, materialToSave as Material);
      } else {
        await materialService.create(materialToSave as Material);
      }
      fetchMateriales();
      handleCloseForm();
    } catch (error: any) {
      console.error('Error saving material:', error);
      const backendDetail = error.response?.data?.detail || error.message;
      alert(`Error al guardar: ${backendDetail}`);
    }
  };

  const handleDeleteClick = (material: Material) => {
    if (material.ID_Material) {
      setDeletingId(material.ID_Material);
      setDeleteOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (deletingId) {
      try {
        await materialService.delete(deletingId);
        fetchMateriales();
      } catch (error) {
        console.error('Error deleting material:', error);
      }
    }
    setDeleteOpen(false);
    setDeletingId(null);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: Material) => {
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuRow(null);
  };

  const handleEditFromMenu = () => {
    if (menuRow) handleOpenForm(menuRow);
    handleMenuClose();
  };

  const handleDeleteFromMenu = () => {
    if (menuRow) handleDeleteClick(menuRow);
    handleMenuClose();
  };

  const renderActions = (row: Material) => (
    <IconButton size="small" onClick={(e) => handleMenuOpen(e, row)}>
      <MoreVertIcon />
    </IconButton>
  );

  const columns = [
    { id: 'CODIGO_MATERIAL', label: 'Código' },
    { id: 'Familia', label: 'Familia' },
    { id: 'Item', label: 'Descripción' },
    { id: 'Tipo', label: 'Tipo' },
    { id: 'Unidad', label: 'Unidad' },
  ];

  return (
    <Box>
      <Box sx={styles.layout.pageHeader}>
        <Box>
          <Typography variant="caption" sx={styles.inline.s179}>
            1. General • Catálogo de Materiales
          </Typography>
          <Typography sx={styles.typography.h1}>Materiales</Typography>
          <Typography variant="body2" sx={styles.inline.s135}>
            Base de datos general de materiales estándar de la organización.
          </Typography>
        </Box>
        <Button
          startIcon={<AddIcon />}
          sx={styles.components.buttonPrimary}
          onClick={() => handleOpenForm()}
        >
          Nuevo Material
        </Button>
      </Box>

      <Box sx={styles.inline.s139}>
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por código, familia o descripción..." />
      </Box>

      <DataTable
        columns={columns}
        data={filteredMateriales}
        renderActions={renderActions}
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleEditFromMenu}>Editar</MenuItem>
        <MenuItem onClick={handleDeleteFromMenu} sx={styles.inline.s154}>Eliminar</MenuItem>
      </Menu>

      <FormDialog
        open={formOpen}
        title={currentMaterial.ID_Material ? 'Editar Material' : 'Nuevo Material'}
        onClose={handleCloseForm}
        onSubmit={handleSave}
      >
        <TextField
          label="Familia"
          value={currentMaterial.Familia || ''}
          onChange={(e) => setCurrentMaterial(prev => ({ ...prev, Familia: e.target.value }))}
          required
          placeholder="Ej. Postes, Barras, Cables..."
          sx={styles.components.input}
        />
        <TextField
          label="Descripción"
          value={currentMaterial.Item || ''}
          onChange={(e) => setCurrentMaterial({ ...currentMaterial, Item: e.target.value })}
          required
          placeholder="Descripción del material"
          sx={styles.components.input}
        />
        <TextField
          select
          label="Tipo"
          value={currentMaterial.Tipo || ''}
          onChange={(e) => setCurrentMaterial({ ...currentMaterial, Tipo: e.target.value })}
          required
          sx={styles.components.input}
        >
          {Array.from(new Set([...(currentMaterial.Tipo ? [currentMaterial.Tipo] : []), ...TIPOS_MATERIAL])).map((tipo) => (
            <MenuItem key={tipo} value={tipo}>
              {tipo}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Unidad"
          value={currentMaterial.Unidad || ''}
          onChange={(e) => setCurrentMaterial({ ...currentMaterial, Unidad: e.target.value })}
          sx={styles.components.input}
        >
          <MenuItem value="">
            <em>Ninguna / Sin especificar</em>
          </MenuItem>
          {getUnidadesOptions(currentMaterial.Unidad).map((u) => (
            <MenuItem key={u} value={u}>
              {u}
            </MenuItem>
          ))}
        </TextField>
      </FormDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Eliminar Material"
        message="¿Estás seguro de que deseas eliminar este material? Esta acción no se puede deshacer."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Box>
  );
}
