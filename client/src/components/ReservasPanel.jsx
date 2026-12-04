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

function turnoParaHora(hora) {
  return hora && hora >= turnosUniversidad[1].inicio ? 1 : 0;
}

function horaActualEcuador() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Guayaquil',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

function obtenerTramosTurno(dia, turnoInfo) {
  if (!dia) return [{ inicio: turnoInfo.inicio, fin: turnoInfo.fin }];
  return dia.franjas
    .filter(f => f.estado !== 'Bloqueada')
    .map(f => ({
      inicio: f.inicio > turnoInfo.inicio ? f.inicio : turnoInfo.inicio,
      fin: f.fin < turnoInfo.fin ? f.fin : turnoInfo.fin,
    }))
    .filter(t => t.inicio < t.fin);
}

function generarOpcionesHoras(tramos, limiteInferior) {
  const horas = new Set();
  for (const tramo of tramos) {
    const inicioEfectivo = limiteInferior && limiteInferior > tramo.inicio ? limiteInferior : tramo.inicio;
    if (inicioEfectivo >= tramo.fin) continue;
    horas.add(inicioEfectivo);
    const [hIni, mIni] = inicioEfectivo.split(':').map(Number);
    const [hFin, mFin] = tramo.fin.split(':').map(Number);
    let minutos = Math.ceil((hIni * 60 + mIni + 1) / 30) * 30;
    const finMinutos = hFin * 60 + mFin;
    while (minutos < finMinutos) {
      const hh = String(Math.floor(minutos / 60)).padStart(2, '0');
      const mm = String(minutos % 60).padStart(2, '0');
      horas.add(`${hh}:${mm}`);
      minutos += 30;
    }
    horas.add(tramo.fin);
  }
  return Array.from(horas).sort();
}

function validarRangoTurno(desde, hasta, turno, minHora, maxHora, hayTramos) {
  const turnoInfo = turnosUniversidad[turno];
  if (!hayTramos) {
    const otroTurno = turnosUniversidad[turno === 0 ? 1 : 0].nombre;
    return `Este laboratorio no tiene atención disponible en el turno ${turnoInfo.nombre} para esta fecha. Prueba cambiar al turno ${otroTurno} o elegir otra fecha.`;
  }
  if (!desde && !hasta) return '';

  if (turno === 0) {
    if ((desde && desde >= turnosUniversidad[1].inicio) || (hasta && hasta > turnosUniversidad[0].fin)) {
      return `La reserva de mañana debe terminar a las ${maxHora} como máximo. Para reservar desde las ${turnosUniversidad[1].inicio}, cambia al turno Tarde.`;
    }
    if (desde && desde < minHora) {
      return `En el turno Mañana este laboratorio atiende desde las ${minHora}.`;
    }
    if (hasta && hasta > maxHora) {
      return `En el turno Mañana este laboratorio atiende hasta las ${maxHora} como máximo.`;
    }
  } else {
    if ((desde && desde < turnosUniversidad[1].inicio) || (hasta && hasta <= turnosUniversidad[0].fin)) {
      return `La reserva de tarde debe empezar desde las ${minHora}. Para reservar antes de las ${turnosUniversidad[0].fin}, cambia al turno Mañana.`;
    }
    if (desde && desde < minHora) {
      return `En el turno Tarde este laboratorio atiende desde las ${minHora}.`;
    }
    if (hasta && hasta > maxHora) {
      return `En el turno Tarde este laboratorio cierra a las ${maxHora} en esta fecha.`;
    }
  }

  if (desde && hasta && desde >= hasta) {
    return 'La hora final debe ser posterior a la inicial.';
  }
  return '';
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

  const tramosTurno = obtenerTramosTurno(dia, turnoInfo);
  const hayTramos = !dia || tramosTurno.length > 0;
  const minHora = tramosTurno.length ? tramosTurno[0].inicio : turnoInfo.inicio;
  const maxHora = tramosTurno.length ? tramosTurno[tramosTurno.length - 1].fin : turnoInfo.fin;
  const limiteHoy = fecha === hoyEcuador() ? horaActualEcuador() : '';
  const opcionesHoras = generarOpcionesHoras(tramosTurno, limiteHoy);
  const opcionesDesde = opcionesHoras.filter(h => h < maxHora);
  const opcionesHasta = opcionesHoras.filter(h => h > (desde || minHora));
  const avisoHorario = validarRangoTurno(desde, hasta, turno, minHora, maxHora, hayTramos);

  const guiaTurno = !hayTramos
    ? ''
    : turno === 0
      ? `Turno Mañana: atiende de ${minHora} a ${maxHora}. La reserva de mañana debe terminar a las ${maxHora} como máximo; para reservar desde las ${turnosUniversidad[1].inicio}, cambia al turno Tarde.`
      : `Turno Tarde: este laboratorio atiende de ${minHora} a ${maxHora} en esta fecha. Para reservar antes de las ${turnosUniversidad[0].fin}, cambia al turno Mañana.`;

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
    if (avisoHorario) {
      setError(avisoHorario);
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
                  min={minHora}
                  max={maxHora}
                  list="reserva-horas-desde"
                  value={desde}
                  disabled={!hayTramos}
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
                  min={desde || minHora}
                  max={maxHora}
                  list="reserva-horas-hasta"
                  value={hasta}
                  disabled={!hayTramos}
                  onChange={e => { setHasta(e.target.value); setError(''); }}
                  required
                />
                <datalist id="reserva-horas-hasta">
                  {opcionesHasta.map(h => <option key={h} value={h} />)}
                </datalist>
              </div>
            </div>
            {avisoHorario && <p role="alert">{avisoHorario}</p>}
            {guiaTurno && <p className="field-hint">{guiaTurno}</p>}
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
              disabled={!laboratorio || !fecha || (mostrarHorario && (!hayTramos || Boolean(avisoHorario))) || (paso === 2 && equipoId === null)}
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