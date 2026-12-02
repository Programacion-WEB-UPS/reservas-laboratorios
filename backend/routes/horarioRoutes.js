import { dentroDelHorarioUniversidad, mensajeHorarioUniversidad } from '../../shared/horarioUniversidad.mjs';
import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import { findLaboratorioById } from '../repositories/laboratorioRepository.js';
import { listarHorarios, guardarHorario, eliminarHorario } from '../repositories/horarioRepository.js';

export const horarioRoutes = Router({ mergeParams: true });
horarioRoutes.use(requireSession, requireRole('Administrador'));
horarioRoutes.use((req, res, next) => {
  const lab = findLaboratorioById(Number(req.params.laboratorioId));
  if (!lab) return res.status(404).json({ error: 'Laboratorio no encontrado.' });
  req.laboratorio = lab;
  next();
});

function validarHorario(req, res, next) {
  const { tipo, dia, fecha, inicio, fin, motivo } = req.body || {};
  const horaValida = hora => typeof hora === 'string' && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(hora);
  if (!horaValida(inicio) || !horaValida(fin) || inicio >= fin) {
    return res.status(400).json({ error: 'La hora de fin debe ser posterior a la de inicio.' });
  }
  if (tipo === 'franja_atencion' && !dentroDelHorarioUniversidad(inicio, fin)) {
    return res.status(400).json({ error: mensajeHorarioUniversidad });
  }
  const fechaObj = new Date(fecha + 'T00:00:00Z');
  const fechaValida = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    && !Number.isNaN(fechaObj.getTime()) && fechaObj.toISOString().slice(0, 10) === fecha;
  const diaValido = Number.isInteger(dia) && dia >= 1 && dia <= 7;
  if (!['franja_atencion', 'bloqueo'].includes(tipo)
    || !(diaValido && fecha === null || tipo === 'bloqueo' && dia === null && fechaValida)) {
    return res.status(400).json({ error: 'Selecciona un día semanal o una fecha válida para el bloqueo.' });
  }
  if (tipo === 'bloqueo' && (typeof motivo !== 'string' || !motivo.trim())) {
    return res.status(400).json({ error: 'Ingresa el motivo del bloqueo.' });
  }
  req.horario = { tipo, dia, fecha, inicio, fin, motivo: tipo === 'bloqueo' ? motivo.trim() : null };
  next();
}

horarioRoutes.get('/', (req, res) => res.json(listarHorarios(req.laboratorio.id)));
horarioRoutes.post('/', validarHorario, (req, res) => {
  guardarHorario(null, req.laboratorio.id, req.horario);
  res.status(201).json({ mensaje: 'Horario guardado.' });
});
horarioRoutes.put('/:id', validarHorario, (req, res) => {
  if (!guardarHorario(req.params.id, req.laboratorio.id, req.horario)) {
    return res.status(404).json({ error: 'Horario no encontrado.' });
  }
  res.sendStatus(204);
});
horarioRoutes.delete('/:id', (req, res) => {
  if (!eliminarHorario(req.params.id, req.laboratorio.id)) {
    return res.status(404).json({ error: 'Horario no encontrado.' });
  }
  res.sendStatus(204);
});
