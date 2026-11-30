# LabReserva

Proyecto integrador de Programación y Plataformas Web para gestionar reservas de laboratorios y equipos. Esta primera entrega incluye el arranque local de React, Express y SQLite. La base local incluye siete tablas y datos de prueba para los tres roles.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `client/` | Interfaz en React con Vite y servicio para consultar la API. |
| `backend/` | API REST en Express. |
| `backend/db/` | Conexión e inicialización de SQLite. |
| `backend/data/` | Base generada localmente e ignorada por Git. |

React consulta la API y Express accede a SQLite mediante `node:sqlite`, incluido en Node.js. El proyecto usa npm workspaces para instalar las dependencias desde la raíz.

## Ejecutar localmente

Usa Node.js 26.13.0 y npm. Si usas nvm, ejecuta `nvm install` y `nvm use` desde la raíz.

Instala las dependencias e inicializa la base desde la raíz del proyecto.

```bash
npm ci
npm run db:init
npm run db:seed
```

En una terminal, inicia la API.

```bash
npm run dev:server
```

En otra terminal, inicia el frontend.

```bash
npm run dev:client
```

Abre [LabReserva en el navegador](http://127.0.0.1:5173). La pantalla debe mostrar que la API y la base de datos están conectadas. Puedes consultar la API directamente en [`/api/health`](http://127.0.0.1:3001/api/health).

Para verificar que el frontend compila, ejecuta `npm run build`.

## Base de datos

Cada integrante genera su archivo local en `backend/data/reservas.sqlite`. Para reconstruirlo desde cero, detén el servidor y ejecuta `npm run db:reset`. Este comando elimina los datos de las siete tablas y vuelve a cargar los ejemplos.

```mermaid
erDiagram
  laboratorios ||--o{ equipos : contiene
  laboratorios ||--o{ horarios_bloqueos : define
  laboratorios ||--o{ reservas : recibe
  usuarios ||--o{ reservas : solicita
  equipos o|--o{ reservas : ocupa
  equipos ||--o{ incidencias : presenta
  usuarios ||--o{ incidencias : reporta
  usuarios ||--o{ notificaciones : recibe

  usuarios {
    INTEGER id PK
    TEXT nombre
    TEXT correo UK
    TEXT password_hash
    TEXT rol
    INTEGER activo
    DATETIME created_at
  }
  laboratorios {
    INTEGER id PK
    TEXT nombre
    TEXT ubicacion
    INTEGER capacidad
    TEXT software_instalado
    TEXT foto_url
    TEXT estado
  }
  equipos {
    INTEGER id PK
    TEXT codigo UK
    TEXT tipo
    INTEGER laboratorio_id FK
    TEXT estado
  }
  horarios_bloqueos {
    INTEGER id PK
    INTEGER laboratorio_id FK
    TEXT tipo
    INTEGER dia_semana
    TEXT fecha_especifica
    TEXT hora_inicio
    TEXT hora_fin
    TEXT motivo
  }
  reservas {
    INTEGER id PK
    INTEGER usuario_id FK
    INTEGER laboratorio_id FK
    INTEGER equipo_id FK
    TEXT tipo_reserva
    TEXT fecha
    TEXT hora_inicio
    TEXT hora_fin
    TEXT asignatura
    TEXT motivo
    TEXT estado
    TEXT mensaje_admin
    DATETIME created_at
  }
  incidencias {
    INTEGER id PK
    INTEGER equipo_id FK
    INTEGER usuario_id FK
    TEXT descripcion
    TEXT prioridad
    TEXT estado
    DATETIME created_at
    DATETIME updated_at
  }
  notificaciones {
    INTEGER id PK
    INTEGER usuario_id FK
    TEXT tipo
    TEXT titulo
    TEXT mensaje
    INTEGER leida
    DATETIME created_at
  }
```

**Cómo leer el modelo.** PK identifica cada registro, FK enlaza dos tablas y UK indica un valor único. Toda reserva pertenece a un usuario y a un laboratorio. Para reservar el laboratorio completo, `equipo_id` queda vacío. Para reservar un equipo, SQLite comprueba que la pareja `(equipo_id, laboratorio_id)` corresponde a un equipo de ese laboratorio.

Una fila de `horarios_bloqueos` usa `dia_semana` para un horario recurrente o `fecha_especifica` para un día concreto. Las restricciones completas están en [el esquema SQL](backend/db/schema.sql).

| Rol | Correo de prueba | Contraseña de prueba |
| --- | --- | --- |
| Administrador | admin@ups.edu.ec | admin123 |
| Docente | docente@ups.edu.ec | docente123 |
| Estudiante | estudiante@ups.edu.ec | estudiante123 |

Envía `POST /api/auth/login` con un objeto JSON con los campos `correo` y `password`. Usa el token de respuesta en la cabecera `Authorization: Bearer <token>` al consultar `GET /api/auth/me`. Las sesiones duran ocho horas y se descartan al reiniciar el servidor. Para proteger las nuevas rutas usa primero `requireSession` y después `requireRole('Administrador')` u otro rol admitido.

### API de reservas

Usa la sesión de un docente o estudiante. Envía `POST /api/reservas` con `laboratorio_id`, `fecha` (AAAA-MM-DD), `hora_inicio` y `hora_fin` (HH:MM de Ecuador continental). Un docente envía también `asignatura` y `motivo` para solicitar el laboratorio completo. Un estudiante envía `equipo_id` para reservar un equipo operativo.

`GET /api/reservas` devuelve el historial del usuario autenticado. `PATCH /api/reservas/:id/cancelar` cancela una reserva propia pendiente o aprobada antes de su inicio. Express finaliza las reservas aprobadas que ya terminaron al arrancar y vuelve a comprobar cada 30 segundos.

En **Administrador → Solicitudes**, se pueden aprobar o rechazar las solicitudes pendientes con un mensaje. La aprobación vuelve a comprobar la disponibilidad y se rechaza si se cruza con alguna reserva ya confirmada. La decisión y el aviso se guardan juntos. El docente ve el mensaje en **Mis reservas**. La bandeja de avisos del issue #17 puede leer las filas que estas rutas ya guardan en `notificaciones`.
