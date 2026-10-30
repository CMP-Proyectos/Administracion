'use client';

import React from 'react';
import { Box, Typography, Button, Paper, Chip, Stack } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth, UserPermissions } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { styles } from '@/theme/styles';

interface PermissionGuardProps {
  requiredRole: keyof UserPermissions | (keyof UserPermissions)[];
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

const ROLE_LABELS: Record<keyof UserPermissions, string> = {
  jefe_administracion: 'Jefe de Administración (Acceso Total)',
  administracion: 'Administración',
  logistica_lima: 'Logística Lima',
  logistica_provincias: 'Logística Obra'
};

export default function PermissionGuard({
  requiredRole,
  children,
  fallbackTitle,
  fallbackMessage
}: PermissionGuardProps) {
  const { user, permissions, hasRole } = useAuth();
  const router = useRouter();

  const rolesArray: (keyof UserPermissions)[] = Array.isArray(requiredRole)
    ? requiredRole
    : [requiredRole];

  const hasAccess = permissions.jefe_administracion || rolesArray.some(role => hasRole(role));

  if (hasAccess) {
    return <>{children}</>;
  }

  const roleNames = rolesArray.map(r => ROLE_LABELS[r]).join(' o ');

  return (
    <Box sx={styles.inline.s31}>
      <Paper
        elevation={0}
        sx={styles.inline.s32}
      >
        <Box
          sx={styles.inline.s33}
        >
          <LockOutlinedIcon sx={styles.inline.s34} />
        </Box>

        <Typography variant="h5" sx={styles.inline.s35}>
          {fallbackTitle || 'Acceso Restringido'}
        </Typography>

        <Typography variant="body1" sx={styles.inline.s36}>
          {fallbackMessage ||
            `Esta sección requiere permisos de ${roleNames}. Tu cuenta no tiene autorizada esta área en sus credenciales de acceso.`}
        </Typography>

        <Box sx={styles.inline.s37}>
          <Typography variant="caption" sx={styles.inline.s38}>
            USUARIO ACTUAL:
          </Typography>
          <Typography variant="body2" sx={styles.inline.s39}>
            {user?.email || 'Usuario conectado'}
          </Typography>

          <Typography variant="caption" sx={styles.inline.s38}>
            PERMISOS ASIGNADOS:
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
            <Chip
              size="small"
              label="Jefe Administración (Total)"
              color={permissions.jefe_administracion ? "success" : "default"}
              variant={permissions.jefe_administracion ? "filled" : "outlined"}
            />
            <Chip
              size="small"
              label="Administración"
              color={permissions.administracion ? "success" : "default"}
              variant={permissions.administracion ? "filled" : "outlined"}
            />
            <Chip
              size="small"
              label="Logística Lima"
              color={permissions.logistica_lima ? "success" : "default"}
              variant={permissions.logistica_lima ? "filled" : "outlined"}
            />
            <Chip
              size="small"
              label="Logística Obra"
              color={permissions.logistica_provincias ? "success" : "default"}
              variant={permissions.logistica_provincias ? "filled" : "outlined"}
            />
          </Stack>
        </Box>

        <Box sx={styles.inline.s40}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            sx={styles.components.buttonSecondary}
            onClick={() => router.push('/proyectos')}
          >
            Volver a Proyectos
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
