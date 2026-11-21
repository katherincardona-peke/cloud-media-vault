# Cloud Media Vault

Gestor de activos multimedia en la nube. Permite subir imágenes, videos y PDF (máx. 10 MB), verlos en una galería con filtros y eliminarlos de forma sincronizada. El archivo físico vive en **Supabase Storage** y la base de datos **PostgreSQL en Neon** guarda solo su referencia y metadatos.

## Integrantes y Roles

| Integrante | Rol |
|---|---|
| Katherin Vanessa Cardona Salamanca | Rol 1: Arquitecta Cloud y Base de Datos |
| Javier Lain | Rol 2: Desarrollador Backend (Ingesta y Subida Cloud) |
| Ana María Trochez Torres | Rol 3: Desarrolladora Backend (Persistencia CRUD y Sincronización) |
| Harold Alexander Arce Casanova | Roles 4 y 5: Líder de UI/UX y Galería (Formulario, Validaciones, Galería, Filtros y QA) |

> Equipo de 4 integrantes: según el enunciado, los roles 4 y 5 se fusionan en un único líder de UI/UX y Galería.

## Arquitectura (Ruta B: desacoplada cliente-servidor)

```
┌──────────────────────┐   multipart/form-data    ┌───────────────────────┐   binario    ┌─────────────────────┐
│  Frontend            │  POST /api/archivos      │  Backend              │ ───────────▶ │  Supabase Storage   │
│  React + Vite        │ ───────────────────────▶ │  Express 5 + multer   │ ◀─────────── │  (bucket público)   │
│  localhost:5173      │  GET / DELETE (JSON)     │  localhost:3000       │  URL pública └─────────────────────┘
│                      │ ◀─────────────────────── │  CORS solo al front   │
└──────────────────────┘                          │                       │   metadatos  ┌─────────────────────┐
                                                  │  Prisma ORM           │ ───────────▶ │  PostgreSQL (Neon)  │
                                                  └───────────────────────┘              └─────────────────────┘
```

- **Subida:** el frontend valida tipo y peso, envía el archivo con `FormData` (campo `archivo`) y muestra el progreso. El backend recibe el archivo en memoria con multer, vuelve a validar el tipo MIME, el tamaño y los *magic bytes* del contenido, lo sube a Supabase con un nombre UUID y guarda los metadatos en Neon. Si falla el guardado en BD, borra el archivo subido (sin huérfanos).
- **Almacenamiento dual:** Supabase guarda los bytes; la tabla `Archivo` guarda `url`, `publicId` y los metadatos técnicos.
- **Eliminación sincronizada:** primero se borra el objeto en Supabase por su `publicId`; solo si eso funciona se borra el registro en Neon.

### Modelo de metadatos (`backend/prisma/schema.prisma`)

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | Int | Autoincremental |
| `titulo` | String | Título dado por el usuario (o nombre del archivo) |
| `url` | String | URL pública en Supabase |
| `publicId` | String | Ruta del objeto en el bucket (`imagen/<uuid>.png`) |
| `tipoArchivo` | String | Categoría: `imagen`, `video` o `pdf` |
| `mimeType` | String | Tipo MIME (`image/png`, `video/mp4`, …) |
| `tamanoBytes` | Int | Peso en bytes |
| `fechaSubida` | DateTime | Fecha de subida (automática) |
| `subidoPor` | String? | Autor (por defecto "Anónimo") |

## API REST

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| `POST` | `/api/archivos` | `multipart/form-data` con `archivo` (obligatorio), `titulo` y `subidoPor` (opcionales). Formatos: JPG, PNG, WEBP, GIF, MP4, WEBM, PDF. Máx. 10 MB. | `201` registro creado · `400` sin archivo / campo incorrecto · `413` supera 10 MB · `422` formato no permitido · `502` falla Supabase |
| `GET` | `/api/archivos` | Lista ordenada por fecha. Query: `?tipo=imagen\|video\|pdf`, `?orden=asc\|desc` (por defecto `desc`). | `200` · `400` filtro inválido |
| `DELETE` | `/api/archivos/:id` | Borra en Supabase y luego en Neon. | `200` · `400` id inválido · `404` no existe · `502` falla Supabase |

Ejemplo con curl:

```bash
curl -F "archivo=@foto.png" -F "titulo=Mi foto" -F "subidoPor=Ana" http://localhost:3000/api/archivos
```

## Configuración y Ejecución

Requisitos: Node.js 20 o superior, un proyecto en Supabase y una base de datos en Neon.

### 1. Servicios en la nube
1. **Supabase:** crea un bucket **público** llamado `archivos-multimedia` en *Storage*. Copia la URL del proyecto y la clave secreta (`sb_secret_...`) de *Settings > API Keys*.
2. **Neon:** crea una base de datos y copia su *connection string*.

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env      # y completa los valores reales
npx prisma db push        # crea/actualiza la tabla Archivo en Neon
npm run dev               # http://localhost:3000
```

Variables (`backend/.env`):

| Variable | Descripción |
|---|---|
| `SUPABASE_URL` | URL del proyecto de Supabase |
| `SUPABASE_SECRET_KEY` | Clave secreta `sb_secret_...` (solo backend) |
| `SUPABASE_BUCKET` | Nombre del bucket (`archivos-multimedia`) |
| `DATABASE_URL` | Cadena de conexión de Neon |
| `PORT` | Puerto del backend (3000) |
| `FRONTEND_URL` | Origen(es) permitidos por CORS, separados por coma (`http://localhost:5173`) |

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env      # opcional: VITE_API_URL si el backend no está en localhost:3000
npm run dev               # http://localhost:5173
```

## Seguridad
- Las credenciales solo viven en `.env` (ignorado por Git); el repositorio incluye `.env.example`.
- La clave secreta de Supabase nunca llega al navegador.
- El servidor no confía en el frontend: valida tipo, tamaño y contenido del archivo, y genera el nombre con UUID.
- CORS solo permite el origen configurado en `FRONTEND_URL`.
