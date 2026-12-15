'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Button, TextField, MenuItem, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

const BANCOS = ['BCP', 'BBVA', 'INTERBANK', 'BANCO DE LA NACIÓN'];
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
    const query = search.trim().toLowerCase();
    if (!query) return proveedores;

    return proveedores.filter((p) => {
      const tipoLabel = p.Tipo === true ? 'empresa' : p.Tipo === false ? 'persona natural' : '';
      return (
        (p.Nombre_Proveedor || '').toLowerCase().includes(query) ||
        (p.RUC || '').toLowerCase().includes(query) ||
        tipoLabel.includes(query)
      );
    });
  }, [proveedores, search]);

  const handleOpenForm = (prov?: Proveedor) => {
    setCurrentProv(
      prov
        ? { ...prov, Tipo: prov.Tipo ?? true }
        : {
            Nombre_Proveedor: '',
            RUC: '',
            Domicilio: '',
            Atencion: '',
            'E-mail': '',
            Cuenta: '',
            Banco: '',
            CCI: '',
            // Por defecto se selecciona Empresa (true)
            Tipo: true,
          }
    );
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setCurrentProv({});
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Proveedor = {
        ...(currentProv as Proveedor),
        Tipo: currentProv.Tipo === false ? false : true,
      };

      if (currentProv.ID_Proveedor) {
        await proveedorService.update(currentProv.ID_Proveedor, payload);
      } else {
        await proveedorService.create(payload);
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
    if (prov.ID_Proveedor) {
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
    { id: 'RUC', label: 'RUC / DNI' },
    { id: 'Nombre_Proveedor', label: 'Razón Social / Nombre' },
    {
      id: 'Tipo',
      label: 'Tipo',
      format: (value: boolean | null | undefined) => {
        if (value === true) {
          return <Chip size="small" label="Empresa" color="primary" variant="filled" />;
        }
        if (value === false) {
          return <Chip size="small" label="Persona Natural" color="secondary" variant="outlined" />;
        }
        return <Chip size="small" label="Sin definir" variant="outlined" />;
      },
    },
    { id: 'E-mail', label: 'Email' },
    { id: 'Atencion', label: 'Atención' },
    { id: 'Banco', label: 'Banco' },
    { id: 'CCI', label: 'CCI' },
  ];

  const isNaturalPerson = currentProv.Tipo === false;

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
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por nombre, RUC o tipo..." />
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
          select
          label="Tipo de Proveedor"
          value={isNaturalPerson ? 'false' : 'true'}
          onChange={(e) => setCurrentProv({ ...currentProv, Tipo: e.target.value === 'true' })}
          required
          sx={styles.components.input}
        >
          <MenuItem value="true">Empresa</MenuItem>
          <MenuItem value="false">Persona Natural</MenuItem>
        </TextField>
        <TextField
          label={isNaturalPerson ? 'DNI / RUC' : 'RUC'}
          value={currentProv.RUC || ''}
          onChange={(e) => setCurrentProv({ ...currentProv, RUC: e.target.value })}
          required
          sx={styles.components.input}
        />
        <TextField
          label={isNaturalPerson ? 'Nombre Completo' : 'Razón Social'}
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
