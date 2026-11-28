import { Router } from 'express';
import { db } from '../db/database.js';

export const healthRoutes = Router();
healthRoutes.get('/', (_req, res) => {
  try {
    db.prepare('SELECT id FROM usuarios LIMIT 1').get();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
