import UserManagement from './UserManagement.jsx';
import ReportsPanel from './ReportsPanel.jsx';

export function AdminPanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Administrador</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong> ({usuario.correo}).</p>
      <UserManagement currentUserId={usuario.id} />
      <hr />
      <ReportsPanel />
    </section>
  );
}

export function DocentePanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Docente</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong>.</p>
      <ul>
        <li>Solicitar reservas de laboratorios y equipos</li>
        <li>Revisar estado de solicitudes y notificaciones</li>
      </ul>
    </section>
  );
}

export function EstudiantePanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Estudiante</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong>.</p>
      <ul>
        <li>Consultar horarios y disponibilidad de laboratorios</li>
        <li>Revisar avisos y estado de reservas</li>
      </ul>
    </section>
  );
}