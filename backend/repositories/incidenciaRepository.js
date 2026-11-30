import { db, runTransaction } from '../db/database.js';
import { avisarCambioIncidencia } from './notificacionRepository.js';

export function listarEquiposParaReporte() {
  return db
    .prepare(
      `SELECT e.id, e.codigo, e.tipo, e.estado, l.nombre AS laboratorio_nombre
       FROM equipos e
       JOIN laboratorios l ON l.id = e.laboratorio_id
       ORDER BY l.nombre, e.codigo`
    )
    .all();
}

export function buscarEquipoPorId(id) {
  return db.prepare('SELECT id, codigo, tipo, estado FROM equipos WHERE id = ?').get(id);
}

export function obtenerIncidenciaPorId(id) {
  return db
    .prepare(
      `SELECT i.id, i.equipo_id, i.usuario_id, i.descripcion, i.prioridad, i.estado,
              i.created_at, i.updated_at,
              e.codigo AS equipo_codigo, e.tipo AS equipo_tipo, e.estado AS equipo_estado,
              l.nombre AS laboratorio_nombre,
              u.nombre AS usuario_nombre, u.correo AS usuario_correo
       FROM incidencias i
       JOIN equipos e ON e.id = i.equipo_id
       JOIN laboratorios l ON l.id = e.laboratorio_id
       JOIN usuarios u ON u.id = i.usuario_id
       WHERE i.id = ?`
    )
    .get(id);
}

export function crearIncidencia({ equipo_id, usuario_id, descripcion, prioridad }) {
  const resultado = db
    .prepare(
      `INSERT INTO incidencias (equipo_id, usuario_id, descripcion, prioridad, estado)
       VALUES (?, ?, ?, ?, 'abierta')`
    )
    .run(equipo_id, usuario_id, descripcion, prioridad);

  return obtenerIncidenciaPorId(resultado.lastInsertRowid);
}

export function listarIncidenciasPorUsuario(usuarioId) {
  return db
    .prepare(
      `SELECT i.id, i.equipo_id, i.usuario_id, i.descripcion, i.prioridad, i.estado,
              i.created_at, i.updated_at,
              e.codigo AS equipo_codigo, e.tipo AS equipo_tipo, e.estado AS equipo_estado,
              l.nombre AS laboratorio_nombre
       FROM incidencias i
       JOIN equipos e ON e.id = i.equipo_id
       JOIN laboratorios l ON l.id = e.laboratorio_id
       WHERE i.usuario_id = ?
       ORDER BY i.id DESC`
    )
    .all(usuarioId);
}

export function listarTodasLasIncidencias() {
  return db
    .prepare(
      `SELECT i.id, i.equipo_id, i.usuario_id, i.descripcion, i.prioridad, i.estado,
              i.created_at, i.updated_at,
              e.codigo AS equipo_codigo, e.tipo AS equipo_tipo, e.estado AS equipo_estado,
              l.nombre AS laboratorio_nombre,
              u.nombre AS usuario_nombre, u.correo AS usuario_correo, u.rol AS usuario_rol
       FROM incidencias i
       JOIN equipos e ON e.id = i.equipo_id
       JOIN laboratorios l ON l.id = e.laboratorio_id
       JOIN usuarios u ON u.id = i.usuario_id
       ORDER BY i.id DESC`
    )
    .all();
}

export function actualizarIncidenciaYEquipo(id, { estado, estado_equipo }) {
  const actual = obtenerIncidenciaPorId(id);
  if (!actual) return null;

  const cambioIncidencia = Boolean(estado && estado !== actual.estado);
  const cambioEquipo = Boolean(estado_equipo && estado_equipo !== actual.equipo_estado);

  runTransaction(() => {
    if (estado) {
      db.prepare(
        'UPDATE incidencias SET estado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(estado, id);
    }

    if (estado_equipo) {
      db.prepare('UPDATE equipos SET estado = ? WHERE id = ?').run(
        estado_equipo,
        actual.equipo_id
      );
    }

    if (cambioIncidencia || cambioEquipo) {
      avisarCambioIncidencia({
        usuarioId: actual.usuario_id,
        incidenciaId: actual.id,
        equipoCodigo: actual.equipo_codigo,
        estadoIncidencia: cambioIncidencia ? estado : null,
        estadoEquipo: cambioEquipo ? estado_equipo : null,
      });
    }
  });

  return obtenerIncidenciaPorId(id);
}