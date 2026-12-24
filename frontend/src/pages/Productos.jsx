import { useEffect, useMemo, useState } from 'react';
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
      <select value={f.categoria} onChange={set('categoria')} aria-label="Categoría">
        {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input type="number" min="0" placeholder="Precio venta" value={f.precio_venta} onChange={set('precio_venta')} required />
      <input type="number" min="0" placeholder="Costo" value={f.precio_costo} onChange={set('precio_costo')} required />
      <input type="number" min="0" placeholder="Stock inicial" value={f.stock_inicial} onChange={set('stock_inicial')} />
      <input type="number" min="0" placeholder="Stock mínimo" value={f.stock_minimo} onChange={set('stock_minimo')} />
      <button type="submit">Agregar ↗</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Productos() {
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const esAdmin = usuario.rol === 'administrador';
  const [lista, setLista] = useState([]);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('todas');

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

  // KPIs calculados de los datos reales que devuelve el API.
  const kpis = useMemo(() => ({
    productos: lista.length,
    unidades: lista.reduce((s, p) => s + (Number(p.stock_actual) || 0), 0),
    bajo: lista.filter((p) => p.bajo_stock).length,
    valor: lista.reduce((s, p) => s + (Number(p.precio_venta) || 0) * (Number(p.stock_actual) || 0), 0),
  }), [lista]);

  const visibles = lista.filter((p) =>
    (categoria === 'todas' || p.categoria === categoria) &&
    p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()));

  return (
    <>
      <div className="inv-cabecera">
        <div>
          <span className="inv-etiqueta">Inventario ↗ Control total</span>
          <h2>Productos</h2>
        </div>
        <p className="muted">Stock, precios y alertas en una sola retícula.</p>
      </div>

      <div className="stats">
        <div className="stat"><b>{kpis.productos}</b><span>Productos ↗</span></div>
        <div className="stat ok"><b>{kpis.unidades}</b><span>Unidades en stock</span></div>
        <div className={`stat ${kpis.bajo ? 'bad' : 'ok'}`}><b>{kpis.bajo}</b><span>Bajo stock</span></div>
        <div className="stat money"><b>{pesos(kpis.valor)}</b><span>Valor del inventario</span></div>
      </div>

      {esAdmin && <Nuevo onListo={cargar} />}
      {error && <p className="error">{error}</p>}

      <div className="inv-filtros">
        <input placeholder="BUSCAR PRODUCTO…" value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar producto" />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Filtrar por categoría">
          <option value="todas">Todas las categorías</option>
          {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="tabla-wrap">
        <table>
          <thead>
            <tr>
              <th>Producto</th><th>Categoría</th><th>Precio</th>
              {esAdmin && <th>Costo</th>}
              <th>Stock</th>{esAdmin && <th></th>}
            </tr>
          </thead>
          <tbody>
            {visibles.map((p) => {
              const nivel = Math.min(100, Math.round(
                ((Number(p.stock_actual) || 0) / Math.max((Number(p.stock_minimo) || 0) * 3, 10)) * 100));
              return (
                <tr key={p.id}>
                  <td className="inv-nombre">{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>{pesos(p.precio_venta)}</td>
                  {esAdmin && <td>{pesos(p.precio_costo)}</td>}
                  <td>
                    <span className="inv-stock">{p.stock_actual}</span>{' '}
                    {p.bajo_stock
                      ? <span className="badge vencida">Bajo</span>
                      : <span className="badge activa">OK</span>}
                    <div className={`inv-barra ${p.bajo_stock ? 'baja' : ''}`} aria-hidden="true">
                      <i style={{ width: `${nivel}%` }} />
                    </div>
                  </td>
                  {esAdmin && <td><button className="small" onClick={() => entrada(p)}>+ Stock</button></td>}
                </tr>
              );
            })}
            {visibles.length === 0 && (
              <tr><td colSpan={esAdmin ? 6 : 4} className="muted">
                {lista.length === 0 ? 'No hay productos.' : 'Ningún producto coincide con el filtro.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
