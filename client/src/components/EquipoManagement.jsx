import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { solicitarEquipos } from '../services/equipos.js';

const vacio = { codigo: '', tipo: '', laboratorio_id: '', estado: 'operativo' };
const estados = { operativo: 'Operativo', danado: 'Dañado', en_reparacion: 'En reparación' };
const clasesEstado = {
  operativo: 'badge badge-success',
  danado: 'badge badge-danger',
  en_reparacion: 'badge badge-warning',
};

export default function EquipoManagement() {
  const [equipos, setEquipos] = useState([]);
  const [labs, setLabs] = useState([]);
  const [form, setForm] = useState(vacio);
  const [id, setId] = useState(null);
  const [ocupado, setOcupado] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('');

  useEffect(() => {
    Promise.all([solicitarEquipos(), getLaboratorios(localStorage.getItem('labreserva_token'))])
      .then(([lista, laboratorios]) => { setEquipos(lista); setLabs(laboratorios); })
      .catch(err => setError(err.message))
      .finally(() => setOcupado(false));
  }, []);

  function cambiar(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function limpiar() {
    setForm(vacio);
    setId(null);
  }

  async function guardar(event) {
    event.preventDefault();
    setError('');
    setOcupado(true);
    try {
      await solicitarEquipos(id === null ? 'POST' : 'PUT', id, { ...form, laboratorio_id: Number(form.laboratorio_id) });
      limpiar();
      setFiltro('');
      setEquipos(await solicitarEquipos());
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar(equipo) {
    if (!window.confirm('¿Eliminar el equipo ' + equipo.codigo + '?')) return;
    setOcupado(true);
    setError('');
    try {
      await solicitarEquipos('DELETE', equipo.id);
      if (id === equipo.id) limpiar();
      setEquipos(await solicitarEquipos());
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  const visibles = equipos.filter(e => !filtro || String(e.laboratorio_id) === filtro);

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Gestión de equipos</h3>
        <p>Registra equipos por laboratorio, actualiza su estado operativo o edita sus datos.</p>
      </div>

      {error && <p role="alert">{error}</p>}

      <form className="gestion-form" onSubmit={guardar}>
        <fieldset className="form-fieldset" disabled={ocupado}>
          <legend>{id === null ? 'Nuevo equipo' : 'Editar equipo'}</legend>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="equipo-codigo">Código</label>
              <input
                id="equipo-codigo"
                name="codigo"
                value={form.codigo}
                onChange={cambiar}
                placeholder="Ej. PC-10"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="equipo-tipo">Tipo</label>
              <input
                id="equipo-tipo"
                name="tipo"
                value={form.tipo}
                onChange={cambiar}
                placeholder="Ej. Computadora"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="equipo-laboratorio">Laboratorio</label>
              <select
                id="equipo-laboratorio"
                name="laboratorio_id"
                value={form.laboratorio_id}
                onChange={cambiar}
                required
              >
                <option value="">Seleccionar laboratorio</option>
                {labs.map(lab => <option key={lab.id} value={lab.id}>{lab.nombre}</option>)}
              </select>
            </div>

            <div className="field">
              <label htmlFor="equipo-estado">Estado</label>
              <select id="equipo-estado" name="estado" value={form.estado} onChange={cambiar}>
                {Object.entries(estados).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {id === null ? 'Guardar equipo' : 'Guardar cambios'}
            </button>
            {id !== null && (
              <button type="button" className="btn-secondary" onClick={limpiar}>
                Cancelar edición
              </button>
            )}
          </div>
        </fieldset>
      </form>

<div className="gestion-toolbar">
        <div className="gestion-toolbar-title">
          <h4>Equipos registrados</h4>
          <span className="badge badge-neutral">{visibles.length}</span>
        </div>
        <div className="field gestion-filter">
          <label htmlFor="equipos-filtro-lab">Filtrar por laboratorio</label>
          <select
            id="equipos-filtro-lab"
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >
            <option value="">Todos</option>
            {labs.map(lab => <option key={lab.id} value={lab.id}>{lab.nombre}</option>)}
          </select>
        </div>
      </div>

      {!ocupado && !error && !visibles.length && (
        <p className="empty-state">Sin equipos para esta selección.</p>
      )}

      {visibles.length > 0 && (
        <div className="table-wrap gestion-table-wrap">
          <table className="gestion-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tipo</th>
                <th>Laboratorio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map(e => (
                <tr key={e.id}>
                  <td><strong>{e.codigo}</strong></td>
                  <td>{e.tipo}</td>
                  <td>{labs.find(lab => lab.id === e.laboratorio_id)?.nombre || '—'}</td>
                  <td>
                    <span className={clasesEstado[e.estado] || 'badge badge-neutral'}>
                      {estados[e.estado] || e.estado}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={ocupado}
                        onClick={() => {
                          setId(e.id);
                          setForm({
                            codigo: e.codigo,
                            tipo: e.tipo,
                            laboratorio_id: e.laboratorio_id,
                            estado: e.estado,
                          });
                          setError('');
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={ocupado}
                        onClick={() => eliminar(e)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}