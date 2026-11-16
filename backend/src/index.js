import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import archivosRouter from './routes/archivos.routes.js';

// Cargar variables de entorno del archivo .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares básicos
app.use(cors());
app.use(express.json());

// Montar tus rutas del Rol 3 en la ruta base /api
app.use('/api', archivosRouter);

// Ruta de prueba inicial
app.get('/', (req, res) => {
  res.send('Cloud Media Vault API funcionando correctamente 🚀');
});

// Levantar el servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}`);
});