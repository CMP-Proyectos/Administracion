'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, Chip, CircularProgress, Alert,
  Grid, Card, CardContent, Stack
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RefreshIcon from '@mui/icons-material/Refresh';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import InventoryIcon from '@mui/icons-material/Inventory';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { buildColumnsEnviosShared } from '@/components/reportes/ReportesShared';
import { styles } from '@/theme/styles';
import { reportesLimaService } from '@/services/reportesLimaService';
import { ReporteEnvioAlmacen } from '@/types/reportes_lima';

export default function EnviosTransitoObraScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [envios, setEnvios] = useState<ReporteEnvioAlmacen[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const fetchEnvios = async () => {
    setLoading(true);
    try {
      const data = await reportesLimaService.getEnviosPorAlmacen(projectId);
      setEnvios(data);
    } catch (err: any) {
      console.error('Error fetching envios en transito:', err);
      setAlertInfo({
        severity: 'error',
        message: 'No se pudieron cargar los envíos en tránsito hacia los almacenes de obra.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnvios();
  }, [projectId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return envios;

    return envios.filter(e =>
      (e.Nombre_Almacen || '').toLowerCase().includes(q) ||
      (e.CODIGO_MATERIAL || '').toLowerCase().includes(q) ||
      (e.Item || '').toLowerCase().includes(q) ||
      (e.Unidad || '').toLowerCase().includes(q)
    );
  }, [envios, search]);

  const totals = useMemo(() => {
    return envios.reduce(
      (acc, curr) => {
        acc.totalEnviado += curr.Cantidad_Total_Enviada;
        acc.enTransito += curr.Cantidad_En_Transito;
        acc.enAlmacen += curr.Cantidad_En_Almacen;
        return acc;
      },
      { totalEnviado: 0, enTransito: 0, enAlmacen: 0 }
    );
  }, [envios]);

  const columns = useMemo(() => buildColumnsEnviosShared('Recibido en Obra'), []);

  return (
    <PermissionGuard requiredRole="logistica_provincias">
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

        <Box sx={styles.inline.s323}>
          <Box>
            <Typography variant="h5" sx={styles.inline.s324}>
              Envíos en Tránsito desde Lima
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Trazabilidad de materiales despachados hacia los almacenes de obra en provincia
            </Typography>
          </Box>

          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={fetchEnvios}
            sx={styles.inline.s158}
          >
            Actualizar Datos
          </Button>
        </Box>

        {alertInfo && (
          <Alert severity={alertInfo.severity} sx={styles.inline.s139} onClose={() => setAlertInfo(null)}>
            {alertInfo.message}
          </Alert>
        )}

        <Grid container spacing={2} sx={styles.inline.s139}>
          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s447}>
                  <InventoryIcon sx={styles.inline.s327} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    TOTAL MATERIALES DESPACHADOS
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s6}>
                  {totals.totalEnviado.toLocaleString('es-PE')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s447}>
                  <LocalShippingIcon sx={styles.inline.s331} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    EN TRÁNSITO ACTIVO (EN RUTA)
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s332}>
                  {totals.enTransito.toLocaleString('es-PE')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={4}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s447}>
                  <WarehouseIcon sx={styles.inline.s329} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    RECIBIDOS EN ALMACÉN DE OBRA
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s330}>
                  {totals.enAlmacen.toLocaleString('es-PE')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por almacén de destino, código de material o descripción..."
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
          />
        )}
      </Box>
    </PermissionGuard>
  );
}
