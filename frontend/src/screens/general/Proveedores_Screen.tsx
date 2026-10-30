'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Button, TextField, MenuItem } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

const BANCOS = ["BCP", "BBVA", "INTERBANK", "BANCO DE LA NACIÓN"];
import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import FormDialog from '@/components/shared/FormDialog';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { proveedorService } from '@/services/proveedorService';
import { Proveedor } from '@/types/proveedor';
import { styles } from '@/theme/styles';

export default function ProveedoresScreen() {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [currentProv, setCurrentProv] = useState<Partial<Proveedor>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchProveedores = async () => {
    try {
      const data = await proveedorService.getAll();
      setProveedores(data);
    } catch (error) {
      console.error('Error fetching proveedores:', error);
    }
  };

  useEffect(() => {
    fetchProveedores();
  }, []);

  const filtered = useMemo(() => {
    return proveedores.filter(p =>
      p.Nombre_Proveedor.toLowerCase().includes(search.toLowerCase()) ||
      p.RUC.includes(search)
    );
  }, [proveedores, search]);

  const handleOpenForm = (prov?: Proveedor) => {
    setCurrentProv(prov || { Nombre_Proveedor: '', RUC: '', Domicilio: '', Atencion: '', 'E-mail': '', Cuenta: '', Banco: '', CCI: '' });
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setCurrentProv({});
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (currentProv.ID_Proveedor) {
        await proveedorService.update(currentProv.ID_Proveedor, currentProv as Proveedor);
      } else {
        await proveedorService.create(currentProv as Proveedor);
      }
      fetchProveedores();
      handleCloseForm();
    } catch (error: any) {
      console.error('Error saving proveedor:', error);
      const backendDetail = error.response?.data?.detail || error.message;
      alert(`Error al guardar el proveedor: ${backendDetail}`);
    }
  };

  const handleDeleteClick = (prov: Proveedor) => {
    if(prov.ID_Proveedor) {
      setDeletingId(prov.ID_Proveedor);
      setDeleteOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (deletingId) {
      try {
        await proveedorService.delete(deletingId);
        fetchProveedores();
      } catch (error) {
        console.error('Error deleting proveedor:', error);
      }
    }
    setDeleteOpen(false);
    setDeletingId(null);
  };

  const columns = [
    { id: 'RUC', label: 'RUC' },
    { id: 'Nombre_Proveedor', label: 'Razón Social' },
    { id: 'E-mail', label: 'Email' },
    { id: 'Atencion', label: 'Atención' },
    { id: 'Banco', label: 'Banco' },
    { id: 'CCI', label: 'CCI' },
  ];

  return (
    <Box>
      <Box sx={styles.layout.pageHeader}>
        <Typography sx={styles.typography.h1}>Proveedores</Typography>
        <Button
          startIcon={<AddIcon />}
          sx={styles.components.buttonPrimary}
          onClick={() => handleOpenForm()}
        >
          Nuevo Proveedor
        </Button>
      </Box>

      <Box sx={styles.inline.s139}>
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre o RUC..." />
      </Box>

      <DataTable
        columns={columns}
        data={filtered}
        onEdit={handleOpenForm}
        onDelete={handleDeleteClick}
      />

      <FormDialog
        open={formOpen}
        title={currentProv.ID_Proveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}
        onClose={handleCloseForm}
        onSubmit={handleSave}
      >
        <TextField
          label="RUC"
          value={currentProv.RUC || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, RUC: e.target.value })}
          required
          sx={styles.components.input}
        />
        <TextField
          label="Razón Social"
          value={currentProv.Nombre_Proveedor || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, Nombre_Proveedor: e.target.value })}
          required
          sx={styles.components.input}
        />
        <TextField
          label="Domicilio"
          value={currentProv.Domicilio || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, Domicilio: e.target.value })}
          required
          sx={styles.components.input}
        />
        <TextField
          label="Atención"
          value={currentProv.Atencion || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, Atencion: e.target.value })}
          sx={styles.components.input}
        />
        <TextField
          label="Email"
          type="email"
          value={currentProv['E-mail'] || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, 'E-mail': e.target.value })}
          sx={styles.components.input}
        />
        <TextField
          select
          label="Banco"
          value={currentProv.Banco || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, Banco: e.target.value })}
          sx={styles.components.input}
        >
          {BANCOS.map((banco) => (
            <MenuItem key={banco} value={banco}>
              {banco}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Cuenta"
          value={currentProv.Cuenta || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, Cuenta: e.target.value })}
          sx={styles.components.input}
        />
        <TextField
          label="CCI"
          value={currentProv.CCI || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, CCI: e.target.value })}
          sx={styles.components.input}
        />
      </FormDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Eliminar Proveedor"
        message="¿Estás seguro de que deseas eliminar este proveedor? Esta acción no se puede deshacer."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Box>
  );
}
