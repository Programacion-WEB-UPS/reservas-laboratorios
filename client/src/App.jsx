import { useEffect, useState } from 'react';
import { checkHealth, getCurrentUser, login } from './services/api.js';
import LoginForm from './components/LoginForm.jsx';

const TOKEN_KEY = 'labreserva_token';

export default function App() {
  const [apiStatus, setApiStatus] = useState('Comprobando conexión...');
  const [usuario, setUsuario] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    checkHealth(controller.signal)
      .then(() => setApiStatus('API y base de datos conectadas.'))
      .catch(() => {
        if (!controller.signal.aborted) {
          setApiStatus('API no disponible. Inicia el backend y recarga.');
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!savedToken) return;

    getCurrentUser(savedToken)
      .then((user) => setUsuario(user))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUsuario(null);
      });
  }, []);

  async function handleLogin(correo, password) {
    setError('');
    setLoading(true);
    try {
      const { token, usuario: loggedUser } = await login(correo, password);
      localStorage.setItem(TOKEN_KEY, token);
      setUsuario(loggedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setUsuario(null);
  }

  return (
    <main>
      <h1>LabReserva</h1>
      <p role="status">{apiStatus}</p>

      {!usuario ? (
        <LoginForm onLogin={handleLogin} error={error} loading={loading} />
      ) : (
        <section>
          <h2>Panel de {usuario.rol}</h2>
          <p>
            Bienvenido, <strong>{usuario.nombre}</strong> ({usuario.correo})
          </p>
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </section>
      )}
    </main>
  );
}