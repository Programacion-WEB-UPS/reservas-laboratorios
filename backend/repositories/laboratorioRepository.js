import { db } from '../db/database.js';

export function findAllLaboratorios() {
  return db.prepare('SELECT * FROM laboratorios ORDER BY id DESC').all();
}

export function findLaboratorioById(id) {
  return db.prepare('SELECT * FROM laboratorios WHERE id = ?').get(id);
}

export function createLaboratorio({ nombre, ubicacion, capacidad, software_instalado, foto_url, estado }) {
  const result = db
    .prepare(
      `INSERT INTO laboratorios (nombre, ubicacion, capacidad, software_instalado, foto_url, estado)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      nombre.trim(),
      ubicacion.trim(),
      Number(capacidad),
      software_instalado?.trim() || null,
      foto_url?.trim() || null,
      estado || 'disponible'
    );

  return findLaboratorioById(result.lastInsertRowid);
}

export function updateLaboratorio(id, { nombre, ubicacion, capacidad, software_instalado, foto_url, estado }) {
  const result = db
    .prepare(
      `UPDATE laboratorios
       SET nombre = ?, ubicacion = ?, capacidad = ?, software_instalado = ?, foto_url = ?, estado = ?
       WHERE id = ?`
    )
    .run(
      nombre.trim(),
      ubicacion.trim(),
      Number(capacidad),
      software_instalado?.trim() || null,
      foto_url?.trim() || null,
      estado || 'disponible',
      id
    );

  if (result.changes === 0) return null;
  return findLaboratorioById(id);
}

export function deleteLaboratorio(id) {
  const result = db.prepare('DELETE FROM laboratorios WHERE id = ?').run(id);
  return result.changes > 0;
}