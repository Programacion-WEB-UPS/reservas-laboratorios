import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import {
  listUsers,
  findUserById,
  findAnyByEmail,
  createUser,
  updateUser,
  setUserActive,
  deleteUserWithoutHistory,
} from '../repositories/userRepository.js';

export const userRoutes = Router();

const ROLES_GESTIONABLES = ['Docente', 'Estudiante'];

userRoutes.use(requireSession, requireRole('Administrador'));

userRoutes.get('/', (req, res) => {
  res.json(listUsers());
});

userRoutes.post('/', async (req, res) => {
  const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
  const correo = typeof req.body?.correo === 'string' ? req.body.correo.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const rol = typeof req.body?.rol === 'string' ? req.body.rol.trim() : '';

  if (!nombre || !correo || !password || !ROLES_GESTIONABLES.includes(rol)) {
    return res.status(400).json({
      error: 'Completa nombre, correo, contraseña y un rol válido (Docente o Estudiante).',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' });
  }

  if (findAnyByEmail(correo)) {
    return res.status(409).json({ error: 'Ya existe una cuenta registrada con ese correo.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const nuevoUsuario = createUser({ nombre, correo, passwordHash, rol });
  res.status(201).json(nuevoUsuario);
});

userRoutes.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existente = findUserById(id);
  if (!existente) {
    return res.status(404).json({ error: 'Usuario no encontrado.' });
  }

  const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.trim() : '';
  const correo = typeof req.body?.correo === 'string' ? req.body.correo.trim().toLowerCase() : '';
  const rol = typeof req.body?.rol === 'string' ? req.body.rol.trim() : '';

  if (!nombre || !correo || !ROLES_GESTIONABLES.includes(rol)) {
    return res.status(400).json({
      error: 'Completa nombre, correo y un rol válido (Docente o Estudiante).',
    });
  }

  const otroConMismoCorreo = findAnyByEmail(correo);
  if (otroConMismoCorreo && otroConMismoCorreo.id !== id) {
    return res.status(409).json({ error: 'Ese correo ya pertenece a otra cuenta.' });
  }

  const actualizado = updateUser(id, { nombre, correo, rol });
  res.json(actualizado);
});

userRoutes.patch('/:id/estado', (req, res) => {
  const id = Number(req.params.id);
  const existente = findUserById(id);
  if (!existente) {
    return res.status(404).json({ error: 'Usuario no encontrado.' });
  }

  if (id === req.user.id) {
    return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta.' });
  }

  if (typeof req.body?.activo !== 'boolean') {
    return res.status(400).json({ error: 'Debes enviar activo como true o false.' });
  }

  const actualizado = setUserActive(id, req.body.activo);
  res.json(actualizado);
});

userRoutes.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Identificador de usuario no válido.' });
  }

  if (id === req.user.id) {
    return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta en sesión.' });
  }

  const resultado = deleteUserWithoutHistory(id);

  if (resultado.status === 'not_found') {
    return res.status(404).json({ error: 'Usuario no encontrado.' });
  }

  if (resultado.status === 'forbidden_admin') {
    return res.status(403).json({ error: 'Las cuentas de Administrador no se pueden eliminar.' });
  }

  if (resultado.status === 'has_history') {
    return res.status(409).json({
      error: 'El usuario tiene historial (reservas, incidencias o avisos) y no puede eliminarse; desactívalo para conservar su historial.',
      history: resultado.history,
    });
  }

  res.json({ deleted: true, id, usuario: resultado.user });
});
