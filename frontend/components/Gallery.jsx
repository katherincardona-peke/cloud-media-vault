import { useMemo, useState } from 'react';
import { categoria, fechaCorta, formatBytes, idDe } from '../js/utils.js';

const FILTROS = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'imagen', texto: 'Imágenes' },
  { valor: 'video', texto: 'Videos' },
  { valor: 'pdf', texto: 'PDF' },
];

function Tarjeta({ archivo, onDelete }) {
  const [borrando, setBorrando] = useState(false);
  const tipo = categoria(archivo);
  const id = idDe(archivo);

  async function borrar() {
    if (!window.confirm(`¿Eliminar "${archivo.titulo}"? Se borrará de la nube y de la base de datos.`)) return;
    setBorrando(true);
    await onDelete(id);
    setBorrando(false);
  }

  return (
    <article className="card" data-tipo={tipo}>
      <div className="card-media">
        {tipo === 'imagen' && <img src={archivo.url} alt={archivo.titulo} loading="lazy" />}
        {tipo === 'video' && <video src={archivo.url} controls preload="metadata" />}
        {tipo === 'pdf' && (
          <a className="pdf" href={archivo.url} target="_blank" rel="noreferrer">
            <strong>PDF</strong>
            <span>Abrir documento</span>
          </a>
        )}
        {tipo === 'otro' && <span className="meta">Sin vista previa</span>}
      </div>
      <div className="card-body">
        <h3>{archivo.titulo}</h3>
        <p className="tipo">{tipo}</p>
        <p className="meta">{formatBytes(archivo.tamanoBytes)}</p>
        <p className="meta">Subido el {fechaCorta(archivo.fechaSubida)} por {archivo.subidoPor || 'anonimo'}</p>
        <div className="card-actions">
          <button className="btn btn-ghost" onClick={borrar} disabled={borrando}>
            {borrando ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Gallery({ archivos, cargando, error, onReintentar, onDelete }) {
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return archivos.filter(
      (a) =>
        (filtro === 'todos' || categoria(a) === filtro) &&
        (!q || String(a.titulo || '').toLowerCase().includes(q))
    );
  }, [archivos, filtro, busqueda]);

  return (
    <section className="panel" aria-labelledby="titulo-galeria">
      <h2 id="titulo-galeria">Galería ({visibles.length})</h2>

      <div className="filtros">
        <input type="text" placeholder="Buscar por título" aria-label="Buscar por título"
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <div className="chips">
          {FILTROS.map((f) => (
            <button key={f.valor} type="button" className="chip"
              aria-pressed={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
              {f.texto}
            </button>
          ))}
        </div>
      </div>

      {cargando && <p className="vacio"><span className="spinner" aria-hidden="true" /> Cargando archivos…</p>}

      {!cargando && error && (
        <div className="vacio">
          <p>{error}</p>
          <button className="btn" onClick={onReintentar}>Reintentar</button>
        </div>
      )}

      {!cargando && !error && archivos.length === 0 && (
        <p className="vacio">La bóveda está vacía. Arrastra tu primer archivo al recuadro de subida.</p>
      )}

      {!cargando && !error && archivos.length > 0 && visibles.length === 0 && (
        <p className="vacio">Ningún archivo coincide con la búsqueda o el filtro.</p>
      )}

      <div className="grid">
        {visibles.map((a) => <Tarjeta key={idDe(a)} archivo={a} onDelete={onDelete} />)}
      </div>
    </section>
  );
}