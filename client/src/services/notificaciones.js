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