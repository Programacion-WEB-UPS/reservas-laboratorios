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