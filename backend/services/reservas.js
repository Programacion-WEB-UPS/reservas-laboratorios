import { dentroDelHorarioUniversidad, mensajeHorarioUniversidad } from '../../shared/horarioUniversidad.mjs';
import { runTransaction } from '../db/database.js';
import { findLaboratorioById } from '../repositories/laboratorioRepository.js';
import { listarHorarios } from '../repositories/horarioRepository.js';
import { consultarCruces, consultarEquipo, horaEcuador, insertarReserva, buscarSolicitud, guardarDecision, buscarReservaPropia, cancelarReservaPropia, listarEquiposDelLaboratorio } from '../repositories/reservaRepository.js';

import { avisarCancelacionDocente, avisarDecision, avisarNuevaSolicitud } from '../repositories/notificacionReservaRepository.js';

const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;

function prepararFranja({ laboratorio_id, fecha, hora_inicio, hora_fin }) {
  const dia = new Date(typeof fecha === 'string' ? fecha + 'T00:00:00Z' : NaN);
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    || Number.isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== fecha
    || typeof hora_inicio !== 'string' || typeof hora_fin !== 'string'
    || !formatoHora.test(hora_inicio) || !formatoHora.test(hora_fin) || hora_inicio >= hora_fin) {
    return { error: 'Ingresa una fecha y un rango de horas válidos.' };
  }
  if (!dentroDelHorarioUniversidad(hora_inicio, hora_fin)) return { error: mensajeHorarioUniversidad };
  if (!Number.isSafeInteger(laboratorio_id) || laboratorio_id < 1) {
    return { error: 'Selecciona un laboratorio válido.' };
  }
  return { franja: {
    laboratorio: laboratorio_id, fecha, inicio: hora_inicio, fin: hora_fin, dia: dia.getUTCDay() || 7,
  } };
}

export function prepararReserva(datos, usuario) {
  const { error, franja } = prepararFranja(datos);
  if (error) return { error };
  const { equipo_id, asignatura, motivo } = datos;
  const docente = usuario.rol === 'Docente';
  if (docente && (typeof asignatura !== 'string' || !asignatura.trim() || typeof motivo !== 'string' || !motivo.trim())) {
    return { error: 'Ingresa la asignatura y el motivo de la solicitud.' };
  }
  if (!docente && (!Number.isSafeInteger(equipo_id) || equipo_id < 1)) {
    return { error: 'Selecciona un equipo válido.' };
  }

  return { reserva: {
    ...franja, usuario: usuario.id, equipo: docente ? null : equipo_id,
    tipo: docente ? 'laboratorio_completo' : 'equipo', estado: docente ? 'Pendiente' : 'Aprobada',
    asignatura: docente ? asignatura.trim() : null, motivo: docente ? motivo.trim() : null,
  } };
}

function dentroDelHorario(horarios, inicio, fin) {
  let cubiertoHasta = inicio;
  const atencion = horarios.filter(h => h.tipo === 'franja_atencion')
    .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));
  for (const franja of atencion) {
    if (franja.hora_inicio > cubiertoHasta) break;
    if (franja.hora_fin > cubiertoHasta) cubiertoHasta = franja.hora_fin;
    if (cubiertoHasta >= fin) return true;
  }
  return false;
}

function hayCupo(reservas, inicio, capacidad) {
  // El cupo solo puede bajar al inicio de una reserva ya aprobada.
  const horas = [inicio, ...reservas.map(r => r.hora_inicio).filter(hora => hora > inicio)];
  return horas.every(hora => reservas.filter(r => r.hora_inicio <= hora && r.hora_fin > hora).length < capacidad);
}

