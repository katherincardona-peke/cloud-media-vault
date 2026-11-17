import { useEffect, useRef, useState } from 'react';
import { subirArchivo } from '../js/api.js';
import { formatBytes, validarArchivo } from '../js/utils.js';

export default function UploadForm({ onUploaded, notify }) {
  const [archivo, setArchivo] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [progreso, setProgreso] = useState(0);
  const [subiendo, setSubiendo] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [preview, setPreview] = useState(null);
  const inputRef = useRef(null);

  // Vista previa local antes de enviar (imagen o video).
  useEffect(() => {
    if (!archivo || archivo.type === 'application/pdf') {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(archivo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  function elegir(f) {
    if (!f) return;
    const error = validarArchivo(f);
    if (error) {
      notify('error', error);
      return;
    }
    setArchivo(f);
    if (!titulo) setTitulo(f.name.replace(/\.[^.]+$/, ''));
  }

  function soltar(e) {
    e.preventDefault();
    setArrastrando(false);
    if (!subiendo) elegir(e.dataTransfer.files[0]);
  }

  async function enviar(e) {
    e.preventDefault();
    if (!archivo) return notify('error', 'Selecciona un archivo antes de subir.');
    if (!titulo.trim()) return notify('error', 'Escribe un título para el archivo.');

    setSubiendo(true);
    setProgreso(0);
    try {
      await subirArchivo(
        { archivo, titulo: titulo.trim(), subidoPor: autor.trim() || 'anonimo' },
        setProgreso
      );
      notify('ok', 'Archivo subido correctamente.');
      setArchivo(null);
      setTitulo('');
      if (inputRef.current) inputRef.current.value = '';
      onUploaded();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setSubiendo(false);
    }
  }

  const abrirSelector = () => !subiendo && inputRef.current?.click();

  return (
    <form className="panel panel-upload" onSubmit={enviar}>
      <h2>Subir archivo</h2>

      <div
        className={`dropzone ${arrastrando ? 'activa' : ''}`}
        role="button"
        tabIndex={0}
        onClick={abrirSelector}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), abrirSelector())}
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={soltar}
      >
        <strong>Arrastra un archivo aquí o haz clic para elegirlo</strong>
        <small>JPG, PNG, WEBP, GIF, MP4, WEBM o PDF. Máximo 10 MB.</small>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf"
          onChange={(e) => elegir(e.target.files[0])}
        />
      </div>

      {archivo && (
        <>
          {preview && (
            <div className="previa">
              {archivo.type.startsWith('video/')
                ? <video src={preview} muted controls />
                : <img src={preview} alt={`Vista previa de ${archivo.name}`} />}
            </div>
          )}
          <p className="archivo-info">{archivo.name} · {formatBytes(archivo.size)}</p>
        </>
      )}

      <label htmlFor="titulo">Título</label>
      <input id="titulo" type="text" value={titulo} maxLength={120}
        onChange={(e) => setTitulo(e.target.value)} disabled={subiendo} />

      <label htmlFor="autor">Subido por</label>
      <input id="autor" type="text" value={autor} maxLength={60} placeholder="Tu nombre"
        onChange={(e) => setAutor(e.target.value)} disabled={subiendo} />

      {subiendo && (
        <div className="progreso">
          <div className="barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso}>
            <div style={{ width: `${progreso}%` }} />
          </div>
          <p>{progreso < 100 ? `Subiendo… ${progreso}%` : 'Guardando en la nube…'}</p>
        </div>
      )}

      <button className="btn btn-block" type="submit" disabled={subiendo || !archivo}>
        {subiendo ? <><span className="spinner" aria-hidden="true" /> Subiendo</> : 'Subir archivo'}
      </button>
    </form>
  );
}