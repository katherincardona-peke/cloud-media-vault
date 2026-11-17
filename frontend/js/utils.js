export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const TIPOS_PERMITIDOS = {
  'image/jpeg': 'imagen',
  'image/png': 'imagen',
  'image/webp': 'imagen',
  'image/gif': 'imagen',
  'video/mp4': 'video',
  'video/webm': 'video',
  'application/pdf': 'pdf',
};

export function formatBytes(n) {
  if (n === null || n === undefined) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function validarArchivo(f) {
  if (!TIPOS_PERMITIDOS[f.type]) {
    return 'Formato no permitido. Usa JPG, PNG, WEBP, GIF, MP4, WEBM o PDF.';
  }
  if (f.size > MAX_BYTES) {
    return `El archivo pesa ${formatBytes(f.size)}. El máximo es 10 MB.`;
  }
  return null;
}

// Funciona si el backend guarda "imagen/video/pdf" o el MIME completo.
export function categoria(a) {
  const t = String(a.tipoArchivo || a.mimeType || '').toLowerCase();
  if (t.includes('image') || t.includes('imagen')) return 'imagen';
  if (t.includes('video')) return 'video';
  if (t.includes('pdf')) return 'pdf';
  return 'otro';
}

export const idDe = (a) => a.id ?? a._id;

export function fechaCorta(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}