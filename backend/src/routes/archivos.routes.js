import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { supabase, BUCKET_NAME } from '../config/supabase.js';
import { recibirArchivo, validarArchivo, TIPOS_PERMITIDOS } from '../middlewares/subida.js';

const router = Router();

// Acepta también los nombres en inglés por compatibilidad (?tipo=image).
const CATEGORIAS = { imagen: 'imagen', image: 'imagen', video: 'video', pdf: 'pdf' };

/**
 * POST /api/archivos  (Rol 2: ingesta y subida cloud)
 * Recibe multipart/form-data con los campos:
 *   - archivo   (obligatorio) imagen, video o PDF de máximo 10 MB
 *   - titulo    (opcional) si no llega se usa el nombre original sin extensión
 *   - subidoPor (opcional)
 * Flujo: validar -> subir el binario a Supabase Storage -> guardar metadatos en Neon.
 * Si falla el guardado en BD, se borra el objeto subido para no dejar huérfanos.
 */
router.post('/archivos', recibirArchivo, async (req, res) => {
  const error = validarArchivo(req.file);
  if (error) {
    const status = req.file ? 422 : 400;
    return res.status(status).json({ error });
  }

  const { originalname, mimetype, size, buffer } = req.file;
  const { categoria, extension } = TIPOS_PERMITIDOS[mimetype];

  const titulo =
    String(req.body?.titulo ?? '').trim().slice(0, 120) ||
    originalname.replace(/\.[^.]+$/, '').slice(0, 120);
  const subidoPor = String(req.body?.subidoPor ?? '').trim().slice(0, 60) || 'Anónimo';

  // Nombre generado (UUID): nunca se usa el nombre original como ruta.
  const publicId = `${categoria}/${randomUUID()}${extension}`;

  // 1. Transferir el binario a Supabase Storage
  const almacen = supabase.storage.from(BUCKET_NAME);
  const { error: errorSubida } = await almacen.upload(publicId, buffer, {
    contentType: mimetype,
    upsert: false,
  });

  if (errorSubida) {
    console.error('Error al subir a Supabase Storage:', errorSubida.message);
    return res.status(502).json({ error: 'No se pudo subir el archivo al almacenamiento en la nube.' });
  }

  const { data } = almacen.getPublicUrl(publicId);

  // 2. Persistir los metadatos en Neon (solo la referencia, no el binario)
  try {
    const archivo = await prisma.archivo.create({
      data: {
        titulo,
        url: data.publicUrl,
        publicId,
        tipoArchivo: categoria,
        mimeType: mimetype,
        tamanoBytes: size,
        subidoPor,
      },
    });
    return res.status(201).json(archivo);
  } catch (errorBd) {
    console.error('Error al guardar metadatos; revirtiendo la subida:', errorBd);
    const { error: errorRollback } = await almacen.remove([publicId]);
    if (errorRollback) console.error('No se pudo revertir la subida:', errorRollback.message);
    return res.status(500).json({ error: 'El archivo se subió, pero no se pudieron guardar sus datos. Intenta de nuevo.' });
  }
});

/**
 * GET /api/archivos
 * Lista los archivos ordenados por fecha y, opcionalmente, filtrados por categoría.
 * Ejemplos: /api/archivos · /api/archivos?tipo=imagen · /api/archivos?orden=asc
 */
router.get('/archivos', async (req, res) => {
  try {
    const { tipo, orden = 'desc' } = req.query;

    let where = {};
    if (tipo) {
      const categoria = CATEGORIAS[String(tipo).toLowerCase()];
      if (!categoria) {
        return res.status(400).json({ error: 'El filtro tipo debe ser imagen, video o pdf.' });
      }
      where = { tipoArchivo: categoria };
    }

    const archivos = await prisma.archivo.findMany({
      where,
      orderBy: {
        fechaSubida: String(orden).toLowerCase() === 'asc' ? 'asc' : 'desc',
      },
    });

    res.status(200).json(archivos);
  } catch (error) {
    console.error('Error al consultar archivos:', error);
    res.status(500).json({ error: 'Error interno al obtener los archivos.' });
  }
});

/**
 * DELETE /api/archivos/:id
 * Eliminación sincronizada: borra primero el archivo en Supabase Storage (por su
 * publicId) y, solo si eso funciona, borra el registro en Neon. Así nunca queda
 * un archivo huérfano en la nube sin su registro.
 */
router.delete('/archivos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'El id debe ser un número entero positivo.' });
    }

    // 1. Buscar el archivo en la base de datos para obtener su publicId
    const archivo = await prisma.archivo.findUnique({ where: { id } });
    if (!archivo) {
      return res.status(404).json({ error: 'Archivo no encontrado en la base de datos.' });
    }

    // 2. Eliminar el archivo del Storage en Supabase
    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([archivo.publicId]);

    if (storageError) {
      console.error('Error al eliminar de Supabase Storage:', storageError.message);
      return res.status(502).json({
        error: 'No se pudo eliminar el archivo de la nube; el registro se conservó.',
      });
    }

    // 3. Eliminar el registro de la base de datos PostgreSQL (Neon)
    await prisma.archivo.delete({ where: { id } });

    res.status(200).json({
      message: 'Archivo eliminado sincronizadamente de la nube y la base de datos.',
      idEliminado: id,
    });
  } catch (error) {
    console.error('Error en la eliminación sincronizada:', error);
    res.status(500).json({ error: 'Error al eliminar el archivo.' });
  }
});

export default router;
