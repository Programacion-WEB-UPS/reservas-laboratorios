import { randomBytes } from 'node:crypto';
import { findActiveUser } from '../repositories/userRepository.js';

const sessions = new Map();
const lifetime = 8 * 60 * 60 * 1000;
setInterval(() => {
  for (const [token, session] of sessions) {
    if (session.expires <= Date.now()) sessions.delete(token);
  }
}, 60000).unref();

export function createSession(userId) {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { userId, expires: Date.now() + lifetime });
  return token;
}

export function requireSession(req, res, next) {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.get('authorization') || '')?.[1];
  const session = sessions.get(token);
  if (session && session.expires > Date.now()) req.user = findActiveUser(session.userId);
  if (!req.user) return res.status(401).json({ error: 'Sesión inválida o vencida' });
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.sendStatus(401);
    if (!roles.includes(req.user.rol)) return res.sendStatus(403);
    next();
  };
}
