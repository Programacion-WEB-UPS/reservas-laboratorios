import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarHorario } from '../services/horarios.js';

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const inicial = { tipo: 'franja_atencion', modo: 'semanal', dia: '1', fecha: '', inicio: '', fin: '', motivo: '' };

export default function HorariosPanel() {
  const [laboratorios, setLaboratorios] = useState([]);
  const [lab, setLab] = useState('');
  const [horarios, setHorarios] = useState([]);
  const [form, setForm] = useState(inicial);
  const [editando, setEditando] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getLaboratorios(localStorage.getItem('labreserva_token')).then(setLaboratorios).catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (!lab) return;
    let vigente = true;
    consultarHorario(lab, 'horarios')
      .then(datos => { if (vigente) setHorarios(datos); })
      .catch(err => { if (vigente) setError(err.message); });
    return () => { vigente = false; };
  }, [lab]);

  function limpiar() {
    setEditando(null);
    setForm(inicial);
  }

  async function guardar(evento) {
    evento.preventDefault();
    const puntual = form.tipo === 'bloqueo' && form.modo === 'puntual';
    const datos = { ...form, fecha: puntual ? form.fecha : null, dia: puntual ? null : Number(form.dia) };
    await modificar(editando === null ? 'horarios' : 'horarios/' + editando, {
      metodo: editando === null ? 'POST' : 'PUT', datos,
    });
  }

  async function modificar(ruta, opciones) {
    setOcupado(true);
    setError('');
    try {
      await consultarHorario(lab, ruta, opciones);
      limpiar();
      setHorarios(await consultarHorario(lab, 'horarios'));
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  function editar(h) {
    setEditando(h.id);
    setForm({
      tipo: h.tipo, modo: h.fecha_especifica ? 'puntual' : 'semanal',
      dia: String(h.dia_semana || 1), fecha: h.fecha_especifica || '',
      inicio: h.hora_inicio, fin: h.hora_fin, motivo: h.motivo || '',
    });
    setError('');
  }

  function cambiar(evento) {
    setForm({ ...form, [evento.target.name]: evento.target.value });
  }

  return (
    <section>
      <h3>Horarios y bloqueos</h3>
      <label>Laboratorio <select value={lab} disabled={ocupado} onChange={e => {
        setLab(e.target.value); setHorarios([]); limpiar(); setError('');
      }}>
        <option value="">Selecciona un laboratorio</option>
        {laboratorios.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
      </select></label>
      {error && <p role="alert">{error}</p>}
      {lab && <>
        <form onSubmit={guardar}>
          <fieldset disabled={ocupado}>
            <legend>{editando === null ? 'Nuevo horario' : 'Editar horario'}</legend>
            <p><label>Tipo <select name="tipo" value={form.tipo} onChange={cambiar}>
              <option value="franja_atencion">Franja de atención</option><option value="bloqueo">Bloqueo</option>
            </select></label></p>
            {form.tipo === 'bloqueo' && <p><label>Frecuencia <select name="modo" value={form.modo} onChange={cambiar}>
              <option value="semanal">Semanal</option><option value="puntual">Fecha puntual</option>
            </select></label></p>}
            {form.tipo === 'bloqueo' && form.modo === 'puntual'
              ? <p><label>Fecha <input type="date" name="fecha" value={form.fecha} onChange={cambiar} required /></label></p>
              : <p><label>Día <select name="dia" value={form.dia} onChange={cambiar}>
                {dias.map((dia, i) => <option key={dia} value={i + 1}>{dia}</option>)}
              </select></label></p>}
            <p><label>Desde <input type="time" name="inicio" value={form.inicio} onChange={cambiar} required /></label></p>
            <p><label>Hasta <input type="time" name="fin" value={form.fin} onChange={cambiar} required /></label></p>
            {form.tipo === 'bloqueo' && <p><label>Motivo <input name="motivo" list="motivos-bloqueo" value={form.motivo} onChange={cambiar} required /></label>
              <datalist id="motivos-bloqueo"><option value="Clase fija" /><option value="Mantenimiento" /><option value="Feriado" /></datalist></p>}
            <button>Guardar</button>
            {editando !== null && <button type="button" onClick={limpiar}>Cancelar edición</button>}
          </fieldset>
        </form>
        <ul>{horarios.map(h => <li key={h.id}>
          <p>{h.fecha_especifica || dias[h.dia_semana - 1]} · {h.hora_inicio}–{h.hora_fin} · {h.tipo === 'bloqueo' ? h.motivo : 'Atención'}</p>
          <button type="button" disabled={ocupado} onClick={() => editar(h)}>Editar</button>
          <button type="button" disabled={ocupado} onClick={() => {
            if (window.confirm('¿Eliminar este horario?')) modificar('horarios/' + h.id, { metodo: 'DELETE' });
          }}>Eliminar</button>
        </li>)}</ul>
      </>}
    </section>
  );
}