function comprobarDisponibilidad(r, revisarEquipo = true) {
  if (!dentroDelHorarioUniversidad(r.inicio, r.fin)) return mensajeHorarioUniversidad;
  if (r.fecha + ' ' + r.inicio <= horaEcuador()) return 'Selecciona una franja que todavía no haya empezado.';
  const lab = findLaboratorioById(r.laboratorio);
  if (!lab || lab.estado !== 'disponible') return 'El laboratorio no está disponible.';

  const horarios = listarHorarios(r.laboratorio)
    .filter(h => h.dia_semana === r.dia || h.fecha_especifica === r.fecha);
  if (!dentroDelHorario(horarios, r.inicio, r.fin)) return 'La reserva debe estar dentro del horario de atención.';
  if (horarios.some(h => h.tipo === 'bloqueo' && h.hora_inicio < r.fin && h.hora_fin > r.inicio)) {
    return 'La franja tiene un bloqueo.';
  }

  const cruces = consultarCruces(r);
  if (cruces.some(c => c.usuario_id === r.usuario)) return 'Ya tienes una reserva o solicitud en ese horario.';
  const aprobadas = cruces.filter(c => c.estado === 'Aprobada' && c.laboratorio_id === r.laboratorio);
  if (aprobadas.some(c => c.tipo_reserva === 'laboratorio_completo')) return 'El laboratorio completo ya está reservado.';

  if (r.estado === 'Aprobada' && r.tipo === 'laboratorio_completo' && aprobadas.length) {
    return 'Ya hay equipos reservados en esa franja. Solicita otra franja o rechaza con un mensaje.';
  }

  if (r.tipo === 'equipo') {
    if (revisarEquipo) {
      const equipo = consultarEquipo(r.equipo, r.laboratorio);
      if (!equipo || equipo.estado !== 'operativo') return 'El equipo no pertenece al laboratorio o no está operativo.';
      if (aprobadas.some(c => c.equipo_id === r.equipo)) return 'El equipo ya está reservado en esa franja.';
    }
    if (!hayCupo(aprobadas, r.inicio, lab.capacidad)) return 'No quedan cupos en esa franja.';
  }

  return null;
}

export function consultarEquiposParaFranja(datos, usuario) {
  const { error, franja } = prepararFranja(datos);
  if (error) return { error, status: 400 };
  const reserva = { ...franja, usuario: usuario.id, tipo: 'equipo' };
  const conflicto = comprobarDisponibilidad(reserva, false);
  if (conflicto) return { error: conflicto, status: 409 };

  const ocupados = new Set(consultarCruces(reserva)
    .filter(c => c.estado === 'Aprobada' && c.laboratorio_id === franja.laboratorio)
    .map(c => c.equipo_id));
  return { equipos: listarEquiposDelLaboratorio(franja.laboratorio).map(equipo => ({
    ...equipo,
    disponible: equipo.estado === 'operativo' && !ocupados.has(equipo.id),
  })) };
}

export function guardarSolicitud(reserva) {
  let resultado;
  // SQLite toma el bloqueo de escritura antes de revisar el último cupo.
  runTransaction(() => {
    const error = comprobarDisponibilidad(reserva);
    if (error) {
      resultado = { error };
      return;
    }
    const creada = insertarReserva(reserva);
    if (creada.estado === 'Pendiente') avisarNuevaSolicitud(creada);
    resultado = { reserva: creada };
  });
  return resultado;
}

export function decidirSolicitud(id, estado, mensaje) {
  let resultado;
  runTransaction(() => {
    const solicitud = buscarSolicitud(id);
    if (!solicitud) {
      resultado = { status: 404, error: 'Solicitud no encontrada.' };
      return;
    }
    if (solicitud.estado !== 'Pendiente') {
      resultado = { status: 409, error: 'La solicitud ya no está pendiente.' };
      return;
    }
    if (estado === 'Aprobada') {
      const error = comprobarDisponibilidad({
        id, usuario: solicitud.usuario_id, laboratorio: solicitud.laboratorio_id,
        fecha: solicitud.fecha, inicio: solicitud.hora_inicio, fin: solicitud.hora_fin,
        dia: new Date(solicitud.fecha + 'T00:00:00Z').getUTCDay() || 7,
        tipo: solicitud.tipo_reserva, estado,
      });
      if (error) {
        resultado = { status: 409, error };
        return;
      }
    }
    const reserva = guardarDecision(id, estado, mensaje);
    avisarDecision(reserva);
    resultado = { reserva };
  });
  return resultado;
}

export function cancelarSolicitud(id, usuario) {
  let resultado;
  runTransaction(() => {
    const reserva = buscarReservaPropia(id, usuario);
    if (!reserva) {
      resultado = { status: 404, error: 'Reserva no encontrada.' };
      return;
    }
    if (!cancelarReservaPropia(id, usuario, horaEcuador())) {
      resultado = { status: 409, error: 'Solo puedes cancelar solicitudes pendientes o aprobadas antes de que empiecen.' };
      return;
    }
    if (reserva.tipo_reserva === 'laboratorio_completo') {
      avisarCancelacionDocente(reserva, findLaboratorioById(reserva.laboratorio_id).nombre);
    }
    resultado = { reserva: buscarReservaPropia(id, usuario) };
  });
  return resultado;
}
