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
  const laboratorio = Number.isSafeInteger(laboratorio_id) ? findLaboratorioById(laboratorio_id) : null;
  if (!laboratorio) {
    return res.status(400).json({ error: 'Selecciona un laboratorio válido.' });
  }
  if (!['operativo', 'danado', 'en_reparacion'].includes(estado)) {
    return res.status(400).json({ error: 'Selecciona un estado válido.' });
  }
  req.laboratorio = laboratorio;
  req.equipo = { codigo: codigo.trim(), tipo: tipo.trim(), laboratorio_id, estado };
  next();
}

equipoRoutes.get('/', (req, res) => {
  if (req.query.laboratorio_id !== undefined) {
    const laboratorioId = Number(req.query.laboratorio_id);
    if (!Number.isSafeInteger(laboratorioId) || !findLaboratorioById(laboratorioId)) {
      return res.status(400).json({ error: 'Selecciona un laboratorio válido.' });
    }
    return res.json(listarEquipos(laboratorioId));
  }
  res.json(listarEquipos());
});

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
  if (
    error.message.includes('UNIQUE constraint failed: equipos.laboratorio_id, equipos.codigo') ||
    error.message.includes('UNIQUE constraint failed: equipos.codigo')
  ) {
    const nombreLab = req.laboratorio?.nombre;
    const mensaje = nombreLab
      ? `El código ${req.equipo.codigo} ya está registrado en ${nombreLab}.`
      : 'Ese código ya está registrado en el laboratorio seleccionado.';
    return res.status(409).json({ error: mensaje });
  }
  if (error.message.includes('FOREIGN KEY constraint failed')) {
    return res.status(409).json({ error: 'El equipo tiene registros asociados. Conserva su laboratorio y su historial.' });
  }
  next(error);
});