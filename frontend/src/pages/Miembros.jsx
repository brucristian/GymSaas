import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

const ETIQUETA = {
  activa: 'Activa',
  por_vencer: 'Por vencer',
  vencida: 'Vencida',
  sin_membresia: 'Sin membresía',
};

function Renovar({ miembro, planes, onCerrar, onListo }) {
  const [plan, setPlan] = useState(planes[0]?.id ?? '');
  const [metodo, setMetodo] = useState('efectivo');
  const [referencia, setReferencia] = useState('');
  const [error, setError] = useState('');

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      await api(`/miembros/${miembro.id}/renovar`, {
        method: 'POST',
        body: {
          tipo_membresia_id: Number(plan),
          metodo_pago: metodo,
          ...(referencia ? { referencia_pago: referencia } : {}),
        },
      });
      onListo();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="overlay">
      <form className="card modal" onSubmit={enviar}>
        <h3>Renovar a {miembro.nombre} {miembro.apellido}</h3>
        <label>Plan
          <select value={plan} onChange={(e) => setPlan(e.target.value)}>
            {planes.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre} — {pesos(p.precio)} ({p.duracion_dias} días)</option>
            ))}
          </select>
        </label>
        <label>Método de pago
          <select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            <option value="efectivo">Efectivo</option>
            <option value="transferencia">Transferencia</option>
            <option value="tarjeta">Tarjeta</option>
          </select>
        </label>
        {metodo !== 'efectivo' && (
          <label>Referencia (opcional)
            <input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="button" className="secondary" onClick={onCerrar}>Cancelar</button>
          <button type="submit">Cobrar y renovar</button>
        </div>
      </form>
    </div>
  );
}

function Nuevo({ onListo }) {
  const vacio = { nombre: '', apellido: '', telefono: '', email: '' };
  const [f, setF] = useState(vacio);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/miembros', { method: 'POST', body: f });
      setF(vacio);
      onListo();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card inline" onSubmit={enviar}>
      <input placeholder="Nombre" value={f.nombre} onChange={set('nombre')} required />
      <input placeholder="Apellido" value={f.apellido} onChange={set('apellido')} required />
      <input placeholder="Teléfono" value={f.telefono} onChange={set('telefono')} />
      <input type="email" placeholder="Correo (opcional)" value={f.email} onChange={set('email')} />
      <button type="submit">Agregar</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Miembros() {
  const [lista, setLista] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [q, setQ] = useState('');
  const [renovando, setRenovando] = useState(null);
  const [error, setError] = useState('');

  async function cargar() {
    try {
      setLista(await api(`/miembros${q ? `?q=${encodeURIComponent(q)}` : ''}`));
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    const t = setTimeout(cargar, 250); // espera a que termine de escribir
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    api('/planes').then(setPlanes).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <h2>Miembros</h2>
      <Nuevo onListo={cargar} />
      <input
        className="buscar"
        placeholder="Buscar por nombre o apellido…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Miembro</th><th>Teléfono</th><th>Estado</th><th>Vence</th><th></th></tr>
        </thead>
        <tbody>
          {lista.map((m) => (
            <tr key={m.id}>
              <td>{m.nombre} {m.apellido}</td>
              <td>{m.telefono || '—'}</td>
              <td><span className={`badge ${m.estado}`}>{ETIQUETA[m.estado]}</span></td>
              <td>{m.fecha_fin || '—'}</td>
              <td><button className="small" onClick={() => setRenovando(m)}>Renovar</button></td>
            </tr>
          ))}
          {lista.length === 0 && (
            <tr><td colSpan="5" className="muted">No hay miembros.</td></tr>
          )}
        </tbody>
      </table>

      {renovando && (
        <Renovar
          miembro={renovando}
          planes={planes}
          onCerrar={() => setRenovando(null)}
          onListo={() => { setRenovando(null); cargar(); }}
        />
      )}
    </>
  );
}
