import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState({ nombre: '', email: '', password: '', rol: 'trabajador' });
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  async function cargar() {
    try {
      setUsuarios(await api('/usuarios'));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { cargar(); }, []);

  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function crear(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    try {
      await api('/usuarios', { method: 'POST', body: form });
      setForm({ nombre: '', email: '', password: '', rol: 'trabajador' });
      setMensaje('Usuario creado. Ya puede iniciar sesión con ese correo y contraseña.');
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function alternar(u) {
    setError('');
    try {
      await api(`/usuarios/${u.id}`, {
        method: 'PATCH',
        body: { activo: !u.activo },
      });
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h2>Usuarios del gimnasio</h2>
      {error && <p className="error">{error}</p>}
      {mensaje && <p className="exito">{mensaje}</p>}

      <section className="card">
        <h3>Crear usuario</h3>
        <form onSubmit={crear}>
          <div className="inline">
            <input placeholder="Nombre" value={form.nombre} onChange={cambiar('nombre')} required />
            <input type="email" placeholder="Correo" value={form.email} onChange={cambiar('email')} required />
            <input
              type="password"
              placeholder="Contraseña (mín. 8)"
              value={form.password}
              onChange={cambiar('password')}
              required
              minLength={8}
            />
            <select value={form.rol} onChange={cambiar('rol')}>
              <option value="trabajador">Trabajador (recepción)</option>
              <option value="auditor">Auditor (solo lectura/caja)</option>
            </select>
            <button type="submit">Crear</button>
          </div>
        </form>
      </section>

      <table>
        <thead>
          <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td>{u.nombre}</td>
              <td>{u.email}</td>
              <td>{u.rol}</td>
              <td>
                <span className={`badge ${u.activo ? 'activa' : 'vencida'}`}>
                  {u.activo ? 'Activo' : 'Desactivado'}
                </span>
              </td>
              <td>
                {u.rol !== 'administrador' && (
                  <button className="secondary small" onClick={() => alternar(u)}>
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
