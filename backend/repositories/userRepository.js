import { db } from '../db/database.js';

export function findByEmail(email) {
  return db
    .prepare('SELECT id, nombre, correo, rol, password_hash FROM usuarios WHERE correo = ? AND activo = 1')
    .get(email);
}

export function findActiveUser(id) {
  return db
    .prepare('SELECT id, nombre, correo, rol FROM usuarios WHERE id = ? AND activo = 1')
    .get(id);
}

export function listUsers() {
  return db
    .prepare('SELECT id, nombre, correo, rol, activo, created_at FROM usuarios ORDER BY id ASC')
    .all();
}

export function findUserById(id) {
  return db
    .prepare('SELECT id, nombre, correo, rol, activo, created_at FROM usuarios WHERE id = ?')
    .get(id);
}

export function findAnyByEmail(email) {
  return db
    .prepare('SELECT id, correo FROM usuarios WHERE correo = ?')
    .get(email);
}

export function createUser({ nombre, correo, passwordHash, rol }) {
  const result = db
    .prepare('INSERT INTO usuarios (nombre, correo, password_hash, rol, activo) VALUES (?, ?, ?, ?, 1)')
    .run(nombre, correo, passwordHash, rol);

  return findUserById(Number(result.lastInsertRowid));
}

export function updateUser(id, { nombre, correo, rol }) {
  db.prepare('UPDATE usuarios SET nombre = ?, correo = ?, rol = ? WHERE id = ?')
    .run(nombre, correo, rol, id);

  return findUserById(id);
}

export function setUserActive(id, activo) {
  db.prepare('UPDATE usuarios SET activo = ? WHERE id = ?')
    .run(activo ? 1 : 0, id);

  return findUserById(id);
}