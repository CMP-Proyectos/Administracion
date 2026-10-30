import { styles } from '@/theme/styles';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  Grid, MenuItem, Typography, Box, Divider, InputAdornment, IconButton, Chip
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import { Proveedor } from '../../types/proveedor';
import { Material } from '../../types/material';
import { OrdenCompra, DetalleOrdenCompra } from '../../types/orden_compra';
import { Proyecto } from '../../types/proyecto';
import { Activo } from '../../types/activo';

import { proveedorService } from '../../services/proveedorService';
import { materialService } from '../../services/materialService';
import { proyectoService } from '../../services/proyectoService';
import { activoService } from '../../services/activoService';
import { getUnidadesOptions, normalizeUnidad } from '@/constants/unidades';

interface RegistroOrdenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (orden: Partial<OrdenCompra>) => void;
  initialData?: Partial<OrdenCompra>;
  userId: string;
}

export default function RegistroOrdenDialog({ open, onClose, onSubmit, initialData, userId }: RegistroOrdenDialogProps) {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [materiales, setMateriales] = useState<Material[]>([]);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [activos, setActivos] = useState<Activo[]>([]);

  const activoMaterialIds = useMemo(() => {
    return new Set(activos.filter(a => a.ID_Material).map(a => a.ID_Material!));
  }, [activos]);

  const [formData, setFormData] = useState<Partial<OrdenCompra>>({});
  const [items, setItems] = useState<DetalleOrdenCompra[]>([
    { ID_Material: 0, Cantidad: 1, Unidad: '', Costo_Unitario: 0, Costo_Parcial: 0 }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [provData, matData, proyData, activosData] = await Promise.all([
          proveedorService.getAll(),
          materialService.getAll(),
          proyectoService.getAll(),
          activoService.getAll()
        ]);
        setProveedores(provData);
        setMateriales(matData);
        setProyectos(proyData);
        setActivos(activosData || []);
      } catch (error) {
        console.error('Error fetching data for form', error);
      }
    };
    if (open) fetchData();
  }, [open]);

  useEffect(() => {
    if (open) {
      if (initialData && initialData.ID_OrdenCompra) {

        setFormData({
          ...initialData,
          ID_Usuario: initialData.ID_Usuario || userId
        });
        if (Array.isArray(initialData.Detalle_OrdenCompra) && initialData.Detalle_OrdenCompra.length > 0) {
          setItems(initialData.Detalle_OrdenCompra.map(it => {
            const cant = Number(it.Cantidad) || 1;
            const pu = Number(it.Costo_Unitario) || 0;
            return {
              ...it,
              Cantidad: cant,
              Costo_Unitario: pu,
              Unidad: normalizeUnidad(it.Unidad),
              Costo_Parcial: it.Costo_Parcial ?? Math.round(cant * pu * 100) / 100
            };
          }));
        } else {
          setItems([
            { ID_Material: 0, Cantidad: 1, Unidad: '', Costo_Unitario: 0, Costo_Parcial: 0 }
          ]);
        }
      } else {

        setFormData({
          FechaEmision: new Date().toISOString().split('T')[0],
          Estado: 'Por Aprobar',
          Moneda: 'Soles',
          Forma_Pago: '',
          ID_Usuario: userId,
          ...(initialData || {})
        });
        setItems([
          { ID_Material: 0, Cantidad: 1, Unidad: '', Costo_Unitario: 0, Costo_Parcial: 0 }
        ]);
      }
    }
  }, [open, initialData, userId]);

  const handleChange = (field: keyof OrdenCompra, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleProveedorChange = (id: number) => {
    handleChange('ID_Proveedor', id);
  };

  const handleAddItem = () => {
    setItems(prev => [
      ...prev,
      { ID_Material: 0, Cantidad: 1, Unidad: '', Costo_Unitario: 0, Costo_Parcial: 0 }
    ]);
  };

  const handleRemoveItem = (indexToRemove: number) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleItemMaterialChange = (index: number, materialId: number) => {
    const mat = materiales.find(m => m.ID_Material === materialId);
    setItems(prev => prev.map((item, idx) => {
      if (idx !== index) return item;
      const cant = Number(item.Cantidad) || 1;
      const pu = Number(item.Costo_Unitario) || 0;
      return {
        ...item,
        ID_Material: materialId,
        Unidad: normalizeUnidad(mat?.Unidad) || '',
        Costo_Parcial: Math.round(cant * pu * 100) / 100
      };
    }));
  };

  const handleItemFieldChange = (index: number, field: keyof DetalleOrdenCompra, value: any) => {
    setItems(prev => prev.map((item, idx) => {
      if (idx !== index) return item;
      const updated = { ...item, [field]: value };
      const cant = Number(updated.Cantidad) || 0;
      const pu = Number(updated.Costo_Unitario) || 0;
      updated.Costo_Parcial = Math.round(cant * pu * 100) / 100;
      return updated;
    }));
  };

  const getAvailableMateriales = (currentIndex: number) => {
    const selectedOtherIds = new Set(
      items
        .map((it, idx) => (idx !== currentIndex ? it.ID_Material : null))
        .filter((id): id is number => typeof id === 'number' && id > 0)
    );
    return materiales.filter(m => typeof m.ID_Material === 'number' && !selectedOtherIds.has(m.ID_Material));
  };

  const allSelectedIds = useMemo(() => {
    return new Set(
      items
        .map(i => i.ID_Material)
        .filter((id): id is number => typeof id === 'number' && id > 0)
    );
  }, [items]);

  const canAddMoreMaterials = useMemo(() => {
    return materiales.some(m => typeof m.ID_Material === 'number' && !allSelectedIds.has(m.ID_Material));
  }, [materiales, allSelectedIds]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.ID_Material || it.ID_Material <= 0) {
        alert(`Por favor seleccione un material en el Material ${i + 1}.`);
        return;
      }
      if (!it.Cantidad || it.Cantidad <= 0) {
        alert(`Por favor ingrese una cantidad válida en el Material ${i + 1}.`);
        return;
      }
      if (it.Costo_Unitario === undefined || it.Costo_Unitario === null || it.Costo_Unitario < 0) {
        alert(`Por favor ingrese un precio unitario válido en el Material ${i + 1}.`);
        return;
      }
    }

    const subtotalCalc = items.reduce((acc, it) => acc + (Number(it.Costo_Parcial) || 0), 0);
    const igvCalc = Math.round(subtotalCalc * 0.18 * 100) / 100;
    const totalCalc = Math.round((subtotalCalc + igvCalc) * 100) / 100;

    onSubmit({
      ...formData,
      ID_Usuario: formData.ID_Usuario || userId,
      Costo_Total: totalCalc,
      Detalle_OrdenCompra: items
    });
  };

  const selectedProveedor = proveedores.find(p => p.ID_Proveedor === formData.ID_Proveedor);

  const subtotal = items.reduce((acc, it) => acc + (Number(it.Costo_Parcial) || 0), 0);
  const igv = Math.round(subtotal * 0.18 * 100) / 100;
  const total = Math.round((subtotal + igv) * 100) / 100;
  const currencySymbol = (formData.Moneda === 'Dolares' || formData.Moneda === 'Dólares') ? '$' : (formData.Moneda === 'Euros' ? '€' : 'S/.');

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{formData.ID_OrdenCompra ? 'Editar Orden de Compra' : 'Generar Orden de Compra'}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={3}>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Fecha de Emisión"
                type="date"
                value={formData.FechaEmision || ''}
                onChange={(e) => handleChange('FechaEmision', e.target.value)}
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                label="Estado"
                value={formData.Estado || 'Por Aprobar'}
                onChange={(e) => handleChange('Estado', e.target.value)}
                required
              >
                <MenuItem value="Por Aprobar">Por Aprobar</MenuItem>
                <MenuItem value="Aprobado">Aprobado</MenuItem>
                <MenuItem value="Cancelado">Cancelado</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                label="Proyecto"
                value={formData.ID_Proyecto || ''}
                onChange={(e) => handleChange('ID_Proyecto', Number(e.target.value))}
                required
              >
                {proyectos.map((p) => (
                  <MenuItem key={p.ID_Proyecto} value={p.ID_Proyecto}>
                    {p.Nombre_Proyecto || `Proyecto ${p.ID_Proyecto}`}
                  </MenuItem>
                ))}
                {Boolean(formData.ID_Proyecto && !proyectos.some(p => p.ID_Proyecto === formData.ID_Proyecto)) && (
                  <MenuItem value={formData.ID_Proyecto} sx={styles.inline.s99}>
                    {`Proyecto ${formData.ID_Proyecto}`}
                  </MenuItem>
                )}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Moneda"
                value={formData.Moneda || 'Soles'}
                onChange={(e) => handleChange('Moneda', e.target.value)}
                required
              >
                <MenuItem value="Soles">Soles (S/.)</MenuItem>
                <MenuItem value="Dolares">Dólares ($)</MenuItem>
                <MenuItem value="Euros">Euros (€)</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Forma de Pago"
                placeholder="Ej. Contado, Crédito a 30 días, etc."
                value={formData.Forma_Pago || ''}
                onChange={(e) => handleChange('Forma_Pago', e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <Divider sx={styles.inline.s100} />
              <Typography variant="h6" color="primary" gutterBottom>Datos del Proveedor</Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Seleccionar Proveedor"
                value={formData.ID_Proveedor || ''}
                onChange={(e) => handleProveedorChange(Number(e.target.value))}
                required
              >
                {proveedores.map((p) => (
                  <MenuItem key={p.ID_Proveedor} value={p.ID_Proveedor}>
                    {p.Nombre_Proveedor} ({p.RUC || 'Sin RUC'})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {selectedProveedor && (
              <Grid item xs={12} sm={6}>
                <Box p={2} bgcolor="#f8fafc" border="1px solid #e2e8f0" borderRadius={1}>
                  <Grid container spacing={1}>
                    <Grid item xs={12} sm={6}><Typography variant="body2"><strong>RUC:</strong> {selectedProveedor.RUC || 'N/A'}</Typography></Grid>
                    <Grid item xs={12} sm={6}><Typography variant="body2"><strong>Atención:</strong> {selectedProveedor.Atencion || 'N/A'}</Typography></Grid>
                    <Grid item xs={12}><Typography variant="body2"><strong>Domicilio:</strong> {selectedProveedor.Domicilio || 'N/A'}</Typography></Grid>
                    <Grid item xs={12}><Typography variant="body2"><strong>E-mail:</strong> {selectedProveedor['E-mail'] || 'N/A'}</Typography></Grid>
                    <Grid item xs={12} sm={6}><Typography variant="body2"><strong>Banco / Cuenta:</strong> {selectedProveedor.Banco || 'N/A'} - {selectedProveedor.Cuenta || 'N/A'}</Typography></Grid>
                    <Grid item xs={12} sm={6}><Typography variant="body2"><strong>CCI:</strong> {selectedProveedor.CCI || 'Sin registrar'}</Typography></Grid>
                  </Grid>
                </Box>
              </Grid>
            )}

            <Grid item xs={12}>
              <Divider sx={styles.inline.s100} />
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h6" color="primary">Detalle del Material</Typography>
                <Typography variant="caption" sx={styles.inline.s101}>
                  {items.length} {items.length === 1 ? 'material agregado' : 'materiales agregados'}
                </Typography>
              </Box>
            </Grid>

            {items.map((item, index) => {
              const selectedMat = materiales.find(m => m.ID_Material === item.ID_Material);
              const availableForThisRow = getAvailableMateriales(index);

              return (
                <React.Fragment key={index}>
                  {index > 0 && (
                    <Grid item xs={12}>
                      <Divider sx={styles.inline.s102} />
                    </Grid>
                  )}

                  <Grid item xs={12}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle2" sx={styles.inline.s103}>
                        Material #{index + 1}
                        {item.Costo_Parcial ? (
                          <span style={styles.inline.s104}>
                            (Parcial: {currencySymbol} {Number(item.Costo_Parcial).toFixed(2)})
                          </span>
                        ) : null}
                      </Typography>
                      {items.length > 1 && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleRemoveItem(index)}
                          title="Quitar este material"
                          sx={styles.inline.s105}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      select
                      label="Seleccionar Material"
                      value={item.ID_Material || ''}
                      onChange={(e) => handleItemMaterialChange(index, Number(e.target.value))}
                      required
                    >
                      {availableForThisRow.map((m) => {
                        const isActivo = m.Tipo?.toLowerCase() === 'activo' || (typeof m.ID_Material === 'number' && activoMaterialIds.has(m.ID_Material));
                        return (
                          <MenuItem key={m.ID_Material} value={m.ID_Material}>
                            <Box sx={styles.inline.s106}>
                              <span>{m.Item || m.Tipo} ({m.CODIGO_MATERIAL || m.ID_Material})</span>
                              {isActivo && (
                                <Chip
                                  label="ACTIVO"
                                  size="small"
                                  sx={styles.inline.s107}
                                />
                              )}
                            </Box>
                          </MenuItem>
                        );
                      })}
                    </TextField>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Cantidad"
                      type="number"
                      inputProps={{ step: "0.01", min: "0.01" }}
                      value={item.Cantidad || ''}
                      onChange={(e) => handleItemFieldChange(index, 'Cantidad', Number(e.target.value))}
                      required
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      select
                      fullWidth
                      label="Unidad"
                      value={item.Unidad || ''}
                      onChange={(e) => handleItemFieldChange(index, 'Unidad', e.target.value)}
                      required
                    >
                      {getUnidadesOptions(item.Unidad).map((u) => (
                        <MenuItem key={u} value={u}>
                          {u}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Precio Unitario"
                      type="number"
                      inputProps={{ step: "0.01", min: "0" }}
                      value={item.Costo_Unitario || ''}
                      onChange={(e) => handleItemFieldChange(index, 'Costo_Unitario', Number(e.target.value))}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">{currencySymbol}</InputAdornment>
                      }}
                      required
                    />
                  </Grid>

                  {selectedMat && (() => {
                    const isActivo = selectedMat.Tipo?.toLowerCase() === 'activo' || (typeof selectedMat.ID_Material === 'number' && activoMaterialIds.has(selectedMat.ID_Material));
                    return (
                      <Grid item xs={12}>
                        <Box p={1.5} bgcolor="#f8fafc" border="1px solid #e2e8f0" borderRadius={1} display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
                          <Typography variant="body2" color="text.secondary">
                            <strong>Descripción:</strong> {selectedMat.Item || 'Sin descripción'} &bull; <strong>Código:</strong> {selectedMat.CODIGO_MATERIAL || selectedMat.ID_Material} &bull; <strong>Tipo:</strong> {selectedMat.Tipo || 'N/A'}
                          </Typography>
                          {isActivo && (
                            <Chip
                              label="ACTIVO"
                              size="small"
                              sx={styles.inline.s108}
                            />
                          )}
                        </Box>
                      </Grid>
                    );
                  })()}
                </React.Fragment>
              );
            })}

            <Grid item xs={12}>
              <Box sx={styles.inline.s109}>
                <Divider sx={styles.inline.s110} />
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={handleAddItem}
                  disabled={!canAddMoreMaterials}
                  sx={styles.inline.s111}
                >
                  + Añadir Material
                </Button>
              </Box>
            </Grid>

            {subtotal > 0 ? (
              <Grid item xs={12}>
                <Box display="flex" justifyContent="flex-end" p={2} bgcolor="#e3f2fd" borderRadius={1} mt={1}>
                  <Box textAlign="right">
                    <Typography variant="body2" color="text.secondary">
                      Materiales en orden: {items.length}
                    </Typography>
                    <Typography variant="body1">Subtotal: {currencySymbol} {subtotal.toFixed(2)}</Typography>
                    <Typography variant="body1">IGV (18%): {currencySymbol} {igv.toFixed(2)}</Typography>
                    <Typography variant="h6" mt={1} color="primary">
                      <strong>TOTAL: {currencySymbol} {total.toFixed(2)}</strong>
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ) : null}

          </Grid>
        </DialogContent>
        <DialogActions sx={styles.inline.s8}>
          <Button onClick={onClose} color="inherit">Cancelar</Button>
          <Button type="submit" variant="contained" color="primary">
            {formData.ID_OrdenCompra ? 'Guardar y Regenerar OC' : 'Generar Orden de Compra'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
