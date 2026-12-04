import { useEffect, useRef, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { consultarHorario } from '../services/horarios.js';

import CalendarioPanel from './CalendarioPanel.jsx';

import { fechaHoraEcuador, hoyEcuador } from '../services/fechaEcuador.js';

import { buscarHorarioEnConflicto, mensajeHorarioEnConflicto } from '../../../shared/horarioUniversidad.mjs';

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const inicial = { tipo: 'franja_atencion', modo: 'semanal', dia: '1', fecha: '', inicio: '', fin: '', motivo: '' };

function bloqueoDesdeFranja(franja) {
  return { ...inicial, tipo: 'bloqueo', modo: 'puntual', fecha: franja.fecha, inicio: franja.inicio, fin: franja.fin };
}

export default function HorariosPanel() {
  const [laboratorios, setLaboratorios] = useState([]);
  const [lab, setLab] = useState('');
  const [horarios, setHorarios] = useState([]);
  const [form, setForm] = useState(inicial);
  const [editando, setEditando] = useState(null);
  const [revisionCalendario, setRevisionCalendario] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [conflicto, setConflicto] = useState(null);
  const motivoRef = useRef(null);
  const grupos = Object.groupBy(horarios, h => h.fecha_especifica || dias[h.dia_semana - 1]);
  const empiezaHoy = form.tipo === 'bloqueo' && form.modo === 'puntual' && form.fecha === hoyEcuador();

  function gestionarFranja(franja) {
    setEditando(null);
    setForm(bloqueoDesdeFranja(franja));
    setError('');
    setConflicto(null);
    requestAnimationFrame(() => motivoRef.current?.focus());
  }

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
    const existente = buscarHorarioEnConflicto(horarios, editando, datos);
    if (existente) {
      setError(mensajeHorarioEnConflicto(existente));
      setConflicto(existente);
      return;
    }
    await modificar(editando === null ? 'horarios' : 'horarios/' + editando, {
      metodo: editando === null ? 'POST' : 'PUT', datos,
    });
  }

  async function modificar(ruta, opciones) {
    setOcupado(true);
    setError('');
    setConflicto(null);
    try {
      await consultarHorario(lab, ruta, opciones);
      limpiar();
      setRevisionCalendario(n => n + 1);
      setHorarios(await consultarHorario(lab, 'horarios'));
    } catch (err) {
      setError(err.message);
      setConflicto(err.conflicto || null);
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
    setConflicto(null);
  }

  function cambiar(evento) {
    setForm({ ...form, [evento.target.name]: evento.target.value });
    if (conflicto) {
      setConflicto(null);
      setError('');
    }
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Horarios y bloqueos</h3>
        <p>Configura las franjas de atención semanal y los bloqueos por clase fija, mantenimiento o feriado.</p>
      </div>

      <div className="field gestion-filter">
        <label htmlFor="horarios-laboratorio">Laboratorio</label>
        <select
          id="horarios-laboratorio"
          value={lab}
          disabled={ocupado}
          onChange={e => {
            setLab(e.target.value);
            setHorarios([]);
            limpiar();
            setError('');
            setConflicto(null);
          }}
        >
          <option value="">Selecciona un laboratorio</option>
          {laboratorios.map(l => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select>
      </div>

      {error && !conflicto && <p role="alert">{error}</p>}

      {!lab && (
        <p className="empty-state">Selecciona un laboratorio para ver y administrar sus horarios y bloqueos.</p>
      )}

      {lab && (
        <>
          <CalendarioPanel laboratorioId={lab} revision={revisionCalendario}
            alElegirFranja={ocupado ? undefined : gestionarFranja} accion="Preparar bloqueo" />
          <form className="gestion-form" onSubmit={guardar}>
            <fieldset className="form-fieldset" disabled={ocupado}>
              <legend>{editando === null ? 'Nuevo horario o bloqueo' : 'Editar horario o bloqueo'}</legend>

              <div className="form-grid">
                <div className="field">
                  <label htmlFor="horario-tipo">Tipo</label>
                  <select id="horario-tipo" name="tipo" value={form.tipo} onChange={cambiar}>
                    <option value="franja_atencion">Franja de atención</option>
                    <option value="bloqueo">Bloqueo</option>
                  </select>
                </div>

                {form.tipo === 'bloqueo' && (
                  <div className="field">
                    <label htmlFor="horario-modo">Frecuencia</label>
                    <select id="horario-modo" name="modo" value={form.modo} onChange={cambiar}>
                      <option value="semanal">Semanal</option>
                      <option value="puntual">Fecha puntual</option>
                    </select>
                  </div>
                )}

                {form.tipo === 'bloqueo' && form.modo === 'puntual' ? (
                  <div className="field">
                    <label htmlFor="horario-fecha">Fecha</label>
                    <input
                      id="horario-fecha"
                      type="date"
                      name="fecha"
                      min={hoyEcuador()}
                      value={form.fecha}
                      onChange={cambiar}
                      required
                    />
                  </div>
                ) : (
                  <div className="field">
                    <label htmlFor="horario-dia">Día</label>
                    <select id="horario-dia" name="dia" value={form.dia} onChange={cambiar}>
                      {dias.map((dia, i) => <option key={dia} value={i + 1}>{dia}</option>)}
                    </select>
                  </div>
                )}

                <div className="field">
                  <label htmlFor="horario-inicio">Desde</label>
                  <input
                    id="horario-inicio"
                    type="time"
                    name="inicio"
                    min={empiezaHoy ? fechaHoraEcuador().slice(11) : undefined}
                    value={form.inicio}
                    onChange={cambiar}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="horario-fin">Hasta</label>
                  <input
                    id="horario-fin"
                    type="time"
                    name="fin"
                    value={form.fin}
                    onChange={cambiar}
                    required
                  />
                </div>

                {form.tipo === 'bloqueo' && (
                  <div className="field">
                    <label htmlFor="horario-motivo">Motivo</label>
                    <input
                      id="horario-motivo"
                      ref={motivoRef}
                      name="motivo"
                      list="motivos-bloqueo"
                      value={form.motivo}
                      onChange={cambiar}
                      placeholder="Ej. Mantenimiento"
                      required
                    />
                    <datalist id="motivos-bloqueo">
                      <option value="Clase fija" />
                      <option value="Mantenimiento" />
                      <option value="Feriado" />
                    </datalist>
                  </div>
                )}
              </div>

              {form.tipo === 'franja_atencion' && <p className="field-hint">07:00–13:00 y 14:00–22:00. Guarda una franja por turno.</p>}
              {conflicto && <div className="alert-error">
                <p role="alert">{error}</p>
                <button type="button" className="btn-secondary" onClick={() => editar(conflicto)}>
                  Editar la franja existente
                </button>
              </div>}
              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editando === null ? 'Guardar horario' : 'Guardar cambios'}
                </button>
                {editando !== null && (
                  <button type="button" className="btn-secondary" onClick={limpiar}>
                    Cancelar edición
                  </button>
                )}
              </div>
            </fieldset>
          </form>

          <div className="gestion-toolbar">
            <div className="gestion-toolbar-title">
              <h4>Horarios configurados</h4>
              <span className="badge badge-neutral">{horarios.length}</span>
            </div>
          </div>

          {!ocupado && horarios.length === 0 ? (
            <p className="empty-state">Este laboratorio todavía no tiene horarios ni bloqueos registrados.</p>
          ) : (
            <div className="table-wrap gestion-table-wrap">
              <table className="gestion-table">
                <thead>
                  <tr>
                    <th>Día o fecha</th>
                    <th>Horario</th>
                    <th>Tipo</th>
                    <th>Detalle</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                {Object.entries(grupos).map(([dia, franjas]) => <tbody key={dia}>
                  {franjas.map((h, indice) => (
                    <tr key={h.id}>
                      {indice === 0 && <th scope="rowgroup" rowSpan={franjas.length}>{dia}</th>}
                      <td>{h.hora_inicio}–{h.hora_fin}</td>
                      <td>
                        <span className={h.tipo === 'bloqueo' ? 'badge badge-blocked' : 'badge badge-success'}>
                          {h.tipo === 'bloqueo' ? 'Bloqueo' : 'Atención'}
                        </span>
                      </td>
                      <td className="cell-wrap">{h.tipo === 'bloqueo' ? h.motivo : 'Franja de atención'}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={ocupado}
                            onClick={() => editar(h)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            disabled={ocupado}
                            onClick={() => {
                              if (window.confirm('¿Eliminar este horario?')) {
                                modificar('horarios/' + h.id, { metodo: 'DELETE' });
                              }
                            }}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>)}
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}