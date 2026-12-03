import { db } from '../db/database.js';

export function listarHorarios(lab) {
  return db.prepare('SELECT * FROM horarios_bloqueos WHERE laboratorio_id = ? ORDER BY dia_semana, fecha_especifica, hora_inicio').all(lab);
}

export function guardarHorario(id, lab, horario) {
  const valores = [horario.tipo, horario.dia, horario.fecha, horario.inicio, horario.fin, horario.motivo];
  if (id === null) {
    db.prepare(`INSERT INTO horarios_bloqueos
      (laboratorio_id, tipo, dia_semana, fecha_especifica, hora_inicio, hora_fin, motivo)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(lab, ...valores);
    return true;
  }
  return db.prepare(`UPDATE horarios_bloqueos SET tipo = ?, dia_semana = ?, fecha_especifica = ?,
    hora_inicio = ?, hora_fin = ?, motivo = ? WHERE id = ? AND laboratorio_id = ?`)
    .run(...valores, id, lab).changes > 0;
}

export function eliminarHorario(id, lab) {
  return db.prepare('DELETE FROM horarios_bloqueos WHERE id = ? AND laboratorio_id = ?').run(id, lab).changes > 0;
}

export function consultarReservasSemana(lab, desde, hasta) {
  return db.prepare(`SELECT fecha, hora_inicio, hora_fin, tipo_reserva, equipo_id
    FROM reservas WHERE laboratorio_id = ? AND fecha BETWEEN ? AND ?
    AND estado IN ('Aprobada', 'Finalizada')`).all(lab, desde, hasta);
}

export function hayHorarioSuperpuesto(id, lab, horario) {
  return Boolean(db.prepare(`SELECT 1 FROM horarios_bloqueos
    WHERE laboratorio_id = ? AND tipo = ? AND dia_semana IS ? AND fecha_especifica IS ?
    AND id <> ? AND hora_inicio < ? AND hora_fin > ? LIMIT 1`)
    .get(lab, horario.tipo, horario.dia, horario.fecha, id ?? 0, horario.fin, horario.inicio));
}
