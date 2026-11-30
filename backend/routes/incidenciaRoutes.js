import { Router } from 'express';
import { requireSession, requireRole } from '../middleware/authMiddleware.js';
import {
  listarEquiposParaReporte,
  buscarEquipoPorId,
  crearIncidencia,
  listarIncidenciasPorUsuario,
  listarTodasLasIncidencias,
  actualizarIncidenciaYEquipo,
} from '../repositories/incidenciaRepository.js';

export const incidenciaRoutes = Router();

const PRIORIDADES_VALIDAS = ['baja', 'media', 'alta'];
const ESTADOS_INCIDENCIA_VALIDOS = ['abierta', 'en_revision', 'resuelta'];
const ESTADOS_EQUIPO_VALIDOS = ['operativo', 'danado', 'en_reparacion'];

incidenciaRoutes.use(requireSession);

function validarReporte(body) {
  const { equipo_id, descripcion, prioridad } = body || {};
  const equipoId = Number(equipo_id);

  if (!Number.isSafeInteger(equipoId) || equipoId < 1) {
    return { error: 'Selecciona un equipo válido.' };
  }
  if (!buscarEquipoPorId(equipoId)) {
    return { error: 'El equipo seleccionado no existe.' };
  }
  if (typeof descripcion !== 'string' || !descripcion.trim()) {
    return { error: 'Ingresa una descripción del daño.' };
  }
  if (!PRIORIDADES_VALIDAS.includes(prioridad)) {
    return { error: 'La prioridad debe ser baja, media o alta.' };
  }

  return {
    datos: {
      equipo_id: equipoId,
      descripcion: descripcion.trim(),
      prioridad,
    },
  };
}

function validarActualizacion(body) {
  const { estado, estado_equipo } = body || {};

  if (estado === undefined && estado_equipo === undefined) {
    return { error: 'Envía al menos un estado de incidencia o de equipo para actualizar.' };
  }
  if (estado !== undefined && !ESTADOS_INCIDENCIA_VALIDOS.includes(estado)) {
    return { error: 'El estado de la incidencia debe ser abierta, en_revision o resuelta.' };
  }
  if (estado_equipo !== undefined && !ESTADOS_EQUIPO_VALIDOS.includes(estado_equipo)) {
    return { error: 'El estado del equipo debe ser operativo, danado o en_reparacion.' };
  }

  return { datos: { estado, estado_equipo } };
}

incidenciaRoutes.get('/equipos', (_req, res) => {
  res.json(listarEquiposParaReporte());
});

incidenciaRoutes.get('/mias', requireRole('Docente', 'Estudiante'), (req, res) => {
  res.json(listarIncidenciasPorUsuario(req.user.id));
});

incidenciaRoutes.post('/', requireRole('Docente', 'Estudiante'), (req, res) => {
  const { error, datos } = validarReporte(req.body);
  if (error) return res.status(400).json({ error });

  const nueva = crearIncidencia({
    ...datos,
    usuario_id: req.user.id,
  });

  res.status(201).json(nueva);
});

incidenciaRoutes.get('/', requireRole('Administrador'), (_req, res) => {
  res.json(listarTodasLasIncidencias());
});

incidenciaRoutes.patch('/:id', requireRole('Administrador'), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ error: 'ID de incidencia inválido.' });
  }

  const { error, datos } = validarActualizacion(req.body);
  if (error) return res.status(400).json({ error });

  const actualizada = actualizarIncidenciaYEquipo(id, datos);
  if (!actualizada) {
    return res.status(404).json({ error: 'Incidencia no encontrada.' });
  }

  // Punto de integración para #17 (notificaciones de Elkin):
  // aquí se dispone de actualizada.usuario_id, actualizada.estado y actualizada.equipo_estado.
  res.json(actualizada);
});