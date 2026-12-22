import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Recuperar() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [enlaceDemo, setEnlaceDemo] = useState('');
  const [error, setError] = useState('');

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    setEnlaceDemo('');
    try {
      const d = await api('/auth/recuperar', { method: 'POST', body: { email } });
      setMensaje(d.mensaje);
      if (d.enlace_demo) setEnlaceDemo(d.enlace_demo);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={enviar}>
        <h2>Recuperar contraseña</h2>
        <p className="muted">Te enviamos un enlace válido por 1 hora.</p>
        <label>Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        {mensaje && <p className="exito">{mensaje}</p>}
        {enlaceDemo && (
          <p className="muted">
            Modo demo (sin correo configurado):{' '}
            <a href={enlaceDemo}>abrir enlace de restablecimiento</a>
          </p>
        )}
        <button type="submit">Enviar enlace</button>
        <p className="muted"><Link to="/login">Volver a iniciar sesión</Link></p>
      </form>
    </div>
  );
}
