CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  rol TEXT NOT NULL CHECK (rol IN ('Administrador','Docente','Estudiante')),
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1)),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS laboratorios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL, ubicacion TEXT NOT NULL,
  capacidad INTEGER NOT NULL CHECK (capacidad > 0),
  software_instalado TEXT, foto_url TEXT,
  estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible','en_mantenimiento'))
);
CREATE TABLE IF NOT EXISTS equipos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL, tipo TEXT NOT NULL,
  laboratorio_id INTEGER NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  estado TEXT NOT NULL DEFAULT 'operativo' CHECK (estado IN ('operativo','danado','en_reparacion')),
  UNIQUE (laboratorio_id,codigo),
  UNIQUE (id,laboratorio_id)
);
CREATE TABLE IF NOT EXISTS horarios_bloqueos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  laboratorio_id INTEGER NOT NULL REFERENCES laboratorios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('franja_atencion','bloqueo')),
  dia_semana INTEGER CHECK (dia_semana BETWEEN 1 AND 7),
  fecha_especifica TEXT CHECK (fecha_especifica IS NULL OR date(fecha_especifica,'+0 days') IS fecha_especifica),
  hora_inicio TEXT NOT NULL, hora_fin TEXT NOT NULL, motivo TEXT,
  CHECK ((dia_semana IS NULL) <> (fecha_especifica IS NULL)),
  CHECK (hora_inicio < hora_fin AND hora_fin < '24:00'
    AND hora_inicio GLOB '[0-2][0-9]:[0-5][0-9]' AND hora_fin GLOB '[0-2][0-9]:[0-5][0-9]')
);
CREATE TABLE IF NOT EXISTS reservas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  laboratorio_id INTEGER NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
  equipo_id INTEGER,
  tipo_reserva TEXT NOT NULL CHECK (tipo_reserva IN ('laboratorio_completo','equipo')),
  fecha TEXT NOT NULL CHECK (date(fecha,'+0 days') IS fecha),
  hora_inicio TEXT NOT NULL, hora_fin TEXT NOT NULL,
  asignatura TEXT, motivo TEXT,
  estado TEXT NOT NULL CHECK (estado IN ('Pendiente','Aprobada','Rechazada','Cancelada','Finalizada')),
  mensaje_admin TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (equipo_id,laboratorio_id) REFERENCES equipos(id,laboratorio_id) ON DELETE RESTRICT,
  CHECK ((tipo_reserva='equipo') = (equipo_id IS NOT NULL)),
  CHECK (hora_inicio < hora_fin AND hora_fin < '24:00'
    AND hora_inicio GLOB '[0-2][0-9]:[0-5][0-9]' AND hora_fin GLOB '[0-2][0-9]:[0-5][0-9]')
);
CREATE TABLE IF NOT EXISTS incidencias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  equipo_id INTEGER NOT NULL REFERENCES equipos(id) ON DELETE RESTRICT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  descripcion TEXT NOT NULL, prioridad TEXT NOT NULL CHECK (prioridad IN ('baja','media','alta')),
  estado TEXT NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta','en_revision','resuelta')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notificaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL, titulo TEXT NOT NULL, mensaje TEXT NOT NULL,
  leida INTEGER NOT NULL DEFAULT 0 CHECK (leida IN (0,1)), created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
