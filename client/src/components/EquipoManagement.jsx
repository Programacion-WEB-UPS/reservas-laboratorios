import { useEffect, useState } from 'react';
import { getLaboratorios } from '../services/api.js';
import { solicitarEquipos } from '../services/equipos.js';

const vacio = { codigo: '', tipo: '', laboratorio_id: '', estado: 'operativo' };
const estados = { operativo: 'Operativo', danado: 'Dañado', en_reparacion: 'En reparación' };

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
    <section>
      <h3>Gestión de equipos</h3>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={guardar}>
        <fieldset disabled={ocupado}>
          <legend>{id === null ? 'Nuevo equipo' : 'Editar equipo'}</legend>
          <p><label>Código <input name="codigo" value={form.codigo} onChange={cambiar} required /></label></p>
          <p><label>Tipo <input name="tipo" value={form.tipo} onChange={cambiar} required /></label></p>
          <p><label>Laboratorio <select name="laboratorio_id" value={form.laboratorio_id} onChange={cambiar} required>
            <option value="">Seleccionar laboratorio</option>
            {labs.map(lab => <option key={lab.id} value={lab.id}>{lab.nombre}</option>)}
          </select></label></p>
          <p><label>Estado <select name="estado" value={form.estado} onChange={cambiar}>
            {Object.entries(estados).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select></label></p>
          <button type="submit">Guardar equipo</button>
          {id !== null && <button type="button" onClick={limpiar}>Cancelar edición</button>}
        </fieldset>
      </form>
      <h4>Equipos registrados</h4>
      <label>Filtrar por laboratorio <select value={filtro} onChange={e => setFiltro(e.target.value)}>
        <option value="">Todos</option>
        {labs.map(lab => <option key={lab.id} value={lab.id}>{lab.nombre}</option>)}
      </select></label>
      {!ocupado && !error && !visibles.length && <p>Sin equipos para esta selección.</p>}
      <ul>{visibles.map(e => <li key={e.id}>
        <p><strong>{e.codigo}</strong> · {e.tipo} · {labs.find(lab => lab.id === e.laboratorio_id)?.nombre} · {estados[e.estado]}</p>
        <button disabled={ocupado} onClick={() => { setId(e.id); setForm({ codigo: e.codigo, tipo: e.tipo, laboratorio_id: e.laboratorio_id, estado: e.estado }); setError(''); }}>Editar</button>
        <button disabled={ocupado} onClick={() => eliminar(e)}>Eliminar</button>
      </li>)}</ul>
    </section>
  );
}
