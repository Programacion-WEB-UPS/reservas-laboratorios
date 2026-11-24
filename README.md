# LabReserva

Proyecto integrador de Programación y Plataformas Web para gestionar reservas de laboratorios y equipos. Esta primera entrega incluye el arranque local de React, Express y SQLite. El equipo diseñará el modelo de datos y los datos de prueba antes de implementar los módulos.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `client/` | Interfaz en React con Vite y servicio para consultar la API. |
| `server/` | API REST en Express. |
| `server/src/db/` | Conexión e inicialización de SQLite. |
| `server/data/` | Base generada localmente e ignorada por Git. |

React consulta la API y Express accede a SQLite mediante el módulo `node:sqlite` incluido en Node.js. El proyecto usa npm workspaces para instalar las dependencias desde la raíz.

## Ejecutar localmente

Usa Node.js 24 y npm. Si usas nvm, ejecuta `nvm install` y `nvm use` desde la raíz.

Instala las dependencias e inicializa la base desde la raíz del proyecto.

```bash
npm ci
npm run db:init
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

## Primera subida a GitHub

Si vas a crear un repositorio vacío llamado `reservas-laboratorios`, ejecuta lo siguiente desde esta carpeta. Cambia `TU_USUARIO` por tu usuario o por el nombre de la organización.

```bash
git init -b main
git add .
git commit -m "Crea la estructura inicial de LabReserva"
git remote add origin https://github.com/TU_USUARIO/reservas-laboratorios.git
git push -u origin main
```
