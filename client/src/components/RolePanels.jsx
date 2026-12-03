import { useEffect, useState } from 'react';
import CalendarioPanel from './CalendarioPanel.jsx';
import HorariosPanel from './HorariosPanel.jsx';
import EquipoManagement from './EquipoManagement.jsx';
import UserManagement from './UserManagement.jsx';
import ReportsPanel from './ReportsPanel.jsx';
import LaboratorioManagement from './LaboratorioManagement.jsx';
import IncidenciaReportForm from './IncidenciaReportForm.jsx';
import IncidenciaManagement from './IncidenciaManagement.jsx';
import ReservasPanel from './ReservasPanel.jsx';
import SolicitudesPanel from './SolicitudesPanel.jsx';
import NotificacionesPanel from './NotificacionesPanel.jsx';

import { contarMisNotificacionesNoLeidas } from '../services/notificaciones.js';

function RoleShell({
  roleClass,
  roleLabel,
  usuario,
  apiStatus,
  onLogout,
  navItems,
  seccion,
  onSelect,
  title,
  subtitle,
  children,
}) {
  const [noLeidas, setNoLeidas] = useState(0);
  const [revisionAvisos, setRevisionAvisos] = useState(0);

  useEffect(() => {
    let peticion;
    function actualizarContador() {
      peticion?.abort();
      peticion = new AbortController();
      contarMisNotificacionesNoLeidas(peticion.signal).then(setNoLeidas).catch(() => {});
    }
    actualizarContador();
    const intervalo = setInterval(actualizarContador, 10_000);
    window.addEventListener('focus', actualizarContador);
    return () => {
      peticion?.abort();
      clearInterval(intervalo);
      window.removeEventListener('focus', actualizarContador);
    };
  }, [usuario.id, revisionAvisos, seccion]);

  return (
    <div className={`app-shell ${roleClass}`}>
      <aside className="app-sidebar">
        <div className="sidebar-top">
          <p className="brand-mark">
            <strong>LAB</strong> <span>/ reservas</span>
          </p>
          <span className="role-pill">{roleLabel}</span>
        </div>

        <nav className="role-nav" aria-label={`Secciones de ${roleLabel.toLowerCase()}`}>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${seccion === item.id ? 'is-active' : ''}`}
              aria-current={seccion === item.id ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              {item.label}
              {item.id === 'notificaciones' && noLeidas > 0 && (
                <span className="nav-aviso-contador" aria-label={noLeidas + ' sin leer'}>{noLeidas}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="btn-logout" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <p className="topbar-breadcrumb">
            LabReserva / <strong>{roleLabel}</strong>
          </p>
          <div className="topbar-meta">
            <p role="status" className="topbar-status">{apiStatus}</p>
            <span className="topbar-user">{usuario.nombre}</span>
          </div>
        </header>

        <main className="app-content">
          <div className="panel-header">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          <div className="card panel-body">
            {seccion === 'notificaciones'
              ? <NotificacionesPanel totalNoLeidas={noLeidas} alCambiarAvisos={() => setRevisionAvisos(n => n + 1)} />
              : children}
          </div>
        </main>
      </div>
    </div>
  );
}

const ADMIN_NAV = [
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'laboratorios', label: 'Laboratorios' },
  { id: 'equipos', label: 'Equipos' },
  { id: 'horarios', label: 'Horarios y bloqueos' },
  { id: 'calendario', label: 'Calendario' },
  { id: 'solicitudes', label: 'Solicitudes' },
  { id: 'incidencias', label: 'Incidencias' },
  { id: 'reportes', label: 'Reportes' },
  { id: 'notificaciones', label: 'Notificaciones' },
];

const USER_NAV = [
  { id: 'calendario', label: 'Calendario' },
  { id: 'reservas', label: 'Mis reservas' },
  { id: 'incidencias', label: 'Reportar incidencia' },
  { id: 'notificaciones', label: 'Notificaciones' },
];

function usarSeccion(rol, usuarioId, opciones, inicial) {
  const clave = 'labreserva_seccion:' + rol + ':' + usuarioId;
  const [seccion, cambiarSeccion] = useState(() => {
    const anterior = sessionStorage.getItem(clave);
    return opciones.some(opcion => opcion.id === anterior) ? anterior : inicial;
  });
  function setSeccion(valor) {
    sessionStorage.setItem(clave, valor);
    cambiarSeccion(valor);
  }
  return [seccion, setSeccion];
}

export function AdminPanel({ usuario, apiStatus, onLogout }) {
  const [seccion, setSeccion] = usarSeccion('admin', usuario.id, ADMIN_NAV, 'usuarios');
  const [franja, setFranja] = useState(null);
  function gestionarFranja(datos) {
    setFranja(datos);
    setSeccion('horarios');
  }

  return (
    <RoleShell
      roleClass="role-admin"
      roleLabel="Administrador"
      usuario={usuario}
      apiStatus={apiStatus}
      onLogout={onLogout}
      navItems={ADMIN_NAV}
      seccion={seccion}
      onSelect={valor => { setFranja(null); setSeccion(valor); }}
      title="Panel de Administrador"
      subtitle={`Bienvenido, ${usuario.nombre} (${usuario.correo}).`}
    >
      {seccion === 'solicitudes' && <SolicitudesPanel />}
      {seccion === 'usuarios' && <UserManagement currentUserId={usuario.id} />}
      {seccion === 'laboratorios' && <LaboratorioManagement />}
      {seccion === 'equipos' && <EquipoManagement />}
      {seccion === 'horarios' && <HorariosPanel franjaInicial={franja} />}
      {seccion === 'calendario' && <CalendarioPanel alElegirFranja={gestionarFranja} accion="Gestionar franja" />}
      {seccion === 'reportes' && <ReportsPanel />}
      {seccion === 'incidencias' && <IncidenciaManagement />}
    </RoleShell>
  );
}

export function DocentePanel({ usuario, apiStatus, onLogout }) {
  const [seccion, setSeccion] = usarSeccion('docente', usuario.id, USER_NAV, 'calendario');
  const [franja, setFranja] = useState(null);
  function reservarFranja(datos) {
    setFranja(datos);
    setSeccion('reservas');
  }

  return (
    <RoleShell
      roleClass="role-docente"
      roleLabel="Docente"
      usuario={usuario}
      apiStatus={apiStatus}
      onLogout={onLogout}
      navItems={USER_NAV}
      seccion={seccion}
      onSelect={valor => { setFranja(null); setSeccion(valor); }}
      title="Agenda de laboratorios"
      subtitle={`Bienvenido, ${usuario.nombre}. Reserva laboratorios completos para tus clases y prácticas.`}
    >
      {seccion === 'calendario' && <CalendarioPanel alElegirFranja={reservarFranja} />}
      {seccion === 'reservas' && <ReservasPanel docente franjaInicial={franja} />}
      {seccion === 'incidencias' && <IncidenciaReportForm />}
    </RoleShell>
  );
}

export function EstudiantePanel({ usuario, apiStatus, onLogout }) {
  const [seccion, setSeccion] = usarSeccion('estudiante', usuario.id, USER_NAV, 'calendario');
  const [franja, setFranja] = useState(null);
  function reservarFranja(datos) {
    setFranja(datos);
    setSeccion('reservas');
  }

  return (
    <RoleShell
      roleClass="role-estudiante"
      roleLabel="Estudiante"
      usuario={usuario}
      apiStatus={apiStatus}
      onLogout={onLogout}
      navItems={USER_NAV}
      seccion={seccion}
      onSelect={valor => { setFranja(null); setSeccion(valor); }}
      title="Agenda de laboratorios"
      subtitle={`Bienvenido, ${usuario.nombre}. Elige una franja libre y reserva un equipo operativo.`}
    >
      {seccion === 'calendario' && <CalendarioPanel alElegirFranja={reservarFranja} paraEstudiante />}
      {seccion === 'reservas' && <ReservasPanel docente={false} franjaInicial={franja} />}
      {seccion === 'incidencias' && <IncidenciaReportForm />}
    </RoleShell>
  );
}