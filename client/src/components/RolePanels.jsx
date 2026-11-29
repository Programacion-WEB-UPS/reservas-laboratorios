export function AdminPanel({ usuario }) {
  return (
    <section>
      <h2>Panel de Administrador</h2>
      <p>Bienvenido, <strong>{usuario.nombre}</strong>.</p>
      <ul>
        <li>Gestión de usuarios (próximo issue #6)</li>
        <li>Reportes de ocupación e incidencias (próximo issue #7)</li>
      </ul>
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