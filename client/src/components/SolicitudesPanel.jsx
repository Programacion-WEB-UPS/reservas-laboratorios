import { useEffect, useState } from 'react';
import { consultarReservas } from '../services/reservas.js';

export default function SolicitudesPanel() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    consultarReservas('/pendientes')
      .then(setSolicitudes)
      .catch(err => setError(err.message))
      .finally(() => setOcupado(false));
  }, []);

  async function decidir(evento, id) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = Object.fromEntries(new FormData(formulario));
    setOcupado(true);
    setError('');
    setMensaje('');
    try {
      const resultado = await consultarReservas('/' + id + '/decision', 'PATCH', datos);
      setSolicitudes(lista => lista.filter(solicitud => solicitud.id !== id));
      setMensaje('Solicitud #' + id + ': ' + resultado.estado);
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Solicitudes pendientes</h3>
        <p>Revisa las solicitudes enviadas por docentes y registra tu decisión con un mensaje claro.</p>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}

      {!ocupado && !error && !solicitudes.length && (
        <p className="empty-state">No hay solicitudes pendientes.</p>
      )}

      {solicitudes.length > 0 && (
        <div className="solicitudes-list">
          {solicitudes.map(solicitud => {
            const estadoId = `solicitud-estado-${solicitud.id}`;
            const mensajeId = `solicitud-mensaje-${solicitud.id}`;

            return (
              <form
                key={solicitud.id}
                className="solicitud-card"
                onSubmit={evento => decidir(evento, solicitud.id)}
              >
                <fieldset className="form-fieldset" disabled={ocupado}>
                  <legend className="solicitud-legend">
                    {solicitud.laboratorio_nombre} · {solicitud.docente_nombre}
                  </legend>

                  <div className="solicitud-header">
                    <span className="solicitud-id">Solicitud #{solicitud.id}</span>
                    <span className="badge badge-warning">Pendiente</span>
                  </div>

                  <dl className="reserva-meta">
                    <div>
                      <dt>Fecha</dt>
                      <dd>{solicitud.fecha}</dd>
                    </div>
                    <div>
                      <dt>Horario</dt>
                      <dd>{solicitud.hora_inicio} – {solicitud.hora_fin}</dd>
                    </div>
                    <div>
                      <dt>Asignatura</dt>
                      <dd>{solicitud.asignatura}</dd>
                    </div>
                  </dl>

                  <div className="solicitud-motivo">
                    <span className="reserva-respuesta-label">Motivo del docente</span>
                    <p>{solicitud.motivo}</p>
                  </div>

                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor={estadoId}>Decisión</label>
                      <select id={estadoId} name="estado" required defaultValue="">
                        <option value="">Selecciona una decisión</option>
                        <option value="Aprobada">Aprobar</option>
                        <option value="Rechazada">Rechazar</option>
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor={mensajeId}>Mensaje para el docente</label>
                      <textarea
                        id={mensajeId}
                        name="mensaje"
                        placeholder="Indica el motivo de la aprobación o rechazo"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button type="submit" className="btn-primary">
                      Guardar decisión
                    </button>
                  </div>
                </fieldset>
              </form>
            );
          })}
        </div>
      )}
    </section>
  );
}