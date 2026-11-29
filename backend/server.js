import express from 'express';
import cors from 'cors';
import { authRoutes } from './routes/authRoutes.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { laboratorioRoutes } from './routes/laboratorioRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { reportRoutes } from './routes/reportRoutes.js';

import { equipoRoutes } from './routes/equipoRoutes.js';

import { horarioRoutes } from './routes/horarioRoutes.js';

import { calendarioRoutes } from './routes/calendarioRoutes.js';

import { reservaRoutes } from './routes/reservaRoutes.js';

const app = express();
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/laboratorios/:laboratorioId/horarios', horarioRoutes);
app.use('/api/laboratorios/:laboratorioId/calendario', calendarioRoutes);
app.use('/api/laboratorios', laboratorioRoutes);
app.use('/api/equipos', equipoRoutes);
app.use('/api/reservas', reservaRoutes);
app.use('/api/usuarios', userRoutes);
app.use('/api/reportes', reportRoutes);
app.listen(3001, '127.0.0.1', () => console.log('API local en http://127.0.0.1:3001'));
