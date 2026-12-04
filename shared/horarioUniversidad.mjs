export const turnosUniversidad = [
  { nombre: 'Mañana', inicio: '07:00', fin: '13:00' },
  { nombre: 'Tarde', inicio: '14:00', fin: '22:00' },
];

export const mensajeHorarioUniversidad = 'El horario de la universidad es de 07:00 a 13:00 y de 14:00 a 22:00. Elige horas dentro de un solo turno.';

export function dentroDelHorarioUniversidad(inicio, fin) {
  return inicio < fin && turnosUniversidad.some(turno => inicio >= turno.inicio && fin <= turno.fin);
}

export function buscarHorarioEnConflicto(horarios, id, propuesta) {
  const mismoDiaYTipo = horario => horario.tipo === propuesta.tipo
    && horario.dia_semana === propuesta.dia && horario.fecha_especifica === propuesta.fecha;

  const actual = horarios.find(horario => horario.id === id);
  const reduceFranja = actual && mismoDiaYTipo(actual)
    && propuesta.inicio >= actual.hora_inicio && propuesta.fin <= actual.hora_fin;
  const sinCambiosDeHoras = reduceFranja
    && propuesta.inicio === actual.hora_inicio && propuesta.fin === actual.hora_fin;

  return horarios.find(horario => {
    if (horario.id === id || !mismoDiaYTipo(horario)) return false;
    if (horario.hora_inicio >= propuesta.fin || horario.hora_fin <= propuesta.inicio) return false;

    // Se pueden corregir solapamientos antiguos reduciendo una franja, sin crear duplicados.
    const duplicado = horario.hora_inicio === propuesta.inicio && horario.hora_fin === propuesta.fin;
    return !reduceFranja || (duplicado && !sinCambiosDeHoras);
  });
}

export function mensajeHorarioEnConflicto(horario) {
  return 'La franja se cruza con el horario de ' + horario.hora_inicio + ' a ' + horario.hora_fin
    + '. Ajusta las horas o edita esa franja.';
}
