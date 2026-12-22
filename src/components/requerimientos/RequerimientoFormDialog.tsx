'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Box,
  Typography,
  IconButton,
  Divider,
  Grid,
  Paper,
  Chip,
  Alert,
  Stack,
  Autocomplete,
  FormControlLabel,
  Switch,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CloseIcon from '@mui/icons-material/Close';

import {
  CatalogosRequerimiento,
  DetalleRequerimientoInput,
  ESTADOS_REQUERIMIENTO_FORM,
  EstadoRequerimiento,
  MONEDAS_REQUERIMIENTO,
  MonedaRequerimiento,
  Requerimiento,
  RequerimientoFormInput,
} from '@/types/requerimiento';
import { Proveedor } from '@/types/proveedor';
import { getCurrencySymbol } from '@/constants/monedas';
import { styles } from '@/theme/styles';

interface ItemDraft {
  key: string;
  ID_Especialidad: number | '';
  ID_Naturaleza: number | '';
  ID_Unidad: number | '';
  ID_Proveedor: number | '';
  Descripcion: string;
  Cantidad: string;
  Precio_Unitario: string;
}

interface RequerimientoFormDialogProps {
  open: boolean;
  projectId: number;
  projectName: string;
  userId: string;
  solicitanteName: string;
  catalogos: CatalogosRequerimiento;
  proveedores: Proveedor[];
  editingRq: Requerimiento | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: RequerimientoFormInput, editingId?: number) => Promise<void>;
}

function createEmptyItem(
  defaultEspecialidad: number | '' = '',
  defaultNaturaleza: number | '' = ''
): ItemDraft {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ID_Especialidad: defaultEspecialidad,
    ID_Naturaleza: defaultNaturaleza,
    ID_Unidad: '',
    ID_Proveedor: '',
    Descripcion: '',
    Cantidad: '1',
    Precio_Unitario: '',
  };
}

