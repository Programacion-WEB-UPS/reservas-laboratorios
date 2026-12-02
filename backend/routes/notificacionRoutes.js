import { Router } from 'express';
import { requireSession } from '../middleware/authMiddleware.js';
import {
  listarNotificacionesPorUsuario,
  marcarNotificacionLeida,
  contarNotificacionesNoLeidas,
} from '../repositories/notificacionRepository.js';

export const notificacionRoutes = Router();

notificacionRoutes.use(requireSession);

notificacionRoutes.get('/', (req, res) => {
  res.json(listarNotificacionesPorUsuario(req.user.id));
});

notificacionRoutes.get('/no-leidas', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ total: contarNotificacionesNoLeidas(req.user.id) });
});

notificacionRoutes.patch('/:id/leida', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: 'ID de notificación inválido.' });
  }

  const actualizada = marcarNotificacionLeida(id, req.user.id);
  if (!actualizada) {
    return res.status(404).json({ error: 'Notificación no encontrada.' });
  }

  res.json(actualizada);
});