# LabReserva

Proyecto integrador de Programación y Plataformas Web para gestionar reservas de laboratorios y equipos. Incluye el arranque local de React, Express y SQLite, con siete tablas, datos de prueba para los tres roles y flujo completo de reservas, incidencias, reportes y notificaciones.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `client/` | Interfaz en React con Vite y servicios para consultar la API. |
| `backend/` | API REST en Express. |
| `backend/db/` | Conexión, esquema y datos iniciales de SQLite. |
| `backend/data/` | Base generada localmente e ignorada por Git. |

React consulta la API y Express accede a SQLite mediante `node:sqlite`, incluido en Node.js. El proyecto usa npm workspaces para instalar las dependencias desde la raíz.

## Requisitos previos

- **Git** para clonar el repositorio.
- **Node.js 26.13.0** (o `26.13.x`) y **npm**. Comprueba tu versión con `node -v`.
- Si usas `nvm`, ejecuta `nvm install` y `nvm use` desde la raíz del repositorio.

## Instalación y ejecución local

Ejecuta todos los comandos desde la **raíz del repositorio**.

1. **Clonar el repositorio y entrar a la carpeta:**

```bash
git clone [https://github.com/Programacion-WEB-UPS/reservas-laboratorios.git](https://github.com/Programacion-WEB-UPS/reservas-laboratorios.git)
cd reservas-laboratorios
```

2. **Instalar dependencias y preparar la base de datos local:**

```bash
npm ci
npm run db:init
npm run db:seed
```

- `npm run db:init` crea el archivo `backend/data/reservas.sqlite` y sus siete tablas.
- `npm run db:seed` carga las cuentas de prueba, laboratorios, equipos, horarios, reservas, incidencias y notificaciones de ejemplo.

3. **Iniciar la API (Terminal 1 — mantener abierta):**

```bash
npm run dev:server
```

Debe mostrar `API local en http://127.0.0.1:3001`. Mantén esta terminal abierta mientras uses la aplicación.

4. **Iniciar el frontend (Terminal 2 — mantener abierta):**

Abre una segunda terminal en la raíz del proyecto y ejecuta:

```bash
npm run dev:client
```

Mantén también esta terminal abierta mientras trabajas en el navegador.

## Comprobación rápida

- **API:** abre [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health).
  - Resultado esperado: `{"status":"ok"}`
- **Aplicación React:** abre [http://127.0.0.1:5173/](http://127.0.0.1:5173/).
  - La pantalla debe confirmar que la API y la base de datos están conectadas.
  - Inicia sesión con una cuenta de prueba (por ejemplo `admin@ups.edu.ec` / `admin123`) y comprueba que carga su panel.
- **Compilación de producción (opcional):** ejecuta `npm run build` desde la raíz para verificar que el cliente compila sin errores.

### Cuentas de prueba

| Rol | Correo de prueba | Contraseña de prueba |
| --- | --- | --- |
| Administrador | admin@ups.edu.ec | admin123 |
| Docente | docente@ups.edu.ec | docente123 |
| Estudiante | estudiante@ups.edu.ec | estudiante123 |

### Verificación por sistema operativo

| Sistema operativo | Entorno probado | Resultado |
| --- | --- | --- |
| Windows (CMD) | Node `v26.13.1`, clon limpio (`npm ci`, `db:init`, `db:seed`, `dev:server`, `dev:client`) | Probado por Elkin Chamba: `/api/health` devolvió `{"status":"ok"}` y React cargó con inicio de sesión operativo. |
| macOS | Pendiente de confirmación por Daniel | Por confirmar durante la revisión del PR. |

## Base de datos

Cada integrante genera su archivo local en `backend/data/reservas.sqlite`.

- `npm run db:init` y `npm run db:seed` preparan la base local por primera vez.
- `npm run db:reset` **borra todos tus registros de trabajo** de las siete tablas y vuelve a cargar únicamente los datos de ejemplo. Detén el servidor (`Ctrl + C` en la Terminal 1) antes de ejecutarlo.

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
    TEXT tipo
    INTEGER laboratorio_id FK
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

## Autenticación y API de reservas

Envía `POST /api/auth/login` con un objeto JSON con los campos `correo` y `password`. Usa el token de respuesta en la cabecera `Authorization: Bearer <token>` al consultar `GET /api/auth/me`. Las sesiones duran ocho horas y se descartan al reiniciar el servidor. Para proteger las rutas usa primero `requireSession` y después `requireRole('Administrador')` u otro rol admitido.

Usa la sesión de un docente o estudiante. Envía `POST /api/reservas` con `laboratorio_id`, `fecha` (AAAA-MM-DD), `hora_inicio` y `hora_fin` (HH:MM de Ecuador continental). Un docente envía también `asignatura` y `motivo` para solicitar el laboratorio completo. Un estudiante envía `equipo_id` para reservar un equipo operativo.

`GET /api/reservas` devuelve el historial del usuario autenticado. `PATCH /api/reservas/:id/cancelar` cancela una reserva propia pendiente o aprobada antes de su inicio. Express finaliza las reservas aprobadas que ya terminaron al arrancar y vuelve a comprobar cada 30 segundos.

En **Administrador → Solicitudes**, se pueden aprobar o rechazar las solicitudes pendientes con un mensaje. La aprobación vuelve a comprobar la disponibilidad y se rechaza si se cruza con alguna reserva ya confirmada. La decisión y el aviso se guardan juntos. El docente ve el mensaje en **Mis reservas**, y todos los roles pueden consultar y marcar como leídos sus avisos desde la bandeja de notificaciones (`/api/notificaciones`).