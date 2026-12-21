import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

const VACIO = { nombre: '', precio: '', duracion_dias: '' };

export default function Planes() {
  const [planes, setPlanes] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const esAdmin = usuario.rol === 'administrador';

  async function cargar() {
    try {
      setError('');
      const data = await api('/planes');
      setPlanes(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function guardar(e) {
    e.preventDefault();
    setError('');
    const body = {
      nombre: form.nombre.trim(),
      precio: Number(form.precio),
      duracion_dias: Number(form.duracion_dias),
    };
    try {
      if (editId) {
        await api(`/planes/${editId}`, { method: 'PUT', body });
      } else {
        await api('/planes', { method: 'POST', body });
      }
      setForm(VACIO);
      setEditId(null);
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  function editar(p) {
    setEditId(p.id);
    setForm({
      nombre: p.nombre,
      precio: String(Number(p.precio)),
      duracion_dias: String(p.duracion_dias),
    });
    setError('');
  }

  function cancelar() {
    setEditId(null);
    setForm(VACIO);
    setError('');
  }

  return (
    <section>
      <h1>Planes de membresía</h1>
      {error && <p className="error">{error}</p>}

      {esAdmin && (
        <form onSubmit={guardar} className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>{editId ? 'Editar plan' : 'Nuevo plan'}</h3>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <label>
              Nombre
              <input
                required
                placeholder="Ej: Mensual VIP"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
            </label>
            <label>
              Precio (COP)
              <input
                required
                type="number"
                min="0"
                step="1000"
                placeholder="80000"
                value={form.precio}
                onChange={(e) => setForm({ ...form, precio: e.target.value })}
              />
            </label>
            <label>
              Duración (días)
              <input
                required
                type="number"
                min="1"
                placeholder="30"
                value={form.duracion_dias}
                onChange={(e) => setForm({ ...form, duracion_dias: e.target.value })}
              />
            </label>
            <button type="submit">{editId ? 'Guardar cambios' : 'Crear plan'}</button>
            {editId && (
              <button type="button" className="link" onClick={cancelar}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      )}

      {cargando ? (
        <p className="muted">Cargando planes...</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Plan</th>
              <th>Duración</th>
              <th>Precio</th>
              {esAdmin && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {planes.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.nombre}</strong></td>
                <td>{p.duracion_dias} días</td>
                <td>{pesos(p.precio)}</td>
                {esAdmin && (
                  <td>
                    <button className="link" onClick={() => editar(p)}>
                      Editar
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {planes.length === 0 && (
              <tr>
                <td colSpan={esAdmin ? 4 : 3} className="muted">
                  No hay planes registrados todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
