import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import express from 'express';

test('Login con tres roles, clave incorrecta y usuario inactivo', async () => {
  const directorio = mkdtempSync(path.join(tmpdir(), 'lab-login-'));
  process.env.LABRESERVA_DATA_DIR = directorio;
  for (const script of ['initDb.js', 'seed.js']) {
    execFileSync(process.execPath, [path.join(import.meta.dirname, '..', 'db', script)]);
  }
  const { authRoutes } = await import('../routes/authRoutes.js');
  const { db } = await import('../db/database.js');
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  const servidor = app.listen(0, '127.0.0.1');
  try {
    await once(servidor, 'listening');
    const url = 'http://127.0.0.1:' + servidor.address().port + '/api/auth/login';
    function login(nombre, password) {
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: nombre + '@ups.edu.ec', password })
      });
    }

    for (const [nombre, rol] of Object.entries({ admin: 'Administrador', docente: 'Docente', estudiante: 'Estudiante' })) {
      const respuesta = await login(nombre, nombre + '123');
      assert.equal(respuesta.status, 200);
      const datos = await respuesta.json();
      assert.equal(datos.usuario.rol, rol);
      assert.ok(datos.token);
      assert.equal('password_hash' in datos.usuario, false);
    }
    assert.equal((await login('docente', 'incorrecta')).status, 401);
    db.prepare('UPDATE usuarios SET activo = 0 WHERE correo = ?').run('docente@ups.edu.ec');
    assert.equal((await login('docente', 'docente123')).status, 401);
  } finally {
    await new Promise(resolve => servidor.close(resolve));
    db.close();
    rmSync(directorio, { recursive: true, force: true });
  }
});
