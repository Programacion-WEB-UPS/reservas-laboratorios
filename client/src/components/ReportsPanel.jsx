import { useEffect, useState } from 'react';
import { getReports } from '../services/api.js';

const TOKEN_KEY = 'labreserva_token';

function getCurrentMonthRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = String(new Date(year, now.getMonth() + 1, 0).getDate()).padStart(2, '0');
  return {
    desde: `${year}-${month}-01`,
    hasta: `${year}-${month}-${lastDay}`,
  };
}

export default function ReportsPanel() {
  const defaultRange = getCurrentMonthRange();
  const [desde, setDesde] = useState(defaultRange.desde);
  const [hasta, setHasta] = useState(defaultRange.hasta);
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
    <section>
      <h3>Panel de reportes</h3>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="rep-desde">Desde</label>
          <input
            id="rep-desde"
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="rep-hasta">Hasta</label>
          <input
            id="rep-hasta"
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Consultando...' : 'Consultar período'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {reporte && (
        <>
          <p>
            <strong>Criterio de ocupación:</strong> {reporte.criterioOcupacion}
          </p>

          <h4>Ocupación por laboratorio</h4>
          {reporte.ocupacion.length === 0 ? (
            <p>No hay reservas aprobadas ni finalizadas en el período seleccionado.</p>
          ) : (
            <table>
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
                    <td>{item.laboratorio}</td>
                    <td>{item.total_reservas}</td>
                    <td>{item.horas_ocupadas} h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h4>Equipos con más incidencias</h4>
          {reporte.incidenciasEquipos.length === 0 ? (
            <p>No hay incidencias registradas en el período seleccionado.</p>
          ) : (
            <table>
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
                    <td>{item.equipo}</td>
                    <td>{item.tipo}</td>
                    <td>{item.laboratorio}</td>
                    <td>{item.total_incidencias}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}