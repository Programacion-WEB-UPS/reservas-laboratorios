import { useEffect, useState } from 'react';
import {
  getLaboratorios,
  createLaboratorio,
  updateLaboratorio,
  deleteLaboratorio,
} from '../services/api.js';

const TOKEN_KEY = 'labreserva_token';

const INITIAL_FORM = {
  nombre: '',
  ubicacion: '',
  capacidad: '',
  software_instalado: '',
  foto_url: '',
  estado: 'disponible',
};

function formatearEstado(estado) {
  return estado === 'en_mantenimiento' ? 'En mantenimiento' : 'Disponible';
}

function claseEstado(estado) {
  return estado === 'en_mantenimiento' ? 'badge badge-warning' : 'badge badge-success';
}

export default function LaboratorioManagement() {
  const [laboratorios, setLaboratorios] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarLaboratorios() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setLoading(true);
    try {
      const lista = await getLaboratorios(token);
      setLaboratorios(lista);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarLaboratorios();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function startEdit(lab) {
    setError('');
    setMensaje('');
    setEditingId(lab.id);
    setForm({
      nombre: lab.nombre,
      ubicacion: lab.ubicacion,
      capacidad: String(lab.capacidad),
      software_instalado: lab.software_instalado || '',
      foto_url: lab.foto_url || '',
      estado: lab.estado,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setError('');
    setMensaje('');

    const capacidadNum = Number(form.capacidad);
    if (!Number.isInteger(capacidadNum) || capacidadNum <= 0) {
      setError('La capacidad debe ser un número entero mayor a 0.');
      return;
    }

    const payload = {
      nombre: form.nombre,
      ubicacion: form.ubicacion,
      capacidad: capacidadNum,
      software_instalado: form.software_instalado,
      foto_url: form.foto_url,
      estado: form.estado,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateLaboratorio(token, editingId, payload);
        setMensaje('Laboratorio actualizado correctamente.');
      } else {
        await createLaboratorio(token, payload);
        setMensaje('Laboratorio creado correctamente.');
      }

      setForm(INITIAL_FORM);
      setEditingId(null);
      await cargarLaboratorios();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(lab) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    const confirmado = window.confirm(`¿Eliminar el laboratorio "${lab.nombre}"?`);
    if (!confirmado) return;

    setError('');
    setMensaje('');

    try {
      await deleteLaboratorio(token, lab.id);
      if (editingId === lab.id) {
        cancelEdit();
      }
      setMensaje(`Laboratorio "${lab.nombre}" eliminado correctamente.`);
      await cargarLaboratorios();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Gestión de laboratorios</h3>
        <p>Crea laboratorios, actualiza su capacidad o software instalado y gestiona su disponibilidad.</p>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}

      <form className="gestion-form" onSubmit={handleSubmit}>
        <fieldset className="form-fieldset" disabled={saving}>
          <legend>{editingId ? 'Editar laboratorio' : 'Crear laboratorio'}</legend>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="lab-nombre">Nombre</label>
              <input
                id="lab-nombre"
                name="nombre"
                type="text"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej. Laboratorio de Redes"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lab-ubicacion">Ubicación</label>
              <input
                id="lab-ubicacion"
                name="ubicacion"
                type="text"
                value={form.ubicacion}
                onChange={handleChange}
                placeholder="Ej. Bloque B, Piso 2"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lab-capacidad">Capacidad</label>
              <input
                id="lab-capacidad"
                name="capacidad"
                type="number"
                step="any"
                value={form.capacidad}
                onChange={handleChange}
                placeholder="Ej. 25"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="lab-estado">Estado</label>
              <select
                id="lab-estado"
                name="estado"
                value={form.estado}
                onChange={handleChange}
              >
                <option value="disponible">Disponible</option>
                <option value="en_mantenimiento">En mantenimiento</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="lab-software">Software instalado (opcional)</label>
              <input
                id="lab-software"
                name="software_instalado"
                type="text"
                value={form.software_instalado}
                onChange={handleChange}
                placeholder="Ej. VS Code, Packet Tracer"
              />
            </div>

            <div className="field">
              <label htmlFor="lab-foto">URL de foto (opcional)</label>
              <input
                id="lab-foto"
                name="foto_url"
                type="text"
                value={form.foto_url}
                onChange={handleChange}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear laboratorio'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={cancelEdit}>
                Cancelar
              </button>
            )}
          </div>
        </fieldset>
      </form>

      <div className="gestion-toolbar">
        <div className="gestion-toolbar-title">
          <h4>Laboratorios registrados</h4>
          <span className="badge badge-neutral">{laboratorios.length}</span>
        </div>
      </div>

      {loading && <p className="empty-state">Cargando laboratorios...</p>}

      {!loading && laboratorios.length === 0 && (
        <p className="empty-state">No hay laboratorios registrados.</p>
      )}

      {!loading && laboratorios.length > 0 && (
        <div className="table-wrap gestion-table-wrap">
          <table className="gestion-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Ubicación</th>
                <th>Capacidad</th>
                <th>Software</th>
                <th>Foto</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {laboratorios.map((lab) => (
                <tr key={lab.id}>
                  <td><strong>{lab.nombre}</strong></td>
                  <td>{lab.ubicacion}</td>
                  <td>{lab.capacidad}</td>
                  <td className="cell-wrap">{lab.software_instalado || '—'}</td>
                  <td>
                    {lab.foto_url ? (
                      <a href={lab.foto_url} target="_blank" rel="noreferrer">
                        Ver foto
                      </a>
                    ) : (
                      'Sin foto'
                    )}
                  </td>
                  <td>
                    <span className={claseEstado(lab.estado)}>
                      {formatearEstado(lab.estado)}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => startEdit(lab)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(lab)}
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