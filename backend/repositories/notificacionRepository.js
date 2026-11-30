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