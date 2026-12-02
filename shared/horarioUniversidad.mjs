export const turnosUniversidad = [
  { nombre: 'Mañana', inicio: '07:00', fin: '13:00' },
  { nombre: 'Tarde', inicio: '14:00', fin: '22:00' },
];

export const mensajeHorarioUniversidad = 'El horario de la universidad es de 07:00 a 13:00 y de 14:00 a 22:00. Elige horas dentro de un solo turno.';

export function dentroDelHorarioUniversidad(inicio, fin) {
  return inicio < fin && turnosUniversidad.some(turno => inicio >= turno.inicio && fin <= turno.fin);
}
