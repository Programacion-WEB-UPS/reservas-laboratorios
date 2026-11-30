import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import { decidirSolicitud, guardarSolicitud, prepararReserva } from '../services/reservas.js';

import {
  buscarReservaPropia, cancelarReservaPropia, finalizarReservasVencidas, horaEcuador, listarReservasPropias, listarEquiposReservables, listarSolicitudesPendientes,
} from '../repositories/reservaRepository.js';

export const reservaRoutes = Router();
reservaRoutes.use(requireSession);

reservaRoutes.get('/pendientes', requireRole('Administrador'), (_req, res) => {
  res.json(listarSolicitudesPendientes());
});

reservaRoutes.patch('/:id/decision', requireRole('Administrador'), (req, res) => {
  const id = Number(req.params.id);
  const { estado, mensaje } = req.body || {};
  if (!Number.isSafeInteger(id) || id < 1
    || !['Aprobada', 'Rechazada'].includes(estado) || typeof mensaje !== 'string' || !mensaje.trim()) {
    return res.status(400).json({ error: 'Selecciona una decisión y escribe un mensaje para el docente.' });
  }
  const resultado = decidirSolicitud(id, estado, mensaje.trim());
  if (resultado.error) return res.status(resultado.status).json({ error: resultado.error });
  res.json(resultado.reserva);
});

reservaRoutes.use(requireRole('Docente', 'Estudiante'));

reservaRoutes.get('/equipos', requireRole('Estudiante'), (_req, res) => {
  res.json(listarEquiposReservables());
});

reservaRoutes.post('/', (req, res) => {
  const datos = prepararReserva(req.body || {}, req.user);
  if (datos.error) return res.status(400).json({ error: datos.error });
  const resultado = guardarSolicitud(datos.reserva);
  if (resultado.error) return res.status(409).json({ error: resultado.error });
  res.status(201).json(resultado.reserva);
});

reservaRoutes.get('/', (req, res) => {
  finalizarReservasVencidas();
  res.json(listarReservasPropias(req.user.id));
});

reservaRoutes.patch('/:id/cancelar', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1 || !buscarReservaPropia(id, req.user.id)) {
    return res.status(404).json({ error: 'Reserva no encontrada.' });
  }
  if (!cancelarReservaPropia(id, req.user.id, horaEcuador())) {
    return res.status(409).json({ error: 'Solo puedes cancelar solicitudes pendientes o aprobadas antes de que empiecen.' });
  }
  res.json(buscarReservaPropia(id, req.user.id));
});
