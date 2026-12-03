import { useEffect, useState } from 'react';
import { getReports } from '../services/api.js';

import { hoyEcuador } from '../services/fechaEcuador.js';

const TOKEN_KEY = 'labreserva_token';

export default function ReportsPanel() {
  const hoy = hoyEcuador();
  const [desde, setDesde] = useState(hoy.slice(0, 7) + '-01');
  const [hasta, setHasta] = useState(hoy);
  const [reporte, setReporte] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function cargarReportes(fechaDesde, fechaHasta) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setError('');
    setLoading(true);
    try {
      const data = await getReports(token, fechaDesde, fechaHasta);
      setReporte(data);
    } catch (err) {
      setError(err.message);
      setReporte(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    cargarReportes(desde, hasta);
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    cargarReportes(desde, hasta);
  }

  return (
    <section className="panel-section">
      <div className="section-heading">
        <h3>Panel de reportes</h3>
        <p>Consulta la ocupación por laboratorio y los equipos con más incidencias dentro de un período.</p>
      </div>

      <form className="gestion-form" onSubmit={handleSubmit}>
        <fieldset className="form-fieldset" disabled={loading}>
          <legend>Filtrar por período</legend>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rep-desde">Desde</label>
              <input
                id="rep-desde"
                type="date"
                max={hasta && hasta < hoy ? hasta : hoy}
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="rep-hasta">Hasta</label>
              <input
                id="rep-hasta"
                type="date"
                min={desde || undefined}
                max={hoy}
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">
              {loading ? 'Consultando...' : 'Consultar período'}
            </button>
          </div>
        </fieldset>
      </form>

      {error && <p role="alert">{error}</p>}

      {loading && !reporte && (
        <p className="empty-state">Consultando reportes...</p>
      )}

      {reporte && (
        <>
          <p className="alert-status">
            <strong>Criterio de ocupación:</strong> {reporte.criterioOcupacion}
          </p>

          <div className="gestion-toolbar">
            <div className="gestion-toolbar-title">
              <h4>Ocupación por laboratorio</h4>
              <span className="badge badge-neutral">{reporte.ocupacion.length}</span>
            </div>
          </div>

          {reporte.ocupacion.length === 0 ? (
            <p className="empty-state">No hay reservas aprobadas ni finalizadas en el período seleccionado.</p>
          ) : (
            <div className="table-wrap gestion-table-wrap">
              <table className="gestion-table">
                <thead>
                  <tr>
                    <th>Laboratorio</th>
                    <th>Reservas</th>
                    <th>Horas ocupadas</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.ocupacion.map((item) => (
                    <tr key={item.laboratorio_id}>
                      <td><strong>{item.laboratorio}</strong></td>
                      <td>{item.total_reservas}</td>
                      <td>{item.horas_ocupadas} h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="gestion-toolbar">
            <div className="gestion-toolbar-title">
              <h4>Equipos con más incidencias</h4>
              <span className="badge badge-neutral">{reporte.incidenciasEquipos.length}</span>
            </div>
          </div>

          {reporte.incidenciasEquipos.length === 0 ? (
            <p className="empty-state">No hay incidencias registradas en el período seleccionado.</p>
          ) : (
            <div className="table-wrap gestion-table-wrap">
              <table className="gestion-table">
                <thead>
                  <tr>
                    <th>Equipo</th>
                    <th>Tipo</th>
                    <th>Laboratorio</th>
                    <th>Incidencias</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.incidenciasEquipos.map((item) => (
                    <tr key={item.equipo_id}>
                      <td><strong>{item.equipo}</strong></td>
                      <td>{item.tipo}</td>
                      <td>{item.laboratorio}</td>
                      <td>
                        <span className="badge badge-warning">{item.total_incidencias}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}