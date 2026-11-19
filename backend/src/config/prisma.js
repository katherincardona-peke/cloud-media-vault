import { PrismaClient } from '@prisma/client';

// Una sola instancia para toda la app (evita abrir conexiones de más en Neon).
export const prisma = new PrismaClient();
