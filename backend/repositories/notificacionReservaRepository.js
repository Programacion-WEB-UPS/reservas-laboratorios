import { db } from '../db/database.js';

export function avisarNuevaSolicitud(reserva) {
  db.prepare(`INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje)
    SELECT id, 'nueva_solicitud', 'Nueva solicitud de laboratorio', ?
    FROM usuarios WHERE rol = 'Administrador' AND activo = 1`)
    .run('Solicitud #' + reserva.id + ' para el ' + reserva.fecha + ' a las ' + reserva.hora_inicio + '.');
}

export function avisarDecision(reserva) {
  const tipo = reserva.estado === 'Aprobada' ? 'reserva_aprobada' : 'reserva_rechazada';
  db.prepare('INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje) VALUES (?, ?, ?, ?)')
    .run(reserva.usuario_id, tipo, 'Solicitud #' + reserva.id + ': ' + reserva.estado, reserva.mensaje_admin);
}

export function avisarCancelacionDocente(reserva, laboratorio) {
  const titulo = 'Solicitud #' + reserva.id + ' cancelada por el docente';
  const detalle = reserva.estado === 'Aprobada'
    ? 'La reserva se retiró del calendario. Consulta la disponibilidad actual.'
    : 'La solicitud se retiró de la lista de pendientes.';
  const mensaje = laboratorio + ' · ' + reserva.fecha + ' · ' + reserva.hora_inicio + '–' + reserva.hora_fin + '. ' + detalle;

  db.prepare(`INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje)
    SELECT id, 'reserva_cancelada', ?, ?
    FROM usuarios WHERE (rol = 'Administrador' AND activo = 1) OR id = ?`)
    .run(titulo, mensaje, reserva.usuario_id);
}
