import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { supabase, BUCKET_NAME } from '../config/supabase.js';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/archivos
 * Permite consultar el listado de archivos ordenados y filtrados por tipo de archivo.
 * Ejemplos de uso: 
 * - /api/archivos
 * - /api/archivos?tipo=image
 * - /api/archivos?orden=asc (o desc)
 */
router.get('/archivos', async (req, res) => {
  try {
    const { tipo, orden = 'desc' } = req.query;
    
    // Construir filtro dinámico si envían la categoría
    const where = tipo ? { tipoArchivo: tipo } : {};
    
    const archivos = await prisma.archivo.findMany({
      where,
      orderBy: {
        fechaSubida: orden.toLowerCase() === 'asc' ? 'asc' : 'desc'
      }
    });

    res.status(200).json(archivos);
  } catch (error) {
    console.error('Error al consultar archivos:', error);
    res.status(500).json({ error: 'Error interno al obtener los archivos.' });
  }
});

/**
 * DELETE /api/archivos/:id
 * Eliminación sincronizada: borra primero el archivo físico en Supabase Storage
 * usando el publicId y posteriormente el registro en Neon PostgreSQL.
 */
router.delete('/archivos/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Buscar el archivo en la base de datos para obtener su publicId
    const archivo = await prisma.archivo.findUnique({
      where: { id: parseInt(id, 10) }
    });

    if (!archivo) {
      return res.status(404).json({ error: 'Archivo no encontrado en la base de datos.' });
    }

    // 2. Eliminar el archivo del Storage en Supabase
    const { error: storageError } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([archivo.publicId]);

    if (storageError) {
      console.error('Advertencia al eliminar de Supabase Storage:', storageError.message);
      // Opcional: puedes decidir continuar con el borrado de BD o detenerte según la política del equipo.
    }

    // 3. Eliminar el registro de la base de datos PostgreSQL (Neon)
    await prisma.archivo.delete({
      where: { id: parseInt(id, 10) }
    });

    res.status(200).json({ 
      message: 'Archivo eliminado sincronizadamente de la nube y la base de datos.',
      idEliminado: id 
    });

  } catch (error) {
    console.error('Error en la eliminación sincronizada:', error);
    res.status(500).json({ error: 'Error al eliminar el archivo.' });
  }
});

export default router;