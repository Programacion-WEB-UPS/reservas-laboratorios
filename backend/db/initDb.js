import { readFileSync } from 'node:fs';
import path from 'node:path';
import { db } from './database.js';

const schema = readFileSync(path.join(import.meta.dirname, 'schema.sql'), 'utf8');
db.transaction(() => {
  if (process.argv.includes('--reset')) {
    // Primero las tablas hijas para respetar las referencias.
    for (const table of ['notificaciones','incidencias','reservas','horarios_bloqueos','equipos','laboratorios','usuarios']) {
      db.exec('DROP TABLE IF EXISTS ' + table);
    }
  }
  db.exec(schema);
})();
db.close();
console.log('Esquema SQLite listo.');
