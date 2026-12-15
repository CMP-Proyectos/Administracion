'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import RegistroOrdenDialog from '@/components/ordenes/RegistroOrdenDialog';
import { ordenCompraService } from '@/services/ordenCompraService';
import { OrdenCompra } from '@/types/orden_compra';
import { styles } from '@/theme/styles';
import { getCurrencySymbol } from '@/utils/formatters';

import { useAuth } from '@/context/AuthContext';

export default function OrdenesCompraScreen() {
  const { user } = useAuth();
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>([]);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [currentOrden, setCurrentOrden] = useState<Partial<OrdenCompra>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchOrdenes = async () => {
    try {
      const data = await ordenCompraService.getAll();
      setOrdenes(data);
    } catch (error) {
      console.error('Error fetching ordenes:', error);
    }
  };

  useEffect(() => {
    fetchOrdenes();
  }, []);

  const filtered = useMemo(() => {
    return ordenes.filter(o =>
      o.ID_OrdenCompra?.toString().includes(search) ||
      o.Proveedor?.Nombre_Proveedor?.toLowerCase().includes(search.toLowerCase()) ||
      o.Estado?.toLowerCase().includes(search.toLowerCase())
    );
  }, [ordenes, search]);

  const handleOpenForm = (orden?: OrdenCompra) => {
    setCurrentOrden(orden || {});
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setCurrentOrden({});
  };

  const handleSave = async (ordenData: Partial<OrdenCompra>) => {
    try {
      const payload = {
        ...ordenData,
        ID_Usuario: ordenData.ID_Usuario || user?.id
      };

      if (payload.ID_OrdenCompra) {
        const response = await ordenCompraService.update(payload.ID_OrdenCompra, payload as OrdenCompra);
        if (response?.fileUrl) {
          window.open(response.fileUrl, '_blank');
        }
      } else {
        const response = await ordenCompraService.create(payload as OrdenCompra);
        if (response?.fileUrl) {
          window.open(response.fileUrl, '_blank');
        }
      }
      fetchOrdenes();
      handleCloseForm();
    } catch (error) {
      console.error('Error saving orden:', error);
      alert('Hubo un error al generar la orden.');
    }
  };

  const handleDeleteClick = (orden: OrdenCompra) => {
    if(orden.ID_OrdenCompra) {
      setDeletingId(orden.ID_OrdenCompra);
      setDeleteOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (deletingId) {
      try {
        await ordenCompraService.delete(deletingId);
        fetchOrdenes();
      } catch (error) {
        console.error('Error deleting orden:', error);
      }
    }
    setDeleteOpen(false);
    setDeletingId(null);
  };

  const columns = [
    { id: 'ID_OrdenCompra', label: 'ID Orden' },
    { id: 'FechaEmision', label: 'Fecha Emisión', format: (val: string) => val ? new Date(val).toLocaleDateString('es-PE') : '' },
    { id: 'Estado', label: 'Estado' },
    {
      id: 'ID_Proveedor',
      label: 'Proveedor',
      format: (val: number, row: OrdenCompra) => row.Proveedor?.Nombre_Proveedor || `Prov #${val}`
    },
    {
      id: 'Detalle_OrdenCompra',
      label: 'N° Materiales',
      format: (_: any, row: OrdenCompra) => `${row.Detalle_OrdenCompra?.length || 1} mat.`
    },
    { id: 'Moneda', label: 'Moneda' },
    {
      id: 'Costo_Total',
      label: 'Costo Total',
      format: (val: number, row: OrdenCompra) => {
        const sym = getCurrencySymbol(row.Moneda);
        return `${sym} ${val !== undefined && val !== null ? Number(val).toFixed(2) : '0.00'}`;
      }
    },
  ];

  return (
    <Box>
      <Box sx={styles.inline.s180}>
        <Box>
          <Typography variant="subtitle2" sx={styles.inline.s181}>
            Las Órdenes de Compra ahora se gestionan por Proyecto
          </Typography>
          <Typography variant="caption" sx={styles.inline.s182}>
            Accede a &apos;2. Proyectos&apos; para seleccionar un proyecto específico y gestionar sus órdenes contractuales con permisos administrativos.
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          onClick={() => window.location.href = '/proyectos'}
          sx={styles.inline.s183}
        >
          Ir a Proyectos
        </Button>
      </Box>

      <Box sx={styles.layout.pageHeader}>
        <Typography sx={styles.typography.h1}>Órdenes de Compra (Consolidado)</Typography>
        <Button
          startIcon={<AddIcon />}
          sx={styles.components.buttonPrimary}
          onClick={() => handleOpenForm()}
        >
          Nueva Orden
        </Button>
      </Box>

      <Box sx={styles.inline.s139}>
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por ID, proveedor o estado..." />
      </Box>

      <DataTable
        columns={columns}
        data={filtered}
        onEdit={handleOpenForm}
        onDelete={handleDeleteClick}
      />

      <RegistroOrdenDialog
        open={formOpen}
        onClose={handleCloseForm}
        onSubmit={handleSave}
        initialData={currentOrden}
        userId={user?.id || ''}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Eliminar Orden"
        message="¿Estás seguro de que deseas eliminar esta orden de compra? Se eliminará también el archivo Excel generado."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </Box>
  );
}
