import { useState } from 'react';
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

export function AdminPanel({ usuario }) {
  const [seccion, setSeccion] = useState('usuarios');

  return (
    <section>
      <h2>Panel de Administrador</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong> ({usuario.correo}).</p>

      <nav aria-label="Secciones de administrador">
        <button
          type="button"
          onClick={() => setSeccion('usuarios')}
          disabled={seccion === 'usuarios'}
        >
          Usuarios
        </button>
        <button
          type="button"
          onClick={() => setSeccion('laboratorios')}
          disabled={seccion === 'laboratorios'}
        >
          Laboratorios
        </button>
        <button
          type="button"
          onClick={() => setSeccion('reportes')}
          disabled={seccion === 'reportes'}
        >
          Reportes
        </button>
        <button type="button" onClick={() => setSeccion('equipos')} disabled={seccion === 'equipos'}>
          Equipos
        </button>
        <button type="button" onClick={() => setSeccion('horarios')} disabled={seccion === 'horarios'}>
          Horarios
        </button>
        <button type="button" onClick={() => setSeccion('calendario')} disabled={seccion === 'calendario'}>
          Calendario
        </button>
        <button type="button" onClick={() => setSeccion('incidencias')} disabled={seccion === 'incidencias'}>
          Incidencias
        </button>
        <button type="button" onClick={() => setSeccion('solicitudes')} disabled={seccion === 'solicitudes'}>
          Solicitudes
        </button>
        <button type="button" onClick={() => setSeccion('notificaciones')} disabled={seccion === 'notificaciones'}>
          Notificaciones
        </button>
      </nav>

      <hr />

      {seccion === 'solicitudes' && <SolicitudesPanel />}
      {seccion === 'usuarios' && <UserManagement currentUserId={usuario.id} />}
      {seccion === 'laboratorios' && <LaboratorioManagement />}
      {seccion === 'equipos' && <EquipoManagement />}
      {seccion === 'horarios' && <HorariosPanel />}
      {seccion === 'calendario' && <CalendarioPanel />}
      {seccion === 'reportes' && <ReportsPanel />}
      {seccion === 'incidencias' && <IncidenciaManagement />}
      {seccion === 'notificaciones' && <NotificacionesPanel />}
    </section>
  );
}

export function DocentePanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Docente</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong>.</p>
      <ReservasPanel docente />
      <CalendarioPanel />
      <hr />
      <IncidenciaReportForm />
      <NotificacionesPanel />
    </section>
  );
}

export function EstudiantePanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Estudiante</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong>.</p>
      <ReservasPanel docente={false} />
      <CalendarioPanel />
      <hr />
      <IncidenciaReportForm />
      <NotificacionesPanel />
    </section>
  );
}