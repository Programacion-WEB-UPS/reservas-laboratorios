import { useEffect, useState } from 'react';
import { getAllIncidencias, updateIncidencia } from '../services/incidencias.js';

const TOKEN_KEY = 'labreserva_token';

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
    <section>
      <h3>Control de equipos dañados e incidencias</h3>

      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {loading && <p>Cargando incidencias...</p>}

      {!loading && incidencias.length === 0 ? (
        <p>No hay incidencias registradas.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Laboratorio</th>
              <th>Equipo</th>
              <th>Reportado por</th>
              <th>Descripción</th>
              <th>Prioridad</th>
              <th>Estado incidencia</th>
              <th>Estado equipo</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {incidencias.map((inc) => {
              const borrador = borradores[inc.id] || {
                estado: inc.estado,
                estado_equipo: inc.equipo_estado,
              };

              return (
                <tr key={inc.id}>
                  <td>#{inc.id}</td>
                  <td>{inc.laboratorio_nombre}</td>
                  <td>
                    {inc.equipo_codigo} ({inc.equipo_tipo})
                  </td>
                  <td>
                    {inc.usuario_nombre} ({inc.usuario_rol})
                  </td>
                  <td>{inc.descripcion}</td>
                  <td>{inc.prioridad}</td>
                  <td>
                    <select
                      aria-label={`Estado de incidencia ${inc.id}`}
                      value={borrador.estado}
                      onChange={(e) => handleSelectChange(inc.id, 'estado', e.target.value)}
                    >
                      <option value="abierta">Abierta</option>
                      <option value="en_revision">En revisión</option>
                      <option value="resuelta">Resuelta</option>
                    </select>
                  </td>
                  <td>
                    <select
                      aria-label={`Estado de equipo ${inc.equipo_codigo}`}
                      value={borrador.estado_equipo}
                      onChange={(e) => handleSelectChange(inc.id, 'estado_equipo', e.target.value)}
                    >
                      <option value="operativo">Operativo</option>
                      <option value="danado">Dañado</option>
                      <option value="en_reparacion">En reparación</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={savingId === inc.id}
                      onClick={() => handleGuardar(inc)}
                    >
                      {savingId === inc.id ? 'Guardando...' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}