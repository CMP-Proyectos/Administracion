'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Box, Typography, Collapse, IconButton, Tooltip
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import BusinessIcon from '@mui/icons-material/Business';
import InventoryIcon from '@mui/icons-material/Inventory';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptIcon from '@mui/icons-material/Receipt';
import LogoutIcon from '@mui/icons-material/Logout';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ViewInArIcon from '@mui/icons-material/ViewInAr';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import PaymentIcon from '@mui/icons-material/Payment';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import DescriptionIcon from '@mui/icons-material/Description';
import CommuteIcon from '@mui/icons-material/Commute';
import AssessmentIcon from '@mui/icons-material/Assessment';
import MoveToInboxIcon from '@mui/icons-material/MoveToInbox';
import OutboxIcon from '@mui/icons-material/Outbox';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import NoteAddIcon from '@mui/icons-material/NoteAdd';

import { styles } from '@/theme/styles';
import { useAuth } from '@/context/AuthContext';
import { useProject } from '@/context/ProjectContext';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut, user, fullName, permissions, hasRole } = useAuth();
  const { currentProject } = useProject();

  const [adminOpen, setAdminOpen] = useState(true);
  const [limaOpen, setLimaOpen] = useState(true);
  const [obraOpen, setObraOpen] = useState(true);
  const [reqOpen, setReqOpen] = useState(true);

  const projectMatch = pathname.match(/\/proyectos\/(\d+)/);
  const activeProjectId = projectMatch ? Number(projectMatch[1]) : (currentProject?.ID_Proyecto || 1);
  const isInsideProject = Boolean(projectMatch);

  const isActive = (path: string) => pathname === path;
  const isSectionActive = (pathPrefix: string) => pathname.startsWith(pathPrefix);

  return (
    <Box
      sx={styles.inline.s42}
    >

      <Box
        sx={styles.inline.s43}
        onClick={() => router.push('/')}
      >
        <Box
          sx={styles.inline.s44}
        >
          <ViewInArIcon sx={styles.inline.s45} />
        </Box>
        <Box>
          <Typography sx={styles.inline.s46}>
            SISTEMA DE GESTIÓN
          </Typography>
          <Typography sx={styles.inline.s47}>
            Materiales Contractuales
          </Typography>
        </Box>
      </Box>

      <Box sx={styles.inline.s48}>

        <Link href="/" passHref style={styles.inline.s49}>
          <Box
            sx={styles.inline.fn50(isActive)}
          >
            <DashboardIcon sx={styles.inline.s51} />
            <Typography sx={styles.inline.fn52(isActive)}>
              Inicio / Resumen
            </Typography>
          </Box>
        </Link>

        <Box sx={styles.inline.s53}>
          <Typography
            sx={styles.inline.s54}
          >
            1. General
          </Typography>
        </Box>

        <Link href="/proveedores" passHref style={styles.inline.s49}>
          <Box
            sx={styles.inline.fn55(isActive)}
          >
            <LocalShippingIcon sx={styles.inline.s51} />
            <Typography sx={styles.inline.fn56(isActive)}>
              Proveedores
            </Typography>
          </Box>
        </Link>

        <Link href="/materiales" passHref style={styles.inline.s49}>
          <Box
            sx={styles.inline.fn57(isActive)}
          >
            <InventoryIcon sx={styles.inline.s51} />
            <Typography sx={styles.inline.fn58(isActive)}>
              Materiales
            </Typography>
          </Box>
        </Link>

        <Link href="/activos" passHref style={styles.inline.s49}>
          <Box
            sx={styles.inline.fn59(isActive)}
          >
            <PrecisionManufacturingIcon sx={styles.inline.s51} />
            <Typography sx={styles.inline.fn60(isActive)}>
              Activos
            </Typography>
          </Box>
        </Link>

        <Box sx={styles.inline.s61}>
          <Typography
            sx={styles.inline.s54}
          >
            2. Proyectos
          </Typography>
        </Box>

        <Link href="/proyectos" passHref style={styles.inline.s49}>
          <Box
            sx={styles.inline.fn62(isActive)}
          >
            <BusinessIcon sx={styles.inline.s51} />
            <Typography sx={styles.inline.fn63(isActive)}>
              Proyectos
            </Typography>
          </Box>
        </Link>

        {isInsideProject && (
          <Box sx={styles.inline.s64}>
            <Box
              onClick={() => router.push(`/proyectos/${activeProjectId}`)}
              sx={styles.inline.fn65(isActive, activeProjectId)}
            >
              <Box sx={styles.inline.s66}>
                <BusinessIcon sx={styles.inline.s67} />
                <Typography sx={styles.inline.s68}>
                  {currentProject?.Nombre_Proyecto || `Proyecto ${activeProjectId}`}
                </Typography>
              </Box>
            </Box>

            {(permissions.administracion || permissions.administracion_general) && (
              <Box sx={styles.inline.s69}>
                <Box
                  onClick={() => setAdminOpen(!adminOpen)}
                  sx={styles.inline.s70}
                >
                  <Box sx={styles.inline.s71}>
                    <Box sx={styles.inline.s72} />
                    <Typography sx={styles.inline.s73}>
                      Administrativo
                    </Typography>
                  </Box>
                  {adminOpen ? <ExpandLess sx={styles.inline.s74} /> : <ExpandMore sx={styles.inline.s74} />}
                </Box>

              <Collapse in={adminOpen} timeout="auto" unmountOnExit>
                <Box sx={styles.inline.s75}>
                  <Link href={`/proyectos/${activeProjectId}/administrativo/materiales/contractuales`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn76(isActive, activeProjectId)}>
                      <InventoryIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Mat. Contractuales</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/activos`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn78(isActive, activeProjectId)}>
                      <PrecisionManufacturingIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Activos por Proyecto</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/cotizaciones`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn79(isActive, activeProjectId)}>
                      <RequestQuoteIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Cotizaciones</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/ordenes`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn80(isActive, activeProjectId)}>
                      <ReceiptIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Órdenes de Compra</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/facturas`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn81(isActive, activeProjectId)}>
                      <ReceiptLongIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Facturas</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/pagos`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn82(isActive, activeProjectId)}>
                      <PaymentIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Pagos</Typography>
                    </Box>
                  </Link>

                  <Link href={`/proyectos/${activeProjectId}/administrativo/liquidacion`} style={styles.inline.s49}>
                    <Box sx={styles.inline.fn83(isActive, activeProjectId)}>
                      <FactCheckIcon sx={styles.inline.s74} />
                      <Typography sx={styles.inline.s77}>Liquidación Prov.</Typography>
                    </Box>
                  </Link>
                </Box>
              </Collapse>
            </Box>
          )}

            {(permissions.logistica_lima || permissions.administracion_general) && (
              <Box sx={styles.inline.s69}>
                <Box
                  onClick={() => setLimaOpen(!limaOpen)}
                  sx={styles.inline.s84}
                >
                  <Box sx={styles.inline.s71}>
                    <Box sx={styles.inline.s85} />
                    <Typography sx={styles.inline.s73}>
                      Logística Lima
                    </Typography>
                  </Box>
                  {limaOpen ? <ExpandLess sx={styles.inline.s74} /> : <ExpandMore sx={styles.inline.s74} />}
                </Box>

                <Collapse in={limaOpen} timeout="auto" unmountOnExit>
                  <Box sx={styles.inline.s75}>
                    <Link href={`/proyectos/${activeProjectId}/logistico/lima/guias-proveedores`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn86(isActive, activeProjectId)}>
                        <MoveToInboxIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Guías Proveedores</Typography>
                      </Box>
                    </Link>

                    <Link href={`/proyectos/${activeProjectId}/logistico/lima/guias-internas`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn87(isActive, activeProjectId)}>
                        <DescriptionIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Guías Internas</Typography>
                      </Box>
                    </Link>

                    <Link href={`/proyectos/${activeProjectId}/logistico/lima/reportes`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn88(isActive, activeProjectId)}>
                        <AssessmentIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Reportes Lima</Typography>
                      </Box>
                    </Link>
                  </Box>
                </Collapse>
              </Box>
            )}

            {(permissions.logistica_provincias || permissions.administracion_general) && (
              <Box sx={styles.inline.s69}>
                <Box
                  onClick={() => setObraOpen(!obraOpen)}
                  sx={styles.inline.s89}
                >
                  <Box sx={styles.inline.s71}>
                    <Box sx={styles.inline.s90} />
                    <Typography sx={styles.inline.s73}>
                      Logística Obra
                    </Typography>
                  </Box>
                  {obraOpen ? <ExpandLess sx={styles.inline.s74} /> : <ExpandMore sx={styles.inline.s74} />}
                </Box>

                <Collapse in={obraOpen} timeout="auto" unmountOnExit>
                  <Box sx={styles.inline.s75}>
                    <Link href={`/proyectos/${activeProjectId}/logistico/obra/transito`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn91(isActive, activeProjectId)}>
                        <CommuteIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Envíos en Tránsito</Typography>
                      </Box>
                    </Link>

                    <Link href={`/proyectos/${activeProjectId}/logistico/obra/ingresos`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn92(isActive, activeProjectId)}>
                        <MoveToInboxIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Ingresos Obra</Typography>
                      </Box>
                    </Link>

                    <Link href={`/proyectos/${activeProjectId}/logistico/obra/salidas`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn93(isActive, activeProjectId)}>
                        <OutboxIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Salidas Obra</Typography>
                      </Box>
                    </Link>

                    <Link href={`/proyectos/${activeProjectId}/logistico/obra/reportes`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fn94(isActive, activeProjectId)}>
                        <AssessmentIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Reportes Obra</Typography>
                      </Box>
                    </Link>
                  </Box>
                </Collapse>
              </Box>
            )}

            {hasRole('requerimientos', activeProjectId) && (
              <Box>
                <Box
                  onClick={() => setReqOpen(!reqOpen)}
                  sx={styles.inline.reqSidebarHeader}
                >
                  <Box sx={styles.inline.s71}>
                    <Box sx={styles.inline.reqSidebarDot} />
                    <Typography sx={styles.inline.s73}>
                      Gestión de Requerimientos
                    </Typography>
                  </Box>
                  {reqOpen ? <ExpandLess sx={styles.inline.s74} /> : <ExpandMore sx={styles.inline.s74} />}
                </Box>

                <Collapse in={reqOpen} timeout="auto" unmountOnExit>
                  <Box sx={styles.inline.s75}>
                    <Link href={`/proyectos/${activeProjectId}/requerimientos/generar`} style={styles.inline.s49}>
                      <Box sx={styles.inline.fnReqNavItem(isActive, activeProjectId)}>
                        <NoteAddIcon sx={styles.inline.s74} />
                        <Typography sx={styles.inline.s77}>Requerimientos</Typography>
                      </Box>
                    </Link>
                    {hasRole('coordinador_requerimiento', activeProjectId) && (
                      <Link href={`/proyectos/${activeProjectId}/requerimientos/ordenes-pago`} style={styles.inline.s49}>
                        <Box sx={styles.inline.fnOpNavItem(isActive, activeProjectId)}>
                          <ReceiptLongIcon sx={styles.inline.s74} />
                          <Typography sx={styles.inline.s77}>Órdenes de Pago</Typography>
                        </Box>
                      </Link>
                    )}
                  </Box>
                </Collapse>
              </Box>
            )}
          </Box>
        )}
      </Box>

      <Box sx={styles.inline.s95}>
        <Box sx={styles.inline.s96}>
          <Typography sx={styles.inline.s97}>
            {fullName || user?.email || 'Usuario'}
          </Typography>
        </Box>
        <Tooltip title="Cerrar Sesión">
          <IconButton
            size="small"
            onClick={() => signOut()}
            sx={styles.inline.s98}
          >
            <LogoutIcon sx={styles.inline.s51} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
