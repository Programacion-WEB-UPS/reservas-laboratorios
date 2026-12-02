import { useEffect, useState } from 'react';
import {
  listarMisNotificaciones,
  marcarNotificacionComoLeida,
} from '../services/notificaciones.js';

export default function NotificacionesPanel({ totalNoLeidas, alCambiarAvisos }) {
  const [notificaciones, setNotificaciones] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [marcandoId, setMarcandoId] = useState(null);

  async function cargarNotificaciones() {
    setError('');
    setLoading(true);
    try {
      const lista = await listarMisNotificaciones();
      setNotificaciones(lista);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarNotificaciones();
  }, [totalNoLeidas]);

  async function handleMarcarLeida(id) {
    setError('');
    setMarcandoId(id);
    try {
      const actualizada = await marcarNotificacionComoLeida(id);
      setNotificaciones((prev) =>
        prev.map((aviso) => (aviso.id === id ? actualizada : aviso))
      );
      alCambiarAvisos();
    } catch (err) {
      setError(err.message);
    } finally {
      setMarcandoId(null);
    }
  }

  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  return (
    <section className="panel-section">
      <div className="gestion-toolbar">
        <div className="section-heading">
          <div className="gestion-toolbar-title">
            <h3>Bandeja de notificaciones</h3>
            <span className={sinLeer > 0 ? 'badge badge-info' : 'badge badge-neutral'}>
              {sinLeer} sin leer
            </span>
          </div>
          <p>Consulta los avisos sobre tus reservas e incidencias y marca como leídos los que ya revisaste.</p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={cargarNotificaciones}
          disabled={loading}
        >
          {loading ? 'Actualizando...' : 'Actualizar avisos'}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {loading && <p className="empty-state">Cargando notificaciones...</p>}

      {!loading && notificaciones.length === 0 && (
        <p className="empty-state">No tienes notificaciones por ahora.</p>
      )}

      {!loading && notificaciones.length > 0 && (
        <ul className="avisos-list">
          {notificaciones.map((aviso) => (
            <li
              key={aviso.id}
              className={`aviso-card ${aviso.leida ? 'is-read' : 'is-unread'}`}
            >
              <div className="aviso-header">
                <strong>{aviso.titulo}</strong>
                <span className={aviso.leida ? 'badge badge-neutral' : 'badge badge-info'}>
                  {aviso.leida ? 'Leído' : 'No leído'}
                </span>
              </div>

              <p className="aviso-mensaje">{aviso.mensaje}</p>

              <div className="aviso-footer">
                <small className="aviso-fecha">Fecha: {aviso.created_at}</small>
                {!aviso.leida && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleMarcarLeida(aviso.id)}
                    disabled={marcandoId !== null || loading}
                  >
                    {marcandoId === aviso.id ? 'Guardando...' : 'Marcar como leída'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}