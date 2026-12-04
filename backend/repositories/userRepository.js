import { db, runTransaction } from '../db/database.js';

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

function getUserHistoryCounts(userId) {
  const reservas = db
    .prepare('SELECT COUNT(*) AS total FROM reservas WHERE usuario_id = ?')
    .get(userId)?.total ?? 0;

  const incidencias = db
    .prepare('SELECT COUNT(*) AS total FROM incidencias WHERE usuario_id = ?')
    .get(userId)?.total ?? 0;

  const notificaciones = db
    .prepare('SELECT COUNT(*) AS total FROM notificaciones WHERE usuario_id = ?')
    .get(userId)?.total ?? 0;

  return { reservas, incidencias, notificaciones };
}

export function deleteUserWithoutHistory(id) {
  let outcome = { status: 'not_found' };

  runTransaction(() => {
    const user = findUserById(id);
    if (!user) {
      outcome = { status: 'not_found' };
      return;
    }

    if (user.rol === 'Administrador') {
      outcome = { status: 'forbidden_admin' };
      return;
    }

    const history = getUserHistoryCounts(id);
    const totalHistory = history.reservas + history.incidencias + history.notificaciones;

    if (totalHistory > 0) {
      outcome = {
        status: 'has_history',
        history,
        user,
      };
      return;
    }

    const deleted = db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
    outcome = {
      status: deleted.changes > 0 ? 'deleted' : 'not_found',
      user,
    };
  });

  return outcome;
}