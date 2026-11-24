import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const dataDirectory = new URL('../../data/', import.meta.url);
const databasePath = fileURLToPath(new URL('reservas.sqlite', dataDirectory));

export function openDatabase() {
  mkdirSync(dataDirectory, { recursive: true });
  return new DatabaseSync(databasePath);
}
