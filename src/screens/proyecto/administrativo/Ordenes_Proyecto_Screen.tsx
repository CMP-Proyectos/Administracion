'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Button, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import RegistroOrdenDialog from '@/components/ordenes/RegistroOrdenDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { ordenCompraService } from '@/services/ordenCompraService';
import { proyectoService } from '@/services/proyectoService';
import { OrdenCompra } from '@/types/orden_compra';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';
import { useAuth } from '@/context/AuthContext';
import { getCurrencySymbol } from '@/utils/formatters';

export default function OrdenesProyectoScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);
  const { user } = useAuth();
  const [project, setProject] = useState<Proyecto | null>(null);
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>([]);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [currentOrden, setCurrentOrden] = useState<Partial<OrdenCompra>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchOrdenes = async () => {
    try {
      const data = await ordenCompraService.getByProject(projectId);
      setOrdenes(data);
    } catch (error) {
      console.error('Error fetching ordenes:', error);
    }
  };

  useEffect(() => {
    proyectoService.getById(projectId).then(setProject);
    fetchOrdenes();
  }, [projectId]);

  const projectOrdenes = useMemo(() => {
    return ordenes.filter(o => {

      return o.ID_Proyecto === projectId || !o.ID_Proyecto;
    });
  }, [ordenes, projectId]);

  const filtered = useMemo(() => {
    return projectOrdenes.filter(o =>
      o.ID_OrdenCompra?.toString().includes(search) ||
      o.Proveedor?.Nombre_Proveedor?.toLowerCase().includes(search.toLowerCase()) ||
      o.Estado?.toLowerCase().includes(search.toLowerCase())
    );
  }, [projectOrdenes, search]);

  const handleOpenForm = (orden?: OrdenCompra) => {
    setCurrentOrden(orden || { ID_Proyecto: projectId });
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
        ID_Proyecto: ordenData.ID_Proyecto || projectId,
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
    if (orden.ID_OrdenCompra) {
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
    {
      id: 'FechaEmision',
      label: 'Fecha Emisión',
      format: (val: string) => val ? new Date(val).toLocaleDateString('es-PE') : ''
    },
    {
      id: 'Estado',
      label: 'Estado',
      format: (val: string) => (
        <Chip
          size="small"
          label={val || 'Por Aprobar'}
          sx={styles.inline.fn370(val)}
        />
      )
    },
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
              Área Administrativa
            </Typography>
            <Typography sx={styles.typography.h1}>
              Órdenes de Compra del Proyecto
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Generación de órdenes de compra con formato oficial Excel, descarga y archivo en la nube.
            </Typography>
          </Box>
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
    </PermissionGuard>
  );
}
