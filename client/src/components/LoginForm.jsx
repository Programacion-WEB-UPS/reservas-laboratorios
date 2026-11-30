import { useState } from 'react';

export default function LoginForm({ onLogin, error, loading }) {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    onLogin(correo, password);
  }

  return (
    <section className="login-layout" aria-label="Acceso institucional">
      <div className="login-brand">
        <p className="brand-mark">
          <strong>LAB</strong> <span>/ reservas</span>
        </p>

        <div className="login-brand-copy">
          <h2>Gestión de Reservas de Laboratorios</h2>
          <p>Un espacio para aprender, una reserva para comenzar.</p>
        </div>

        <p className="login-brand-footer">
          Acceso exclusivo para la comunidad universitaria.
        </p>
      </div>

      <div className="login-panel">
        <form className="card login-card" onSubmit={handleSubmit}>
          <div className="login-card-header">
            <span className="login-eyebrow">LabReserva</span>
            <h3>Bienvenido de nuevo</h3>
            <p>Ingresa con tu cuenta institucional.</p>
          </div>

          <div className="field">
            <label htmlFor="correo">Correo institucional</label>
            <input
              id="correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="docente@ups.edu.ec"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && <p role="alert">{error}</p>}

          <button type="submit" className="btn-primary btn-block" disabled={loading}>
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>

          <div className="login-notice">
            <p><strong>No hay registro público.</strong></p>
            <p>
              El Administrador crea las cuentas de Docentes y Estudiantes. Si necesitas acceso, contáctalo.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}