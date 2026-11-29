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

  function renderPanel() {
    const userPath = getRolePath(usuario.rol);
    if (panelError || rutaActual !== userPath) {
      return (
        <section role="alert">
          <h2>Acceso denegado</h2>
          <p>{panelError || `Tu cuenta de ${usuario.rol} no tiene permiso para ver esta sección.`}</p>
          <button type="button" onClick={() => { window.location.hash = `#/${userPath}`; }}>
            Volver a mi panel
          </button>
        </section>
      );
    }

    if (userPath === 'admin') return <AdminPanel usuario={usuario} />;
    if (userPath === 'docente') return <DocentePanel usuario={usuario} />;
    return <EstudiantePanel usuario={usuario} />;
  }

  return (
    <main>
      <h1>LabReserva</h1>
      <p role="status">{apiStatus}</p>

      {!usuario ? (
        <LoginForm onLogin={handleLogin} error={loginError} loading={loading} />
      ) : (
        <>
          {renderPanel()}
          <button type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </>
      )}
    </main>
  );
}