'use client';

import React from 'react';
import { Box, Typography, Chip, Grid, Card, CardContent } from '@mui/material';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import { styles } from '@/theme/styles';

export interface MaterialesSummaryTotals {
  colocado: number;
  enAlmacen: number;
  porEntregar: number;
  enTransito: number;
  stockLima: number;
}

export function computeMaterialesSummaryTotals(
  items: {
    Colocado_OC: number;
    En_Almacen: number;
    Por_Entregar: number;
    En_Transito: number;
    Stock_Fisico_Lima: number;
  }[]
): MaterialesSummaryTotals {
  return items.reduce(
    (acc, curr) => {
      acc.colocado += curr.Colocado_OC;
      acc.enAlmacen += curr.En_Almacen;
      acc.porEntregar += curr.Por_Entregar;
      acc.enTransito += curr.En_Transito;
      acc.stockLima += curr.Stock_Fisico_Lima;
      return acc;
    },
    { colocado: 0, enAlmacen: 0, porEntregar: 0, enTransito: 0, stockLima: 0 }
  );
}

export function MaterialesReportKpiGrid({ totals }: { totals: MaterialesSummaryTotals }) {
  return (
    <Grid container spacing={2} sx={styles.flex.spacerMb3}>
      <Grid item xs={12} sm={6} md={2.4}>
        <Card sx={styles.cards.kpiReportCard}>
          <CardContent sx={styles.cards.kpiReportCardContent}>
            <Typography variant="caption" sx={styles.typography.kpiLabelMuted}>
              COLOCADO POR OC
            </Typography>
            <Typography variant="h6" sx={styles.typography.kpiValNavy}>
              {totals.colocado.toLocaleString('es-PE')}
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={2.4}>
        <Card sx={styles.cards.kpiReportCard}>
          <CardContent sx={styles.cards.kpiReportCardContent}>
            <Typography variant="caption" sx={styles.typography.kpiLabelMuted}>
              RECIBIDO EN ALMACÉN
            </Typography>
            <Typography variant="h6" sx={styles.typography.kpiValSky}>
              {totals.enAlmacen.toLocaleString('es-PE')}
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={2.4}>
        <Card sx={styles.cards.kpiReportCard}>
          <CardContent sx={styles.cards.kpiReportCardContent}>
            <Typography variant="caption" sx={styles.typography.kpiLabelMuted}>
              POR ENTREGAR (PROV.)
            </Typography>
            <Typography variant="h6" sx={styles.typography.kpiValAmber}>
              {totals.porEntregar.toLocaleString('es-PE')}
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={2.4}>
        <Card sx={styles.cards.kpiReportCard}>
          <CardContent sx={styles.cards.kpiReportCardContent}>
            <Typography variant="caption" sx={styles.typography.kpiLabelMuted}>
              EN TRÁNSITO A OBRA
            </Typography>
            <Typography variant="h6" sx={styles.typography.kpiValPurple}>
              {totals.enTransito.toLocaleString('es-PE')}
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} sm={6} md={2.4}>
        <Card sx={styles.cards.kpiReportCard}>
          <CardContent sx={styles.cards.kpiReportCardContent}>
            <Typography variant="caption" sx={styles.typography.kpiLabelMuted}>
              STOCK FÍSICO EN LIMA
            </Typography>
            <Typography variant="h6" sx={styles.typography.kpiValGreen}>
              {totals.stockLima.toLocaleString('es-PE')}
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}

export const columnsContractualesShared = [
  {
    id: 'CODIGO_MATERIAL',
    label: 'Código',
    format: (val: string) => (
      <Typography sx={styles.tables.cellCodeNavy}>{val || 'S/C'}</Typography>
    ),
  },
  {
    id: 'Item',
    label: 'Descripción Material Contractual',
    format: (val: string) => (
      <Typography sx={styles.tables.cellDescSlate}>{val || 'Sin descripción'}</Typography>
    ),
  },
  {
    id: 'Unidad',
    label: 'Und',
    format: (val: string) => (
      <Typography sx={styles.tables.cellUnitMuted}>{val || 'UND'}</Typography>
    ),
  },
  {
    id: 'Metrado_Contractual',
    label: 'Metrado Contrato',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberSlate}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'Colocado_OC',
    label: 'Colocado por OC',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberNavyBold}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'En_Almacen',
    label: 'En Almacén Lima',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberSkyBold}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'Por_Entregar',
    label: 'Por Entregar (Prov.)',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberPorEntregar(val > 0)}>
        {val.toLocaleString('es-PE')}
      </Typography>
    ),
  },
  {
    id: 'En_Transito',
    label: 'En Tránsito (Obra)',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberPurple}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'Stock_Fisico_Lima',
    label: 'Stock en Lima',
    format: (val: number) => (
      <Chip
        size="small"
        label={val.toLocaleString('es-PE')}
        sx={styles.chips.stockPositiveChip(val > 0)}
      />
    ),
  },
];

