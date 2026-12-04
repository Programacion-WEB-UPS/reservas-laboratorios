import { db } from '../db/database.js';

export function listarEquipos(laboratorioId) {
  if (laboratorioId) {
    return db.prepare('SELECT * FROM equipos WHERE laboratorio_id = ? ORDER BY codigo').all(laboratorioId);
  }
  return db.prepare('SELECT * FROM equipos ORDER BY laboratorio_id, codigo').all();
}

export function crearEquipo({ codigo, tipo, laboratorio_id, estado }) {
  const resultado = db.prepare(
    'INSERT INTO equipos (codigo, tipo, laboratorio_id, estado) VALUES (?, ?, ?, ?)'
  ).run(codigo, tipo, laboratorio_id, estado);
  return db.prepare('SELECT * FROM equipos WHERE id = ?').get(resultado.lastInsertRowid);
}

export function editarEquipo(id, { codigo, tipo, laboratorio_id, estado }) {
  const resultado = db.prepare(
    'UPDATE equipos SET codigo = ?, tipo = ?, laboratorio_id = ?, estado = ? WHERE id = ?'
  ).run(codigo, tipo, laboratorio_id, estado, id);
  return resultado.changes;
}

export function eliminarEquipo(id) {
  return db.prepare('DELETE FROM equipos WHERE id = ?').run(id).changes;
}
