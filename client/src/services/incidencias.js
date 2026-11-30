export async function getEquiposParaReporte(token) {
  const response = await fetch('/api/incidencias/equipos', {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo cargar la lista de equipos.');
  }

  return data;
}

export async function getMisIncidencias(token) {
  const response = await fetch('/api/incidencias/mias', {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudieron cargar tus reportes.');
  }

  return data;
}

export async function createIncidencia(token, payload) {
  const response = await fetch('/api/incidencias', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo enviar el reporte de daño.');
  }

  return data;
}   

export async function getAllIncidencias(token) {
  const response = await fetch('/api/incidencias', {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo cargar la lista de incidencias.');
  }

  return data;
}

export async function updateIncidencia(token, id, payload) {
  const response = await fetch(`/api/incidencias/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo actualizar la incidencia.');
  }

  return data;
}