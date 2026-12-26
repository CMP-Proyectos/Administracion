'use client';

import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, Paper, Button, Stack, Divider,
  Card, CardContent
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import InventoryIcon from '@mui/icons-material/Inventory';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import ReceiptIcon from '@mui/icons-material/Receipt';
import PaymentIcon from '@mui/icons-material/Payment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import MoveToInboxIcon from '@mui/icons-material/MoveToInbox';
import DescriptionIcon from '@mui/icons-material/Description';
import AssessmentIcon from '@mui/icons-material/Assessment';
import CommuteIcon from '@mui/icons-material/Commute';
import OutboxIcon from '@mui/icons-material/Outbox';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import EngineeringIcon from '@mui/icons-material/Engineering';
import AssignmentIcon from '@mui/icons-material/Assignment';
import NoteAddIcon from '@mui/icons-material/NoteAdd';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';
import { proyectoService } from '@/services/proyectoService';
import { Proyecto } from '@/types/proyecto';
import { styles } from '@/theme/styles';

interface PageProps {
  params: {
    id: string;
  };
}

export default function ProyectoDetalleScreen({ params }: PageProps) {
  const router = useRouter();
  const projectId = Number(params.id);
  const { hasRole } = useAuth();
  const { currentProject, selectProjectById } = useProject();
  const [project, setProject] = useState<Proyecto | null>(currentProject);

  useEffect(() => {
    selectProjectById(projectId);
    proyectoService.getById(projectId).then(setProject);
  }, [projectId, selectProjectById]);

  const hasAdmin = hasRole('administracion');
  const hasLima = hasRole('logistica_lima');
  const hasObra = hasRole('logistica_provincias');
  const hasReq = hasRole('requerimientos', projectId);
  const hasOp = hasRole('coordinador_requerimiento', projectId);
  const hasAnyRole = hasAdmin || hasLima || hasObra || hasReq;

  const renderAreaAdministrativa = () => (
    <Card
      sx={styles.inline.s487}
    >
      <CardContent sx={styles.inline.s488}>
        <Box sx={styles.inline.s165}>
          <Box
            sx={styles.inline.s489}
          >
            <FactCheckIcon />
          </Box>
          <Typography variant="h6" sx={styles.inline.s167}>
            Área Administrativa
          </Typography>
        </Box>

        <Divider sx={styles.inline.s490} />

        <Stack spacing={1.5}>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/materiales/contractuales`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <InventoryIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Materiales Contractuales
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Asignación y control de materiales al proyecto
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/materiales/activos`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <PrecisionManufacturingIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Activos del Proyecto
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Equipos mayores, vehículos y maquinaria asignada
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/cotizaciones`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <RequestQuoteIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Cotizaciones
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Comparativos de precios y propuestas recibidas
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/ordenes`)}
            sx={styles.inline.s494}
          >
            <Box sx={styles.inline.s4}>
              <ReceiptIcon sx={styles.inline.s495} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s496}>
                  Órdenes de Compra
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Generación automática Excel, plantillas y archivo
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s67} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/facturas`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <ReceiptLongIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Facturas
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Comprobantes vinculados a Guías de Remisión y estado de rendición
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/pagos`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <PaymentIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Pagos
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Seguimiento de montos amortizados, condiciones y tipo de cambio
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/administrativo/liquidacion`)}
            sx={styles.inline.s491}
          >
            <Box sx={styles.inline.s4}>
              <FactCheckIcon sx={styles.inline.s492} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s167}>
                  Liquidación de Proveedores
                </Typography>
                <Typography variant="caption" sx={styles.inline.s7}>
                  Cierre contractual, amortización de anticipos y fondos
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s493} />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  const renderLogisticaLima = () => (
    <Card
      sx={styles.inline.s497}
    >
      <CardContent sx={styles.inline.s8}>
        <Box sx={styles.inline.s165}>
          <Box
            sx={styles.inline.s498}
          >
            <WarehouseIcon />
          </Box>
          <Typography variant="h6" sx={styles.inline.s167}>
            Logística Lima
          </Typography>
        </Box>

        <Divider sx={styles.inline.s499} />

        <Stack spacing={1}>
          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/lima/guias-proveedores`)}
            sx={styles.inline.s500}
          >
            <Box sx={styles.inline.s4}>
              <MoveToInboxIcon sx={styles.inline.s335} />
              <Typography variant="subtitle2" sx={styles.inline.s293}>
                Ingreso de Guías de Proveedores
              </Typography>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s501} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/lima/guias-internas`)}
            sx={styles.inline.s500}
          >
            <Box sx={styles.inline.s4}>
              <DescriptionIcon sx={styles.inline.s335} />
              <Typography variant="subtitle2" sx={styles.inline.s293}>
                Generación de Guías Internas
              </Typography>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s501} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/lima/reportes`)}
            sx={styles.inline.s500}
          >
            <Box sx={styles.inline.s4}>
              <AssessmentIcon sx={styles.inline.s335} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s293}>
                  Reportes Almacén Lima
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Material contractual, otros materiales, activos, envíos
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s501} />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  const renderLogisticaObra = () => (
    <Card
      sx={styles.inline.s497}
    >
      <CardContent sx={styles.inline.s8}>
        <Box sx={styles.inline.s165}>
          <Box
            sx={styles.inline.s502}
          >
            <EngineeringIcon />
          </Box>
          <Typography variant="h6" sx={styles.inline.s167}>
            Logística Obra
          </Typography>
        </Box>

        <Divider sx={styles.inline.s499} />

        <Stack spacing={1}>
          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/obra/transito`)}
            sx={styles.inline.s503}
          >
            <Box sx={styles.inline.s4}>
              <CommuteIcon sx={styles.inline.s329} />
              <Typography variant="subtitle2" sx={styles.inline.s293}>
                Envíos en Tránsito desde Lima
              </Typography>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s504} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/obra/ingresos`)}
            sx={styles.inline.s503}
          >
            <Box sx={styles.inline.s4}>
              <MoveToInboxIcon sx={styles.inline.s329} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s293}>
                  Ingresos en Obra
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Desde Lima y Compras locales en obra
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s504} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/obra/salidas`)}
            sx={styles.inline.s503}
          >
            <Box sx={styles.inline.s4}>
              <OutboxIcon sx={styles.inline.s329} />
              <Typography variant="subtitle2" sx={styles.inline.s293}>
                Salidas / Despachos a Cuadrillas
              </Typography>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s504} />
          </Box>

          <Box
            onClick={() => router.push(`/proyectos/${projectId}/logistico/obra/reportes`)}
            sx={styles.inline.s503}
          >
            <Box sx={styles.inline.s4}>
              <AssessmentIcon sx={styles.inline.s329} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s293}>
                  Reportes Almacén Obra
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Material contractual, otros materiales y activos
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.s504} />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  const renderRequerimientos = () => (
    <Card sx={styles.inline.s497}>
      <CardContent sx={styles.inline.s8}>
        <Box sx={styles.inline.s165}>
          <Box sx={styles.inline.reqIconBox}>
            <AssignmentIcon />
          </Box>
          <Typography variant="h6" sx={styles.inline.s167}>
            Gestión de Requerimientos
          </Typography>
        </Box>

        <Divider sx={styles.inline.s499} />

        <Stack spacing={1}>
          <Box
            onClick={() => router.push(`/proyectos/${projectId}/requerimientos/generar`)}
            sx={styles.inline.reqCardRow}
          >
            <Box sx={styles.inline.s4}>
              <NoteAddIcon sx={styles.inline.reqIconAccent} />
              <Box>
                <Typography variant="subtitle2" sx={styles.inline.s293}>
                  Requerimientos
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Solicitud y gestión de requerimientos del proyecto
                </Typography>
              </Box>
            </Box>
            <ArrowForwardIcon sx={styles.inline.reqArrowIcon} />
          </Box>

          {hasOp && (
            <Box
              onClick={() => router.push(`/proyectos/${projectId}/requerimientos/ordenes-pago`)}
              sx={styles.inline.reqCardRow}
            >
              <Box sx={styles.inline.s4}>
                <ReceiptLongIcon sx={styles.inline.reqIconAccent} />
                <Box>
                  <Typography variant="subtitle2" sx={styles.inline.s293}>
                    Órdenes de Pago
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Generación de OP y archivo Excel desde requerimientos aprobados
                  </Typography>
                </Box>
              </Box>
              <ArrowForwardIcon sx={styles.inline.reqArrowIcon} />
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );

  return (
    <Box>

      <Box sx={styles.inline.s361}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push('/proyectos')}
          sx={styles.inline.s198}
        >
          Volver a Proyectos
        </Button>
      </Box>

      <Paper
        elevation={0}
        sx={styles.inline.s505}
      >
        <Typography variant="overline" sx={styles.inline.s159}>
          GESTIÓN DE PROYECTO
        </Typography>
        <Typography variant="h4" sx={styles.inline.s506}>
          {project?.Nombre_Proyecto || `Proyecto`}
        </Typography>
        <Stack direction="row" spacing={3} flexWrap="wrap" gap={1}>
          {project?.Codigo && (
            <Typography variant="body2" sx={styles.inline.s507}>
              Código: <b>{project.Codigo}</b>
            </Typography>
          )}
          {project?.Ubicacion && (
            <Typography variant="body2" sx={styles.inline.s507}>
              Ubicación: <b>{project.Ubicacion}</b>
            </Typography>
          )}
          {project?.Cliente && (
            <Typography variant="body2" sx={styles.inline.s507}>
              Cliente: <b>{project.Cliente}</b>
            </Typography>
          )}
        </Stack>
      </Paper>

      <Typography variant="h5" sx={styles.inline.s508}>
        Estructura de Trabajo del Proyecto
      </Typography>

      {!hasAnyRole ? (
        <Paper sx={styles.inline.s509}>
          <Typography variant="body1" sx={styles.inline.s363}>
            No tienes áreas asignadas en este proyecto. Contacta a un administrador para configurar tus accesos.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {hasAdmin && (hasLima || hasObra || hasReq) && (
            <>
              <Grid item xs={12} md={6}>
                {renderAreaAdministrativa()}
              </Grid>
              <Grid item xs={12} md={6}>
                <Stack spacing={3}>
                  {hasLima && renderLogisticaLima()}
                  {hasObra && renderLogisticaObra()}
                  {hasReq && renderRequerimientos()}
                </Stack>
              </Grid>
            </>
          )}

          {hasAdmin && !hasLima && !hasObra && !hasReq && (
            <Grid item xs={12} md={8}>
              {renderAreaAdministrativa()}
            </Grid>
          )}

          {!hasAdmin && (hasLima || hasObra || hasReq) && (
            <>
              {hasLima && (
                <Grid item xs={12} md={hasObra || hasReq ? 6 : 8}>
                  {renderLogisticaLima()}
                </Grid>
              )}
              {hasObra && (
                <Grid item xs={12} md={hasLima || hasReq ? 6 : 8}>
                  {renderLogisticaObra()}
                </Grid>
              )}
              {hasReq && (
                <Grid item xs={12} md={hasLima || hasObra ? 6 : 8}>
                  {renderRequerimientos()}
                </Grid>
              )}
            </>
          )}
        </Grid>
      )}
    </Box>
  );
}
