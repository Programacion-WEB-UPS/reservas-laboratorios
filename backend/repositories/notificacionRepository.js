import { db } from '../db/database.js';

export function listarNotificacionesPorUsuario(usuarioId) {
  return db
    .prepare(
      `SELECT id, usuario_id, tipo, titulo, mensaje, leida,
              datetime(created_at, '-5 hours') AS created_at
       FROM notificaciones
       WHERE usuario_id = ?
       ORDER BY id DESC`
    )
    .all(usuarioId);
}

export function marcarNotificacionLeida(id, usuarioId) {
  const resultado = db
    .prepare('UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?')
    .run(id, usuarioId);

  if (resultado.changes === 0) return null;

  return db
    .prepare(
      `SELECT id, usuario_id, tipo, titulo, mensaje, leida,
              datetime(created_at, '-5 hours') AS created_at
       FROM notificaciones
       WHERE id = ? AND usuario_id = ?`
    )
    .get(id, usuarioId);
}

export function avisarCambioIncidencia({
  usuarioId,
  incidenciaId,
  equipoCodigo,
  estadoIncidencia,
  estadoEquipo,
}) {
  const detalles = [];
  if (estadoIncidencia) detalles.push(`estado de incidencia: ${estadoIncidencia}`);
  if (estadoEquipo) detalles.push(`estado del equipo: ${estadoEquipo}`);

  const titulo = `Incidencia #${incidenciaId} (${equipoCodigo}) actualizada`;
  const mensaje = `Se actualizó tu reporte: ${detalles.join(' y ')}.`;

  db.prepare(
    `INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje)
     VALUES (?, 'incidencia_actualizada', ?, ?)`
  ).run(usuarioId, titulo, mensaje);
}
export function contarNotificacionesNoLeidas(usuarioId) {
  return db.prepare('SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = ? AND leida = 0')
    .get(usuarioId).total;
}
