import { useEffect, useState } from 'react';
import { checkHealth } from './services/api.js';

export default function App() {
  const [status, setStatus] = useState('Comprobando conexión…');

  useEffect(() => {
    const controller = new AbortController();

    checkHealth(controller.signal)
      .then(() => setStatus('API y base de datos conectadas.'))
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus('API no disponible. Inicia el backend y recarga la página.');
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>LabReserva</h1>
      <p>Sistema de reservas de laboratorios y equipos.</p>
      <p role="status">{status}</p>
    </main>
  );
}
