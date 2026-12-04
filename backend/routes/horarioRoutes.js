import { buscarHorarioEnConflicto, dentroDelHorarioUniversidad, mensajeHorarioEnConflicto, mensajeHorarioUniversidad } from '../../shared/horarioUniversidad.mjs';
import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import { findLaboratorioById } from '../repositories/laboratorioRepository.js';
import { listarHorarios, guardarHorario, eliminarHorario } from '../repositories/horarioRepository.js';

import { runTransaction } from '../db/database.js';
import { horaEcuador } from '../repositories/reservaRepository.js';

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
  const fechaObj = new Date(typeof fecha === 'string' ? fecha + 'T00:00:00Z' : NaN);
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
  if (fecha && fecha + ' ' + inicio <= horaEcuador()) {
    return res.status(400).json({ error: 'El bloqueo puntual debe empezar en una fecha y hora futuras.' });
  }
  req.horario = { tipo, dia, fecha, inicio, fin, motivo: tipo === 'bloqueo' ? motivo.trim() : null };
  next();
}

horarioRoutes.get('/', (req, res) => res.json(listarHorarios(req.laboratorio.id)));
function registrarHorario(req, res) {
  const id = req.params.id ? Number(req.params.id) : null;
  const lab = req.laboratorio.id;
  let conflicto;
  let guardado;
  runTransaction(() => {
    const horarios = listarHorarios(lab);
    if (id !== null && !horarios.some(h => h.id === id)) return;
    conflicto = buscarHorarioEnConflicto(horarios, id, req.horario);
    if (!conflicto) guardado = guardarHorario(id, lab, req.horario);
  });
  if (conflicto) {
    return res.status(409).json({ error: mensajeHorarioEnConflicto(conflicto), conflicto });
  }
  if (!guardado) return res.status(404).json({ error: 'Horario no encontrado.' });
  if (id === null) return res.status(201).json({ mensaje: 'Horario guardado.' });
  res.sendStatus(204);
}

horarioRoutes.post('/', validarHorario, registrarHorario);
horarioRoutes.put('/:id', validarHorario, registrarHorario);
horarioRoutes.delete('/:id', (req, res) => {
  if (!eliminarHorario(req.params.id, req.laboratorio.id)) {
    return res.status(404).json({ error: 'Horario no encontrado.' });
  }
  res.sendStatus(204);
});
