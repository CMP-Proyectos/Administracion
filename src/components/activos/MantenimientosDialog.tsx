'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Typography, Box, TextField, MenuItem, Stack, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, CircularProgress, Alert, Divider
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import BuildIcon from '@mui/icons-material/Build';
import AddIcon from '@mui/icons-material/Add';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import { Activo } from '@/types/activo';
import { mantenimientoService, Mantenimiento, TipoMantenimiento } from '@/services/mantenimientoService';
import { styles } from '@/theme/styles';

interface MantenimientosDialogProps {
  open: boolean;
  onClose: () => void;
  activo: Activo | null;
}

const TIPO_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  Preventivo: { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' },
  Reactivo: { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' },
  'Calibración': { bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0' }
};

export default function MantenimientosDialog({ open, onClose, activo }: MantenimientosDialogProps) {
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [mantenimientos, setMantenimientos] = useState<Mantenimiento[]>([]);
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error'; message: string } | null>(null);

  const [fecha, setFecha] = useState<string>(new Date().toISOString().split('T')[0]);
  const [tipo, setTipo] = useState<TipoMantenimiento>('Preventivo');
  const [descripcion, setDescripcion] = useState<string>('');

  const loadMantenimientos = async () => {
    if (!activo?.ID_Activos) return;
    setLoading(true);
    try {
      const data = await mantenimientoService.getByActivo(activo.ID_Activos);
      setMantenimientos(data);
    } catch (err: any) {
      console.error('Error loading mantenimientos:', err);
      setAlertInfo({ severity: 'error', message: 'Error al cargar historial de mantenimientos.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && activo?.ID_Activos) {
      loadMantenimientos();
      setFecha(new Date().toISOString().split('T')[0]);
      setTipo('Preventivo');
      setDescripcion('');
      setAlertInfo(null);
    }
  }, [open, activo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activo?.ID_Activos) return;

    setSubmitting(true);
    setAlertInfo(null);
    try {
      await mantenimientoService.create({
        ID_Activo: activo.ID_Activos,
        Fecha_Mantenimiento: fecha,
        Tipo_Mantenimiento: tipo,
        Descripción_Mantenimiento: descripcion
      });

      setAlertInfo({ severity: 'success', message: 'Mantenimiento registrado con éxito.' });
      setDescripcion('');
      await loadMantenimientos();
    } catch (err: any) {
      console.error('Error saving mantenimiento:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al guardar mantenimiento.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (idMantenimiento: number) => {
    if (!confirm('¿Deseas eliminar este registro de mantenimiento?')) return;
    try {
      await mantenimientoService.delete(idMantenimiento);
      setAlertInfo({ severity: 'success', message: 'Registro de mantenimiento eliminado.' });
      await loadMantenimientos();
    } catch (err: any) {
      console.error('Error deleting mantenimiento:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al eliminar mantenimiento.' });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: styles.inline.s2 }}
    >
      <DialogTitle
        sx={styles.inline.s3}
      >
        <Box sx={styles.inline.s4}>
          <BuildIcon sx={styles.inline.s5} />
          <Box>
            <Typography variant="subtitle1" sx={styles.inline.s6}>
              Historial de Mantenimientos
            </Typography>
            <Typography variant="caption" sx={styles.inline.s7}>
              Activo: {activo?.Numero_Serie || 'S/N'} {activo?.Modelo ? `| Modelo: ${activo.Modelo}` : ''} {activo?.Serie ? `| Serie: ${activo.Serie}` : ''}
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={styles.inline.s8}>
        {alertInfo && (
          <Alert
            severity={alertInfo.severity}
            onClose={() => setAlertInfo(null)}
            sx={styles.inline.s9}
          >
            {alertInfo.message}
          </Alert>
        )}

        <Paper
          elevation={0}
          component="form"
          onSubmit={handleSubmit}
          sx={styles.inline.s10}
        >
          <Typography variant="subtitle2" sx={styles.inline.s11}>
            Registrar Nuevo Mantenimiento
          </Typography>

          <Stack spacing={2}>
            <Box sx={styles.inline.s12}>
              <TextField
                type="date"
                label="Fecha de Mantenimiento *"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
                InputLabelProps={{ shrink: true }}
                size="small"
                sx={styles.components.input}
              />

              <TextField
                select
                label="Tipo de Mantenimiento *"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as TipoMantenimiento)}
                required
                size="small"
                sx={styles.components.input}
              >
                <MenuItem value="Preventivo">Preventivo</MenuItem>
                <MenuItem value="Reactivo">Reactivo</MenuItem>
                <MenuItem value="Calibración">Calibración</MenuItem>
              </TextField>
            </Box>

            <TextField
              multiline
              rows={2}
              label="Descripción del Trabajo Realizado"
              placeholder="Ej. Cambio de filtros, revisión de aceite, ajuste de calibración..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              size="small"
              sx={styles.components.input}
            />

            <Box sx={styles.inline.s13}>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting}
                startIcon={<AddIcon />}
                sx={styles.inline.s14}
              >
                {submitting ? 'Guardando...' : 'Registrar Mantenimiento'}
              </Button>
            </Box>
          </Stack>
        </Paper>

        <Divider sx={styles.inline.s15} />

        <Box sx={styles.inline.s16}>
          <Typography variant="subtitle2" sx={styles.inline.s17}>
            Historial Registrado ({mantenimientos.length})
          </Typography>
        </Box>

        {loading ? (
          <Box sx={styles.inline.s18}>
            <CircularProgress size={32} sx={styles.inline.s5} />
          </Box>
        ) : mantenimientos.length === 0 ? (
          <Box sx={styles.inline.s19}>
            <Typography variant="body2" sx={styles.inline.s7}>
              No se han registrado mantenimientos para este activo todavía.
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper} sx={styles.inline.s20}>
            <Table size="small">
              <TableHead sx={styles.inline.s21}>
                <TableRow>
                  <TableCell sx={styles.inline.s22}>Fecha</TableCell>
                  <TableCell sx={styles.inline.s23}>Tipo</TableCell>
                  <TableCell sx={styles.inline.s24}>Descripción</TableCell>
                  <TableCell sx={styles.inline.s25} align="center">Acción</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mantenimientos.map((m) => {
                  const styleChip = TIPO_COLORS[m.Tipo_Mantenimiento] || { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
                  return (
                    <TableRow key={m.ID_Mantenimiento} hover>
                      <TableCell sx={styles.inline.s26}>
                        {m.Fecha_Mantenimiento}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={m.Tipo_Mantenimiento}
                          sx={styles.inline.fn27(styleChip)}
                        />
                      </TableCell>
                      <TableCell sx={styles.inline.s28}>
                        {m.Descripción_Mantenimiento || '—'}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => m.ID_Mantenimiento && handleDelete(m.ID_Mantenimiento)}
                          sx={styles.inline.s29}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>

      <DialogActions sx={styles.inline.s30}>
        <Button onClick={onClose} variant="contained" sx={styles.components.buttonPrimary}>
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
