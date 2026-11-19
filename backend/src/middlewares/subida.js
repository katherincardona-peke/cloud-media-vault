import multer from 'multer';

export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB (límite sugerido por el enunciado)

// MIME permitido -> categoría guardada en BD y extensión del nombre generado.
// Debe coincidir con TIPOS_PERMITIDOS de frontend/js/utils.js.
export const TIPOS_PERMITIDOS = {
  'image/jpeg': { categoria: 'imagen', extension: '.jpg' },
  'image/png': { categoria: 'imagen', extension: '.png' },
  'image/webp': { categoria: 'imagen', extension: '.webp' },
  'image/gif': { categoria: 'imagen', extension: '.gif' },
  'video/mp4': { categoria: 'video', extension: '.mp4' },
  'video/webm': { categoria: 'video', extension: '.webm' },
  'application/pdf': { categoria: 'pdf', extension: '.pdf' },
};

// El archivo queda en memoria (Buffer) solo mientras se reenvía a Supabase.
// El nombre del campo debe ser "archivo" (CAMPO_ARCHIVO en frontend/js/api.js).
export const recibirArchivo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
}).single('archivo');

const empiezaCon = (buf, bytes, desde = 0) =>
  buf.length >= desde + bytes.length && bytes.every((b, i) => buf[desde + i] === b);
const ascii = (texto) => [...texto].map((c) => c.charCodeAt(0));

// Firmas ("magic bytes") de cada formato: no basta con confiar en el
// Content-Type que envía el cliente (OWASP File Upload Cheat Sheet).
const FIRMAS = {
  'image/jpeg': (b) => empiezaCon(b, [0xff, 0xd8, 0xff]),
  'image/png': (b) => empiezaCon(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/gif': (b) => empiezaCon(b, ascii('GIF8')),
  'image/webp': (b) => empiezaCon(b, ascii('RIFF')) && empiezaCon(b, ascii('WEBP'), 8),
  'video/mp4': (b) => empiezaCon(b, ascii('ftyp'), 4),
  'video/webm': (b) => empiezaCon(b, [0x1a, 0x45, 0xdf, 0xa3]),
  'application/pdf': (b) => empiezaCon(b, ascii('%PDF')),
};

/** Devuelve un mensaje de error si el archivo no es válido, o null si lo es. */
export function validarArchivo(file) {
  if (!file) return 'No se recibió ningún archivo en el campo "archivo".';
  if (file.size === 0) return 'El archivo está vacío.';
  if (!TIPOS_PERMITIDOS[file.mimetype]) {
    return 'Formato no permitido. Usa JPG, PNG, WEBP, GIF, MP4, WEBM o PDF.';
  }
  if (!FIRMAS[file.mimetype](file.buffer)) {
    return 'El contenido del archivo no corresponde a su formato declarado.';
  }
  return null;
}
