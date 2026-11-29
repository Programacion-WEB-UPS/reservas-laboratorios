export async function solicitarEquipos(metodo = 'GET', id = null, equipo) {
  const token = localStorage.getItem('labreserva_token');
  const url = id === null ? '/api/equipos' : '/api/equipos/' + id;
  const respuesta = await fetch(url, {
    method: metodo,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(equipo),
  });
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}));
    throw new Error(datos.error || 'No se pudo completar la operación.');
  }
  if (respuesta.status !== 204) return respuesta.json();
}
