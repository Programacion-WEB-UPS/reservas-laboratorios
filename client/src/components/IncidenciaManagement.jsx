import { useEffect, useState } from 'react';
import { getAllIncidencias, updateIncidencia } from '../services/incidencias.js';

const TOKEN_KEY = 'labreserva_token';

function formatearPrioridad(prioridad) {
  if (prioridad === 'alta') return 'Prioridad alta';
  if (prioridad === 'baja') return 'Prioridad baja';
  return 'Prioridad media';
}

function clasePrioridad(prioridad) {
  if (prioridad === 'alta') return 'badge badge-danger';
  if (prioridad === 'baja') return 'badge badge-info';
  return 'badge badge-warning';
}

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

export default function IncidenciaManagement() {
  const [incidencias, setIncidencias] = useState([]);
  const [borradores, setBorradores] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargarIncidencias() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setLoading(true);
    setError('');
    try {
      const lista = await getAllIncidencias(token);
      setIncidencias(lista);

      const estadoInicial = {};
      for (const inc of lista) {
        estadoInicial[inc.id] = {
          estado: inc.estado,
          estado_equipo: inc.equipo_estado,
        };
      }
      setBorradores(estadoInicial);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarIncidencias();
  }, []);

  function handleSelectChange(id, campo, valor) {
    setBorradores((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [campo]: valor,
      },
    }));
  }

  async function handleGuardar(inc) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    const cambios = borradores[inc.id];
    if (!cambios) return;

    setError('');
    setMensaje('');
    setSavingId(inc.id);

    try {
      await updateIncidencia(token, inc.id, {
        estado: cambios.estado,
        estado_equipo: cambios.estado_equipo,
      });
      setMensaje(`Incidencia #${inc.id} (${inc.equipo_codigo}) actualizada correctamente.`);
      await cargarIncidencias();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Control de equipos dañados e incidencias</h3>
        <p>Revisa los reportes enviados, actualiza el estado de cada incidencia y controla la disponibilidad del equipo.</p>
      </div>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {loading && <p className="empty-state">Cargando incidencias...</p>}

      {!loading && incidencias.length === 0 && (
        <p className="empty-state">No hay incidencias registradas.</p>
      )}

      {!loading && incidencias.length > 0 && (
        <div className="incidencias-list">
          {incidencias.map((inc) => {
            const borrador = borradores[inc.id] || {
              estado: inc.estado,
              estado_equipo: inc.equipo_estado,
            };
            const estadoIncidenciaId = `inc-estado-${inc.id}`;
            const estadoEquipoId = `inc-equipo-estado-${inc.id}`;

            return (
              <article key={inc.id} className="incidencia-card">
                <div className="incidencia-header">
                  <div className="reserva-title">
                    <strong>
                      Incidencia #{inc.id} · {inc.equipo_codigo} ({inc.equipo_tipo})
                    </strong>
                    <span className="reserva-equipo">{inc.laboratorio_nombre}</span>
                  </div>

                  <div className="incidencia-badges">
                    <span className={clasePrioridad(inc.prioridad)}>
                      {formatearPrioridad(inc.prioridad)}
                    </span>
                    <span className={claseEstadoIncidencia(inc.estado)}>
                      {formatearEstadoIncidencia(inc.estado)}
                    </span>
                  </div>
                </div>

                <dl className="reserva-meta">
                  <div>
                    <dt>Reportado por</dt>
                    <dd>{inc.usuario_nombre} ({inc.usuario_rol})</dd>
                  </div>
                  <div>
                    <dt>Estado actual del equipo</dt>
                    <dd>{formatearEstadoEquipo(inc.equipo_estado)}</dd>
                  </div>
                </dl>

                <div className="incidencia-descripcion">
                  <span className="reserva-respuesta-label">Descripción del daño</span>
                  <p>{inc.descripcion}</p>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor={estadoIncidenciaId}>Estado de incidencia</label>
                    <select
                      id={estadoIncidenciaId}
                      aria-label={`Estado de incidencia ${inc.id}`}
                      value={borrador.estado}
                      onChange={(e) => handleSelectChange(inc.id, 'estado', e.target.value)}
                    >
                      <option value="abierta">Abierta</option>
                      <option value="en_revision">En revisión</option>
                      <option value="resuelta">Resuelta</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor={estadoEquipoId}>Estado del equipo</label>
                    <select
                      id={estadoEquipoId}
                      aria-label={`Estado de equipo ${inc.equipo_codigo}`}
                      value={borrador.estado_equipo}
                      onChange={(e) => handleSelectChange(inc.id, 'estado_equipo', e.target.value)}
                    >
                      <option value="operativo">Operativo</option>
                      <option value="danado">Dañado</option>
                      <option value="en_reparacion">En reparación</option>
                    </select>
                  </div>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={savingId === inc.id}
                    onClick={() => handleGuardar(inc)}
                  >
                    {savingId === inc.id ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}