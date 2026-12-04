import { useEffect, useState } from 'react';
import {
  getUsers,
  createUser,
  updateUser,
  setUserActiveStatus,
  deleteUser,
} from '../services/api.js';

const TOKEN_KEY = 'labreserva_token';

const INITIAL_FORM = {
  nombre: '',
  correo: '',
  password: '',
  rol: 'Estudiante',
};

export default function UserManagement({ currentUserId }) {
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [loading, setLoading] = useState(false);

  async function cargarUsuarios() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    try {
      const lista = await getUsers(token);
      setUsuarios(lista);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    cargarUsuarios();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function startEdit(user) {
    setError('');
    setMensaje('');
    setEditingId(user.id);
    setForm({
      nombre: user.nombre,
      correo: user.correo,
      password: '',
      rol: user.rol,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setError('');
    setMensaje('');
    setLoading(true);

    try {
      if (editingId) {
        await updateUser(token, editingId, {
          nombre: form.nombre,
          correo: form.correo,
          rol: form.rol,
        });
        setMensaje('Usuario actualizado correctamente.');
      } else {
        await createUser(token, form);
        setMensaje('Usuario creado correctamente.');
      }

      setForm(INITIAL_FORM);
      setEditingId(null);
      await cargarUsuarios();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleActive(user) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    setError('');
    setMensaje('');

    try {
      const nuevoEstado = !Boolean(user.activo);
      await setUserActiveStatus(token, user.id, nuevoEstado);
      setMensaje(
        nuevoEstado
          ? `Cuenta ${user.correo} reactivada.`
          : `Cuenta ${user.correo} desactivada (historial conservado).`
      );
      await cargarUsuarios();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(user) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || loading) return;

    const confirmado = window.confirm(
      `¿Eliminar definitivamente la cuenta de prueba de ${user.nombre} (${user.correo})? Esta acción solo procede si no tiene historial.`
    );
    if (!confirmado) return;

    setError('');
    setMensaje('');
    setLoading(true);

    try {
      await deleteUser(token, user.id);
      if (editingId === user.id) {
        setEditingId(null);
        setForm(INITIAL_FORM);
      }
      setMensaje(`Cuenta ${user.correo} eliminada.`);
      await cargarUsuarios();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h3>Gestión de usuarios</h3>

      <form onSubmit={handleSubmit}>
        <h4>{editingId ? 'Editar usuario' : 'Crear docente o estudiante'}</h4>

        <div>
          <label htmlFor="u-nombre">Nombre</label>
          <input
            id="u-nombre"
            name="nombre"
            type="text"
            value={form.nombre}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="u-correo">Correo institucional</label>
          <input
            id="u-correo"
            name="correo"
            type="email"
            value={form.correo}
            onChange={handleChange}
            required
          />
        </div>

        {!editingId && (
          <div>
            <label htmlFor="u-password">Contraseña (mínimo 6 caracteres)</label>
            <input
              id="u-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>
        )}

        <div>
          <label htmlFor="u-rol">Rol</label>
          <select id="u-rol" name="rol" value={form.rol} onChange={handleChange}>
            <option value="Docente">Docente</option>
            <option value="Estudiante">Estudiante</option>
          </select>
        </div>

        {error && <p role="alert">{error}</p>}
        {mensaje && <p role="status">{mensaje}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear usuario'}
        </button>

        {editingId && (
          <button type="button" onClick={cancelEdit}>
            Cancelar
          </button>
        )}
      </form>

      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((user) => {
            const esGestionable = user.rol === 'Docente' || user.rol === 'Estudiante';
            const esMismoUsuario = user.id === currentUserId;

            return (
              <tr key={user.id}>
                <td>{user.nombre}</td>
                <td>{user.correo}</td>
                <td>{user.rol}</td>
                <td>{user.activo ? 'Activo' : 'Inactivo'}</td>
                <td>
                  {esGestionable && (
                    <button type="button" onClick={() => startEdit(user)}>
                      Editar
                    </button>
                  )}
                  {!esMismoUsuario && (
                    <button type="button" onClick={() => handleToggleActive(user)}>
                      {user.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  )}
                  {esGestionable && !esMismoUsuario && (
                    <button type="button" disabled={loading} onClick={() => handleDelete(user)}>
                      Eliminar
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
