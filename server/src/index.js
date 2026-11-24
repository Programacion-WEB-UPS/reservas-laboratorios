import express from 'express';
import { openDatabase } from './db/database.js';

const app = express();
const database = openDatabase();
const port = 3001;

app.get('/api/health', (_request, response) => {
  try {
    database.prepare('PRAGMA schema_version').get();
    response.json({ status: 'ok' });
  } catch (error) {
    console.error('Error al consultar SQLite:', error);
    response.status(503).json({ status: 'unavailable' });
  }
});

app.listen(port, '127.0.0.1', (error) => {
  if (error) {
    database.close();
    console.error('No se pudo iniciar la API:', error.message);
    process.exitCode = 1;
    return;
  }

  console.log(`API disponible en http://127.0.0.1:${port}`);
});
