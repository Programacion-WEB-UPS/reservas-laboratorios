export async function checkHealth(signal) {
  const response = await fetch('/api/health', { signal });

  if (!response.ok) {
    throw new Error('La API no está disponible.');
  }

  const health = await response.json();
  if (health.status !== 'ok') {
    throw new Error('La comprobación de la API falló.');
  }
}

export async function login(correo, password) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, password }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo iniciar sesión.');
  }

  return data;
}

export async function getCurrentUser(token) {
  const response = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error('Sesión inválida o vencida.');
  }

  return response.json();
}

export async function getRolePanel(token, rolePath) {
  const response = await fetch(`/api/auth/panel/${rolePath}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    throw new Error('SESION_VENCIDA');
  }
  if (response.status === 403) {
    throw new Error('ACCESO_DENEGADO');
  }
  if (!response.ok) {
    throw new Error('No se pudo cargar el panel.');
  }

  return response.json();
}

export async function getUsers(token) {
  const response = await fetch('/api/usuarios', {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo cargar la lista de usuarios.');
  }

  return data;
}

export async function createUser(token, userData) {
  const response = await fetch('/api/usuarios', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo crear el usuario.');
  }

  return data;
}

export async function updateUser(token, id, userData) {
  const response = await fetch(`/api/usuarios/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo actualizar el usuario.');
  }

  return data;
}

export async function setUserActiveStatus(token, id, activo) {
  const response = await fetch(`/api/usuarios/${id}/estado`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ activo }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo cambiar el estado del usuario.');
  }

  return data;
}

export async function getReports(token, desde, hasta) {
  const params = new URLSearchParams({ desde, hasta });
  const response = await fetch(`/api/reportes?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudieron cargar los reportes.');
  }

  return data;
}

export async function getLaboratorios(token) {
  const response = await fetch('/api/laboratorios', {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo cargar la lista de laboratorios.');
  }

  return data;
}

export async function createLaboratorio(token, labData) {
  const response = await fetch('/api/laboratorios', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(labData),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo crear el laboratorio.');
  }

  return data;
}

export async function updateLaboratorio(token, id, labData) {
  const response = await fetch(`/api/laboratorios/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(labData),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo actualizar el laboratorio.');
  }

  return data;
}

export async function deleteLaboratorio(token, id) {
  const response = await fetch(`/api/laboratorios/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'No se pudo eliminar el laboratorio.');
  }
}

export async function deleteUser(token, id) {
  const response = await fetch(`/api/usuarios/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'No se pudo eliminar el usuario.');
  }

  return data;
}