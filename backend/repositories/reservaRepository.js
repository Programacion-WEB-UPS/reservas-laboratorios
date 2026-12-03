import { db } from '../db/database.js';

export function horaEcuador() {
  return db.prepare("SELECT strftime('%Y-%m-%d %H:%M', 'now', '-5 hours') AS hora").get().hora;
}

export function consultarEquipo(id, laboratorio) {
  return db.prepare('SELECT estado FROM equipos WHERE id = ? AND laboratorio_id = ?').get(id, laboratorio);
}

export function consultarCruces({ usuario, laboratorio, fecha, inicio, fin, id = 0 }) {
  return db.prepare(`SELECT usuario_id, laboratorio_id, equipo_id, tipo_reserva, estado, hora_inicio, hora_fin
    FROM reservas WHERE fecha = ? AND hora_inicio < ? AND hora_fin > ?
    AND id <> ? AND estado IN ('Pendiente', 'Aprobada') AND (laboratorio_id = ? OR usuario_id = ?)`)
    .all(fecha, fin, inicio, id, laboratorio, usuario);
}

export function insertarReserva({ usuario, laboratorio, equipo, tipo, fecha, inicio, fin, asignatura, motivo, estado }) {
  const { lastInsertRowid } = db.prepare(`INSERT INTO reservas
    (usuario_id, laboratorio_id, equipo_id, tipo_reserva, fecha, hora_inicio, hora_fin, asignatura, motivo, estado)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(usuario, laboratorio, equipo, tipo, fecha, inicio, fin, asignatura, motivo, estado);
  return db.prepare('SELECT * FROM reservas WHERE id = ?').get(lastInsertRowid);
}

export function listarReservasPropias(usuario) {
  return db.prepare(`SELECT r.*, l.nombre AS laboratorio_nombre, e.codigo AS equipo_codigo
    FROM reservas r JOIN laboratorios l ON r.laboratorio_id = l.id
    LEFT JOIN equipos e ON r.equipo_id = e.id WHERE r.usuario_id = ?
    ORDER BY r.fecha DESC, r.hora_inicio DESC, r.id DESC`).all(usuario);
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

export function listarEquiposReservables() {
  return db.prepare(`SELECT e.id, e.codigo, e.tipo, e.laboratorio_id FROM equipos e
    JOIN laboratorios l ON e.laboratorio_id = l.id
    WHERE e.estado = 'operativo' AND l.estado = 'disponible' ORDER BY e.codigo`).all();
}

export function listarSolicitudesPendientes() {
  return db.prepare(`SELECT r.*, l.nombre AS laboratorio_nombre, u.nombre AS docente_nombre
    FROM reservas r JOIN laboratorios l ON l.id = r.laboratorio_id
    JOIN usuarios u ON u.id = r.usuario_id
    WHERE r.estado = 'Pendiente' AND r.tipo_reserva = 'laboratorio_completo'
    ORDER BY r.fecha, r.hora_inicio, r.id`).all();
}

export function buscarSolicitud(id) {
  return db.prepare("SELECT * FROM reservas WHERE id = ? AND tipo_reserva = 'laboratorio_completo'").get(id);
}

export function guardarDecision(id, estado, mensaje) {
  db.prepare("UPDATE reservas SET estado = ?, mensaje_admin = ? WHERE id = ? AND estado = 'Pendiente'")
    .run(estado, mensaje, id);
  return buscarSolicitud(id);
}

export function listarEquiposDelLaboratorio(laboratorio) {
  return db.prepare('SELECT id, codigo, tipo, estado FROM equipos WHERE laboratorio_id = ? ORDER BY codigo')
    .all(laboratorio);
}
