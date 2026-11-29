import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import {
  getLabOccupancy,
  getTopIncidentEquipment,
} from '../repositories/reportRepository.js';

export const reportRoutes = Router();

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

reportRoutes.use(requireSession, requireRole('Administrador'));

reportRoutes.get('/', (req, res) => {
  const { desde, hasta } = req.query;

  if (
    typeof desde !== 'string' ||
    typeof hasta !== 'string' ||
    !DATE_PATTERN.test(desde) ||
    !DATE_PATTERN.test(hasta)
  ) {
    return res.status(400).json({
      error: 'Debes indicar fechas válidas en formato YYYY-MM-DD (desde y hasta).',
    });
  }

  if (desde > hasta) {
    return res.status(400).json({
      error: 'La fecha inicial (desde) no puede ser mayor que la fecha final (hasta).',
    });
  }

  const ocupacion = getLabOccupancy(desde, hasta);
  const incidenciasEquipos = getTopIncidentEquipment(desde, hasta);

  res.json({
    periodo: { desde, hasta },
    criterioOcupacion: 'Reservas en estado Aprobada o Finalizada, medidas en horas.',
    ocupacion,
    incidenciasEquipos,
  });
});