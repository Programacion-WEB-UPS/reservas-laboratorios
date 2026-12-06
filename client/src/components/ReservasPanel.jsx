import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { turnosUniversidad } from '../../../shared/horarioUniversidad.mjs';
import { consultarReservas } from '../services/reservas.js';
import { consultarHorario } from '../services/horarios.js';
import { CalendarioSemana } from './CalendarioPanel.jsx';
import { fechaHoraEcuador, hoyEcuador } from '../services/fechaEcuador.js';

const badgePorEstado = {
  Aprobada: 'badge-success',
  Pendiente: 'badge-warning',
  Rechazada: 'badge-danger',
  Cancelada: 'badge-neutral',
};

const pasos = ['Laboratorio y fecha', 'Horario', 'Equipo'];

function turnoParaHora(hora) {
  return hora && hora >= turnosUniversidad[1].inicio ? 1 : 0;
}

function obtenerTramosTurno(dia, turno, docente, limiteHoy) {
  const tramos = [];
  const inicioTurno = limiteHoy > turno.inicio ? limiteHoy : turno.inicio;

  // Une los tramos consecutivos sin cruzar un bloqueo ni un cierre.
  for (const franja of dia?.franjas ?? []) {
    const disponible = docente ? franja.estado === 'Libre' : franja.disponibleEquipo;
    if (!disponible) continue;
    const inicio = franja.inicio > inicioTurno ? franja.inicio : inicioTurno;
    const fin = franja.fin < turno.fin ? franja.fin : turno.fin;
    if (inicio >= fin) continue;

    const anterior = tramos.at(-1);
    if (anterior?.fin === inicio) anterior.fin = fin;
    else tramos.push({ inicio, fin });
  }
  return tramos;
}

function generarOpcionesHoras({ inicio, fin }) {
  const horas = [inicio];
  const [hora, minuto] = inicio.split(':').map(Number);
  for (let minutos = Math.ceil((hora * 60 + minuto + 1) / 30) * 30; minutos < 24 * 60; minutos += 30) {
    const hh = String(Math.floor(minutos / 60)).padStart(2, '0');
    const mm = String(minutos % 60).padStart(2, '0');
    const opcion = hh + ':' + mm;
    if (opcion >= fin) break;
    horas.push(opcion);
  }
  return [...horas, fin];
}

