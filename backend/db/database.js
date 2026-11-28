import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const directory = process.env.LABRESERVA_DATA_DIR || path.join(import.meta.dirname, '..', 'data');
mkdirSync(directory, { recursive: true });
export const db = new DatabaseSync(path.join(directory, 'reservas.sqlite'));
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
