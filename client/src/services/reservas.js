export async function consultarReservas(ruta = '', metodo = 'GET', datos, signal) {
  const token = localStorage.getItem('labreserva_token');
  const respuesta = await fetch('/api/reservas' + ruta, {
    method: metodo,
    signal,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });
  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo completar la operación de reservas.');
  return resultado;
}
