import { useEffect, useState } from 'react';
import {
  getEquiposParaReporte,
  getMisIncidencias,
  createIncidencia,
} from '../services/incidencias.js';

const TOKEN_KEY = 'labreserva_token';

const INITIAL_FORM = {
  equipo_id: '',
  descripcion: '',
  prioridad: 'media',
};

function formatearEstadoIncidencia(estado) {
  if (estado === 'en_revision') return 'En revisión';
  if (estado === 'resuelta') return 'Resuelta';
  return 'Abierta';
}

function claseEstadoIncidencia(estado) {
  if (estado === 'en_revision') return 'badge badge-warning';
  if (estado === 'resuelta') return 'badge badge-success';
  return 'badge badge-danger';
}

function formatearEstadoEquipo(estado) {
  if (estado === 'danado') return 'Dañado';
  if (estado === 'en_reparacion') return 'En reparación';
  return 'Operativo';
}

function claseEstadoEquipo(estado) {
  if (estado === 'danado') return 'badge badge-danger';
  if (estado === 'en_reparacion') return 'badge badge-warning';
  return 'badge badge-success';
}

function formatearPrioridad(prioridad) {
  if (prioridad === 'alta') return 'Alta';
  if (prioridad === 'baja') return 'Baja';
  return 'Media';
}

function clasePrioridad(prioridad) {
  if (prioridad === 'alta') return 'badge badge-danger';
  if (prioridad === 'baja') return 'badge badge-info';
  return 'badge badge-warning';
}

export default function IncidenciaReportForm() {
  const [equipos, setEquipos] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarDatos() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setLoading(true);
    setError('');
    try {
      const [listaEquipos, misReportes] = await Promise.all([
        getEquiposParaReporte(token),
        getMisIncidencias(token),
      ]);
      setEquipos(listaEquipos);
      setReportes(misReportes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setError('');
    setMensaje('');

    if (!form.equipo_id) {
      setError('Selecciona un equipo.');
      return;
    }
    if (!form.descripcion.trim()) {
      setError('Ingresa una descripción del daño.');
      return;
    }

    setSaving(true);
    try {
      await createIncidencia(token, {
        equipo_id: Number(form.equipo_id),
        descripcion: form.descripcion.trim(),
        prioridad: form.prioridad,
      });
      setForm(INITIAL_FORM);
      setMensaje('Reporte de daño enviado correctamente.');
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Reportar equipo dañado</h3>
        <p>Informa cualquier falla de hardware o software para que administración revise el equipo.</p>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}

      <form className="gestion-form" onSubmit={handleSubmit}>
        <fieldset className="form-fieldset" disabled={saving}>
          <legend>Nuevo reporte</legend>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="inc-equipo">Equipo</label>
              <select
                id="inc-equipo"
                name="equipo_id"
                value={form.equipo_id}
                onChange={handleChange}
                required
              >
                <option value="">Selecciona un equipo...</option>
                {equipos.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.laboratorio_nombre} - {eq.codigo} ({eq.tipo}) [{formatearEstadoEquipo(eq.estado)}]
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="inc-prioridad">Prioridad</label>
              <select
                id="inc-prioridad"
                name="prioridad"
                value={form.prioridad}
                onChange={handleChange}
              >
                <option value="baja">Baja</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="inc-descripcion">Descripción del daño</label>
            <textarea
              id="inc-descripcion"
              name="descripcion"
              rows="3"
              value={form.descripcion}
              onChange={handleChange}
              placeholder="Describe qué falla tiene el equipo..."
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {saving ? 'Enviando...' : 'Enviar reporte'}
            </button>
          </div>
        </fieldset>
      </form>

      <div className="gestion-toolbar">
        <div className="gestion-toolbar-title">
          <h4>Mis reportes enviados</h4>
          <span className="badge badge-neutral">{reportes.length}</span>
        </div>
      </div>

      {loading && <p className="empty-state">Cargando reportes...</p>}

      {!loading && reportes.length === 0 && (
        <p className="empty-state">Todavía no has reportado ningún equipo.</p>
      )}

      {!loading && reportes.length > 0 && (
        <div className="table-wrap gestion-table-wrap">
          <table className="gestion-table">
            <thead>
              <tr>
                <th>Laboratorio</th>
                <th>Equipo</th>
                <th>Descripción</th>
                <th>Prioridad</th>
                <th>Estado incidencia</th>
                <th>Estado equipo</th>
              </tr>
            </thead>
            <tbody>
              {reportes.map((rep) => (
                <tr key={rep.id}>
                  <td><strong>{rep.laboratorio_nombre}</strong></td>
                  <td>{rep.equipo_codigo} ({rep.equipo_tipo})</td>
                  <td className="cell-wrap">{rep.descripcion}</td>
                  <td>
                    <span className={clasePrioridad(rep.prioridad)}>
                      {formatearPrioridad(rep.prioridad)}
                    </span>
                  </td>
                  <td>
                    <span className={claseEstadoIncidencia(rep.estado)}>
                      {formatearEstadoIncidencia(rep.estado)}
                    </span>
                  </td>
                  <td>
                    <span className={claseEstadoEquipo(rep.equipo_estado)}>
                      {formatearEstadoEquipo(rep.equipo_estado)}
                    </span>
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