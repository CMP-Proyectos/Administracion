'use client';

import React, { useState, useMemo } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, CardActions, Button,
  Chip, Stack
} from '@mui/material';
import BusinessIcon from '@mui/icons-material/Business';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PlaceIcon from '@mui/icons-material/Place';
import CorporateFareIcon from '@mui/icons-material/CorporateFare';
import { useRouter } from 'next/navigation';

import SearchBar from '@/components/shared/SearchBar';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';
import { useProject } from '@/context/ProjectContext';

export default function ProyectosScreen() {
  const router = useRouter();
  const { projects, selectProject } = useProject();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return projects.filter(p =>
      p.Nombre_Proyecto?.toLowerCase().includes(search.toLowerCase()) ||
      p.Codigo?.toLowerCase().includes(search.toLowerCase()) ||
      p.Ubicacion?.toLowerCase().includes(search.toLowerCase())
    );
  }, [projects, search]);

  const handleSelect = (proy: Proyecto) => {
    selectProject(proy);
    router.push(`/proyectos/${proy.ID_Proyecto}`);
  };

  return (
    <Box>

      <Box sx={styles.layout.pageHeader}>
        <Box>
          <Typography sx={styles.inline.s184}>
            2. Proyectos
          </Typography>
          <Typography sx={styles.typography.h1}>
            Proyectos
          </Typography>
          <Typography sx={styles.inline.s185}>
            Selecciona un proyecto para comenzar a trabajar en sus módulos.
          </Typography>
        </Box>
      </Box>

      <Box sx={styles.inline.s139}>
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Buscar proyecto por nombre, código o ubicación..."
        />
      </Box>

      <Grid container spacing={3}>
        {filtered.map((proy) => (
          <Grid item xs={12} sm={6} md={4} key={proy.ID_Proyecto}>
            <Card
              sx={styles.inline.s186}
            >
              <CardContent sx={styles.inline.s187}>
                <Box sx={styles.inline.s188}>
                  <Box
                    sx={styles.inline.s189}
                  >
                    <BusinessIcon />
                  </Box>
                  <Chip
                    size="small"
                    label={proy.Estado || 'En Ejecución'}
                    sx={styles.inline.s190}
                  />
                </Box>

                <Typography variant="h6" sx={styles.inline.s191}>
                  {proy.Nombre_Proyecto || `Proyecto ${proy.ID_Proyecto}`}
                </Typography>

                <Typography variant="caption" sx={styles.inline.s192}>
                  Código: {proy.Codigo || `PRY-00${proy.ID_Proyecto}`}
                </Typography>

                {(proy.Ubicacion || proy.Cliente) && (
                  <Stack spacing={1}>
                    {proy.Ubicacion && (
                      <Box sx={styles.inline.s71}>
                        <PlaceIcon sx={styles.inline.s193} />
                        <Typography variant="body2" sx={styles.inline.s194}>
                          {proy.Ubicacion}
                        </Typography>
                      </Box>
                    )}
                    {proy.Cliente && (
                      <Box sx={styles.inline.s71}>
                        <CorporateFareIcon sx={styles.inline.s193} />
                        <Typography variant="body2" sx={styles.inline.s194}>
                          {proy.Cliente}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                )}
              </CardContent>

              <CardActions sx={styles.inline.s195}>
                <Button
                  fullWidth
                  variant="contained"
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => handleSelect(proy)}
                  sx={styles.inline.s196}
                >
                  Entrar al Proyecto
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
