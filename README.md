# Sistema de Gestión Administrativa y Logística

Sistema web integral para la administración, adquisiciones y control logístico de proyectos en obra y almacén central Lima, desarrollado con Next.js 14 (App Router, TypeScript, Material UI v5) y respaldado por Supabase (PostgreSQL, Auth y Storage), desplegado en Vercel.

---

## Estructura del Proyecto

```text
├── src/
│   ├── app/           # Rutas, páginas y Route Handlers API de Next.js (/api/ordenes)
│   ├── components/    # Componentes modulares (layout, ordenes, reportes, activos, shared)
│   ├── constants/     # Constantes compartidas
│   ├── context/       # Contextos globales (AuthContext, ProjectContext)
│   ├── lib/           # Cliente Supabase, helpers de Storage y generación de órdenes
│   ├── screens/       # Vistas principales divididas por módulo funcional
│   ├── services/      # Servicios de comunicación e integración con datos
│   ├── theme/         # Sistema centralizado de estilos (styles.ts)
│   ├── types/         # Definiciones de tipos TypeScript
│   └── utils/         # Formateadores monetarios y numéricos
├── .gitignore         # Configuración de exclusiones de Git
├── next.config.js     # Configuración de Next.js
├── package.json       # Dependencias y scripts
└── tsconfig.json      # Configuración de TypeScript
```

---

## Módulos Principales

1. **General / Dashboard**:
   - Resumen global de métricas operativas (proyectos, materiales, proveedores, órdenes).
   - Catálogo general de materiales, activos, proveedores y proyectos.
2. **Administrativo por Proyecto**:
   - Gestión de Órdenes de Compra y cotizaciones.
   - Registro y control de Facturas y Pagos con soporte multimoneda (Soles / Dólares).
   - Liquidación financiera y de metrados por proveedor y orden de compra.
3. **Logística Lima**:
   - Recepción de insumos con Guías de Remisión de proveedores.
   - Despacho y emisión de Guías Internas hacia almacenes de destino en obra.
   - Reportes de balance de materiales contractuales, otros materiales y activos en almacén central.
4. **Logística Obra**:
   - Recepción e ingreso formal de guías internas a almacenes locales.
   - Registro de compras directas en obra.
   - Despacho de salidas hacia frentes de trabajo y cálculo de stock disponible en tiempo real.
   - Monitoreo de envíos en tránsito.

---

## Requisitos Previos

- **Node.js**: v18.x o superior
- **Instancia de Supabase**: con las tablas, vistas y bucket de Storage configurados.

---

## Puesta en Marcha

```bash
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

Para compilar para producción:
```bash
npm run build
npm run start
```

---

## Variables de Entorno

En producción (Vercel), las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` están configuradas en **Project Settings → Environment Variables**. Para desarrollo local, crea un archivo `.env.local` en la raíz con esas mismas variables.
