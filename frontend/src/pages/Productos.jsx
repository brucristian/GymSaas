import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

const CATEGORIAS = ['suplementos', 'bebidas', 'ropa', 'accesorios'];

function Nuevo({ onListo }) {
  const vacio = {
    nombre: '', categoria: 'suplementos',
    precio_venta: '', precio_costo: '', stock_inicial: '0', stock_minimo: '0',
  };
  const [f, setF] = useState(vacio);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/productos', {
        method: 'POST',
        body: {
          nombre: f.nombre,
          categoria: f.categoria,
          precio_venta: Number(f.precio_venta),
          precio_costo: Number(f.precio_costo),
          stock_inicial: Number(f.stock_inicial),
          stock_minimo: Number(f.stock_minimo),
        },
      });
      setF(vacio);
      onListo();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card inline" onSubmit={enviar}>
      <input placeholder="Nombre" value={f.nombre} onChange={set('nombre')} required />
      <select value={f.categoria} onChange={set('categoria')}>
        {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="number" min="0" placeholder="Precio venta" value={f.precio_venta} onChange={set('precio_venta')} required />
      <input type="number" min="0" placeholder="Costo" value={f.precio_costo} onChange={set('precio_costo')} required />
      <input type="number" min="0" placeholder="Stock inicial" value={f.stock_inicial} onChange={set('stock_inicial')} />
      <input type="number" min="0" placeholder="Stock mínimo" value={f.stock_minimo} onChange={set('stock_minimo')} />
      <button type="submit">Agregar</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Productos() {
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const esAdmin = usuario.rol === 'administrador';
  const [lista, setLista] = useState([]);
  const [error, setError] = useState('');

  async function cargar() {
    try {
      setLista(await api('/productos'));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  async function entrada(p) {
    const txt = window.prompt(`¿Cuántas unidades de "${p.nombre}" entraron?`);
    if (txt === null) return;
    const cantidad = Number(txt);
    if (!Number.isInteger(cantidad) || cantidad <= 0) return alert('Escribe un número entero mayor que 0');
    try {
      await api(`/productos/${p.id}/entrada`, { method: 'POST', body: { cantidad } });
      cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Productos</h2>
      {esAdmin && <Nuevo onListo={cargar} />}
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Producto</th><th>Categoría</th><th>Precio</th>
            {esAdmin && <th>Costo</th>}
            <th>Stock</th>{esAdmin && <th></th>}
          </tr>
        </thead>
        <tbody>
          {lista.map((p) => (
            <tr key={p.id}>
              <td>{p.nombre}</td>
              <td>{p.categoria}</td>
              <td>{pesos(p.precio_venta)}</td>
              {esAdmin && <td>{pesos(p.precio_costo)}</td>}
              <td>
                <span className={`badge ${p.bajo_stock ? 'vencida' : 'activa'}`}>{p.stock_actual}</span>
                {p.bajo_stock && <span className="muted"> bajo</span>}
              </td>
              {esAdmin && <td><button className="small" onClick={() => entrada(p)}>+ Stock</button></td>}
            </tr>
          ))}
          {lista.length === 0 && (
            <tr><td colSpan={esAdmin ? 6 : 4} className="muted">No hay productos.</td></tr>
          )}
        </tbody>
      </table>
    </>
  );
}
