import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { findByEmail } from '../repositories/userRepository.js';
import { createSession, requireSession, requireRole } from '../middleware/authMiddleware.js';

export const authRoutes = Router();

authRoutes.post('/login', async (req, res) => {
  const { correo, password } = req.body || {};
  if (typeof correo !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Ingresa correo y contraseña' });
  }
  const user = findByEmail(correo.trim());
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Credenciales incorrectas' });
  }
  const { id, nombre, rol } = user;
  res.json({ token: createSession(id), usuario: { id, nombre, correo: user.correo, rol } });
});

authRoutes.get('/me', requireSession, (req, res) => res.json(req.user));

authRoutes.get('/panel/admin', requireSession, requireRole('Administrador', 'admin'), (req, res) => {
  res.json({ panel: 'Administrador', mensaje: 'Acceso concedido al panel de administración.' });
});

authRoutes.get('/panel/docente', requireSession, requireRole('Docente', 'docente'), (req, res) => {
  res.json({ panel: 'Docente', mensaje: 'Acceso concedido al panel docente.' });
});

authRoutes.get('/panel/estudiante', requireSession, requireRole('Estudiante', 'estudiante'), (req, res) => {
  res.json({ panel: 'Estudiante', mensaje: 'Acceso concedido al panel estudiantil.' });
});