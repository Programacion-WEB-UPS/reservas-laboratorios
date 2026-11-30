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
import { finalizarReservasVencidas } from './repositories/reservaRepository.js';
import { incidenciaRoutes } from './routes/incidenciaRoutes.js';
import { notificacionRoutes } from './routes/notificacionRoutes.js';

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
app.use('/api/incidencias', incidenciaRoutes);
app.use('/api/notificaciones', notificacionRoutes);
function actualizarReservas() {
  try {
    finalizarReservasVencidas();
  } catch (error) {
    console.error('No se pudieron actualizar las reservas:', error.message);
  }
}

actualizarReservas();
setInterval(actualizarReservas, 30_000).unref();

app.listen(3001, '127.0.0.1', () => console.log('API local en http://127.0.0.1:3001'));
