import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import {
  findAllLaboratorios,
  findLaboratorioById,
  createLaboratorio,
  updateLaboratorio,
  deleteLaboratorio
} from '../repositories/laboratorioRepository.js';

export const laboratorioRoutes = Router();

const ESTADOS_VALIDOS = ['disponible', 'en_mantenimiento'];

function validarLaboratorio(body) {
  const { nombre, ubicacion, capacidad, estado = 'disponible' } = body || {};
  if (typeof nombre !== "string" || !nombre.trim()) return 'El nombre es obligatorio.';
  if (typeof ubicacion !== "string" || !ubicacion.trim()) return 'La ubicación es obligatoria.';
  if (typeof capacidad !== 'number' && typeof capacidad !== 'string') return 'Ingresa una capacidad numérica.';
  for (const campo of ['software_instalado', 'foto_url']) {
    if (body[campo] != null && typeof body[campo] !== 'string') return campo + ' debe ser texto.';
  }
  const cap = Number(capacidad);
  if (!Number.isInteger(cap) || cap <= 0) return 'La capacidad debe ser un número entero mayor a 0.';
  if (!ESTADOS_VALIDOS.includes(estado)) return 'El estado debe ser "disponible" o "en_mantenimiento".';
  return null;
}

laboratorioRoutes.get('/', requireSession, (req, res) => {
  res.json(findAllLaboratorios());
});

laboratorioRoutes.get('/:id', requireSession, (req, res) => {
  const lab = findLaboratorioById(Number(req.params.id));
  if (!lab) return res.status(404).json({ error: 'Laboratorio no encontrado.' });
  res.json(lab);
});

laboratorioRoutes.post('/', requireSession, requireRole('Administrador'), (req, res) => {
  const error = validarLaboratorio(req.body);
  if (error) return res.status(400).json({ error });

  const nuevo = createLaboratorio(req.body);
  res.status(201).json(nuevo);
});

laboratorioRoutes.put('/:id', requireSession, requireRole('Administrador'), (req, res) => {
  const error = validarLaboratorio(req.body);
  if (error) return res.status(400).json({ error });

  const actualizado = updateLaboratorio(Number(req.params.id), req.body);
  if (!actualizado) return res.status(404).json({ error: 'Laboratorio no encontrado.' });
  res.json(actualizado);
});

laboratorioRoutes.delete('/:id', requireSession, requireRole('Administrador'), (req, res) => {
  try {
    const eliminado = deleteLaboratorio(Number(req.params.id));
    if (!eliminado) return res.status(404).json({ error: 'Laboratorio no encontrado.' });
    res.status(204).send();
  } catch (err) {
    if (String(err.message).includes('FOREIGN KEY')) {
      return res.status(409).json({
        error: 'No se puede eliminar el laboratorio porque tiene equipos o reservas asociadas.'
      });
    }
    res.status(500).json({ error: 'Error interno al eliminar el laboratorio.' });
  }
});
