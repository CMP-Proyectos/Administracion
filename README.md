# Sistema de Gestión Administrativa y Logística

Sistema web integral para la administración, adquisiciones y control logístico de proyectos en obra y almacén central Lima, respaldado por Supabase (PostgreSQL), Next.js 14 y FastAPI.

---

## Estructura del Proyecto

```text
├── frontend/          # Aplicación web Next.js 14 (App Router, Material UI v5, TypeScript)
│   ├── src/
│   │   ├── app/       # Rutas y páginas de la aplicación
│   │   ├── components/# Componentes modulares (layout, ordenes, reportes, activos, shared)
│   │   ├── context/   # Contextos globales (AuthContext, ProjectContext)
│   │   ├── lib/       # Utilidades Supabase, storage y adaptadores de API
│   │   ├── screens/   # Vistas principales divididas por módulo funcional
│   │   ├── services/  # Servicios de comunicación e integración con datos
│   │   ├── theme/     # Sistema centralizado de estilos (styles.ts)
│   │   ├── types/     # Definiciones de tipos TypeScript
│   │   └── utils/     # Formateadores monetarios y numéricos
│   └── package.json
├── backend/           # API REST complementaria en Python (FastAPI, Pydantic v2)
│   ├── config/        # Configuración y cliente Supabase
│   ├── models/        # Esquemas de datos Pydantic
│   ├── routes/        # Endpoints REST (materiales, ordenes, proveedores, mantenimientos)
│   ├── services/      # Lógica de negocio y consultas Supabase
│   ├── main.py        # Punto de entrada de la aplicación FastAPI
│   └── requirements.txt
└── .gitignore         # Configuración de exclusiones de Git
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
- **Python**: v3.10 o superior
- **Instancia de Supabase**: con las tablas y vistas correspondientes configuradas.

---

## Puesta en Marcha

### 1. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

Para compilar para producción:
```bash
npm run build
npm run start
```

### 2. Backend (FastAPI)

```bash
cd backend
python -m venv venv
# En Windows:
.\venv\Scripts\activate
# En Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

La documentación interactiva de la API estará disponible en `http://localhost:8000/docs`.

---

## Variables de Entorno

- **Frontend**: Copiar `.env.example` a `.env.local` en la carpeta `frontend/`:
  ```env
  NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
  ```
- **Backend**: Copiar `.env.example` a `.env` en la carpeta `backend/`:
  ```env
  SUPABASE_URL=https://tu-proyecto.supabase.co
  SUPABASE_KEY=tu-anon-key-aqui
  ```
