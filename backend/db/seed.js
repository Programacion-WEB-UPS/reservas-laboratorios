import { turnosUniversidad } from '../../shared/horarioUniversidad.mjs';
import bcrypt from 'bcryptjs';
import { db, runTransaction } from './database.js';

const roles = ['Administrador', 'Docente', 'Estudiante'];
const cuentas = ['admin','docente','estudiante'];

runTransaction(() => {
  // El marcador evita duplicar o sobrescribir datos modificados después de la primera carga.
  if (db.prepare('PRAGMA user_version').get().user_version === 1) return;
  const usuario = db.prepare('INSERT INTO usuarios(nombre,correo,password_hash,rol) VALUES (?,?,?,?)');
  const [admin, docente, estudiante] = cuentas.map((nombre, i) =>
    usuario.run(nombre, nombre + '@ups.edu.ec', bcrypt.hashSync(nombre + '123', 10), roles[i]).lastInsertRowid);

  const lab = db.prepare('INSERT INTO laboratorios(nombre,ubicacion,capacidad,software_instalado,estado) VALUES (?,?,?,?,?)');
  const labs = [
    lab.run('Programación','A-101',24,'VS Code y Node.js','disponible').lastInsertRowid,
    lab.run('Redes','A-102',18,'Packet Tracer','disponible').lastInsertRowid,
    lab.run('Sistemas','B-201',20,'Linux','en_mantenimiento').lastInsertRowid
  ];
  const equipo = db.prepare('INSERT INTO equipos(codigo,tipo,laboratorio_id,estado) VALUES (?,?,?,?)');
  const equipos = ['operativo','operativo','operativo','danado','operativo','en_reparacion'].map((estado,i) =>
    equipo.run('PC-0' + (i+1),'PC',labs[Math.floor(i/2)],estado).lastInsertRowid);

  const horario = db.prepare('INSERT INTO horarios_bloqueos(laboratorio_id,tipo,dia_semana,fecha_especifica,hora_inicio,hora_fin,motivo) VALUES (?,?,?,?,?,?,?)');
  for (const id of labs) {
    for (let dia = 1; dia <= 5; dia++) {
      for (const turno of turnosUniversidad) {
        horario.run(id, 'franja_atencion', dia, null, turno.inicio, turno.fin, 'Horario regular');
      }
    }
  }
  const { futura, pasada } = db.prepare("SELECT date('now','-5 hours','+1 day','weekday 1') futura, date('now','-5 hours','-7 days','weekday 1','-7 days') pasada").get();
  horario.run(labs[1],'bloqueo',3,null,'10:00','12:00','Clase fija');
  horario.run(labs[2],'bloqueo',null,futura,'08:00','17:00','Mantenimiento');
  const reserva = db.prepare('INSERT INTO reservas(usuario_id,laboratorio_id,equipo_id,tipo_reserva,fecha,hora_inicio,hora_fin,asignatura,motivo,estado) VALUES (?,?,?,?,?,?,?,?,?,?)');
  reserva.run(docente,labs[0],null,'laboratorio_completo',futura,'08:00','10:00','Programación','Práctica','Pendiente');
  reserva.run(estudiante,labs[1],equipos[2],'equipo',futura,'10:00','11:00',null,'Estudio','Aprobada');
  reserva.run(estudiante,labs[0],equipos[0],'equipo',pasada,'09:00','10:00',null,'Estudio','Finalizada');
  const incidencia = db.prepare('INSERT INTO incidencias(equipo_id,usuario_id,descripcion,prioridad,estado) VALUES (?,?,?,?,?)');
  incidencia.run(equipos[3],estudiante,'Pantalla dañada','alta','abierta');
  incidencia.run(equipos[5],docente,'Fallo de encendido','media','en_revision');
  const aviso = db.prepare('INSERT INTO notificaciones(usuario_id,tipo,titulo,mensaje) VALUES (?,?,?,?)');
  aviso.run(admin,'nueva_solicitud','Solicitud pendiente','Revisa la solicitud de Programación.');
  aviso.run(estudiante,'reserva_aprobada','Reserva aprobada','Tu equipo de Redes está reservado.');
  db.exec('PRAGMA user_version = 1');
});
db.close();
for (const nombre of cuentas) console.log(nombre + '@ups.edu.ec / ' + nombre + '123 (cuenta de prueba)');
