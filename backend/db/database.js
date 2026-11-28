import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const directory = process.env.LABRESERVA_DATA_DIR || path.join(import.meta.dirname, '..', 'data');
mkdirSync(directory, { recursive: true });
export const db = new Database(path.join(directory, 'reservas.sqlite'));
db.pragma('foreign_keys = ON');
