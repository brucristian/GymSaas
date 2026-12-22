import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

export default function Restablecer() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const nav = useNavigate();

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/auth/restablecer', {
        method: 'POST',
        body: { token, password },
      });
      setMensaje(d.mensaje);
      setTimeout(() => nav('/login'), 1500);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={enviar}>
        <h2>Nueva contraseña</h2>
        {!token && <p className="error">Falta el token del enlace. Solicita uno nuevo.</p>}
        <label>Nueva contraseña (mínimo 8 caracteres)
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </label>
        {error && <p className="error">{error}</p>}
        {mensaje && <p className="exito">{mensaje}</p>}
        <button type="submit" disabled={!token}>Guardar contraseña</button>
        <p className="muted"><Link to="/recuperar">Solicitar otro enlace</Link></p>
      </form>
    </div>
  );
}
