// Debe ser el primer import: en ESM los imports se evalúan antes que el resto del
// archivo, y config/supabase.js necesita las variables de entorno ya cargadas.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import archivosRouter from './routes/archivos.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Solo el frontend autorizado puede llamar a la API (varios orígenes separados por coma).
const ORIGENES = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: ORIGENES }));
app.use(express.json());

// Ruta de prueba inicial
app.get('/', (req, res) => {
  res.send('Cloud Media Vault API funcionando correctamente 🚀');
});

app.use('/api', archivosRouter);

// Rutas inexistentes
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

// Manejador de errores (va al final). Traduce los errores de multer a respuestas claras.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'El archivo supera el máximo de 10 MB.' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Envía un solo archivo en el campo "archivo".' });
    }
    return res.status(400).json({ error: `Error al recibir el archivo: ${err.message}` });
  }
  console.error('Error no controlado:', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
  console.log(`CORS permitido para: ${ORIGENES.join(', ')}`);
});
