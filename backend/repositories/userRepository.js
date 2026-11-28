import { db } from '../db/database.js';

export function findByEmail(email) {
  return db.prepare('SELECT id, nombre, correo, rol, password_hash FROM usuarios WHERE correo = ? AND activo = 1').get(email);
}

export function findActiveUser(id) {
  return db.prepare('SELECT id, nombre, correo, rol FROM usuarios WHERE id = ? AND activo = 1').get(id);
}
