'use client';

import React from 'react';
import { Box, Typography, Button, Paper, Chip, Stack } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth, RoleKey } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { styles } from '@/theme/styles';

interface PermissionGuardProps {
  requiredRole: RoleKey | RoleKey[];
  projectId?: number;
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

const ROLE_LABELS: Record<RoleKey, string> = {
  administracion_general: 'Administración General (Acceso Total)',
  administracion: 'Administración',
  logistica_lima: 'Logística Lima',
  logistica_provincias: 'Logística Obra',
  administracion_requerimiento: 'Administración de Requerimiento',
  coordinador_requerimiento: 'Coordinador de Requerimiento',
  requerimientos: 'Requerimientos del Proyecto',
};

export default function PermissionGuard({
  requiredRole,
  projectId,
  children,
  fallbackTitle,
  fallbackMessage,
}: PermissionGuardProps) {
  const { user, fullName, permissions, hasRole } = useAuth();
  const router = useRouter();

  const rolesArray: RoleKey[] = Array.isArray(requiredRole)
    ? requiredRole
    : [requiredRole];

  const hasAccess =
    permissions.administracion_general ||
    rolesArray.some((role) => hasRole(role, projectId));

  if (hasAccess) {
    return <>{children}</>;
  }

  const roleNames = rolesArray.map((r) => ROLE_LABELS[r]).join(' o ');
  const hasAdminReq = permissions.administracion_requerimiento.length > 0;
  const hasCoordReq = permissions.coordinador_requerimiento.length > 0;

  return (
    <Box sx={styles.inline.s31}>
      <Paper elevation={0} sx={styles.inline.s32}>
        <Box sx={styles.inline.s33}>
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
            {fullName ? `${fullName} (${user?.email || ''})` : user?.email || 'Usuario conectado'}
          </Typography>

          <Typography variant="caption" sx={styles.inline.s38}>
            PERMISOS ASIGNADOS:
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
            <Chip
              size="small"
              label="Administración General (Total)"
              color={permissions.administracion_general ? 'success' : 'default'}
              variant={permissions.administracion_general ? 'filled' : 'outlined'}
            />
            <Chip
              size="small"
              label="Administración"
              color={permissions.administracion ? 'success' : 'default'}
              variant={permissions.administracion ? 'filled' : 'outlined'}
            />
            <Chip
              size="small"
              label="Logística Lima"
              color={permissions.logistica_lima ? 'success' : 'default'}
              variant={permissions.logistica_lima ? 'filled' : 'outlined'}
            />
            <Chip
              size="small"
              label="Logística Obra"
              color={permissions.logistica_provincias ? 'success' : 'default'}
              variant={permissions.logistica_provincias ? 'filled' : 'outlined'}
            />
            <Chip
              size="small"
              label={
                hasAdminReq
                  ? `Admin. Requerimiento (Proy: ${permissions.administracion_requerimiento.join(', ')})`
                  : 'Admin. Requerimiento'
              }
              color={hasAdminReq ? 'success' : 'default'}
              variant={hasAdminReq ? 'filled' : 'outlined'}
            />
            <Chip
              size="small"
              label={
                hasCoordReq
                  ? `Coord. Requerimiento (Proy: ${permissions.coordinador_requerimiento.join(', ')})`
                  : 'Coord. Requerimiento'
              }
              color={hasCoordReq ? 'success' : 'default'}
              variant={hasCoordReq ? 'filled' : 'outlined'}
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
