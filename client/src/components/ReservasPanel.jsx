import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { turnosUniversidad } from '../../../shared/horarioUniversidad.mjs';
import { consultarReservas } from '../services/reservas.js';
import { consultarHorario } from '../services/horarios.js';
import { CalendarioSemana } from './CalendarioPanel.jsx';

import { hoyEcuador } from '../services/fechaEcuador.js';

const badgePorEstado = {
  Aprobada: 'badge-success',
  Pendiente: 'badge-warning',
  Rechazada: 'badge-danger',
  Cancelada: 'badge-neutral',
};

const pasos = ['Laboratorio y fecha', 'Horario', 'Equipo'];

export default function ReservasPanel({ docente, franjaInicial }) {
  const [laboratorios, setLaboratorios] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [laboratorio, setLaboratorio] = useState(franjaInicial?.laboratorio || '');
  const [fecha, setFecha] = useState(franjaInicial?.fecha || '');
  const [turno, setTurno] = useState(franjaInicial?.inicio >= turnosUniversidad[1].inicio ? 1 : 0);
  const [desde, setDesde] = useState(franjaInicial?.inicio || '');
  const [hasta, setHasta] = useState(franjaInicial?.fin || '');
  const [paso, setPaso] = useState(!docente && franjaInicial ? 1 : 0);
  const [equipos, setEquipos] = useState([]);
  const [equipoId, setEquipoId] = useState(null);
  const [agenda, setAgenda] = useState(null);
  const [revision, setRevision] = useState(0);
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const { inicio, fin } = turnosUniversidad[turno];
  const claveAgenda = laboratorio + ':' + fecha + ':' + revision;
  const agendaActual = agenda?.clave === claveAgenda ? agenda : null;
  const dias = agendaActual?.dias ?? [];
  const dia = dias.find(d => d.fecha === fecha);
  const nombreLaboratorio = laboratorios.find(lab => String(lab.id) === laboratorio)?.nombre;

  async function refrescarReservasYAgenda(forzarAgenda = false) {
    const historial = await consultarReservas();
    setReservas(historial);
    if (forzarAgenda || (laboratorio && fecha)) {
      setRevision(n => n + 1);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('labreserva_token');
    Promise.all([getLaboratorios(token), consultarReservas()])
      .then(([labs, historial]) => {
        setLaboratorios(labs.filter(lab => lab.estado === 'disponible'));
        setReservas(historial);
      })
      .catch(err => setError(err.message))
      .finally(() => setOcupado(false));
  }, []);

  useEffect(() => {
    if (!laboratorio || !fecha) return;
    let vigente = true;
    consultarHorario(laboratorio, 'calendario?' + new URLSearchParams({ fecha }))
      .then(lista => { if (vigente) setAgenda({ clave: claveAgenda, dias: lista }); })
      .catch(err => { if (vigente) setAgenda({ clave: claveAgenda, error: err.message }); });
    return () => { vigente = false; };
  }, [laboratorio, fecha, claveAgenda]);

  useEffect(() => {
    function alRecuperarFoco() {
      if (document.visibilityState !== 'visible') return;
      consultarReservas()
        .then(historial => {
          setReservas(historial);
          if (laboratorio && fecha) {
            setRevision(n => n + 1);
          }
        })
        .catch(() => { });
    }

    window.addEventListener('focus', alRecuperarFoco);
    document.addEventListener('visibilitychange', alRecuperarFoco);
    return () => {
      window.removeEventListener('focus', alRecuperarFoco);
      document.removeEventListener('visibilitychange', alRecuperarFoco);
    };
  }, [laboratorio, fecha]);

  function cambiarLugar(campo, valor) {
    campo(valor);
    setDesde('');
    setHasta('');
    setEquipoId(null);
    setError('');
    setMensaje('');
  }

  function elegirFranja(fechaDia, franja) {
    setFecha(fechaDia);
    setTurno(franja.inicio >= turnosUniversidad[1].inicio ? 1 : 0);
    setDesde(franja.inicio);
    setHasta(franja.fin);
    setEquipoId(null);
    setError('');
    if (!docente) setPaso(1);
    document.getElementById('reserva-inicio')?.focus();
  }

  function datosFranja() {
    return { laboratorio_id: Number(laboratorio), fecha, hora_inicio: desde, hora_fin: hasta };
  }

  async function guardar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    if (!docente && paso === 0) {
      setPaso(1);
      return;
    }
    if (desde >= hasta) {
      setError('La hora final debe ser posterior a la inicial.');
      return;
    }

    setOcupado(true);
    setError('');
    setMensaje('');
    try {
      const franja = datosFranja();
      if (!docente && paso === 1) {
        const consulta = new URLSearchParams(franja);
        setEquipos(await consultarReservas('/equipos/disponibles?' + consulta));
        setEquipoId(null);
        setPaso(2);
        return;
      }
      const detalle = docente ? Object.fromEntries(new FormData(formulario)) : { equipo_id: equipoId };
      const reserva = await consultarReservas('', 'POST', { ...franja, ...detalle });
      setMensaje('Reserva guardada. Estado: ' + reserva.estado);
      formulario.reset();
      setLaboratorio('');
      setFecha('');
      setDesde('');
      setHasta('');
      setEquipoId(null);
      setPaso(0);
      setTurno(0);
      await refrescarReservasYAgenda(true);
    } catch (err) {
      setError(err.message);
      if (!docente && paso === 2) {
        setEquipoId(null);
        setRevision(n => n + 1);
        setPaso(1);
      }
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
      await refrescarReservasYAgenda(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  const mostrarHorario = docente || paso === 1;
  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>{docente ? 'Solicitar un laboratorio' : 'Reservar un equipo'}</h3>
      </div>

      {!docente && <ol className="reserva-pasos" aria-label="Pasos de la reserva">
        {pasos.map((nombre, i) => <li key={nombre} aria-current={paso === i ? 'step' : undefined}>{nombre}</li>)}
      </ol>}

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}

      <form className="reserva-form" onSubmit={guardar}>
        <fieldset className="form-fieldset" disabled={ocupado}>
          <legend>{docente ? 'Datos de la solicitud' : pasos[paso]}</legend>
          {(docente || paso === 0) && <div className="form-grid">
            <div className="field">
              <label htmlFor="reserva-lab">Laboratorio</label>
              <select id="reserva-lab" required value={laboratorio} onChange={e => cambiarLugar(setLaboratorio, e.target.value)}>
                <option value="">Selecciona un laboratorio</option>
                {laboratorios.map(lab => <option key={lab.id} value={lab.id}>{lab.nombre}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="reserva-fecha">Fecha</label>
              <input id="reserva-fecha" type="date" min={hoyEcuador()} value={fecha}
                onChange={e => cambiarLugar(setFecha, e.target.value)} required />
            </div>
          </div>}

          {!docente && paso > 0 && <p className="reserva-resumen">
            <strong>{nombreLaboratorio}</strong> · {fecha}{paso === 2 && ' · ' + desde + '–' + hasta}
          </p>}

          {laboratorio && fecha && <>
            {agendaActual?.error && <p role="alert">{agendaActual.error}</p>}
            {!agendaActual && <p role="status">Consultando el horario del laboratorio…</p>}
            {dia && (docente || paso < 2) && <section className="reserva-horario-dia">
              <h4>Horario del día elegido · {fecha}</h4>
              {dia.franjas.length ? <ul>{dia.franjas.map(franja => <li key={franja.inicio}>
                <strong>{franja.inicio}–{franja.fin}</strong> · {franja.estado}
                {franja.detalle && ' · ' + franja.detalle}
              </li>)}</ul> : <p>Sin atención programada para este día.</p>}
            </section>}
          </>}

          {mostrarHorario && laboratorio && fecha && <>
            <div className="form-grid form-grid-time">
              <div className="field">
                <label htmlFor="reserva-turno">Turno</label>
                <select id="reserva-turno" value={turno} onChange={e => {
                  setTurno(Number(e.target.value));
                  setDesde('');
                  setHasta('');
                }}>
                  {turnosUniversidad.map((t, i) => <option key={t.nombre} value={i}>{t.nombre} · {t.inicio}–{t.fin}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="reserva-inicio">Desde</label>
                <input id="reserva-inicio" type="time" min={inicio} max={fin} value={desde}
                  onChange={e => setDesde(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="reserva-fin">Hasta</label>
                <input id="reserva-fin" type="time" min={inicio} max={fin} value={hasta}
                  onChange={e => setHasta(e.target.value)} required />
              </div>
            </div>
            <p className="field-hint">Horario de Ecuador continental.</p>
          </>}

          {docente && <div className="form-stack">
            <div className="field">
              <label htmlFor="reserva-asignatura">Asignatura</label>
              <input id="reserva-asignatura" name="asignatura" required />
            </div>
            <div className="field">
              <label htmlFor="reserva-motivo">Motivo</label>
              <textarea id="reserva-motivo" name="motivo" required />
            </div>
          </div>}

          {!docente && paso === 2 && <>
            {!equipos.some(e => e.disponible) && <p className="empty-state">No hay equipos disponibles para esta franja.</p>}
            <div className="reserva-equipos" role="group" aria-label="Equipos del laboratorio">
              {equipos.map(equipo => <button key={equipo.id} type="button" className="btn-secondary reserva-equipo-opcion"
                disabled={!equipo.disponible} aria-pressed={equipo.id === equipoId} onClick={() => setEquipoId(equipo.id)}>
                <strong>{equipo.codigo}</strong>
                <span>{equipo.tipo}</span>
                <span>{equipo.disponible ? (equipo.id === equipoId ? 'Seleccionado' : 'Disponible')
                  : (equipo.estado === 'operativo' ? 'Ocupado' : 'Fuera de servicio')}</span>
              </button>)}
            </div>
          </>}

          <div className="form-actions">
            {!docente && paso > 0 && <button type="button" className="btn-secondary" onClick={() => {
              setPaso(paso - 1);
              setEquipoId(null);
              setError('');
            }}>Volver</button>}
            <button type="submit" className="btn-primary"
              disabled={!laboratorio || !fecha || (paso === 2 && equipoId === null)}>
              {docente ? 'Enviar solicitud' : ['Continuar', 'Ver equipos', 'Confirmar reserva'][paso]}
            </button>
          </div>
        </fieldset>
      </form>

      {dias.length > 0 && (docente || paso > 0) && <section className="reserva-agenda">
        <h4>Horario semanal de {nombreLaboratorio}</h4>
        <CalendarioSemana dias={dias} fechaElegida={fecha} paraEstudiante={!docente} alElegirFranja={elegirFranja} />
      </section>}

      <hr />

      <div className="section-heading">
        <h3>Mis reservas</h3>
        <p>Revisa el estado de tus solicitudes, horarios asignados y respuestas de Administración.</p>
      </div>

      {!ocupado && !error && !reservas.length && (
        <p className="empty-state">Todavía no tienes reservas.</p>
      )}

      {reservas.length > 0 && (
        <ul className="reservas-list">
          {reservas.map(reserva => {
            const empieza = new Date(reserva.fecha + 'T' + reserva.hora_inicio + ':00-05:00');
            const cancelable = ['Pendiente', 'Aprobada'].includes(reserva.estado) && empieza > new Date();
            const badgeClass = badgePorEstado[reserva.estado] || 'badge-neutral';

            return (
              <li key={reserva.id} className="reserva-card">
                <div className="reserva-card-header">
                  <div className="reserva-title">
                    <strong>{reserva.laboratorio_nombre}</strong>
                    {reserva.equipo_codigo && (
                      <span className="reserva-equipo">Equipo {reserva.equipo_codigo}</span>
                    )}
                  </div>
                  <span className={`badge ${badgeClass}`}>{reserva.estado}</span>
                </div>

                <dl className="reserva-meta">
                  <div>
                    <dt>Fecha</dt>
                    <dd>{reserva.fecha}</dd>
                  </div>
                  <div>
                    <dt>Horario</dt>
                    <dd>{reserva.hora_inicio} – {reserva.hora_fin}</dd>
                  </div>
                  {reserva.asignatura && (
                    <div>
                      <dt>Asignatura</dt>
                      <dd>{reserva.asignatura}</dd>
                    </div>
                  )}
                </dl>

                {reserva.mensaje_admin && (
                  <div className="reserva-respuesta">
                    <span className="reserva-respuesta-label">Respuesta de Administración</span>
                    <p>{reserva.mensaje_admin}</p>
                  </div>
                )}

                {cancelable && (
                  <div className="reserva-actions">
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={ocupado}
                      onClick={() => cancelar(reserva.id)}
                    >
                      Cancelar reserva
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}