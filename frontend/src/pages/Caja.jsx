import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

const NOMBRE = {
  efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta',
  membresia: 'Membresías', productos: 'Productos',
};

export default function Caja() {
  const hoy = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD en hora local
  const [fecha, setFecha] = useState(hoy);
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api(`/ventas/caja?fecha=${fecha}`).then(setD).catch((e) => { setD(null); setError(e.message); });
  }, [fecha]);

  return (
    <>
      <h2>Cuadre de caja</h2>
      <label className="fecha">Fecha
        <input type="date" value={fecha} max={hoy} onChange={(e) => setFecha(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      {d && (
        <>
          <div className="stats">
            <div className="stat money"><b>{pesos(d.total)}</b><span>Total del día</span></div>
          </div>
          <div className="dos-col">
            <section className="card">
              <h3>Por método de pago</h3>
              <table>
                <thead><tr><th>Método</th><th>Ventas</th><th>Total</th></tr></thead>
                <tbody>
                  {d.por_metodo.map((r) => (
                    <tr key={r.metodo_pago}>
                      <td>{NOMBRE[r.metodo_pago]}</td><td>{r.ventas}</td><td>{pesos(r.total)}</td>
                    </tr>
                  ))}
                  {d.por_metodo.length === 0 && <tr><td colSpan="3" className="muted">Sin ventas este día.</td></tr>}
                </tbody>
              </table>
            </section>
            <section className="card">
              <h3>Por tipo</h3>
              <table>
                <thead><tr><th>Tipo</th><th>Total</th></tr></thead>
                <tbody>
                  {d.por_tipo.map((r) => (
                    <tr key={r.tipo_venta}><td>{NOMBRE[r.tipo_venta]}</td><td>{pesos(r.total)}</td></tr>
                  ))}
                  {d.por_tipo.length === 0 && <tr><td colSpan="2" className="muted">Sin ventas este día.</td></tr>}
                </tbody>
              </table>
            </section>
          </div>
        </>
      )}
    </>
  );
}
