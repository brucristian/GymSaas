import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function Registro() {
  const [form, setForm] = useState({
    nombre_gimnasio: '',
    ciudad: 'Cartagena',
    nombre: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const nav = useNavigate();

  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const d = await api('/auth/registro', { method: 'POST', body: form });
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
        <h2>Registra tu gimnasio</h2>
        <p className="muted">Prueba gratis por 14 días, sin tarjeta. Quedas con planes de membresía listos para usar.</p>
        <label>Nombre del gimnasio
          <input value={form.nombre_gimnasio} onChange={cambiar('nombre_gimnasio')} required placeholder="Ej. Gimnasio Fuerza Total" />
        </label>
        <label>Ciudad
          <input value={form.ciudad} onChange={cambiar('ciudad')} />
        </label>
        <label>Tu nombre (administrador)
          <input value={form.nombre} onChange={cambiar('nombre')} required autoComplete="name" />
        </label>
        <label>Correo
          <input type="email" value={form.email} onChange={cambiar('email')} required autoComplete="email" />
        </label>
        <label>Contraseña (mínimo 8 caracteres)
          <input type="password" value={form.password} onChange={cambiar('password')} required minLength={8} autoComplete="new-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta gratis'}
        </button>
        <p className="muted">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </AuthLayout>
  );
}
