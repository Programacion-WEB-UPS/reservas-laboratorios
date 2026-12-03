import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarHorario } from '../services/horarios.js';

const formatoDia = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});

const estilosEstado = {
  Libre: { item: 'libre', badge: 'badge-success' },
  Reservada: { item: 'reservada', badge: 'badge-info' },
  Bloqueada: { item: 'bloqueada', badge: 'badge-blocked' },
};

export default function CalendarioPanel({ laboratorioId, revision = 0 } = {}) {
  const [laboratorios, setLaboratorios] = useState([]);
  const [laboratorioElegido, setLab] = useState('');
  const lab = laboratorioId ?? laboratorioElegido;
  const [fecha, setFecha] = useState(() => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' }).format(new Date()));
  const [dias, setDias] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (laboratorioId !== undefined) return;
    getLaboratorios(localStorage.getItem('labreserva_token')).then(setLaboratorios).catch(err => setError(err.message));
  }, [laboratorioId]);

  useEffect(() => {
    setDias([]);
    setError('');
    if (!lab || !fecha) return;
    let vigente = true;
    setCargando(true);
    consultarHorario(lab, 'calendario?' + new URLSearchParams({ fecha }))
      .then(datos => { if (vigente) setDias(datos); })
      .catch(err => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [lab, fecha, revision]);

  function cambiar(campo, valor) {
    setDias([]);
    setError('');
    setCargando(false);
    campo(valor);
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Calendario semanal</h3>
        <p>Consulta la disponibilidad por laboratorio y elige una semana para ver tramos libres, reservados y bloqueados.</p>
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
          <input id="calendario-fecha" type="date" value={fecha} onChange={e => cambiar(setFecha, e.target.value)} />
        </div>
      </div>

      {error && <p role="alert">{error}</p>}
      {cargando && <p role="status">Consultando semana…</p>}

      {!lab && !error && (
        <p className="empty-state">Selecciona un laboratorio para ver su calendario semanal.</p>
      )}

      <CalendarioSemana dias={dias} />
    </section>
  );
}

export function CalendarioSemana({ dias, fechaElegida }) {
  if (dias.length === 0) return null;
  return (
    <>
      <div className="calendario-leyenda" aria-label="Leyenda de estados del calendario">
        <span className="badge badge-success">Libre</span>
        <span className="badge badge-info">Reservada</span>
        <span className="badge badge-blocked">Bloqueada</span>
      </div>

      <div className="calendario-semana">
        {dias.map(dia => (
          <section className={'calendario-dia' + (dia.fecha === fechaElegida ? ' dia-elegido' : '')} key={dia.fecha}>
            <h4>{formatoDia.format(new Date(dia.fecha + 'T00:00:00Z'))}</h4>
            {dia.franjas.length ? (
              <ul className="calendario-franjas">
                {dia.franjas.map(f => {
                  const estilo = estilosEstado[f.estado] || { item: '', badge: '' };
                  return (
                    <li key={f.inicio} className={`calendario-franja ${estilo.item}`}>
                      <div className="franja-top">
                        <span className="franja-hora">{f.inicio} – {f.fin}</span>
                        <span className={`badge ${estilo.badge}`}>{f.estado}</span>
                      </div>
                      {f.detalle && <p className="franja-detalle">{f.detalle}</p>}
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
