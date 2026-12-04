export async function consultarHorario(laboratorio, ruta, opciones = {}) {
  const token = localStorage.getItem('labreserva_token');
  const respuesta = await fetch('/api/laboratorios/' + laboratorio + '/' + ruta, {
    method: opciones.metodo || 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(opciones.datos),
  });
  if (respuesta.status === 204) return;
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(datos.error || 'No se pudo consultar o guardar la información.');
    error.conflicto = datos.conflicto;
    throw error;
  }
  return datos;
}
