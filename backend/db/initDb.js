import { readFileSync } from 'node:fs';
import path from 'node:path';
import { db, runTransaction } from './database.js';

const schema = readFileSync(path.join(import.meta.dirname, 'schema.sql'), 'utf8');
runTransaction(() => {
  if (process.argv.includes('--reset')) {
    // Primero las tablas hijas para respetar las referencias.
    for (const table of ['notificaciones','incidencias','reservas','horarios_bloqueos','equipos','laboratorios','usuarios']) {
      db.exec('DROP TABLE IF EXISTS ' + table);
    }
  }
  if (process.argv.includes('--reset')) db.exec('PRAGMA user_version = 0');
  db.exec(schema);
});
db.close();
console.log('Esquema SQLite listo.');
