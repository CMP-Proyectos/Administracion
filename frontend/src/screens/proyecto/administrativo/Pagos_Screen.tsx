'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip,
  IconButton, Tooltip, Menu, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, CircularProgress, Paper, Grid, Card, CardContent,
  Divider, Stack
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import PaymentIcon from '@mui/icons-material/Payment';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { pagoService } from '@/services/pagoService';
import { PagoViewRow, CondicionPagoTipo } from '@/types/factura_pago';
import { getCurrencySymbol } from '@/utils/formatters';

const CONDICIONES_PAGO: CondicionPagoTipo[] = [
  'Anticipo',
  'Contra Entrega',
  'A tratar',
  'Contado'
];

export default function PagosScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [pagos, setPagos] = useState<PagoViewRow[]>([]);
  const [facturas, setFacturas] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<PagoViewRow | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  const [selectedFacturaId, setSelectedFacturaId] = useState<number | ''>('');
  const [condicionPago, setCondicionPago] = useState<string>('Contado');
  const [totalPago, setTotalPago] = useState<string>('');
  const [moneda, setMoneda] = useState<string>('Soles');
  const [tipoCambio, setTipoCambio] = useState<string>('1.00');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pagosData, facturasData] = await Promise.all([
        pagoService.getByProject(projectId),
        pagoService.getFacturasParaProyecto(projectId)
      ]);
      setPagos(pagosData);
      setFacturas(facturasData);
    } catch (err: any) {
      console.error('Error cargando pagos:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al cargar pagos.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return pagos;
    return pagos.filter(p =>
      p.Codigo_Factura.toLowerCase().includes(term) ||
      p.Codigo_OC.toLowerCase().includes(term) ||
      p.Proveedor.toLowerCase().includes(term) ||
      p.Condicion_Pago.toLowerCase().includes(term) ||
      p.Moneda.toLowerCase().includes(term)
    );
  }, [pagos, search]);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, row: PagoViewRow) => {
    setSelectedRow(row);
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setSelectedFacturaId('');
    setCondicionPago('Contado');
    setTotalPago('');
    setMoneda('Soles');
    setTipoCambio('1.00');
    setFormOpen(true);
  };

  const handleOpenEdit = (row: PagoViewRow) => {
    setEditingId(row.ID_Pagos);
    setSelectedFacturaId(row.ID_Facturas);
    setCondicionPago(row.Condicion_Pago || 'Contado');
    setTotalPago(row.Total_Pago?.toString() || '');
    setMoneda(row.Moneda || 'Soles');
    setTipoCambio(row.Tipo_Cambio?.toString() || '1.00');
    setFormOpen(true);
    handleMenuClose();
  };

  const selectedFactura = useMemo(() => {
    if (!selectedFacturaId) return null;
    return facturas.find(f => f.ID_Facturas === selectedFacturaId) || null;
  }, [selectedFacturaId, facturas]);

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacturaId) {
      setAlertInfo({ severity: 'error', message: 'Debes seleccionar una Factura para asociar el pago.' });
      return;
    }

    const totalNum = Number(totalPago);
    if (isNaN(totalNum) || totalNum <= 0) {
      setAlertInfo({ severity: 'error', message: 'Ingresa un total de pago válido mayor a 0.' });
      return;
    }

    const tcNum = Number(tipoCambio);
    if (isNaN(tcNum) || tcNum <= 0) {
      setAlertInfo({ severity: 'error', message: 'Ingresa un tipo de cambio válido mayor a 0.' });
      return;
    }

    setSubmittingForm(true);
    try {
      if (editingId) {
        await pagoService.update(editingId, {
          ID_Facturas: Number(selectedFacturaId),
          Condicion_Pago: condicionPago,
          Total_Pago: totalNum,
          Moneda: moneda,
          Tipo_Cambio: tcNum
        });
        setAlertInfo({ severity: 'success', message: 'Pago actualizado exitosamente.' });
      } else {
        await pagoService.create({
          ID_Facturas: Number(selectedFacturaId),
          Condicion_Pago: condicionPago,
          Total_Pago: totalNum,
          Moneda: moneda,
          Tipo_Cambio: tcNum
        });
        setAlertInfo({ severity: 'success', message: 'Pago registrado exitosamente.' });
      }

      setFormOpen(false);
      await loadData();
    } catch (err: any) {
      console.error('Error guardando pago:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al guardar el pago.' });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedRow) return;
    setSubmittingDelete(true);
    try {
      await pagoService.delete(selectedRow.ID_Pagos);
      setAlertInfo({ severity: 'success', message: 'Pago eliminado con éxito.' });
      setDeleteOpen(false);
      setSelectedRow(null);
      await loadData();
    } catch (err: any) {
      console.error('Error eliminando pago:', err);
      setAlertInfo({ severity: 'error', message: err.message || 'Error al eliminar pago.' });
    } finally {
      setSubmittingDelete(false);
    }
  };

  const columns = [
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
      label: 'Código OC',
      format: (val: string) => (
        <Typography sx={styles.inline.s275}>
          {val}
        </Typography>
      )
    },
    {
      id: 'Proveedor',
      label: 'Proveedor',
      format: (val: string) => (
        <Typography sx={styles.inline.s274}>
          {val}
        </Typography>
      )
    },
    {
      id: 'Condicion_Pago',
      label: 'Condición',
      format: (val: string) => {
        let colorBg = '#E0F2FE';
        let colorText = '#0369A1';
        if (val === 'Anticipo') { colorBg = '#FEF3C7'; colorText = '#92400E'; }
        if (val === 'Contra Entrega') { colorBg = '#DEF7EC'; colorText = '#03543F'; }
        if (val === 'Contado') { colorBg = '#EDE9FE'; colorText = '#6D28D9'; }

        return (
          <Chip
            size="small"
            label={val}
            sx={styles.inline.fn371(colorBg, colorText)}
          />
        );
      }
    },
    {
      id: 'Total_Pago',
      label: 'Total Pagado',
      format: (val: number, row: PagoViewRow) => {
        const sym = getCurrencySymbol(row.Moneda);
        return (
          <Typography sx={styles.inline.s372}>
            {sym} {val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
        );
      }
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
      id: 'Tipo_Cambio',
      label: 'Tipo de Cambio',
      format: (val: number) => (
        <Typography sx={styles.inline.s373}>
          {val.toFixed(3)}
        </Typography>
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
              Pagos del Proyecto
            </Typography>
            <Typography variant="body2" sx={styles.inline.s135}>
              Registro de montos amortizados a facturas de proveedores y control de condiciones de pago.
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
              Registrar Pago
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
            placeholder="Buscar por código de factura, OC, proveedor o condición..."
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
            renderActions={(row: PagoViewRow) => (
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
            sx: styles.inline.s374
          }}
        >

          <MenuItem
            onClick={() => {
              if (selectedRow) handleOpenEdit(selectedRow);
            }}
            sx={styles.inline.s291}
          >
            <EditIcon fontSize="small" sx={styles.inline.s296} />
            <Typography variant="body2" sx={styles.inline.s293}>Editar Pago</Typography>
          </MenuItem>

          <Divider sx={styles.inline.s295} />

          <MenuItem
            onClick={() => {
              setDeleteOpen(true);
              handleMenuClose();
            }}
            sx={styles.inline.s297}
          >
            <DeleteIcon fontSize="small" sx={styles.inline.s298} />
            <Typography variant="body2" sx={styles.inline.s293}>Eliminar Pago</Typography>
          </MenuItem>
        </Menu>

        <Dialog
          open={formOpen}
          onClose={() => !submittingForm && setFormOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: styles.inline.s2 }}
        >
          <form onSubmit={handleSaveForm}>
            <DialogTitle sx={styles.inline.s299}>
              {editingId ? 'Editar Pago' : 'Registrar Nuevo Pago'}
            </DialogTitle>
            <DialogContent sx={styles.inline.s269}>
              <Typography variant="body2" sx={styles.inline.s36}>
                Selecciona la Factura a la que corresponde este pago y define la condición y el monto ejecutado.
              </Typography>

              <Grid container spacing={2.5}>

                <Grid item xs={12}>
                  <TextField
                    select
                    fullWidth
                    label="Factura Asociada"
                    value={selectedFacturaId}
                    onChange={(e) => {
                      const facId = Number(e.target.value);
                      setSelectedFacturaId(facId);
                      const fac = facturas.find(f => f.ID_Facturas === facId);
                      if (fac) {
                        setMoneda(fac.Moneda || 'Soles');

                        if (!totalPago && fac.Importe) {
                          setTotalPago(fac.Importe.toString());
                        }
                      }
                    }}
                    required
                    sx={styles.components.input}
                    helperText={facturas.length === 0 ? 'No hay facturas registradas en este proyecto.' : 'Selecciona el comprobante a pagar'}
                  >
                    <MenuItem value="">
                      <em>Selecciona una Factura</em>
                    </MenuItem>
                    {facturas.map((f) => {
                      const guia = Array.isArray(f.Guia_Remision) ? f.Guia_Remision[0] : f.Guia_Remision;
                      const oc = Array.isArray(guia?.Orden_Compra) ? guia?.Orden_Compra[0] : guia?.Orden_Compra;
                      const prov = Array.isArray(oc?.Proveedor) ? oc?.Proveedor[0] : oc?.Proveedor;
                      const sym = getCurrencySymbol(f.Moneda);
                      return (
                        <MenuItem key={f.ID_Facturas} value={f.ID_Facturas}>
                          Factura: {f.Codigo} — ({sym} {Number(f.Importe || 0).toFixed(2)} - {prov?.Nombre_Proveedor || 'Sin Proveedor'}) [{f.Estado ? 'Rendido' : 'No Rendido'}]
                        </MenuItem>
                      );
                    })}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    label="Condición de Pago"
                    value={condicionPago}
                    onChange={(e) => setCondicionPago(e.target.value)}
                    required
                    sx={styles.components.input}
                  >
                    {CONDICIONES_PAGO.map((cond) => (
                      <MenuItem key={cond} value={cond}>
                        {cond}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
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

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Total Pagado"
                    placeholder="0.00"
                    value={totalPago}
                    onChange={(e) => setTotalPago(e.target.value)}
                    required
                    inputProps={{ min: 0.01, step: '0.01' }}
                    sx={styles.components.input}
                    helperText={selectedFactura ? `Importe de factura: ${getCurrencySymbol(moneda)} ${Number(selectedFactura.Importe || 0).toFixed(2)}` : 'Monto abonado'}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="number"
                    label="Tipo de Cambio"
                    placeholder="1.000"
                    value={tipoCambio}
                    onChange={(e) => setTipoCambio(e.target.value)}
                    required
                    inputProps={{ min: 0.001, step: '0.001' }}
                    sx={styles.components.input}
                    helperText="Tasa de cambio del día de la operación"
                  />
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
                disabled={submittingForm || !selectedFacturaId || !totalPago}
                sx={styles.inline.s136}
              >
                {submittingForm ? <CircularProgress size={22} color="inherit" /> : (editingId ? 'Guardar Cambios' : 'Registrar Pago')}
              </Button>
            </DialogActions>
          </form>
        </Dialog>

        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar Pago"
          message={`¿Estás seguro de que deseas eliminar este registro de pago de ${getCurrencySymbol(selectedRow?.Moneda)} ${selectedRow?.Total_Pago?.toFixed(2)} correspondiente a la factura "${selectedRow?.Codigo_Factura}"?`}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteOpen(false)}
        />
      </Box>
    </PermissionGuard>
  );
}
