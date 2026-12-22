import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const nav = useNavigate();

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const d = await api('/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('token', d.token);
      localStorage.setItem('usuario', JSON.stringify(d.usuario));
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={enviar}>
        <h2>Iniciar sesión</h2>
        <label>Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <p className="muted">
          <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
        </p>
        <p className="muted">
          ¿Tu gimnasio aún no usa GymSaaS?{' '}
          <Link to="/registro">Regístralo gratis por 14 días</Link> ·{' '}
          <Link to="/precios">Ver precios</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
