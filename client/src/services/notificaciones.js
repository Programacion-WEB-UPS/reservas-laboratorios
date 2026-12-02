const TOKEN_KEY = 'labreserva_token';

function getAuthHeaders() {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function listarMisNotificaciones() {
  const response = await fetch('/api/notificaciones', {
    headers: getAuthHeaders(),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudieron cargar las notificaciones.');
  }

  return data;
}

export async function marcarNotificacionComoLeida(id) {
  const response = await fetch(`/api/notificaciones/${id}/leida`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo marcar la notificación como leída.');
  }

  return data;
}
export async function contarMisNotificacionesNoLeidas(signal) {
  const respuesta = await fetch('/api/notificaciones/no-leidas', { headers: getAuthHeaders(), signal });
  if (!respuesta.ok) throw new Error('No se pudo consultar el contador.');
  const datos = await respuesta.json();
  return datos.total;
}
