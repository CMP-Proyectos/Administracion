'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Menu, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, CircularProgress, Paper, Grid, Card, CardContent,
  Divider, Stack, InputAdornment
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { facturaService } from '@/services/facturaService';
import { FacturaViewRow } from '@/types/factura_pago';
import { getCurrencySymbol } from '@/utils/formatters';

export default function FacturasScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [facturas, setFacturas] = useState<FacturaViewRow[]>([]);
  const [guias, setGuias] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<FacturaViewRow | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  const [selectedGuiaId, setSelectedGuiaId] = useState<number | ''>('');
  const [codigoFactura, setCodigoFactura] = useState('');
  const [concepto, setConcepto] = useState('');
  const [moneda, setMoneda] = useState('Soles');
  const [importe, setImporte] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [estadoFactura, setEstadoFactura] = useState<boolean>(false);
  const [archivoFile, setArchivoFile] = useState<File | null>(null);
  const [existingArchivoUrl, setExistingArchivoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [facturasData, guiasData] = await Promise.all([
        facturaService.getByProject(projectId),
        facturaService.getGuiasParaProyecto(projectId)
      ]);
      setFacturas(facturasData);
      setGuias(guiasData);
    } catch (err: any) {
      console.error('Error cargando facturas:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al cargar facturas.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return facturas;
    return facturas.filter(f =>
      f.Codigo_Factura.toLowerCase().includes(term) ||
      f.Codigo_OC.toLowerCase().includes(term) ||
      f.Codigo_Guia.toLowerCase().includes(term) ||
      f.Proveedor.toLowerCase().includes(term) ||
      f.Concepto.toLowerCase().includes(term) ||
      f.Moneda.toLowerCase().includes(term)
    );
  }, [facturas, search]);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: FacturaViewRow) => {
    setSelectedRow(row);
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setSelectedGuiaId('');
    setCodigoFactura('');
    setConcepto('');
    setMoneda('Soles');
    setImporte('');
    setFecha(new Date().toISOString().split('T')[0]);
    setEstadoFactura(false);
    setArchivoFile(null);
    setExistingArchivoUrl(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (row: FacturaViewRow) => {
    setEditingId(row.ID_Facturas);
    setSelectedGuiaId(row.ID_GuiaRemision);
    setCodigoFactura(row.Codigo_Factura);
    setConcepto(row.Concepto);
    setMoneda(row.Moneda || 'Soles');
    setImporte(row.Importe?.toString() || '');
    setFecha(row.Fecha || new Date().toISOString().split('T')[0]);
    setEstadoFactura(Boolean(row.Estado_Factura));
    setArchivoFile(null);
    setExistingArchivoUrl(row.Archivo || null);
    setFormOpen(true);
    handleMenuClose();
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuiaId) {
      setAlertInfo({ severity: 'error', message: 'Debes seleccionar una Guía de Remisión asociada.' });
      return;
    }
    if (!codigoFactura.trim()) {
      setAlertInfo({ severity: 'error', message: 'El código de la factura es obligatorio.' });
      return;
    }

    const impNum = Number(importe);
    if (isNaN(impNum) || impNum <= 0) {
      setAlertInfo({ severity: 'error', message: 'Ingresa un importe válido mayor a 0.' });
      return;
    }

    setSubmittingForm(true);
    try {
      if (editingId) {

        await facturaService.update(
          editingId,
          {
            ID_GuiaRemision: Number(selectedGuiaId),
            Codigo: codigoFactura.trim(),
            Concepto: concepto.trim(),
            Moneda: moneda,
            Importe: impNum,
            Fecha: fecha,
            Estado_Factura: estadoFactura,
            Archivo: existingArchivoUrl
          },
          archivoFile || undefined
        );
        setAlertInfo({ severity: 'success', message: 'Factura actualizada exitosamente.' });
      } else {

        await facturaService.create(
          {
            ID_GuiaRemision: Number(selectedGuiaId),
            Codigo: codigoFactura.trim(),
            Concepto: concepto.trim(),
            Moneda: moneda,
            Importe: impNum,
            Fecha: fecha,
            Estado_Factura: estadoFactura
          },
          archivoFile || undefined
        );
        setAlertInfo({ severity: 'success', message: 'Factura registrada exitosamente.' });
      }

      setFormOpen(false);
      await loadData();
    } catch (err: any) {
      console.error('Error guardando factura:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al guardar la factura.' });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedRow) return;
    setSubmittingDelete(true);
    try {
      await facturaService.delete(selectedRow.ID_Facturas);
      setAlertInfo({ severity: 'success', message: `Factura "${selectedRow.Codigo_Factura}" eliminada con éxito.` });
      setDeleteOpen(false);
      setSelectedRow(null);
      await loadData();
    } catch (err: any) {
      console.error('Error eliminando factura:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al eliminar factura.' });
    } finally {
      setSubmittingDelete(false);
    }
  };

  const columns = [
    {
      id: 'Fecha',
      label: 'Fecha',
      format: (val: string) => (
        <Typography sx={styles.inline.s274}>
          {val || '—'}
        </Typography>
      )
    },
    {
      id: 'Codigo_Factura',
      label: 'Código Factura',
      format: (val: string) => (
        <Typography sx={styles.inline.s126}>
          {val}
        </Typography>
      )
    },
    {
      id: 'Codigo_OC',
      label: 'Orden de Compra',
      format: (val: string, row: FacturaViewRow) => (
        <Box>
          <Typography sx={styles.inline.s275}>
            {val}
          </Typography>
          <Typography variant="caption" sx={styles.inline.s276}>
            {row.Proveedor}
          </Typography>
        </Box>
      )
    },
    {
      id: 'Concepto',
      label: 'Concepto',
      format: (val: string) => (
        <Typography variant="body2" sx={styles.inline.s277}>
          {val || 'Sin concepto'}
        </Typography>
      )
    },
    {
      id: 'Moneda',
      label: 'Moneda',
      format: (val: string) => (
        <Chip
          size="small"
          label={val}
          variant="outlined"
          sx={styles.inline.s278}
        />
      )
    },
    {
      id: 'Importe',
      label: 'Importe Total',
      format: (val: number, row: FacturaViewRow) => {
        const sym = getCurrencySymbol(row.Moneda);
        return (
          <Typography sx={styles.inline.s279}>
            {sym} {val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
        );
      }
    },
    {
      id: 'Importe_Sin_IGV',
      label: 'Importe sin IGV',
      format: (val: number, row: FacturaViewRow) => {
        const sym = getCurrencySymbol(row.Moneda);
        return (
          <Typography sx={styles.inline.s184}>
            {sym} {val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
        );
      }
    },
    {
      id: 'Estado_Pago',
      label: 'Estado Pago',
      format: (pagado: boolean) => (
        pagado ? (
          <Chip
            size="small"
            label="Pagado"
            icon={<CheckCircleOutlineIcon style={styles.inline.s280} />}
            sx={styles.inline.s281}
          />
        ) : (
          <Chip
            size="small"
            label="No Pagado"
            icon={<HourglassEmptyIcon style={styles.inline.s226} />}
            sx={styles.inline.s282}
          />
        )
      )
    },
    {
      id: 'Estado_Factura',
      label: 'Rendición',
      format: (rendido: boolean) => (
        rendido ? (
          <Chip
            size="small"
            label="Rendido"
            icon={<CheckCircleOutlineIcon style={styles.inline.s280} />}
            sx={styles.inline.s283}
          />
        ) : (
          <Chip
            size="small"
            label="No Rendido"
            icon={<HourglassEmptyIcon style={styles.inline.s226} />}
            sx={styles.inline.s284}
          />
        )
      )
    }
  ];

  return (
    <PermissionGuard requiredRole="administracion">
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

        <Box sx={styles.layout.pageHeader}>
          <Box>
            <Typography variant="caption" sx={styles.inline.s134}>
              Área Administrativa
            </Typography>
            <Typography sx={styles.typography.h1}>
              Facturas del Proyecto
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Registro, control de comprobantes vinculados a Guías de Remisión y estado de rendición.
            </Typography>
          </Box>
          <Box sx={styles.inline.s285}>
            <Button
              startIcon={<RefreshIcon />}
              onClick={loadData}
              variant="outlined"
              sx={styles.components.buttonSecondary}
              disabled={loading}
            >
              Actualizar
            </Button>
            <Button
              startIcon={<AddIcon />}
              sx={styles.inline.s136}
              onClick={handleOpenCreate}
            >
              Registrar Factura
            </Button>
          </Box>
        </Box>

        {alertInfo && (
          <Alert
            severity={alertInfo.severity}
            onClose={() => setAlertInfo(null)}
            sx={styles.inline.s286}
          >
            {alertInfo.message}
          </Alert>
        )}

        <Box sx={styles.inline.s139}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por código de factura, OC, guía, proveedor o concepto..."
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress sx={styles.inline.s288} />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            renderActions={(row: FacturaViewRow) => (
              <IconButton
                size="small"
                onClick={(e) => handleMenuOpen(e, row)}
                sx={styles.inline.s289}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            )}
          />
        )}

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          PaperProps={{
            sx: styles.inline.s290
          }}
        >

          <MenuItem
            onClick={() => {
              if (selectedRow?.Archivo) {
                window.open(selectedRow.Archivo, '_blank');
              }
              handleMenuClose();
            }}
            disabled={!selectedRow?.Archivo}
            sx={styles.inline.s291}
          >
            <AttachFileIcon fontSize="small" sx={styles.inline.s292} />
            <Typography variant="body2" sx={styles.inline.s293}>
              Ver Documento de Factura
            </Typography>
          </MenuItem>

          <MenuItem
            onClick={async () => {
              if (selectedRow) {
                const nuevoEstado = !selectedRow.Estado_Factura;
                try {
                  await facturaService.updateEstadoFactura(selectedRow.ID_Facturas, nuevoEstado);
                  setAlertInfo({
                    severity: 'success',
                    message: `Factura "${selectedRow.Codigo_Factura}" marcada como ${nuevoEstado ? 'Rendido' : 'No Rendido'}.`
                  });
                  loadData();
                } catch (e: any) {
                  setAlertInfo({ severity: 'error', message: e.message || 'Error al actualizar estado.' });
                }
              }
              handleMenuClose();
            }}
            sx={styles.inline.s291}
          >
            <CheckCircleOutlineIcon fontSize="small" sx={styles.inline.fn294(selectedRow)} />
            <Typography variant="body2" sx={styles.inline.s293}>
              {selectedRow?.Estado_Factura ? 'Marcar como No Rendido' : 'Marcar como Rendido'}
            </Typography>
          </MenuItem>

          <Divider sx={styles.inline.s295} />

          <MenuItem
            onClick={() => {
              if (selectedRow) handleOpenEdit(selectedRow);
            }}
            sx={styles.inline.s291}
          >
            <EditIcon fontSize="small" sx={styles.inline.s296} />
            <Typography variant="body2" sx={styles.inline.s293}>Editar Factura</Typography>
          </MenuItem>

          <MenuItem
            onClick={() => {
              setDeleteOpen(true);
              handleMenuClose();
            }}
            sx={styles.inline.s297}
          >
            <DeleteIcon fontSize="small" sx={styles.inline.s298} />
            <Typography variant="body2" sx={styles.inline.s293}>Eliminar Factura</Typography>
          </MenuItem>
        </Menu>

        <Dialog
          open={formOpen}
          onClose={() => !submittingForm && setFormOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{ sx: styles.inline.s2 }}
        >
          <form onSubmit={handleSaveForm}>
            <DialogTitle sx={styles.inline.s299}>
              {editingId ? 'Editar Factura' : 'Registrar Nueva Factura'}
            </DialogTitle>
            <DialogContent sx={styles.inline.s269}>
              <Typography variant="body2" sx={styles.inline.s36}>
                Selecciona la Guía de Remisión correspondiente e ingresa los datos del comprobante de pago emitido.
              </Typography>

              <Grid container spacing={2.5}>

                <Grid item xs={12} sm={8}>
                  <TextField
                    select
                    fullWidth
                    label="Guía de Remisión Asociada"
                    value={selectedGuiaId}
                    onChange={(e) => setSelectedGuiaId(Number(e.target.value))}
                    required
                    sx={styles.components.input}
                    helperText={guias.length === 0 ? 'No hay guías registradas para este proyecto.' : 'Selecciona el envío de material que sustenta la factura'}
                  >
                    <MenuItem value="">
                      <em>Selecciona una Guía de Remisión</em>
                    </MenuItem>
                    {guias.map((g) => {
                      const oc = Array.isArray(g.Orden_Compra) ? g.Orden_Compra[0] : g.Orden_Compra;
                      const prov = Array.isArray(oc?.Proveedor) ? oc?.Proveedor[0] : oc?.Proveedor;
                      return (
                        <MenuItem key={g.ID_GuiaRemision} value={g.ID_GuiaRemision}>
                          Guía: {g.Codigo || `GR-${g.ID_GuiaRemision}`} — (OC #{oc?.ID_OrdenCompra || g.ID_OrdenCompra} - {prov?.Nombre_Proveedor || 'Sin Proveedor'})
                        </MenuItem>
                      );
                    })}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Código de la Factura"
                    placeholder="Ej. F001-0004523"
                    value={codigoFactura}
                    onChange={(e) => setCodigoFactura(e.target.value)}
                    required
                    sx={styles.components.input}
                    helperText="Número o serie oficial del comprobante"
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Fecha de la Factura"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    required
                    InputLabelProps={{ shrink: true }}
                    sx={styles.components.input}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    select
                    fullWidth
                    label="Moneda"
                    value={moneda}
                    onChange={(e) => setMoneda(e.target.value)}
                    required
                    sx={styles.components.input}
                  >
                    <MenuItem value="Soles">Soles (S/.)</MenuItem>
                    <MenuItem value="Dólares">Dólares ($)</MenuItem>
                    <MenuItem value="Euros">Euros (€)</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Importe Total (con IGV)"
                    placeholder="0.00"
                    value={importe}
                    onChange={(e) => setImporte(e.target.value)}
                    required
                    inputProps={{ min: 0.01, step: '0.01' }}
                    sx={styles.components.input}
                    helperText={importe ? `Importe sin IGV: ${getCurrencySymbol(moneda)} ${(Number(importe) / 1.18).toFixed(2)}` : 'Monto total facturado'}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <TextField
                    select
                    fullWidth
                    label="Estado de Rendición"
                    value={estadoFactura ? 'true' : 'false'}
                    onChange={(e) => setEstadoFactura(e.target.value === 'true')}
                    sx={styles.components.input}
                    helperText="Control de rendición de la factura"
                  >
                    <MenuItem value="false">No Rendido</MenuItem>
                    <MenuItem value="true">Rendido</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Concepto de Pago"
                    placeholder="Ej. Adquisición de materiales y ferretería según OC #..."
                    value={concepto}
                    onChange={(e) => setConcepto(e.target.value)}
                    sx={styles.components.input}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box sx={styles.inline.s300}>
                    <input
                      type="file"
                      accept=".pdf,.xml,.jpg,.jpeg,.png,.zip"
                      ref={fileInputRef}
                      style={styles.inline.s99}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setArchivoFile(file);
                      }}
                    />

                    {archivoFile || existingArchivoUrl ? (
                      <Box sx={styles.inline.s301}>
                        <ReceiptLongIcon sx={styles.inline.s302} />
                        <Typography variant="body2" sx={styles.inline.s303}>
                          {archivoFile ? archivoFile.name : 'Archivo de factura ya registrado'}
                        </Typography>
                        {existingArchivoUrl && !archivoFile && (
                          <Button
                            size="small"
                            startIcon={<OpenInNewIcon fontSize="small" />}
                            href={existingArchivoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={styles.inline.s304}
                          >
                            Ver Archivo Actual
                          </Button>
                        )}
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            setArchivoFile(null);
                            setExistingArchivoUrl(null);
                          }}
                          sx={styles.inline.s158}
                        >
                          Quitar Archivo
                        </Button>
                      </Box>
                    ) : (
                      <Box>
                        <ReceiptLongIcon sx={styles.inline.s305} />
                        <Typography variant="body2" sx={styles.inline.s306}>
                          Adjuntar Archivo de Factura (PDF / XML / Imagen)
                        </Typography>
                        <Typography variant="caption" sx={styles.inline.s251}>
                          Se guardará en la carpeta Facturas con nomenclatura oficial
                        </Typography>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => fileInputRef.current?.click()}
                          sx={styles.inline.s225}
                        >
                          Seleccionar Archivo
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={styles.inline.s307}>
              <Button onClick={() => setFormOpen(false)} disabled={submittingForm} sx={styles.inline.s158}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submittingForm || !selectedGuiaId || !codigoFactura.trim() || !importe}
                sx={styles.inline.s136}
              >
                {submittingForm ? <CircularProgress size={22} color="inherit" /> : (editingId ? 'Guardar Cambios' : 'Registrar Factura')}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar Factura"
          message={`¿Estás seguro de que deseas eliminar la factura "${selectedRow?.Codigo_Factura}"? Se eliminará el registro y su archivo adjunto en el servidor.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      </Box>
    </PermissionGuard>
  );
}
