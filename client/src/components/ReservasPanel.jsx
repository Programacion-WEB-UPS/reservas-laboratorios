import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarReservas } from '../services/reservas.js';

export default function ReservasPanel({ docente }) {
  const [laboratorios, setLaboratorios] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [laboratorio, setLaboratorio] = useState('');
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('labreserva_token');
    Promise.all([getLaboratorios(token), consultarReservas(), docente ? [] : consultarReservas('/equipos')])
      .then(([labs, historial, equiposDisponibles]) => {
        setLaboratorios(labs.filter(lab => lab.estado === 'disponible'));
        setReservas(historial);
        setEquipos(equiposDisponibles);
      })
      .catch(err => setError(err.message))
      .finally(() => setOcupado(false));
  }, [docente]);

  async function guardar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = Object.fromEntries(new FormData(formulario));
    datos.laboratorio_id = Number(laboratorio);
    if (!docente) datos.equipo_id = Number(datos.equipo_id);
    setOcupado(true);
    setError('');
    setMensaje('');
    try {
      const reserva = await consultarReservas('', 'POST', datos);
      setMensaje('Reserva guardada. Estado: ' + reserva.estado);
      formulario.reset();
      setLaboratorio('');
      setReservas(await consultarReservas());
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  async function cancelar(id) {
    if (!window.confirm('¿Cancelar esta reserva?')) return;
    setOcupado(true);
    setError('');
    setMensaje('');
    try {
      await consultarReservas('/' + id + '/cancelar', 'PATCH');
      setMensaje('Reserva cancelada.');
      setReservas(await consultarReservas());
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  const opciones = equipos.filter(equipo => String(equipo.laboratorio_id) === laboratorio);

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>{docente ? 'Solicitar un laboratorio' : 'Reservar un equipo'}</h3>
        <p>
          {docente
            ? 'Completa los datos de tu clase o práctica para enviar la solicitud a Administración.'
            : 'Selecciona un laboratorio disponible y un equipo operativo dentro del horario de atención.'}
        </p>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}

      <form className="reserva-form" onSubmit={guardar}>
        <fieldset className="form-fieldset" disabled={ocupado}>
          <legend>Datos de la reserva</legend>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="reserva-lab">Laboratorio</label>
              <select
                id="reserva-lab"
                required
                value={laboratorio}
                onChange={e => setLaboratorio(e.target.value)}
              >
                <option value="">Selecciona un laboratorio</option>
                {laboratorios.map(lab => (
                  <option key={lab.id} value={lab.id}>{lab.nombre}</option>
                ))}
              </select>
            </div>

            {!docente && (
              <div className="field">
                <label htmlFor="reserva-equipo">Equipo</label>
                <select
                  key={laboratorio}
                  id="reserva-equipo"
                  name="equipo_id"
                  required
                  disabled={!opciones.length}
                >
                  <option value="">Selecciona un equipo</option>
                  {opciones.map(equipo => (
                    <option key={equipo.id} value={equipo.id}>
                      {equipo.codigo} · {equipo.tipo}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-grid form-grid-time">
            <div className="field">
              <label htmlFor="reserva-fecha">Fecha</label>
              <input id="reserva-fecha" type="date" name="fecha" required />
            </div>

            <div className="field">
              <label htmlFor="reserva-inicio">Desde</label>
              <input id="reserva-inicio" type="time" name="hora_inicio" required />
            </div>

            <div className="field">
              <label htmlFor="reserva-fin">Hasta</label>
              <input id="reserva-fin" type="time" name="hora_fin" required />
            </div>
          </div>

          <p className="field-hint">Horario de Ecuador continental.</p>

          {docente && (
            <div className="form-stack">
              <div className="field">
                <label htmlFor="reserva-asignatura">Asignatura</label>
                <input
                  id="reserva-asignatura"
                  name="asignatura"
                  placeholder="Ej. Programación Web"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reserva-motivo">Motivo</label>
                <textarea
                  id="reserva-motivo"
                  name="motivo"
                  placeholder="Describe brevemente la práctica o actividad"
                  required
                />
              </div>
            </div>
          )}

          {!docente && laboratorio && !opciones.length && (
            <p className="empty-state">Este laboratorio no tiene equipos operativos.</p>
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={!laboratorio || (!docente && !opciones.length)}
            >
              {docente ? 'Enviar solicitud' : 'Reservar equipo'}
            </button>
          </div>
        </fieldset>
      </form>

      <hr />

      <h3>Mis reservas</h3>
      {!ocupado && !error && !reservas.length && <p>Todavía no tienes reservas.</p>}
      <ul>{reservas.map(reserva => {
        const empieza = new Date(reserva.fecha + 'T' + reserva.hora_inicio + ':00-05:00');
        const cancelable = ['Pendiente', 'Aprobada'].includes(reserva.estado) && empieza > new Date();
        return <li key={reserva.id}>
          <strong>{reserva.laboratorio_nombre}</strong>{reserva.equipo_codigo && ' · ' + reserva.equipo_codigo}
          <p>{reserva.fecha} · {reserva.hora_inicio}–{reserva.hora_fin} · {reserva.estado}</p>
          {reserva.asignatura && <p>Asignatura: {reserva.asignatura}</p>}
          {reserva.mensaje_admin && <p>Respuesta de Administración: {reserva.mensaje_admin}</p>}
          {cancelable && <button type="button" disabled={ocupado} onClick={() => cancelar(reserva.id)}>Cancelar reserva</button>}
        </li>;
      })}</ul>
    </section>
  );
}