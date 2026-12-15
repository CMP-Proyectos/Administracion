'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Button, Chip, IconButton, Tooltip, Menu, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Paper, Grid, Card, CardContent, Divider, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import InventoryIcon from '@mui/icons-material/Inventory';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import CloseIcon from '@mui/icons-material/Close';
import { useRouter } from 'next/navigation';

import DataTable from '@/components/shared/DataTable';
import SearchBar from '@/components/shared/SearchBar';
import PermissionGuard from '@/components/auth/PermissionGuard';
import { styles } from '@/theme/styles';
import { liquidacionService } from '@/services/liquidacionService';
import { LiquidacionOrden, MaterialAvance } from '@/types/liquidacion';
import { formatMoney } from '@/utils/formatters';

export default function LiquidacionProveedoresScreen({ params }: { params: { id: string } }) {
  const router = useRouter();
  const projectId = Number(params.id);

  const [loading, setLoading] = useState<boolean>(true);
  const [liquidaciones, setLiquidaciones] = useState<LiquidacionOrden[]>([]);
  const [search, setSearch] = useState('');
  const [alertInfo, setAlertInfo] = useState<{ severity: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<LiquidacionOrden | null>(null);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [viewingRow, setViewingRow] = useState<LiquidacionOrden | null>(null);

  const fetchLiquidaciones = async () => {
    setLoading(true);
    try {
      const data = await liquidacionService.getByProject(projectId);
      setLiquidaciones(data);
    } catch (err: any) {
      console.error('Error fetching liquidaciones:', err);
      setAlertInfo({
        severity: 'error',
        message: 'Ocurrió un problema al cargar las liquidaciones.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiquidaciones();
  }, [projectId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return liquidaciones;

    return liquidaciones.filter(l =>
      (l.Nombre_Proveedor || '').toLowerCase().includes(q) ||
      (l.RUC || '').toLowerCase().includes(q) ||
      `oc-${l.ID_OrdenCompra}`.includes(q) ||
      String(l.ID_OrdenCompra).includes(q) ||
      (l.Conceptos || '').toLowerCase().includes(q) ||
      (l.Estado_Entrega || '').toLowerCase().includes(q) ||
      (l.Estado_Pagos || '').toLowerCase().includes(q)
    );
  }, [liquidaciones, search]);

  const totals = useMemo(() => {
    return liquidaciones.reduce((acc, curr) => {
      acc.totalColocado += curr.Total_Colocado;
      acc.totalDespachado += curr.Total_Despachado;
      acc.totalPorAtender += curr.Total_Por_Atender;
      acc.totalFacturado += curr.Total_Facturado;
      acc.importePagado += curr.Importe_Pagado;
      acc.totalPorPagar += curr.Total_Por_Pagar_OC;
      return acc;
    }, {
      totalColocado: 0,
      totalDespachado: 0,
      totalPorAtender: 0,
      totalFacturado: 0,
      importePagado: 0,
      totalPorPagar: 0
    });
  }, [liquidaciones]);

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, row: LiquidacionOrden) => {
    setAnchorEl(event.currentTarget);
    setSelectedRow(row);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
    setSelectedRow(null);
  };

  const handleOpenAvanceModal = (row: LiquidacionOrden) => {
    setViewingRow(row);
    setModalOpen(true);
    handleCloseMenu();
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setViewingRow(null);
  };

  const columns = [
    {
      id: 'ID_OrdenCompra',
      label: 'OC',
      format: (val: number) => (
        <Typography sx={styles.inline.s126}>
          OC-{String(val).padStart(4, '0')}
        </Typography>
      )
    },
    {
      id: 'Nombre_Proveedor',
      label: 'Proveedor',
      format: (val: string, row: LiquidacionOrden) => (
        <Box>
          <Typography sx={styles.inline.s308}>
            {val || 'Sin Proveedor'}
          </Typography>
          {row.RUC && (
            <Typography variant="caption" sx={styles.inline.s7}>
              RUC: {row.RUC}
            </Typography>
          )}
        </Box>
      )
    },
    {
      id: 'Moneda',
      label: 'Moneda OC',
      format: (val: string) => (
        <Chip
          size="small"
          label={val || 'SOLES'}
          sx={styles.inline.s309}
        />
      )
    },
    {
      id: 'Total_Colocado',
      label: 'Total Colocado',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.s310}>
          {formatMoney(val, row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Total_Despachado',
      label: 'Total Despachado',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.s311}>
          {formatMoney(val, row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Total_Por_Atender',
      label: 'Total por Atender',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.fn312(val)}>
          {formatMoney(val, row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Total_Facturado',
      label: 'Total Facturado',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.s313}>
          {formatMoney(val, row.Moneda_Facturacion !== '-' ? row.Moneda_Facturacion : row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Moneda_Facturacion',
      label: 'Moneda Fact.',
      format: (val: string) => (
        <Typography sx={styles.inline.s314}>
          {val || '-'}
        </Typography>
      )
    },
    {
      id: 'Conceptos',
      label: 'Conceptos',
      format: (val: string) => (
        <Tooltip title={val || '-'} arrow placement="top">
          <Typography
            sx={styles.inline.s315}
          >
            {val || '-'}
          </Typography>
        </Tooltip>
      )
    },
    {
      id: 'Importe_Pagado',
      label: 'Importe Pagado',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.s316}>
          {formatMoney(val, row.Moneda_Facturacion !== '-' ? row.Moneda_Facturacion : row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Estado_Entrega',
      label: 'Estado Entrega',
      format: (val: string) => {
        if (val === 'Despachado') {
          return (
            <Chip
              size="small"
              label="Despachado"
              sx={styles.inline.s317}
            />
          );
        }
        if (val === 'Mayor Metrado') {
          return (
            <Chip
              size="small"
              label="Mayor Metrado"
              sx={styles.inline.s318}
            />
          );
        }
        return (
          <Chip
            size="small"
            label="Por Entregar"
            sx={styles.inline.s319}
          />
        );
      }
    },
    {
      id: 'Total_Por_Pagar_OC',
      label: 'Por Pagar OC',
      format: (val: number, row: LiquidacionOrden) => (
        <Typography sx={styles.inline.fn320(val)}>
          {formatMoney(val, row.Moneda)}
        </Typography>
      )
    },
    {
      id: 'Estado_Pagos',
      label: 'Estado Pagos',
      format: (val: string) => {
        if (val === 'Pago Completo') {
          return (
            <Chip
              size="small"
              label="Pago Completo"
              sx={styles.inline.s317}
            />
          );
        }
        return (
          <Chip
            size="small"
            label="Por Pagar"
            sx={styles.inline.s321}
          />
        );
      }
    }
  ];

  return (
    <PermissionGuard requiredRole="administracion">
      <Box sx={styles.inline.s211}>

        <Box sx={styles.inline.s197}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => router.push(`/proyectos/${projectId}/administrativo`)}
            sx={styles.inline.s322}
          >
            Volver a Administrativo
          </Button>
        </Box>

        <Box sx={styles.inline.s323}>
          <Box>
            <Typography variant="h5" sx={styles.inline.s324}>
              Liquidación de Órdenes de Compra y Proveedores
            </Typography>
            <Typography variant="body2" sx={styles.inline.s7}>
              Control financiero y físico de metrados despachados, facturación, pagos acumulados y saldos pendientes
            </Typography>
          </Box>

          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={fetchLiquidaciones}
            sx={styles.inline.s158}
          >
            Actualizar Datos
          </Button>
        </Box>

        {alertInfo && (
          <Alert severity={alertInfo.severity} sx={styles.inline.s139} onClose={() => setAlertInfo(null)}>
            {alertInfo.message}
          </Alert>
        )}

        <Grid container spacing={2} sx={styles.inline.s139}>
          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <MonetizationOnIcon sx={styles.inline.s327} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    TOTAL COLOCADO
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s6}>
                  {formatMoney(totals.totalColocado, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <LocalShippingIcon sx={styles.inline.s329} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    TOTAL DESPACHADO
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s330}>
                  {formatMoney(totals.totalDespachado, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <PendingActionsIcon sx={styles.inline.s331} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    POR ATENDER
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s332}>
                  {formatMoney(totals.totalPorAtender, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <ReceiptLongIcon sx={styles.inline.s333} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    TOTAL FACTURADO
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s334}>
                  {formatMoney(totals.totalFacturado, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <AccountBalanceWalletIcon sx={styles.inline.s335} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    IMPORTE PAGADO
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.s336}>
                  {formatMoney(totals.importePagado, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <Card sx={styles.inline.s325}>
              <CardContent sx={styles.inline.s326}>
                <Stack direction="row" spacing={1} alignItems="center" sx={styles.inline.s69}>
                  <MonetizationOnIcon sx={styles.inline.fn337(totals)} />
                  <Typography variant="caption" sx={styles.inline.s328}>
                    SALDO POR PAGAR
                  </Typography>
                </Stack>
                <Typography variant="h6" sx={styles.inline.fn338(totals)}>
                  {formatMoney(totals.totalPorPagar, 'SOLES')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={styles.inline.s177}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Buscar por Proveedor, RUC, OC (ej: OC-0004), conceptos o estado..."
          />
        </Box>

        {loading ? (
          <Box sx={styles.inline.s287}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            renderActions={(row: LiquidacionOrden) => (
              <IconButton
                size="small"
                onClick={(e) => handleOpenMenu(e, row)}
                sx={styles.inline.s7}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            )}
          />
        )}

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleCloseMenu}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >
          <MenuItem
            onClick={() => selectedRow && handleOpenAvanceModal(selectedRow)}
            sx={styles.inline.s339}
          >
            <InventoryIcon fontSize="small" sx={styles.inline.s116} />
            Ver Avance de Materiales
          </MenuItem>
        </Menu>

        <Dialog
          open={modalOpen}
          onClose={handleCloseModal}
          maxWidth="lg"
          fullWidth
          PaperProps={{ sx: styles.inline.s340 }}
        >
          <DialogTitle
            sx={styles.inline.s220}
          >
            <Box>
              <Typography variant="subtitle1" sx={styles.inline.s6}>
                Avance Físico de Materiales — OC-{String(viewingRow?.ID_OrdenCompra || '').padStart(4, '0')}
              </Typography>
              <Typography variant="caption" sx={styles.inline.s7}>
                Proveedor: {viewingRow?.Nombre_Proveedor || 'Sin Proveedor'} | Moneda: {viewingRow?.Moneda || 'SOLES'}
              </Typography>
            </Box>
            <IconButton size="small" onClick={handleCloseModal}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={styles.inline.s8}>
            {viewingRow && (!viewingRow.Detalle_Materiales || viewingRow.Detalle_Materiales.length === 0) ? (
              <Box sx={styles.inline.s19}>
                <Typography variant="body2" sx={styles.inline.s7}>
                  Esta Orden de Compra no tiene materiales registrados en su detalle.
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} sx={styles.inline.s325}>
                <Table size="small">
                  <TableHead sx={styles.inline.s21}>
                    <TableRow>
                      <TableCell sx={styles.inline.s230}>Código</TableCell>
                      <TableCell sx={styles.inline.s230}>Material / Ítem</TableCell>
                      <TableCell sx={styles.inline.s230}>Und</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">C.U.</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Cant. OC</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Cant. Neta Despachada</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Por Atender</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Total Colocado</TableCell>
                      <TableCell sx={styles.inline.s230} align="right">Total Despachado</TableCell>
                      <TableCell sx={styles.inline.s230} align="center">Estado Ítem</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {viewingRow?.Detalle_Materiales?.map((item: MaterialAvance) => (
                      <TableRow key={item.ID_DetalleOC} hover>
                        <TableCell sx={styles.inline.s341}>
                          {item.CODIGO_MATERIAL || 'S/C'}
                        </TableCell>
                        <TableCell sx={styles.inline.s28}>
                          {item.Item}
                        </TableCell>
                        <TableCell sx={styles.inline.s210}>
                          {item.Unidad}
                        </TableCell>
                        <TableCell sx={styles.inline.s77} align="right">
                          {formatMoney(item.Costo_Unitario, viewingRow?.Moneda)}
                        </TableCell>
                        <TableCell sx={styles.inline.s342} align="right">
                          {item.Cantidad_Contratada.toLocaleString('es-PE')}
                        </TableCell>
                        <TableCell sx={styles.inline.s343} align="right">
                          {item.Cantidad_Despachada.toLocaleString('es-PE')}
                        </TableCell>
                        <TableCell sx={styles.inline.fn344(item)} align="right">
                          {item.Cantidad_Por_Atender.toLocaleString('es-PE')}
                        </TableCell>
                        <TableCell sx={styles.inline.s342} align="right">
                          {formatMoney(item.Total_Contratado, viewingRow?.Moneda)}
                        </TableCell>
                        <TableCell sx={styles.inline.s343} align="right">
                          {formatMoney(item.Total_Despachado, viewingRow?.Moneda)}
                        </TableCell>
                        <TableCell align="center">
                          {item.Estado_Material === 'Despachado' ? (
                            <Chip
                              size="small"
                              label="Despachado"
                              sx={styles.inline.s345}
                            />
                          ) : item.Estado_Material === 'Mayor Metrado' ? (
                            <Chip
                              size="small"
                              label="Mayor Metrado"
                              sx={styles.inline.s346}
                            />
                          ) : (
                            <Chip
                              size="small"
                              label="Por Entregar"
                              sx={styles.inline.s347}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DialogContent>

          <DialogActions sx={styles.inline.s30}>
            <Button onClick={handleCloseModal} variant="contained" sx={styles.components.buttonPrimary}>
              Cerrar
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PermissionGuard>
  );
}
