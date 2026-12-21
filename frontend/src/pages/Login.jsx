import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const nav = useNavigate();

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem('token', d.token);
      localStorage.setItem('usuario', JSON.stringify(d.usuario));
      nav('/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={enviar}>
        <h2>Iniciar sesión</h2>
        <label>Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Contraseña
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit">Entrar</button>
      </form>
    </div>
  );
}