export const columnsOtrosMaterialesShared = [
  {
    id: 'CODIGO_MATERIAL',
    label: 'Código',
    format: (val: string) => (
      <Typography sx={styles.tables.cellCodeNavy}>{val || 'S/C'}</Typography>
    ),
  },
  {
    id: 'Item',
    label: 'Descripción Insumo / Material General',
    format: (val: string) => (
      <Typography sx={styles.tables.cellDescSlate}>{val || 'Sin descripción'}</Typography>
    ),
  },
  {
    id: 'Unidad',
    label: 'Und',
    format: (val: string) => (
      <Typography sx={styles.tables.cellUnitMuted}>{val || 'UND'}</Typography>
    ),
  },
  {
    id: 'Colocado_OC',
    label: 'Colocado por OC',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberNavyBold}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'En_Almacen',
    label: 'En Almacén Lima',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberSkyBold}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'Por_Entregar',
    label: 'Por Entregar',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberPorEntregar(val > 0)}>
        {val.toLocaleString('es-PE')}
      </Typography>
    ),
  },
  {
    id: 'En_Transito',
    label: 'En Tránsito (Obra)',
    format: (val: number) => (
      <Typography sx={styles.tables.cellNumberPurple}>{val.toLocaleString('es-PE')}</Typography>
    ),
  },
  {
    id: 'Stock_Fisico_Lima',
    label: 'Stock en Lima',
    format: (val: number) => (
      <Chip
        size="small"
        label={val.toLocaleString('es-PE')}
        sx={styles.chips.stockPositiveChip(val > 0)}
      />
    ),
  },
];

export function buildColumnsEnviosShared(recibidoLabel = 'En Almacén Obra') {
  return [
    {
      id: 'Nombre_Almacen',
      label: 'Almacén Destino',
      format: (val: string) => (
        <Chip
          size="small"
          icon={<WarehouseIcon sx={styles.tables.warehouseSmallIcon} />}
          label={val || 'Sin Almacén'}
          sx={styles.chips.almacenDestino}
        />
      ),
    },
    {
      id: 'CODIGO_MATERIAL',
      label: 'Código',
      format: (val: string) => (
        <Typography sx={styles.tables.cellCodeNavy}>{val || 'S/C'}</Typography>
      ),
    },
    {
      id: 'Item',
      label: 'Material / Ítem',
      format: (val: string) => (
        <Typography sx={styles.tables.cellDescSlate}>{val || 'Sin descripción'}</Typography>
      ),
    },
    {
      id: 'Unidad',
      label: 'Und',
      format: (val: string) => (
        <Typography sx={styles.tables.cellUnitMuted}>{val || 'UND'}</Typography>
      ),
    },
    {
      id: 'Cantidad_Total_Enviada',
      label: 'Total Despachado',
      format: (val: number) => (
        <Typography sx={styles.tables.cellNumberNavyBold}>{val.toLocaleString('es-PE')}</Typography>
      ),
    },
    {
      id: 'Cantidad_En_Transito',
      label: 'En Tránsito',
      format: (val: number) => (
        <Chip
          size="small"
          label={val.toLocaleString('es-PE')}
          sx={styles.chips.transitoPositiveChip(val > 0)}
        />
      ),
    },
    {
      id: 'Cantidad_En_Almacen',
      label: recibidoLabel,
      format: (val: number) => (
        <Chip
          size="small"
          label={val.toLocaleString('es-PE')}
          sx={styles.chips.stockPositiveSmallChip(val > 0)}
        />
      ),
    },
    {
      id: 'Ultimo_Envio',
      label: 'Último Envío',
      format: (val: string | null) => (
        <Typography sx={styles.tables.cellDateSlate}>{val || '—'}</Typography>
      ),
    },
    {
      id: 'Total_Guias',
      label: 'N° Guías',
      format: (val: number) => (
        <Typography sx={styles.tables.cellCountMuted}>
          {val} {val === 1 ? 'guía' : 'guías'}
        </Typography>
      ),
    },
  ];
}

