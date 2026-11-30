import { useEffect, useState } from 'react';
import {
  listarMisNotificaciones,
  marcarNotificacionComoLeida,
} from '../services/notificaciones.js';

export default function NotificacionesPanel() {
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
  }, []);

  async function handleMarcarLeida(id) {
    setError('');
    setMarcandoId(id);
    try {
      const actualizada = await marcarNotificacionComoLeida(id);
      setNotificaciones((prev) =>
        prev.map((aviso) => (aviso.id === id ? actualizada : aviso))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setMarcandoId(null);
    }
  }

  const sinLeer = notificaciones.filter((n) => !n.leida).length;

  return (
    <section>
      <h3>Bandeja de notificaciones ({sinLeer} sin leer)</h3>
      <button type="button" onClick={cargarNotificaciones} disabled={loading}>
        {loading ? 'Actualizando...' : 'Actualizar avisos'}
      </button>

      {error && <p role="alert">{error}</p>}

      {!loading && notificaciones.length === 0 ? (
        <p>No tienes notificaciones por ahora.</p>
      ) : (
        <ul>
          {notificaciones.map((aviso) => (
            <li key={aviso.id}>
              <strong>{aviso.titulo}</strong> —{' '}
              <span>{aviso.leida ? 'Leída' : 'No leída'}</span>
              <p>{aviso.mensaje}</p>
              <small>Fecha: {aviso.created_at}</small>
              {!aviso.leida && (
                <div>
                  <button
                    type="button"
                    onClick={() => handleMarcarLeida(aviso.id)}
                    disabled={marcandoId === aviso.id}
                  >
                    {marcandoId === aviso.id ? 'Guardando...' : 'Marcar como leída'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}