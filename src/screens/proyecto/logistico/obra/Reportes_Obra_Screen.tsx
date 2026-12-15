'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, Tabs, Tab, Paper, Chip,
  CircularProgress, Alert, Grid, Card, CardContent, Stack
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RefreshIcon from '@mui/icons-material/Refresh';
import InventoryIcon from '@mui/icons-material/Inventory';
import CategoryIcon from '@mui/icons-material/Category';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import BuildIcon from '@mui/icons-material/Build';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import PermissionGuard from '@/components/auth/PermissionGuard';
import MantenimientosDialog from '@/components/activos/MantenimientosDialog';
import {
  computeMaterialesSummaryTotals,
  MaterialesReportKpiGrid,
  columnsContractualesShared,
  columnsOtrosMaterialesShared
} from '@/components/reportes/ReportesShared';
import { styles } from '@/theme/styles';
import { reportesLimaService } from '@/services/reportesLimaService';
import { activoService } from '@/services/activoService';
import {
  ReporteMaterialContractual,
  ReporteOtroMaterial
} from '@/types/reportes_lima';
import { Activo } from '@/types/activo';

export default function ReportesObraScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [tabIndex, setTabIndex] = useState(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [materialesContractuales, setMaterialesContractuales] = useState<ReporteMaterialContractual[]>([]);
  const [otrosMateriales, setOtrosMateriales] = useState<ReporteOtroMaterial[]>([]);
  const [activosObra, setActivosObra] = useState<Activo[]>([]);

  const [mantenimientosOpen, setMantenimientosOpen] = useState(false);
  const [selectedActivo, setSelectedActivo] = useState<Activo | null>(null);

  const fetchAllReports = async () => {
    setLoading(true);
    try {
      const [contractuales, otros, activos] = await Promise.all([
        reportesLimaService.getMaterialesContractuales(projectId),
        reportesLimaService.getOtrosMateriales(projectId),
        activoService.getByProject(projectId)
      ]);
      setMaterialesContractuales(contractuales);
      setOtrosMateriales(otros);
      setActivosObra(activos);
    } catch (err: any) {
      console.error('Error fetching Obra reports:', err);
      setAlertInfo({
        severity: 'error',
        message: 'Ocurrió un problema al cargar los reportes de la obra.'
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
    if (!q) return activosObra;
    return activosObra.filter(a => {
      const numSerie = (a.Numero_Serie || a['Numero de Serie'] || '').toLowerCase();
      const modelo = (a.Modelo || '').toLowerCase();
      const serie = (a.Serie || '').toLowerCase();
      const codMaterial = (a.Material?.CODIGO_MATERIAL || '').toLowerCase();
      const itemMaterial = (a.Material?.Item || '').toLowerCase();
      return (
        numSerie.includes(q) ||
        modelo.includes(q) ||
        serie.includes(q) ||
        codMaterial.includes(q) ||
        itemMaterial.includes(q)
      );
    });
  }, [activosObra, search]);

  const totalsContractual = useMemo(
    () => computeMaterialesSummaryTotals(materialesContractuales),
    [materialesContractuales]
  );

  const totalsOtros = useMemo(
    () => computeMaterialesSummaryTotals(otrosMateriales),
    [otrosMateriales]
  );

  const columnsContractuales = columnsContractualesShared;
  const columnsOtros = columnsOtrosMaterialesShared;

  const columnsActivosObra = [
    {
      id: 'Numero_Serie',
      label: 'N° de Serie',
      format: (val: string, row: any) => (
        <Typography sx={styles.inline.s126}>
          {val || row?.['Numero de Serie'] || 'S/N'}
        </Typography>
      )
    },
    {
      id: 'Material',
      label: 'Código Catálogo',
      format: (val: any) => (
        <Box>
          <Typography sx={styles.inline.s310}>
            {val?.CODIGO_MATERIAL || 'S/C'}
          </Typography>
          {val?.Item && (
            <Typography sx={styles.inline.s469}>
              {val.Item}
            </Typography>
          )}
        </Box>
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

  return (
    <PermissionGuard requiredRole="logistica_provincias">
      <Box sx={styles.inline.s211}>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}/logistico/obra`)}
            sx={styles.inline.s322}
          >
            Volver a Logística Obra
          </Button>
        </Box>

        <Box sx={styles.inline.s323}>
          <Box>
            <Typography variant="h5" sx={styles.inline.s324}>
              Reportes de Almacén de Obra
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Balance consolidado de materiales contractuales, otros suministros y equipos/activos asignados al proyecto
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
              label={`3. Activos en Proyecto (${activosObra.length})`}
              sx={styles.inline.s446}
            />
          </Tabs>
        </Paper>

        {tabIndex === 0 && <MaterialesReportKpiGrid totals={totalsContractual} />}
        {tabIndex === 1 && <MaterialesReportKpiGrid totals={totalsOtros} />}

        {tabIndex === 2 && (
          <Grid container spacing={2} sx={styles.inline.s139}>
            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s325}>
                <CardContent sx={styles.inline.s326}>
                  <Typography variant="caption" sx={styles.inline.s328}>
                    TOTAL ACTIVOS EN OBRA
                  </Typography>
                  <Typography variant="h6" sx={styles.inline.s6}>
                    {activosObra.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s325}>
                <CardContent sx={styles.inline.s326}>
                  <Typography variant="caption" sx={styles.inline.s328}>
                    CON FICHA TÉCNICA / ADJUNTO
                  </Typography>
                  <Typography variant="h6" sx={styles.inline.s336}>
                    {activosObra.filter(a => !!a.Archivo).length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Card sx={styles.inline.s325}>
                <CardContent sx={styles.inline.s326}>
                  <Typography variant="caption" sx={styles.inline.s328}>
                    CON ESPECIFICACIONES TÉCNICAS
                  </Typography>
                  <Typography variant="h6" sx={styles.inline.s330}>
                    {activosObra.filter(a => a.Caracteristicas && Object.keys(a.Caracteristicas).length > 0).length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={
              tabIndex === 0
                ? 'Buscar por código, descripción o unidad de material contractual...'
                : tabIndex === 1
                ? 'Buscar por código, descripción o unidad de material general...'
                : 'Buscar por número de serie, modelo, serie o código de catálogo...'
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
                columns={columnsActivosObra}
                data={filteredActivos}
                renderActions={(row: Activo) => (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<BuildIcon sx={styles.inline.s375} />}
                    onClick={() => {
                      setSelectedActivo(row);
                      setMantenimientosOpen(true);
                    }}
                    sx={styles.inline.s470}
                  >
                    Mantenimientos
                  </Button>
                )}
              />
            )}
          </>
        )}

        <MantenimientosDialog
          open={mantenimientosOpen}
          onClose={() => {
            setMantenimientosOpen(false);
            setSelectedActivo(null);
          }}
          activo={selectedActivo}
        />
      </Box>
    </PermissionGuard>
  );
}
