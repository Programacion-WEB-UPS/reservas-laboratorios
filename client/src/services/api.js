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
