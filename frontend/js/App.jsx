import { useCallback, useEffect, useRef, useState } from 'react';
import { eliminarArchivo, listarArchivos } from './api.js';
import { idDe } from './utils.js';
import UploadForm from '../components/UploadForm.jsx';
import Gallery from '../components/Gallery.jsx';

export default function App() {
  const [archivos, setArchivos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);
  const [alerta, setAlerta] = useState(null);
  const timer = useRef(null);

  const notify = useCallback((tipo, texto) => {
    setAlerta({ tipo, texto });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAlerta(null), 6000);
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      setArchivos(await listarArchivos());
    } catch (e) {
      setErrorCarga(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  async function borrar(id) {
    try {
      await eliminarArchivo(id);
      setArchivos((prev) => prev.filter((a) => idDe(a) !== id));
      notify('ok', 'Archivo eliminado.');
    } catch (e) {
      notify('error', e.message);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="marca">Media Vault</h1>
          <p>Imágenes, videos y PDF guardados en la nube.</p>
        </div>
        <div className="contador">{archivos.length} archivos</div>
      </header>

      {alerta && (
        <div className={`alerta ${alerta.tipo}`} role={alerta.tipo === 'error' ? 'alert' : 'status'}>
          {alerta.texto}
        </div>
      )}

      <div className="layout">
        <UploadForm onUploaded={cargar} notify={notify} />
        <Gallery
          archivos={archivos}
          cargando={cargando}
          error={errorCarga}
          onReintentar={cargar}
          onDelete={borrar}
        />
      </div>
    </div>
  );
}