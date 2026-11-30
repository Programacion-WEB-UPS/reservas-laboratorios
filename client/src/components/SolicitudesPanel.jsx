import { useEffect, useState } from 'react';
import { consultarReservas } from '../services/reservas.js';

export default function SolicitudesPanel() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    consultarReservas('/pendientes').then(setSolicitudes)
      .catch(err => setError(err.message)).finally(() => setOcupado(false));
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
    <section>
      <h3>Solicitudes pendientes</h3>
      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {!ocupado && !error && !solicitudes.length && <p>No hay solicitudes pendientes.</p>}
      {solicitudes.map(solicitud => (
        <form key={solicitud.id} onSubmit={evento => decidir(evento, solicitud.id)}>
          <fieldset disabled={ocupado}>
            <legend>{solicitud.laboratorio_nombre} · {solicitud.docente_nombre}</legend>
            <p>{solicitud.fecha} · {solicitud.hora_inicio}–{solicitud.hora_fin}</p>
            <p>Asignatura: {solicitud.asignatura}</p>
            <p>Motivo: {solicitud.motivo}</p>
            <p><label>Decisión <select name="estado" required defaultValue="">
              <option value="">Selecciona una decisión</option>
              <option value="Aprobada">Aprobar</option>
              <option value="Rechazada">Rechazar</option>
            </select></label></p>
            <p><label>Mensaje para el docente <textarea name="mensaje" required /></label></p>
            <button>Guardar decisión</button>
          </fieldset>
        </form>
      ))}
    </section>
  );
}
