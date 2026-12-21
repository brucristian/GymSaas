import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

function Tabla({ titulo, filas, vacio }) {
  return (
    <section className="card">
      <h3>{titulo}</h3>
      {filas.length === 0 ? (
        <p className="muted">{vacio}</p>
      ) : (
        <table>
          <thead><tr><th>Miembro</th><th>Teléfono</th><th>Vence</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.id}>
                <td>{f.nombre} {f.apellido}</td>
                <td>{f.telefono || '—'}</td>
                <td>{f.fecha_fin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard').then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!d) return <p className="muted">Cargando…</p>;

  const { conteos: c } = d;
  return (
    <>
      <h2>Dashboard</h2>
      <div className="stats">
        <div className="stat ok"><b>{c.activos}</b><span>Activos</span></div>
        <div className="stat warn"><b>{c.por_vencer}</b><span>Por vencer (7 días)</span></div>
        <div className="stat bad"><b>{c.vencidos}</b><span>Vencidos</span></div>
        <div className="stat"><b>{c.sin_membresia}</b><span>Sin membresía</span></div>
        <div className="stat money">
          <b>{pesos(d.ingresos_mes.total)}</b>
          <span>Ingresos del mes ({d.ingresos_mes.ventas} ventas)</span>
        </div>
      </div>
      <Tabla titulo="Por vencer" filas={d.por_vencer} vacio="Nadie vence en los próximos 7 días." />
      <Tabla titulo="Vencidos" filas={d.vencidos} vacio="No hay membresías vencidas." />
    </>
  );
}
