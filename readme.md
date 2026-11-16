## Integrantes y Roles
* **[Nombre de tu compañero]** - Rol 1: Arquitecto Cloud y Base de Datos
* **[Nombre de tu compañero]** - Rol 2: Desarrollador Backend (Ingesta y Subida Cloud)
* **Ana María Trochez Torres** - Rol 3: Desarrollador Backend (Persistencia CRUD y Sincronización)
* **[Nombre de tu compañero]** - Rol 4: Desarrollador Frontend (Formulario y Validaciones)
* **[Nombre de tu compañero]** - Rol 5: Desarrollador Frontend (Galería, Filtros y QA)

## Configuración y Ejecución del Backend (Persistencia CRUD)

Para levantar el servidor y sincronizar la base de datos de metadatos en tu entorno local, sigue estos pasos:

### 1. Instalación de dependencias
Posiciónate dentro de la carpeta del backend e instala los paquetes necesarios:
```bash
cd backend
npm install
```

### 2. Variables de Entorno
Crea un archivo .env en la raíz de la carpeta backend/ (puedes guiarte con .env.example) y configura las siguientes credenciales:
```bash
SUPABASE_URL=tu_url_de_supabase
SUPABASE_SECRET_KEY=tu_clave_secreta_de_supabase
SUPABASE_BUCKET=archivos-multimedia
DATABASE_URL=tu_cadena_de_conexion_postgresql_neon
PORT=3000
```

### 3. Sincronización de la Base de Datos (Prisma ORM)
Genera el cliente de Prisma y sincroniza el esquema de metadatos (Archivo) con la instancia en Neon:
```bash
npx prisma db push
```

### 4. Iniciar el servidor
Levanta el servidor en modo desarrollo:
```bash
npm run dev
```


### 🛠️ Rol 3: Desarrollador Backend - Persistencia CRUD y Sincronización
* **Tecnologías utilizadas:** Node.js, Express, Prisma ORM, PostgreSQL (Neon.tech) y Supabase Storage.
* **Endpoints implementados:**
  * `GET /api/archivos`: Permite consultar el listado de archivos multimedia almacenados. Soporta filtrado por categoría (`?tipo=image`, `?tipo=video`, `?tipo=pdf`) y ordenamiento por fecha (`?orden=asc` o `desc`).
  * `DELETE /api/archivos/:id`: Realiza una eliminación atómica y sincronizada, borrando primero el recurso físico en el bucket de Supabase (usando su `publicId`) y posteriormente eliminando el registro correspondiente en la base de datos de Neon.
* **Configuración de Base de Datos:** Se utilizó Prisma ORM para el mapeo de metadatos mediante el comando `npx prisma db push` sobre la instancia de PostgreSQL en Neon.