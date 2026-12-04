import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarHorario } from '../services/horarios.js';

import { fechaHoraEcuador, hoyEcuador } from '../services/fechaEcuador.js';

const formatoDia = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});

const estilosEstado = {
  Libre: { item: 'libre', badge: 'badge-success' },
  Reservada: { item: 'reservada', badge: 'badge-info' },
  Bloqueada: { item: 'bloqueada', badge: 'badge-blocked' },
};

export default function CalendarioPanel({ laboratorioId, fechaInicial, revision = 0, alElegirFranja, paraEstudiante = false, accion = 'Reservar' } = {}) {
  const [laboratorios, setLaboratorios] = useState([]);
  const [laboratorioElegido, setLab] = useState('');
  const lab = laboratorioId ?? laboratorioElegido;
  const [fecha, setFecha] = useState(() => fechaInicial || hoyEcuador());
  const [dias, setDias] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [recargaManual, setRecargaManual] = useState(0);
  const [avisoActualizacion, setAvisoActualizacion] = useState('');

  useEffect(() => {
    if (laboratorioId !== undefined) return;
    getLaboratorios(localStorage.getItem('labreserva_token')).then(setLaboratorios).catch(err => setError(err.message));
  }, [laboratorioId]);

  useEffect(() => {
    setError('');
    setAvisoActualizacion('');
    if (!lab || !fecha) {
      setDias([]);
      return;
    }
    if (fecha < hoyEcuador()) {
      setDias([]);
      setError('Selecciona hoy o una fecha futura.');
      return;
    }
    let vigente = true;
    setCargando(true);
    consultarHorario(lab, 'calendario?' + new URLSearchParams({ fecha }))
      .then(datos => { if (vigente) setDias(datos); })
      .catch(err => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [lab, fecha, revision, recargaManual]);

  useEffect(() => {
    if (!lab || !fecha || fecha < hoyEcuador()) return;

    function alRecuperarFoco() {
      if (document.visibilityState === 'visible') {
        setRecargaManual(n => n + 1);
        setAvisoActualizacion('Horario actualizado al recuperar la vista.');
      }
    }

    window.addEventListener('focus', alRecuperarFoco);
    document.addEventListener('visibilitychange', alRecuperarFoco);
    return () => {
      window.removeEventListener('focus', alRecuperarFoco);
      document.removeEventListener('visibilitychange', alRecuperarFoco);
    };
  }, [lab, fecha]);

  function cambiar(campo, valor) {
    setDias([]);
    setError('');
    setAvisoActualizacion('');
    setCargando(false);
    campo(valor);
  }

return (
    <section className="panel-section">
      <div className="section-heading calendario-encabezado">
        <div>
          <h3>Calendario semanal</h3>
          <p>Consulta la disponibilidad por laboratorio y elige una semana para ver tramos libres, reservados y bloqueados.</p>
        </div>
        {lab && fecha && (
          <button
            type="button"
            className="btn-secondary calendario-btn-actualizar"
            disabled={cargando}
            onClick={() => setRecargaManual(n => n + 1)}
          >
            {cargando ? 'Actualizando…' : 'Actualizar semana'}
          </button>
        )}
      </div>

      <div className="form-grid calendario-filtros">
        {laboratorioId === undefined && <div className="field">
          <label htmlFor="calendario-lab">Laboratorio</label>
          <select id="calendario-lab" value={lab} onChange={e => cambiar(setLab, e.target.value)}>
            <option value="">Selecciona un laboratorio</option>
            {laboratorios.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          </select>
        </div>}

        <div className="field">
          <label htmlFor="calendario-fecha">Fecha de la semana</label>
          <input id="calendario-fecha" type="date" min={hoyEcuador()} value={fecha} onChange={e => cambiar(setFecha, e.target.value)} />
        </div>
      </div>

      {avisoActualizacion && <p role="status">{avisoActualizacion}</p>}
      {error && <p role="alert">{error}</p>}
      {cargando && <p role="status">Consultando semana…</p>}

      {!lab && !error && (
        <p className="empty-state">Selecciona un laboratorio para ver su calendario semanal.</p>
      )}

      <CalendarioSemana dias={dias} fechaElegida={fecha} paraEstudiante={paraEstudiante} accion={accion}
        alElegirFranja={alElegirFranja && ((dia, franja) => alElegirFranja({ laboratorio: String(lab), fecha: dia, ...franja }))} />
    </section>
  );
}

export function CalendarioSemana({ dias, fechaElegida, alElegirFranja, paraEstudiante = false, accion = 'Reservar' }) {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 15_000);
    return () => clearInterval(reloj);
  }, []);
  const [hoy, hora] = fechaHoraEcuador(ahora).split(' ');
  const proximoMinuto = fechaHoraEcuador(new Date(ahora.getTime() + 60_000)).slice(11);
  if (dias.length === 0) return null;
  return (
    <>
      <div className="calendario-leyenda-wrap">
        <div className="calendario-leyenda" aria-label="Leyenda de estados del calendario">
          <span className="badge badge-success">Libre</span>
          <span className="badge badge-info">Reservada</span>
          <span className="badge badge-blocked">Bloqueada</span>
          <span className="badge badge-neutral">Pasada</span>
        </div>
      </div>

      <div className="calendario-semana">
        {dias.map(dia => (
          <section className={'calendario-dia' + (dia.fecha === fechaElegida ? ' dia-elegido' : '')
            + (dia.fecha < hoy ? ' dia-pasado' : '')} key={dia.fecha}>
            <h4>{formatoDia.format(new Date(dia.fecha + 'T00:00:00Z'))}</h4>
            {dia.franjas.length ? (
              <ul className="calendario-franjas">
                {dia.franjas.map(f => {
                  const pasada = dia.fecha < hoy || (dia.fecha === hoy && f.fin <= hora);
                  const inicio = dia.fecha === hoy && f.inicio <= hora ? proximoMinuto : f.inicio;
                  const elegible = !pasada && inicio < f.fin
                    && (paraEstudiante ? f.disponibleEquipo : f.estado === 'Libre');
                  const estilo = pasada ? { item: 'franja-pasada', badge: 'badge-neutral' } : estilosEstado[f.estado];
                  return (
                    <li key={f.inicio} className={`calendario-franja ${estilo.item}`}>
                      <div className="franja-top">
                        <span className="franja-hora">{f.inicio} – {f.fin}</span>
                        <span className={`badge ${estilo.badge}`}>{pasada ? 'Pasada' : f.estado}</span>
                      </div>
                      {f.detalle && <p className="franja-detalle">{f.detalle}</p>}
                      {alElegirFranja && elegible && <button type="button" className="btn-secondary franja-accion"
                        aria-label={accion + ' el ' + dia.fecha + ' de ' + inicio + ' a ' + f.fin}
                        onClick={() => alElegirFranja(dia.fecha, { inicio, fin: f.fin })}>
                        {inicio === f.inicio ? accion : accion + ' desde ' + inicio}
                      </button>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="empty-state">Sin atención programada</p>
            )}
          </section>
        ))}
      </div>
    </>
  );
}