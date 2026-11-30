import { Router } from 'express';
import { requireSession } from '../middleware/authMiddleware.js';
import { listarNotificacionesPorUsuario } from '../repositories/notificacionRepository.js';

export const notificacionRoutes = Router();

notificacionRoutes.use(requireSession);

notificacionRoutes.get('/', (req, res) => {
  res.json(listarNotificacionesPorUsuario(req.user.id));
});