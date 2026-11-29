import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import { guardarSolicitud, prepararReserva } from '../services/reservas.js';

export const reservaRoutes = Router();
reservaRoutes.use(requireSession, requireRole('Docente', 'Estudiante'));

reservaRoutes.post('/', (req, res) => {
  const datos = prepararReserva(req.body || {}, req.user);
  if (datos.error) return res.status(400).json({ error: datos.error });
  const resultado = guardarSolicitud(datos.reserva);
  if (resultado.error) return res.status(409).json({ error: resultado.error });
  res.status(201).json(resultado.reserva);
});
