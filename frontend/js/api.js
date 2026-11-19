const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

// Debe coincidir con upload.single('archivo') del backend (Rol 2).
export const CAMPO_ARCHIVO = 'archivo';

export async function listarArchivos() {
  const res = await fetch(`${BASE}/api/archivos`);
  if (!res.ok) throw new Error(`No se pudo cargar la galería (${res.status}).`);
  const data = await res.json();
  return Array.isArray(data) ? data : data.archivos || data.data || [];
}

export async function eliminarArchivo(id) {
  const res = await fetch(`${BASE}/api/archivos/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`No se pudo eliminar el archivo (${res.status}).`);
}

// Usa XMLHttpRequest porque fetch no informa el progreso de subida.
export function subirArchivo({ archivo, titulo, subidoPor }, onProgress) {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append(CAMPO_ARCHIVO, archivo);
    fd.append('titulo', titulo);
    fd.append('subidoPor', subidoPor);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/api/archivos`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* respuesta sin JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body);
      else reject(new Error(body.error || body.mensaje || `El servidor respondió ${xhr.status}.`));
    };
    xhr.onerror = () =>
      reject(new Error('No hay conexión con el servidor. Revisa que el backend esté corriendo.'));
    xhr.send(fd);
  });
}