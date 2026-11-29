import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import { findLaboratorioById } from '../repositories/laboratorioRepository.js';
import { listarEquipos, crearEquipo, editarEquipo, eliminarEquipo } from '../repositories/equipoRepository.js';

export const equipoRoutes = Router();
equipoRoutes.use(requireSession, requireRole('Administrador'));

function validarEquipo(req, res, next) {
  const { codigo, tipo, laboratorio_id, estado } = req.body || {};
  if (typeof codigo !== 'string' || !codigo.trim() || typeof tipo !== 'string' || !tipo.trim()) {
    return res.status(400).json({ error: 'Ingresa el código y el tipo de equipo.' });
  }
  if (!Number.isSafeInteger(laboratorio_id) || !findLaboratorioById(laboratorio_id)) {
    return res.status(400).json({ error: 'Selecciona un laboratorio válido.' });
  }
  if (!['operativo', 'danado', 'en_reparacion'].includes(estado)) {
    return res.status(400).json({ error: 'Selecciona un estado válido.' });
  }
  req.equipo = { codigo: codigo.trim(), tipo: tipo.trim(), laboratorio_id, estado };
  next();
}

equipoRoutes.get('/', (_req, res) => res.json(listarEquipos()));
equipoRoutes.post('/', validarEquipo, (req, res) => res.status(201).json(crearEquipo(req.equipo)));
equipoRoutes.put('/:id', validarEquipo, (req, res) => {
  if (!editarEquipo(req.params.id, req.equipo)) return res.status(404).json({ error: 'Equipo no encontrado.' });
  res.sendStatus(204);
});
equipoRoutes.delete('/:id', (req, res) => {
  if (!eliminarEquipo(req.params.id)) return res.status(404).json({ error: 'Equipo no encontrado.' });
  res.sendStatus(204);
});

equipoRoutes.use((error, req, res, next) => {
  if (error.message.includes('UNIQUE constraint failed: equipos.codigo')) {
    return res.status(409).json({ error: 'Ese código ya está registrado.' });
  }
  if (error.message.includes('FOREIGN KEY constraint failed')) {
    return res.status(409).json({ error: 'El equipo tiene registros asociados. Conserva su laboratorio y su historial.' });
  }
  next(error);
});
