import { openDatabase } from './database.js';

const database = openDatabase();
try {
  database.exec('PRAGMA journal_mode = WAL');
} finally {
  database.close();
}

console.log('Base de datos local disponible en server/data/reservas.sqlite.');
