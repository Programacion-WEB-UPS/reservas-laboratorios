import { db } from '../db/database.js';

export function horaEcuador() {
  return db.prepare("SELECT strftime('%Y-%m-%d %H:%M', 'now', '-5 hours') AS hora").get().hora;
}

export function consultarEquipo(id, laboratorio) {
  return db.prepare('SELECT estado FROM equipos WHERE id = ? AND laboratorio_id = ?').get(id, laboratorio);
}

export function consultarCruces({ usuario, laboratorio, fecha, inicio, fin }) {
  return db.prepare(`SELECT usuario_id, laboratorio_id, equipo_id, tipo_reserva, estado, hora_inicio, hora_fin
    FROM reservas WHERE fecha = ? AND hora_inicio < ? AND hora_fin > ?
    AND estado IN ('Pendiente', 'Aprobada') AND (laboratorio_id = ? OR usuario_id = ?)`)
    .all(fecha, fin, inicio, laboratorio, usuario);
}

export function insertarReserva({ usuario, laboratorio, equipo, tipo, fecha, inicio, fin, asignatura, motivo, estado }) {
  const { lastInsertRowid } = db.prepare(`INSERT INTO reservas
    (usuario_id, laboratorio_id, equipo_id, tipo_reserva, fecha, hora_inicio, hora_fin, asignatura, motivo, estado)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(usuario, laboratorio, equipo, tipo, fecha, inicio, fin, asignatura, motivo, estado);
  return db.prepare('SELECT * FROM reservas WHERE id = ?').get(lastInsertRowid);
}

export function listarReservasPropias(usuario) {
  return db.prepare(`SELECT * FROM reservas WHERE usuario_id = ?
    ORDER BY fecha DESC, hora_inicio DESC, id DESC`).all(usuario);
}

export function buscarReservaPropia(id, usuario) {
  return db.prepare('SELECT * FROM reservas WHERE id = ? AND usuario_id = ?').get(id, usuario);
}

export function cancelarReservaPropia(id, usuario, ahora) {
  return db.prepare(`UPDATE reservas SET estado = 'Cancelada'
    WHERE id = ? AND usuario_id = ? AND estado IN ('Pendiente', 'Aprobada')
    AND (fecha || ' ' || hora_inicio) > ?`).run(id, usuario, ahora).changes > 0;
}

export function finalizarReservasVencidas() {
  db.prepare(`UPDATE reservas SET estado = 'Finalizada'
    WHERE estado = 'Aprobada' AND (fecha || ' ' || hora_fin) <= ?`).run(horaEcuador());
}
