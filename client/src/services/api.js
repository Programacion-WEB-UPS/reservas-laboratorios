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