const formato = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Guayaquil',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function fechaHoraEcuador(fecha = new Date()) {
  return formato.format(fecha);
}

export function hoyEcuador() {
  return fechaHoraEcuador().slice(0, 10);
}
