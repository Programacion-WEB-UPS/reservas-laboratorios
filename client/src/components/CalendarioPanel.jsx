import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarHorario } from '../services/horarios.js';

const formatoDia = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});
const clases = { Libre: 'libre', Reservada: 'reservada', Bloqueada: 'bloqueada' };

export default function CalendarioPanel() {
  const [laboratorios, setLaboratorios] = useState([]);
  const [lab, setLab] = useState('');
  const [fecha, setFecha] = useState(() => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Guayaquil' }).format(new Date()));
  const [dias, setDias] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    getLaboratorios(localStorage.getItem('labreserva_token')).then(setLaboratorios).catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!lab || !fecha) return;
    let vigente = true;
    setCargando(true);
    consultarHorario(lab, 'calendario?' + new URLSearchParams({ fecha }))
      .then(datos => { if (vigente) setDias(datos); })
      .catch(err => { if (vigente) setError(err.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [lab, fecha]);

  function cambiar(campo, valor) {
    setDias([]);
    setError('');
    setCargando(false);
    campo(valor);
  }

  return (
    <section>
      <h3>Calendario semanal</h3>
      <p><label>Laboratorio <select value={lab} onChange={e => cambiar(setLab, e.target.value)}>
        <option value="">Selecciona un laboratorio</option>
        {laboratorios.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
      </select></label></p>
      <p><label>Fecha de la semana <input type="date" value={fecha} onChange={e => cambiar(setFecha, e.target.value)} /></label></p>
      {error && <p role="alert">{error}</p>}
      {cargando && <p role="status">Consultando semana…</p>}
      <div className="calendario-semana">
        {dias.map(dia => <section className="calendario-dia" key={dia.fecha}>
          <h4>{formatoDia.format(new Date(dia.fecha + 'T00:00:00Z'))}</h4>
          {dia.franjas.length ? <ul>{dia.franjas.map(f => <li key={f.inicio} className={clases[f.estado]}>
            {f.inicio}–{f.fin} · <strong>{f.estado}</strong>
            {f.detalle && <div>{f.detalle}</div>}
          </li>)}</ul> : <p>Sin atención programada</p>}
        </section>)}
      </div>
    </section>
  );
}
