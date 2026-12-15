'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, Tabs, Tab, Paper, Chip,
  CircularProgress, Alert, Grid, Card, CardContent, Stack,
  Tooltip, IconButton
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RefreshIcon from '@mui/icons-material/Refresh';
import InventoryIcon from '@mui/icons-material/Inventory';
import CategoryIcon from '@mui/icons-material/Category';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import DescriptionIcon from '@mui/icons-material/Description';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import PermissionGuard from '@/components/auth/PermissionGuard';
import {
  computeMaterialesSummaryTotals,
  MaterialesReportKpiGrid,
  columnsContractualesShared,
  columnsOtrosMaterialesShared,
  buildColumnsEnviosShared
} from '@/components/reportes/ReportesShared';
import { styles } from '@/theme/styles';
import { reportesLimaService } from '@/services/reportesLimaService';
import {
  ReporteMaterialContractual,
  ReporteOtroMaterial,
  ReporteActivoLima,
  ReporteEnvioAlmacen
} from '@/types/reportes_lima';

export default function ReportesLimaScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [tabIndex, setTabIndex] = useState(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [materialesContractuales, setMaterialesContractuales] = useState<ReporteMaterialContractual[]>([]);
  const [otrosMateriales, setOtrosMateriales] = useState<ReporteOtroMaterial[]>([]);
  const [activosLima, setActivosLima] = useState<ReporteActivoLima[]>([]);
  const [enviosAlmacen, setEnviosAlmacen] = useState<ReporteEnvioAlmacen[]>([]);

  const fetchAllReports = async () => {
    setLoading(true);
    try {
      const [contractuales, otros, activos, envios] = await Promise.all([
        reportesLimaService.getMaterialesContractuales(projectId),
        reportesLimaService.getOtrosMateriales(projectId),
        reportesLimaService.getActivosLima(),
        reportesLimaService.getEnviosPorAlmacen(projectId)
      ]);
      setMaterialesContractuales(contractuales);
      setOtrosMateriales(otros);
      setActivosLima(activos);
      setEnviosAlmacen(envios);
    } catch (err: any) {
      console.error('Error fetching Lima reports:', err);
      setAlertInfo({
        severity: 'error',
        message: 'Ocurrió un problema al cargar los reportes de Lima.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllReports();
  }, [projectId]);

  const filteredContractuales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return materialesContractuales;
    return materialesContractuales.filter(m =>
      (m.CODIGO_MATERIAL || '').toLowerCase().includes(q) ||
      (m.Item || '').toLowerCase().includes(q) ||
      (m.Unidad || '').toLowerCase().includes(q)
    );
  }, [materialesContractuales, search]);

  const filteredOtros = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return otrosMateriales;
    return otrosMateriales.filter(m =>
      (m.CODIGO_MATERIAL || '').toLowerCase().includes(q) ||
      (m.Item || '').toLowerCase().includes(q) ||
      (m.Unidad || '').toLowerCase().includes(q)
    );
  }, [otrosMateriales, search]);

  const filteredActivos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activosLima;
    return activosLima.filter(a =>
      (a.Numero_Serie || '').toLowerCase().includes(q) ||
      (a.Modelo || '').toLowerCase().includes(q) ||
      (a.Serie || '').toLowerCase().includes(q)
    );
  }, [activosLima, search]);

  const filteredEnvios = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enviosAlmacen;
    return enviosAlmacen.filter(e =>
      (e.Nombre_Almacen || '').toLowerCase().includes(q) ||
      (e.CODIGO_MATERIAL || '').toLowerCase().includes(q) ||
      (e.Item || '').toLowerCase().includes(q)
    );
  }, [enviosAlmacen, search]);

  const totalsContractual = useMemo(
    () => computeMaterialesSummaryTotals(materialesContractuales),
    [materialesContractuales]
  );

  const columnsContractuales = columnsContractualesShared;
  const columnsOtros = columnsOtrosMaterialesShared;

  const columnsActivos = [
    {
      id: 'Numero_Serie',
      label: 'N° de Serie',
      format: (val: string) => (
        <Typography sx={styles.inline.s126}>
          {val || 'S/N'}
        </Typography>
      )
    },
    {
      id: 'Modelo',
      label: 'Modelo',
      format: (val: string) => (
        <Typography sx={styles.inline.s441}>
          {val || 'Sin Modelo'}
        </Typography>
      )
    },
    {
      id: 'Serie',
      label: 'Serie / Placa',
      format: (val: string) => (
        <Typography sx={styles.inline.s442}>
          {val || 'S/S'}
        </Typography>
      )
    },
    {
      id: 'Caracteristicas',
      label: 'Características Técnicas',
      format: (val: any) => {
        if (!val || typeof val !== 'object' || Object.keys(val).length === 0) {
          return <Typography sx={styles.inline.s210}>—</Typography>;
        }
        return (
          <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
            {Object.entries(val).map(([k, v]) => (
              <Chip
                key={k}
                size="small"
                label={`${k}: ${String(v)}`}
                sx={styles.inline.s443}
              />
            ))}
          </Stack>
        );
      }
    },
    {
      id: 'Archivo',
      label: 'Ficha / Documento',
      format: (val: string | null) => {
        if (!val) {
          return <Typography sx={styles.inline.s210}>Sin archivo</Typography>;
        }
        return (
          <Button
            size="small"
            variant="outlined"
            startIcon={<OpenInNewIcon sx={styles.inline.s130} />}
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            sx={styles.inline.s444}
          >
            Ver Archivo
          </Button>
        );
      }
    }
  ];

  const columnsEnvios = useMemo(() => buildColumnsEnviosShared('En Almacén Obra'), []);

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
              Reportes de Almacén Central Lima
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Trazabilidad consolidada de stock de insumos, materiales contractuales, activos y envíos hacia obra
            </Typography>
          </Box>

          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={fetchAllReports}
            sx={styles.inline.s158}
          >
            Actualizar Reportes
          </Button>
        </Box>

        {alertInfo && (
          <Alert severity={alertInfo.severity} sx={styles.inline.s139} onClose={() => setAlertInfo(null)}>
            {alertInfo.message}
          </Alert>
        )}

        <Paper elevation={0} sx={styles.inline.s445}>
          <Tabs
            value={tabIndex}
            onChange={(_, val) => {
              setTabIndex(val);
              setSearch('');
            }}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab
              icon={<InventoryIcon />}
              iconPosition="start"
              label={`1. Material Contractual (${materialesContractuales.length})`}
              sx={styles.inline.s446}
            />
            <Tab
              icon={<CategoryIcon />}
              iconPosition="start"
              label={`2. Otros Materiales (${otrosMateriales.length})`}
              sx={styles.inline.s446}
            />
            <Tab
              icon={<PrecisionManufacturingIcon />}
              iconPosition="start"
              label={`3. Activos Central Lima (${activosLima.length})`}
              sx={styles.inline.s446}
            />
            <Tab
              icon={<LocalShippingIcon />}
              iconPosition="start"
              label={`4. Envíos por Almacén (${enviosAlmacen.length})`}
              sx={styles.inline.s446}
            />
          </Tabs>
        </Paper>

        {tabIndex === 0 && <MaterialesReportKpiGrid totals={totalsContractual} />}

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={
              tabIndex === 0
                ? 'Buscar por código, descripción o unidad de material contractual...'
                : tabIndex === 1
                ? 'Buscar por código, descripción o unidad de material general...'
                : tabIndex === 2
                ? 'Buscar por número de serie, modelo o serie del activo...'
                : 'Buscar por almacén de destino, código o descripción del material...'
            }
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {tabIndex === 0 && (
              <DataTable
                columns={columnsContractuales}
                data={filteredContractuales}
              />
            )}

            {tabIndex === 1 && (
              <DataTable
                columns={columnsOtros}
                data={filteredOtros}
              />
            )}

            {tabIndex === 2 && (
              <DataTable
                columns={columnsActivos}
                data={filteredActivos}
              />
            )}

            {tabIndex === 3 && (
              <DataTable
                columns={columnsEnvios}
                data={filteredEnvios}
              />
            )}
          </>
        )}
      </Box>
    </PermissionGuard>
  );
}
