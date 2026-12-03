import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import {
  getLabOccupancy,
  getTopIncidentEquipment,
} from '../repositories/reportRepository.js';

import { horaEcuador } from '../repositories/reservaRepository.js';

export const reportRoutes = Router();

function fechaValida(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(valor + 'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

reportRoutes.use(requireSession, requireRole('Administrador'));

reportRoutes.get('/', (req, res) => {
  const { desde, hasta } = req.query;

  if (!fechaValida(desde) || !fechaValida(hasta)) {
    return res.status(400).json({
      error: 'Debes indicar fechas válidas en formato YYYY-MM-DD (desde y hasta).',
    });
  }

  if (desde > hasta) {
    return res.status(400).json({
      error: 'La fecha inicial (desde) no puede ser mayor que la fecha final (hasta).',
    });
  }

  if (hasta > horaEcuador().slice(0, 10)) {
    return res.status(400).json({ error: 'Los reportes solo se pueden consultar hasta hoy.' });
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