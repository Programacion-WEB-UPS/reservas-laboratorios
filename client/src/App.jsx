import { useEffect, useState } from 'react';
import { checkHealth, getCurrentUser, getRolePanel, login } from './services/api.js';
import LoginForm from './components/LoginForm.jsx';
import { AdminPanel, DocentePanel, EstudiantePanel } from './components/RolePanels.jsx';

const TOKEN_KEY = 'labreserva_token';

function getRolePath(rol = '') {
  const normalized = rol.toLowerCase();
  if (normalized.includes('admin')) return 'admin';
  if (normalized.includes('docente')) return 'docente';
  return 'estudiante';
}

function getHashPath() {
  return window.location.hash.replace(/^#\/?/, '') || '';
}

export default function App() {
  const [apiStatus, setApiStatus] = useState('Comprobando conexión...');
  const [usuario, setUsuario] = useState(null);
  const [rutaActual, setRutaActual] = useState(getHashPath());
  const [panelError, setPanelError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onHashChange = () => setRutaActual(getHashPath());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
      .then((user) => {
        setUsuario(user);
        if (!getHashPath()) {
          window.location.hash = `#/${getRolePath(user.rol)}`;
        }
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUsuario(null);
        setLoginError('Tu sesión venció. Inicia sesión nuevamente.');
      });
  }, []);

  useEffect(() => {
    if (!usuario || !rutaActual) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setPanelError('');
    getRolePanel(token, rutaActual).catch((err) => {
      if (err.message === 'SESION_VENCIDA') {
        localStorage.removeItem(TOKEN_KEY);
        setUsuario(null);
        setLoginError('Tu sesión venció. Inicia sesión nuevamente.');
      } else if (err.message === 'ACCESO_DENEGADO') {
        setPanelError(`Acceso denegado: tu rol (${usuario.rol}) no puede entrar a #/${rutaActual}.`);
      } else {
        setPanelError(err.message);
      }
    });
  }, [usuario, rutaActual]);

  async function handleLogin(correo, password) {
    setLoginError('');
    setPanelError('');
    setLoading(true);
    try {
      const { token, usuario: loggedUser } = await login(correo, password);
      localStorage.setItem(TOKEN_KEY, token);
      setUsuario(loggedUser);
      window.location.hash = `#/${getRolePath(loggedUser.rol)}`;
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setUsuario(null);
    setPanelError('');
    window.location.hash = '';
  }

  if (!usuario) {
    return (
      <main className="auth-shell">
        <p role="status" className="api-status-banner">{apiStatus}</p>
        <LoginForm onLogin={handleLogin} error={loginError} loading={loading} />
      </main>
    );
  }

  const userPath = getRolePath(usuario.rol);

  if (panelError || rutaActual !== userPath) {
    return (
      <main className="auth-shell">
        <section role="alert" className="card access-denied-card">
          <h2>Acceso denegado</h2>
          <p>{panelError || `Tu cuenta de ${usuario.rol} no tiene permiso para ver esta sección.`}</p>
          <div className="actions-row">
            <button
              type="button"
              className="btn-primary"
              onClick={() => { window.location.hash = `#/${userPath}`; }}
            >
              Volver a mi panel
            </button>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (userPath === 'admin') {
    return <AdminPanel usuario={usuario} apiStatus={apiStatus} onLogout={handleLogout} />;
  }
  if (userPath === 'docente') {
    return <DocentePanel usuario={usuario} apiStatus={apiStatus} onLogout={handleLogout} />;
  }
  return <EstudiantePanel usuario={usuario} apiStatus={apiStatus} onLogout={handleLogout} />;
}