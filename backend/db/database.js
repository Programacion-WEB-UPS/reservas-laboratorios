import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const directory = process.env.LABRESERVA_DATA_DIR || path.join(import.meta.dirname, '..', 'data');
mkdirSync(directory, { recursive: true });
export const db = new DatabaseSync(path.join(directory, 'reservas.sqlite'));

function migrarCodigoUnicoPorLaboratorio() {
  const tabla = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'equipos'"
  ).get();
  if (!tabla) return;

  const indices = db.prepare("PRAGMA index_list('equipos')").all();
  const tieneCodigoGlobalUnico = indices.some((indice) => {
    if (!indice.unique) return false;
    const columnas = db.prepare(`PRAGMA index_info('${indice.name.replace(/'/g, "''")}')`).all();
    return columnas.length === 1 && columnas[0].name === 'codigo';
  });
  if (!tieneCodigoGlobalUnico) return;

  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.exec('BEGIN IMMEDIATE');
    const secuencia = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'equipos'").get();
    db.exec(`
      CREATE TABLE equipos_nueva (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo TEXT NOT NULL, tipo TEXT NOT NULL,
        laboratorio_id INTEGER NOT NULL REFERENCES laboratorios(id) ON DELETE RESTRICT,
        estado TEXT NOT NULL DEFAULT 'operativo' CHECK (estado IN ('operativo','danado','en_reparacion')),
        UNIQUE (laboratorio_id,codigo),
        UNIQUE (id,laboratorio_id)
      );
      INSERT INTO equipos_nueva (id, codigo, tipo, laboratorio_id, estado)
      SELECT id, codigo, tipo, laboratorio_id, estado FROM equipos;
      DROP TABLE equipos;
      ALTER TABLE equipos_nueva RENAME TO equipos;
    `);
    if (secuencia) {
      db.prepare("INSERT INTO sqlite_sequence (name, seq) SELECT 'equipos', ? WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'equipos')").run(secuencia.seq);
      db.prepare("UPDATE sqlite_sequence SET seq = MAX(seq, ?) WHERE name = 'equipos'").run(secuencia.seq);
    }
    const erroresFk = db.prepare('PRAGMA foreign_key_check').all();
    if (erroresFk.length > 0) {
      throw new Error('Error de integridad referencial al migrar la tabla equipos.');
    }
    db.exec('COMMIT');
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw error;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

migrarCodigoUnicoPorLaboratorio();
db.exec('PRAGMA foreign_keys = ON');

export function runTransaction(operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    operation();
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}