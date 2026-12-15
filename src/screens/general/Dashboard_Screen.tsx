'use client';

import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Paper, Button, Stack } from '@mui/material';
import StatsCard from '@/components/shared/StatsCard';
import InventoryIcon from '@mui/icons-material/Inventory';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptIcon from '@mui/icons-material/Receipt';
import BusinessIcon from '@mui/icons-material/Business';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useRouter } from 'next/navigation';

import { materialService } from '@/services/materialService';
import { proveedorService } from '@/services/proveedorService';
import { ordenCompraService } from '@/services/ordenCompraService';
import { proyectoService } from '@/services/proyectoService';
import { styles } from '@/theme/styles';
import { useAuth } from '@/context/AuthContext';

export default function DashboardScreen() {
  const router = useRouter();
  const { user, fullName } = useAuth();
  const [stats, setStats] = useState({ proyectos: 0, materiales: 0, proveedores: 0, ordenes: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [proyectos, materiales, proveedores, ordenes] = await Promise.all([
          proyectoService.getCount().catch(() => 0),
          materialService.getCount().catch(() => 0),
          proveedorService.getCount().catch(() => 0),
          ordenCompraService.getCount().catch(() => 0)
        ]);
        setStats({ proyectos, materiales, proveedores, ordenes });
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
    };
    fetchStats();
  }, []);

  return (
    <Box>
      <Box sx={styles.layout.pageHeader}>
        <Box>
          <Typography variant="overline" sx={styles.inline.s159}>
            PANEL PRINCIPAL
          </Typography>
          <Typography sx={styles.typography.h1}>
            Sistema de Gestión de Materiales Contractuales
          </Typography>
          <Typography variant="body2" sx={styles.inline.s135}>
            Bienvenido, <b>{fullName || user?.email || 'Usuario'}</b>. Selecciona una sección para comenzar.
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3} sx={styles.inline.s160}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard title="Total Proyectos" value={stats.proyectos} icon={<BusinessIcon sx={styles.inline.s116} />} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard title="Materiales Generales" value={stats.materiales} icon={<InventoryIcon sx={styles.inline.s161} />} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard title="Proveedores Registrados" value={stats.proveedores} icon={<LocalShippingIcon sx={styles.inline.s162} />} />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard title="Total Órdenes de Compra" value={stats.ordenes} icon={<ReceiptIcon sx={styles.inline.s163} />} />
        </Grid>
      </Grid>

      <Grid container spacing={3}>

        <Grid item xs={12} md={6}>
          <Paper
            elevation={0}
            sx={styles.inline.s164}
          >
            <Box>
              <Box sx={styles.inline.s165}>
                <Box
                  sx={styles.inline.s166}
                >
                  <BusinessIcon />
                </Box>
                <Box>
                  <Typography variant="h6" sx={styles.inline.s167}>
                    1. General
                  </Typography>
                  <Typography variant="caption" sx={styles.inline.s7}>
                    Directorio maestro común
                  </Typography>
                </Box>
              </Box>

              <Typography variant="body2" sx={styles.inline.s36}>
                Consulta y gestiona el directorio oficial de proveedores y el catálogo general de materiales.
              </Typography>

              <Stack spacing={1.5} sx={styles.inline.s139}>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => router.push('/proveedores')}
                  sx={styles.inline.s168}
                >
                  Proveedores
                  <ArrowForwardIcon sx={styles.inline.s169} />
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => router.push('/materiales')}
                  sx={styles.inline.s168}
                >
                  Materiales
                  <ArrowForwardIcon sx={styles.inline.s169} />
                </Button>
              </Stack>
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper
            elevation={0}
            sx={styles.inline.s170}
          >
            <Box>
              <Box sx={styles.inline.s171}>
                <Box sx={styles.inline.s4}>
                  <Box
                    sx={styles.inline.s172}
                  >
                    <BusinessIcon />
                  </Box>
                  <Box>
                    <Typography variant="h6" sx={styles.inline.s167}>
                      2. Proyectos
                    </Typography>
                    <Typography variant="caption" sx={styles.inline.s7}>
                      Gestión operativa por obra
                    </Typography>
                  </Box>
                </Box>
              </Box>

              <Typography variant="body2" sx={styles.inline.s36}>
                Selecciona un proyecto para gestionar sus materiales contractuales, cotizaciones, órdenes de compra, pagos y logística.
              </Typography>
            </Box>

            <Button
              variant="contained"
              fullWidth
              endIcon={<ArrowForwardIcon />}
              onClick={() => router.push('/proyectos')}
              sx={styles.inline.s173}
            >
              Ir a Proyectos
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