export default function RequerimientoFormDialog({
  open,
  projectId,
  projectName,
  userId,
  solicitanteName,
  catalogos,
  proveedores,
  editingRq,
  saving,
  onClose,
  onSave,
}: RequerimientoFormDialogProps) {
  const [moneda, setMoneda] = useState<MonedaRequerimiento>('Soles');
  const [estadoRequerimiento, setEstadoRequerimiento] = useState<EstadoRequerimiento>('Borrador');
  const [observacion, setObservacion] = useState<string>('');
  const [items, setItems] = useState<ItemDraft[]>([createEmptyItem()]);
  const [formError, setFormError] = useState<string | null>(null);

  // Modos generales independientes para aplicar Especialidad y/o Naturaleza a todos los ítems
  const [useGlobalEspecialidad, setUseGlobalEspecialidad] = useState<boolean>(false);
  const [useGlobalNaturaleza, setUseGlobalNaturaleza] = useState<boolean>(false);
  const [globalEspecialidadId, setGlobalEspecialidadId] = useState<number | ''>('');
  const [globalNaturalezaId, setGlobalNaturalezaId] = useState<number | ''>('');

  useEffect(() => {
    if (!open) return;
    setFormError(null);

    if (editingRq) {
      setMoneda(editingRq.Moneda || 'Soles');
      setEstadoRequerimiento(
        editingRq.Estado_Requerimiento === 'Aprobado' ? 'Aprobado' : 'Borrador'
      );
      setObservacion(editingRq.Observacion || '');

      const mappedItems: ItemDraft[] =
        editingRq.Detalle_Requerimiento && editingRq.Detalle_Requerimiento.length > 0
          ? editingRq.Detalle_Requerimiento.map((det, idx) => ({
              key: `edit-${det.ID_DetalleRequerimiento || idx}`,
              ID_Especialidad: det.ID_Especialidad,
              ID_Naturaleza: det.ID_Naturaleza,
              ID_Unidad: det.ID_Unidad,
              ID_Proveedor: det.ID_Proveedor,
              Descripcion: det.Descripcion || '',
              Cantidad: String(det.Cantidad ?? ''),
              Precio_Unitario: String(det.Precio_Unitario ?? ''),
            }))
          : [createEmptyItem()];

      setItems(mappedItems);

      // Activa cada switch general de forma independiente si todos los ítems comparten ese valor
      const firstEsp = mappedItems[0]?.ID_Especialidad ?? '';
      const firstNat = mappedItems[0]?.ID_Naturaleza ?? '';
      const allSameEsp =
        mappedItems.length > 1 &&
        firstEsp !== '' &&
        mappedItems.every((it) => it.ID_Especialidad === firstEsp);
      const allSameNat =
        mappedItems.length > 1 &&
        firstNat !== '' &&
        mappedItems.every((it) => it.ID_Naturaleza === firstNat);

      setUseGlobalEspecialidad(allSameEsp);
      setUseGlobalNaturaleza(allSameNat);
      setGlobalEspecialidadId(allSameEsp ? firstEsp : '');
      setGlobalNaturalezaId(allSameNat ? firstNat : '');
    } else {
      setMoneda('Soles');
      setEstadoRequerimiento('Borrador');
      setObservacion('');
      setUseGlobalEspecialidad(false);
      setUseGlobalNaturaleza(false);
      setGlobalEspecialidadId('');
      setGlobalNaturalezaId('');
      setItems([createEmptyItem()]);
    }
  }, [open, editingRq]);

  const proveedorById = useMemo(() => {
    const map = new Map<number, Proveedor>();
    proveedores.forEach((p) => {
      if (p.ID_Proveedor !== undefined) {
        map.set(p.ID_Proveedor, p);
      }
    });
    return map;
  }, [proveedores]);

  const naturalezaById = useMemo(() => {
    const map = new Map<number, { ID_Naturaleza: number; Nombre: string }>();
    catalogos.naturalezas.forEach((n) => map.set(n.ID_Naturaleza, n));
    return map;
  }, [catalogos.naturalezas]);

  const totalGeneral = useMemo(() => {
    return items.reduce((acc, item) => {
      const qty = parseFloat(item.Cantidad) || 0;
      const unitPrice = parseFloat(item.Precio_Unitario) || 0;
      return acc + qty * unitPrice;
    }, 0);
  }, [items]);

  const currencySymbol = getCurrencySymbol(moneda);

  const handleToggleGlobalEspecialidad = (checked: boolean) => {
    setUseGlobalEspecialidad(checked);
    if (checked) {
      const nextEsp = globalEspecialidadId || items[0]?.ID_Especialidad || '';
      setGlobalEspecialidadId(nextEsp);
      setItems((prev) => prev.map((it) => ({ ...it, ID_Especialidad: nextEsp })));
    }
  };

  const handleToggleGlobalNaturaleza = (checked: boolean) => {
    setUseGlobalNaturaleza(checked);
    if (checked) {
      const nextNat = globalNaturalezaId || items[0]?.ID_Naturaleza || '';
      setGlobalNaturalezaId(nextNat);
      setItems((prev) => prev.map((it) => ({ ...it, ID_Naturaleza: nextNat })));
    }
  };

  const handleGlobalEspecialidadChange = (espId: number | '') => {
    setGlobalEspecialidadId(espId);
    setItems((prev) => prev.map((it) => ({ ...it, ID_Especialidad: espId })));
  };

  const handleGlobalNaturalezaChange = (natId: number | '') => {
    setGlobalNaturalezaId(natId);
    setItems((prev) => prev.map((it) => ({ ...it, ID_Naturaleza: natId })));
  };

  const handleItemChange = (index: number, patch: Partial<ItemDraft>) => {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      createEmptyItem(
        useGlobalEspecialidad ? globalEspecialidadId : '',
        useGlobalNaturaleza ? globalNaturalezaId : ''
      ),
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!userId) {
      setFormError('No se pudo identificar la cuenta del solicitante.');
      return;
    }

    if (items.length === 0) {
      setFormError('Debes agregar al menos un ítem al requerimiento.');
      return;
    }

    if (useGlobalEspecialidad && !globalEspecialidadId) {
      setFormError('Selecciona la Especialidad general para el requerimiento.');
      return;
    }
    if (useGlobalNaturaleza && !globalNaturalezaId) {
      setFormError('Selecciona la Naturaleza general para el requerimiento.');
      return;
    }

    const parsedItems: DetalleRequerimientoInput[] = [];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const itemNum = i + 1;
      const effectiveEsp = useGlobalEspecialidad ? globalEspecialidadId : it.ID_Especialidad;
      const effectiveNat = useGlobalNaturaleza ? globalNaturalezaId : it.ID_Naturaleza;

      if (!effectiveEsp) {
        setFormError(`Ítem #${itemNum}: selecciona una Especialidad.`);
        return;
      }
      if (!effectiveNat) {
        setFormError(`Ítem #${itemNum}: selecciona una Naturaleza.`);
        return;
      }
      if (!it.ID_Unidad) {
        setFormError(`Ítem #${itemNum}: selecciona una Unidad.`);
        return;
      }
      if (!it.ID_Proveedor) {
        setFormError(`Ítem #${itemNum}: selecciona un Proveedor.`);
        return;
      }
      if (!it.Descripcion.trim()) {
        setFormError(`Ítem #${itemNum}: ingresa una Descripción.`);
        return;
      }

      const cantidad = parseFloat(it.Cantidad);
      const precioUnitario = parseFloat(it.Precio_Unitario);

      if (Number.isNaN(cantidad) || cantidad <= 0) {
        setFormError(`Ítem #${itemNum}: la Cantidad debe ser mayor a 0.`);
        return;
      }
      if (Number.isNaN(precioUnitario) || precioUnitario < 0) {
        setFormError(`Ítem #${itemNum}: el Precio Unitario debe ser 0 o mayor.`);
        return;
      }

      parsedItems.push({
        ID_Especialidad: Number(effectiveEsp),
        ID_Naturaleza: Number(effectiveNat),
        ID_Unidad: Number(it.ID_Unidad),
        ID_Proveedor: Number(it.ID_Proveedor),
        Descripcion: it.Descripcion.trim(),
        Cantidad: cantidad,
        Precio_Unitario: precioUnitario,
      });
    }

    const payload: RequerimientoFormInput = {
      ID_Proyecto: projectId,
      ID_Usuario: userId,
      Moneda: moneda,
      Estado_Requerimiento: estadoRequerimiento,
      Observacion: observacion.trim() || null,
      items: parsedItems,
    };

    try {
      await onSave(payload, editingRq?.ID_Requerimiento);
    } catch (err: any) {
      setFormError(err?.message || 'Error al guardar el requerimiento.');
    }
  };

  const selectedGlobalNaturaleza =
    globalNaturalezaId !== '' ? naturalezaById.get(Number(globalNaturalezaId)) || null : null;

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #E2E8F0',
          pb: 1.5,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: styles.palette.navy }}>
            {editingRq
              ? `Editar Requerimiento RQ-${editingRq.Numero_Requerimiento}`
              : 'Nuevo Requerimiento'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Proyecto: <b>{projectName}</b> · Solicitante: <b>{solicitanteName}</b>
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={saving} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 2.5 }}>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}

          {/* Cabecera del requerimiento */}
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Solicitante"
                value={solicitanteName}
                InputProps={{ readOnly: true }}
                size="small"
                sx={styles.components.input}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                select
                fullWidth
                label="Moneda"
                value={moneda}
                onChange={(e) => setMoneda(e.target.value as MonedaRequerimiento)}
                size="small"
                required
                sx={styles.components.input}
              >
                {MONEDAS_REQUERIMIENTO.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                select
                fullWidth
                label="Estado del Requerimiento"
                value={estadoRequerimiento}
                onChange={(e) => setEstadoRequerimiento(e.target.value as EstadoRequerimiento)}
                size="small"
                required
                sx={styles.components.input}
              >
                {ESTADOS_REQUERIMIENTO_FORM.map((st) => (
                  <MenuItem key={st} value={st}>
                    {st}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {estadoRequerimiento === 'Aprobado' && (
              <Grid item xs={12}>
                <Alert severity="warning">
                  Al guardar como <b>Aprobado</b>, el requerimiento quedará bloqueado para edición y disponible para que el Coordinador gestione sus ítems.
                </Alert>
              </Grid>
            )}

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                minRows={2}
                label="Observación (única del requerimiento)"
                placeholder="Detalle u observación general del requerimiento (opcional)..."
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                size="small"
                sx={styles.components.input}
              />
            </Grid>

            {/* Controles independientes para aplicar Especialidad y/o Naturaleza a todo el requerimiento */}
            <Grid item xs={12}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: '12px',
                  backgroundColor:
                    useGlobalEspecialidad || useGlobalNaturaleza ? '#EFF6FF' : '#F8FAFC',
                  borderColor:
                    useGlobalEspecialidad || useGlobalNaturaleza ? '#93C5FD' : '#E2E8F0',
                }}
              >
                <Grid container spacing={2}>
                  <Grid item xs={12} md={5}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={useGlobalEspecialidad}
                          onChange={(e) => handleToggleGlobalEspecialidad(e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 700, color: styles.palette.navy }}
                        >
                          Aplicar Especialidad general para todo el requerimiento
                        </Typography>
                      }
                    />
                    {useGlobalEspecialidad && (
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Especialidad General"
                        value={globalEspecialidadId}
                        onChange={(e) =>
                          handleGlobalEspecialidadChange(
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        required
                        sx={{ mt: 1, backgroundColor: '#FFFFFF' }}
                      >
                        {catalogos.especialidades.map((esp) => (
                          <MenuItem key={esp.ID_Especialidad} value={esp.ID_Especialidad}>
                            {esp.Nombre}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  </Grid>

                  <Grid item xs={12} md={7}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={useGlobalNaturaleza}
                          onChange={(e) => handleToggleGlobalNaturaleza(e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 700, color: styles.palette.navy }}
                        >
                          Aplicar Naturaleza general para todo el requerimiento
                        </Typography>
                      }
                    />
                    {useGlobalNaturaleza && (
                      <Autocomplete
                        size="small"
                        options={catalogos.naturalezas}
                        value={selectedGlobalNaturaleza}
                        onChange={(_e, newVal) =>
                          handleGlobalNaturalezaChange(newVal ? newVal.ID_Naturaleza : '')
                        }
                        getOptionLabel={(opt) => opt.Nombre}
                        isOptionEqualToValue={(opt, val) =>
                          opt.ID_Naturaleza === val.ID_Naturaleza
                        }
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Naturaleza General"
                            required
                            sx={{ mt: 1, backgroundColor: '#FFFFFF' }}
                          />
                        )}
                      />
                    )}
                  </Grid>
                </Grid>
              </Paper>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          {/* Sección de ítems */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 2,
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: styles.palette.navy }}>
              Ítems del Requerimiento ({items.length})
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={handleAddItem}
              disabled={saving}
            >
              Agregar Ítem
            </Button>
          </Box>

          <Stack spacing={2}>
            {items.map((item, idx) => {
              const subtotal =
                (parseFloat(item.Cantidad) || 0) * (parseFloat(item.Precio_Unitario) || 0);
              const selectedProveedor =
                item.ID_Proveedor !== '' ? proveedorById.get(Number(item.ID_Proveedor)) || null : null;
              const selectedNaturaleza =
                item.ID_Naturaleza !== '' ? naturalezaById.get(Number(item.ID_Naturaleza)) || null : null;

              return (
                <Paper
                  key={item.key}
                  variant="outlined"
                  sx={{ p: 2, borderRadius: '14px', backgroundColor: '#F8FAFC' }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      mb: 1.5,
                    }}
                  >
                    <Chip
                      size="small"
                      label={`Ítem #${idx + 1}`}
                      color="primary"
                      variant="outlined"
                    />
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Typography variant="body2" sx={{ fontWeight: 700, color: styles.palette.navy }}>
                        Subtotal: {currencySymbol}{' '}
                        {subtotal.toLocaleString('es-PE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </Typography>
                      {items.length > 1 && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={saving}
                          title="Eliminar ítem"
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>
                  </Box>

                  <Grid container spacing={1.5}>
                    {!useGlobalEspecialidad && (
                      <Grid
                        item
                        xs={12}
                        sm={useGlobalNaturaleza ? 5 : 4}
                        md={useGlobalNaturaleza ? 5 : 3}
                      >
                        <TextField
                          select
                          fullWidth
                          size="small"
                          label="Especialidad"
                          value={item.ID_Especialidad}
                          onChange={(e) =>
                            handleItemChange(idx, { ID_Especialidad: Number(e.target.value) })
                          }
                          required
                          sx={{ backgroundColor: '#FFFFFF' }}
                        >
                          {catalogos.especialidades.map((esp) => (
                            <MenuItem key={esp.ID_Especialidad} value={esp.ID_Especialidad}>
                              {esp.Nombre}
                            </MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    )}

                    {!useGlobalNaturaleza && (
                      <Grid
                        item
                        xs={12}
                        sm={useGlobalEspecialidad ? 6 : 8}
                        md={useGlobalEspecialidad ? 6 : 5}
                      >
                        <Autocomplete
                          size="small"
                          options={catalogos.naturalezas}
                          value={selectedNaturaleza}
                          onChange={(_e, newVal) =>
                            handleItemChange(idx, {
                              ID_Naturaleza: newVal ? newVal.ID_Naturaleza : '',
                            })
                          }
                          getOptionLabel={(opt) => opt.Nombre}
                          isOptionEqualToValue={(opt, val) =>
                            opt.ID_Naturaleza === val.ID_Naturaleza
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              label="Naturaleza"
                              required
                              sx={{ backgroundColor: '#FFFFFF' }}
                            />
                          )}
                        />
                      </Grid>
                    )}

                    <Grid
                      item
                      xs={12}
                      sm={
                        useGlobalEspecialidad && useGlobalNaturaleza
                          ? 12
                          : useGlobalEspecialidad
                          ? 6
                          : useGlobalNaturaleza
                          ? 7
                          : 4
                      }
                      md={
                        useGlobalEspecialidad && useGlobalNaturaleza
                          ? 5
                          : useGlobalEspecialidad
                          ? 6
                          : useGlobalNaturaleza
                          ? 7
                          : 4
                      }
                    >
                      <Autocomplete
                        size="small"
                        options={proveedores}
                        value={selectedProveedor}
                        onChange={(_e, newVal) =>
                          handleItemChange(idx, {
                            ID_Proveedor: newVal?.ID_Proveedor ?? '',
                          })
                        }
                        getOptionLabel={(opt) =>
                          `${opt.Nombre_Proveedor}${opt.RUC ? ` (${opt.RUC})` : ''}`
                        }
                        isOptionEqualToValue={(opt, val) => opt.ID_Proveedor === val.ID_Proveedor}
                        filterOptions={(options, state) => {
                          const q = state.inputValue.trim().toLowerCase();
                          if (!q) return options;
                          return options.filter(
                            (opt) =>
                              (opt.Nombre_Proveedor || '').toLowerCase().includes(q) ||
                              (opt.RUC || '').toLowerCase().includes(q)
                          );
                        }}
                        renderOption={(props, option) => (
                          <li {...props} key={option.ID_Proveedor}>
                            <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {option.Nombre_Proveedor}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {option.Tipo === false ? 'Persona Natural' : 'Empresa'} · DNI/RUC:{' '}
                                {option.RUC || 'Sin documento'}
                                {option.Banco ? ` · ${option.Banco}` : ''}
                              </Typography>
                            </Box>
                          </li>
                        )}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Proveedor (DNI/RUC o Nombre)"
                            required
                            sx={{ backgroundColor: '#FFFFFF' }}
                          />
                        )}
                      />
                    </Grid>

                    <Grid
                      item
                      xs={12}
                      md={useGlobalEspecialidad && useGlobalNaturaleza ? 7 : 6}
                    >
                      <TextField
                        fullWidth
                        size="small"
                        label="Descripción"
                        placeholder="Ej. Hospedaje en obra del 01 al 15 de agosto..."
                        value={item.Descripcion}
                        onChange={(e) => handleItemChange(idx, { Descripcion: e.target.value })}
                        required
                        sx={{ backgroundColor: '#FFFFFF' }}
                      />
                    </Grid>

                    <Grid
                      item
                      xs={4}
                      md={useGlobalEspecialidad && useGlobalNaturaleza ? 4 : 2}
                    >
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Unidad"
                        value={item.ID_Unidad}
                        onChange={(e) =>
                          handleItemChange(idx, { ID_Unidad: Number(e.target.value) })
                        }
                        required
                        sx={{ backgroundColor: '#FFFFFF' }}
                      >
                        {catalogos.unidades.map((u) => (
                          <MenuItem key={u.ID_Unidad} value={u.ID_Unidad}>
                            {u.Nombre}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>

                    <Grid
                      item
                      xs={4}
                      md={useGlobalEspecialidad && useGlobalNaturaleza ? 4 : 2}
                    >
                      <TextField
                        fullWidth
                        size="small"
                        label="Cantidad"
                        type="number"
                        inputProps={{ min: 0.01, step: 'any' }}
                        value={item.Cantidad}
                        onChange={(e) => handleItemChange(idx, { Cantidad: e.target.value })}
                        required
                        sx={{ backgroundColor: '#FFFFFF' }}
                      />
                    </Grid>

                    <Grid
                      item
                      xs={4}
                      md={useGlobalEspecialidad && useGlobalNaturaleza ? 4 : 2}
                    >
                      <TextField
                        fullWidth
                        size="small"
                        label={`P. Unit. (${currencySymbol})`}
                        type="number"
                        inputProps={{ min: 0, step: 'any' }}
                        value={item.Precio_Unitario}
                        onChange={(e) => handleItemChange(idx, { Precio_Unitario: e.target.value })}
                        required
                        sx={{ backgroundColor: '#FFFFFF' }}
                      />
                    </Grid>
                  </Grid>
                </Paper>
              );
            })}
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid #E2E8F0',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: styles.palette.navy }}>
            Total del Requerimiento: {currencySymbol}{' '}
            {totalGeneral.toLocaleString('es-PE', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Typography>

          <Stack direction="row" spacing={1.5}>
            <Button onClick={onClose} disabled={saving} sx={styles.components.buttonSecondary}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} sx={styles.components.buttonPrimary}>
              {saving
                ? 'Guardando...'
                : editingRq
                ? 'Guardar Cambios'
                : 'Crear Requerimiento'}
            </Button>
          </Stack>
        </DialogActions>
      </form>
    </Dialog>
  );
}
