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

function formatearEstadoEquipo(estado) {
  if (estado === 'danado') return 'Dañado';
  if (estado === 'en_reparacion') return 'En reparación';
  return 'Operativo';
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
    <section>
      <h3>Reportar equipo dañado</h3>

      <form onSubmit={handleSubmit}>
        <div>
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

        <div>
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

        <div>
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

        {error && <p role="alert">{error}</p>}
        {mensaje && <p role="status">{mensaje}</p>}

        <button type="submit" disabled={saving}>
          {saving ? 'Enviando...' : 'Enviar reporte'}
        </button>
      </form>

      <h4>Mis reportes enviados</h4>

      {loading && <p>Cargando reportes...</p>}

      {!loading && reportes.length === 0 ? (
        <p>Todavía no has reportado ningún equipo.</p>
      ) : (
        <table>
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
                <td>{rep.laboratorio_nombre}</td>
                <td>{rep.equipo_codigo} ({rep.equipo_tipo})</td>
                <td>{rep.descripcion}</td>
                <td>{rep.prioridad}</td>
                <td>{formatearEstadoIncidencia(rep.estado)}</td>
                <td>{formatearEstadoEquipo(rep.equipo_estado)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}