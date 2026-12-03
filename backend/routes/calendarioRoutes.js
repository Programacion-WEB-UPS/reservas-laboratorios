import { dentroDelHorarioUniversidad, turnosUniversidad } from '../../shared/horarioUniversidad.mjs';
import { Router } from 'express';
import { requireSession } from '../middleware/authMiddleware.js';
import { findLaboratorioById } from '../repositories/laboratorioRepository.js';
import { listarHorarios, consultarReservasSemana } from '../repositories/horarioRepository.js';

import { horaEcuador, listarEquiposDelLaboratorio } from '../repositories/reservaRepository.js';

export const calendarioRoutes = Router({ mergeParams: true });

function fechaISO(fecha) {
  return fecha.toISOString().slice(0, 10);
}

function franjasDelDia(lab, horarios, reservas, operativos) {
  const hayAtencion = horarios.some(h => h.tipo === 'franja_atencion');
  const limites = [...horarios, ...reservas].flatMap(h => [h.hora_inicio, h.hora_fin]);
  if (hayAtencion) limites.push(...turnosUniversidad.flatMap(turno => [turno.inicio, turno.fin]));
  const horas = [...new Set(limites)].sort();
  const franjas = [];

  // Cada cambio de hora divide el día en tramos con un solo estado.
  for (let i = 1; i < horas.length; i++) {
    const inicio = horas[i - 1];
    const fin = horas[i];
    const coincide = h => h.hora_inicio < fin && h.hora_fin > inicio;
    const bloqueos = horarios.filter(h => h.tipo === 'bloqueo' && coincide(h));
    const abierto = horarios.some(h => h.tipo === 'franja_atencion' && coincide(h));
    const ocupadas = reservas.filter(coincide);
    const pausa = inicio >= '13:00' && fin <= '14:00' && hayAtencion;
    if (!bloqueos.length && !abierto && !ocupadas.length && !pausa) continue;

    let estado = 'Libre';
    let detalle = '';
    if (bloqueos.length || lab.estado === 'en_mantenimiento') {
      estado = 'Bloqueada';
      detalle = bloqueos.map(b => b.motivo || 'Bloqueo').join(' · ') || 'Mantenimiento';
    } else if (ocupadas.length) {
      estado = 'Reservada';
      detalle = ocupadas.some(r => r.tipo_reserva === 'laboratorio_completo')
        ? 'Laboratorio completo'
        : ocupadas.length + ' de ' + lab.capacidad + ' puestos reservados';
    } else if (!dentroDelHorarioUniversidad(inicio, fin)) {
      estado = 'Bloqueada';
      detalle = pausa ? 'Pausa de atención' : 'Fuera del horario de la universidad';
    }
    const disponibleEquipo = abierto && estado !== 'Bloqueada' && dentroDelHorarioUniversidad(inicio, fin)
      && ocupadas.length < lab.capacidad && !ocupadas.some(r => r.tipo_reserva === 'laboratorio_completo')
      && operativos.some(id => !ocupadas.some(r => r.equipo_id === id));
    franjas.push({ inicio, fin, estado, detalle, disponibleEquipo });
  }
  return franjas;
}

calendarioRoutes.get('/', requireSession, (req, res) => {
  const lab = findLaboratorioById(Number(req.params.laboratorioId));
  if (!lab) return res.status(404).json({ error: 'Laboratorio no encontrado.' });

  const { fecha } = req.query;
  const lunes = new Date(typeof fecha === 'string' ? fecha + 'T00:00:00Z' : NaN);
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    || Number.isNaN(lunes.getTime()) || fechaISO(lunes) !== fecha) {
    return res.status(400).json({ error: 'Selecciona una fecha válida.' });
  }
  if (fecha < horaEcuador().slice(0, 10)) {
    return res.status(400).json({ error: 'Selecciona hoy o una fecha futura para el calendario.' });
  }
  lunes.setUTCDate(lunes.getUTCDate() - (lunes.getUTCDay() + 6) % 7);
  const fechas = [];
  for (let i = 0; i < 7; i++) {
    fechas.push(fechaISO(lunes));
    lunes.setUTCDate(lunes.getUTCDate() + 1);
  }

  const horarios = listarHorarios(lab.id);
  const operativos = listarEquiposDelLaboratorio(lab.id).filter(e => e.estado === 'operativo').map(e => e.id);
  const reservas = consultarReservasSemana(lab.id, fechas[0], fechas[6]);
  res.json(fechas.map((fechaDia, i) => ({
    fecha: fechaDia,
    franjas: franjasDelDia(lab,
      horarios.filter(h => h.dia_semana === i + 1 || h.fecha_especifica === fechaDia),
      reservas.filter(r => r.fecha === fechaDia), operativos),
  })));
});
