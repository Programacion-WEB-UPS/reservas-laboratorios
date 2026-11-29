import { db } from '../db/database.js';

export function getLabOccupancy(desde, hasta) {
  return db
    .prepare(`
      SELECT
        l.id AS laboratorio_id,
        l.nombre AS laboratorio,
        COUNT(r.id) AS total_reservas,
        ROUND(
          SUM(
            (CAST(substr(r.hora_fin, 1, 2) AS INTEGER) * 60 + CAST(substr(r.hora_fin, 4, 2) AS INTEGER)) -
            (CAST(substr(r.hora_inicio, 1, 2) AS INTEGER) * 60 + CAST(substr(r.hora_inicio, 4, 2) AS INTEGER))
          ) / 60.0,
          2
        ) AS horas_ocupadas
      FROM reservas r
      JOIN laboratorios l ON l.id = r.laboratorio_id
      WHERE r.estado IN ('Aprobada', 'Finalizada')
        AND r.fecha BETWEEN ? AND ?
      GROUP BY l.id, l.nombre
      ORDER BY horas_ocupadas DESC, total_reservas DESC
    `)
    .all(desde, hasta);
}

export function getTopIncidentEquipment(desde, hasta) {
  return db
    .prepare(`
      SELECT
        e.id AS equipo_id,
        e.codigo AS equipo,
        e.tipo,
        l.nombre AS laboratorio,
        COUNT(i.id) AS total_incidencias
      FROM incidencias i
      JOIN equipos e ON e.id = i.equipo_id
      JOIN laboratorios l ON l.id = e.laboratorio_id
      WHERE date(i.created_at, '-5 hours') BETWEEN ? AND ?
      GROUP BY e.id, e.codigo, e.tipo, l.nombre
      ORDER BY total_incidencias DESC, e.codigo ASC
    `)
    .all(desde, hasta);
}