export default function ReservasPanel({ docente, franjaInicial }) {
  const [laboratorios, setLaboratorios] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [laboratorio, setLaboratorio] = useState(franjaInicial?.laboratorio || '');
  const [fecha, setFecha] = useState(franjaInicial?.fecha || '');
  const [turno, setTurno] = useState(turnoParaHora(franjaInicial?.inicio));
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

  const turnoInfo = turnosUniversidad[turno];
  const claveAgenda = laboratorio + ':' + fecha + ':' + revision;
  const agendaActual = agenda?.clave === claveAgenda ? agenda : null;
  const dias = agendaActual?.dias ?? [];
  const dia = dias.find(d => d.fecha === fecha);
  const nombreLaboratorio = laboratorios.find(lab => String(lab.id) === laboratorio)?.nombre;

  const hoy = hoyEcuador();
  const siguienteMinuto = fechaHoraEcuador(new Date(Date.now() + 60_000));
  const limiteHoy = fecha === hoy ? (siguienteMinuto.startsWith(hoy) ? siguienteMinuto.slice(11) : '24:00') : '';
  const tramosTurno = obtenerTramosTurno(dia, turnoInfo, docente, limiteHoy);
  const tramoElegido = tramosTurno.find(tramo => desde >= tramo.inicio && desde < tramo.fin);
  const opcionesDesde = tramosTurno.flatMap(tramo => generarOpcionesHoras(tramo).slice(0, -1));
  const opcionesHasta = tramoElegido ? generarOpcionesHoras(tramoElegido).filter(hora => hora > desde) : [];
  const puedeContinuar = Boolean(tramoElegido && hasta > desde && hasta <= tramoElegido.fin);

  let avisoHorario = '';
  if (dia && !tramosTurno.length) {
    avisoHorario = 'No hay horas disponibles en el turno ' + turnoInfo.nombre + '. Elige otro turno o fecha.';
  } else if (dia && desde && !tramoElegido) {
    avisoHorario = 'Elige una hora de inicio dentro de los tramos disponibles.';
  } else if (tramoElegido && hasta && !puedeContinuar) {
    avisoHorario = hasta <= desde ? 'La hora final debe ser posterior a la inicial.'
      : 'La reserva debe terminar a más tardar a las ' + tramoElegido.fin + ' para quedar en el mismo tramo.';
  }

  async function refrescarReservasYAgenda() {
    setRevision(n => n + 1);
    try {
      setReservas(await consultarReservas());
    } catch {
      setError('No se pudo actualizar el historial. Vuelve a abrir Mis reservas.');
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
    if (!franjaInicial) return;
    const turnoFranja = turnoParaHora(franjaInicial.inicio);
    setLaboratorio(franjaInicial.laboratorio || '');
    setFecha(franjaInicial.fecha || '');
    setTurno(turnoFranja);
    setDesde(franjaInicial.inicio || '');
    setHasta(franjaInicial.fin || '');
    setEquipoId(null);
    setError('');
    if (!docente) setPaso(1);
  }, [franjaInicial, docente]);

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

  function cambiarTurno(nuevoTurno) {
    setTurno(nuevoTurno);
    setDesde('');
    setHasta('');
    setEquipoId(null);
    setError('');
  }

  function cambiarDesde(valor) {
    setDesde(valor);
    if (hasta && valor >= hasta) {
      setHasta('');
    }
    setError('');
  }

  function elegirFranja(fechaDia, franja) {
    const turnoFranja = turnoParaHora(franja.inicio);
    const limites = turnosUniversidad[turnoFranja];
    const inicioAjustado = franja.inicio < limites.inicio ? limites.inicio : franja.inicio;
    const finAjustado = franja.fin > limites.fin ? limites.fin : franja.fin;
    setFecha(fechaDia);
    setTurno(turnoFranja);
    setDesde(inicioAjustado);
    setHasta(finAjustado > inicioAjustado ? finAjustado : '');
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
    if (!puedeContinuar) {
      setError(avisoHorario || 'Confirma la hora de inicio y de fin dentro de un tramo disponible.');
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
      setDesde('');
      setHasta('');
      setEquipoId(null);
      setPaso(docente ? 0 : 1);
      await refrescarReservasYAgenda();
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
      await refrescarReservasYAgenda();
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
                <select id="reserva-turno" value={turno} onChange={e => cambiarTurno(Number(e.target.value))}>
                  {turnosUniversidad.map((t, i) => <option key={t.nombre} value={i}>{t.nombre} · {t.inicio}–{t.fin}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="reserva-inicio">Desde</label>
                <input
                  id="reserva-inicio"
                  type="time"
                  min={tramosTurno[0]?.inicio}
                  max={tramosTurno.at(-1)?.fin}
                  list="reserva-horas-desde"
                  value={desde}
                  disabled={!tramosTurno.length}
                  onChange={e => cambiarDesde(e.target.value)}
                  required
                />
                <datalist id="reserva-horas-desde">
                  {opcionesDesde.map(h => <option key={h} value={h} />)}
                </datalist>
              </div>
              <div className="field">
                <label htmlFor="reserva-fin">Hasta</label>
                <input
                  id="reserva-fin"
                  type="time"
                  min={desde}
                  max={tramoElegido?.fin}
                  list="reserva-horas-hasta"
                  value={hasta}
                  disabled={!tramoElegido}
                  onChange={e => { setHasta(e.target.value); setError(''); }}
                  required
                />
                <datalist id="reserva-horas-hasta">
                  {opcionesHasta.map(h => <option key={h} value={h} />)}
                </datalist>
              </div>
            </div>
            {avisoHorario && <p role="alert">{avisoHorario}</p>}
            {tramosTurno.length > 0 && <p className="field-hint">
              Tramos disponibles del turno {turnoInfo.nombre} · {tramosTurno.map(t => t.inicio + '–' + t.fin).join(', ')}
            </p>}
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
            <button
              type="submit"
              className="btn-primary"
              disabled={!laboratorio || !fecha || ((docente || paso > 0) && !puedeContinuar) || (paso === 2 && equipoId === null)}
            >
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