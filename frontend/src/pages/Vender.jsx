import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

export default function Vender() {
  const [productos, setProductos] = useState([]);
  const [miembros, setMiembros] = useState([]);
  const [q, setQ] = useState('');
  const [carrito, setCarrito] = useState([]); // [{ producto, cantidad }]
  const [metodo, setMetodo] = useState('efectivo');
  const [referencia, setReferencia] = useState('');
  const [miembroId, setMiembroId] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function cargar() {
    try {
      const [p, m] = await Promise.all([api('/productos'), api('/miembros')]);
      setProductos(p);
      setMiembros(m);
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  function agregar(p) {
    setOk('');
    setCarrito((c) => {
      const item = c.find((i) => i.producto.id === p.id);
      if (!item) return p.stock_actual > 0 ? [...c, { producto: p, cantidad: 1 }] : c;
      if (item.cantidad >= p.stock_actual) return c; // no pasar del stock
      return c.map((i) => (i.producto.id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i));
    });
  }

  function cambiar(id, delta) {
    setCarrito((c) =>
      c
        .map((i) => {
          if (i.producto.id !== id) return i;
          const n = Math.min(i.cantidad + delta, i.producto.stock_actual);
          return { ...i, cantidad: n };
        })
        .filter((i) => i.cantidad > 0)
    );
  }

  const total = carrito.reduce((s, i) => s + Number(i.producto.precio_venta) * i.cantidad, 0);
  const visibles = productos.filter((p) => p.nombre.toLowerCase().includes(q.toLowerCase()));

  async function cobrar() {
    setError('');
    setOk('');
    try {
      const v = await api('/ventas/productos', {
        method: 'POST',
        body: {
          metodo_pago: metodo,
          ...(referencia ? { referencia_pago: referencia } : {}),
          ...(miembroId ? { miembro_id: Number(miembroId) } : {}),
          items: carrito.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })),
        },
      });
      setOk(`Venta registrada por ${pesos(v.total)}`);
      setCarrito([]);
      setReferencia('');
      setMiembroId('');
      cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Vender</h2>
      <div className="pos">
        <section>
          <input
            className="buscar"
            placeholder="Buscar producto…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="grid-productos">
            {visibles.map((p) => (
              <button
                key={p.id}
                className="producto"
                disabled={p.stock_actual === 0}
                onClick={() => agregar(p)}
              >
                <b>{p.nombre}</b>
                <span>{pesos(p.precio_venta)}</span>
                <span className="muted">Stock: {p.stock_actual}</span>
              </button>
            ))}
            {visibles.length === 0 && <p className="muted">No hay productos.</p>}
          </div>
        </section>

        <aside className="card carrito">
          <h3>Carrito</h3>
          {carrito.length === 0 && <p className="muted">Toca un producto para agregarlo.</p>}
          {carrito.map((i) => (
            <div className="linea" key={i.producto.id}>
              <span>{i.producto.nombre}</span>
              <span className="cant">
                <button className="small secondary" onClick={() => cambiar(i.producto.id, -1)}>−</button>
                {i.cantidad}
                <button className="small secondary" onClick={() => cambiar(i.producto.id, 1)}>+</button>
              </span>
              <span>{pesos(Number(i.producto.precio_venta) * i.cantidad)}</span>
            </div>
          ))}

          <div className="total"><span>Total</span><b>{pesos(total)}</b></div>

          <label>Cliente (opcional)
            <select value={miembroId} onChange={(e) => setMiembroId(e.target.value)}>
              <option value="">Cliente ocasional</option>
              {miembros.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre} {m.apellido}</option>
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
          {ok && <p className="exito">{ok}</p>}
          <button disabled={carrito.length === 0} onClick={cobrar}>Cobrar</button>
        </aside>
      </div>
    </>
  );
}
EOFcat > src/pages/Vender.jsx <<'EOF'
import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

export default function Vender() {
  const [productos, setProductos] = useState([]);
  const [miembros, setMiembros] = useState([]);
  const [q, setQ] = useState('');
  const [carrito, setCarrito] = useState([]); // [{ producto, cantidad }]
  const [metodo, setMetodo] = useState('efectivo');
  const [referencia, setReferencia] = useState('');
  const [miembroId, setMiembroId] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function cargar() {
    try {
      const [p, m] = await Promise.all([api('/productos'), api('/miembros')]);
      setProductos(p);
      setMiembros(m);
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  function agregar(p) {
    setOk('');
    setCarrito((c) => {
      const item = c.find((i) => i.producto.id === p.id);
      if (!item) return p.stock_actual > 0 ? [...c, { producto: p, cantidad: 1 }] : c;
      if (item.cantidad >= p.stock_actual) return c; // no pasar del stock
      return c.map((i) => (i.producto.id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i));
    });
  }

  function cambiar(id, delta) {
    setCarrito((c) =>
      c
        .map((i) => {
          if (i.producto.id !== id) return i;
          const n = Math.min(i.cantidad + delta, i.producto.stock_actual);
          return { ...i, cantidad: n };
        })
        .filter((i) => i.cantidad > 0)
    );
  }

  const total = carrito.reduce((s, i) => s + Number(i.producto.precio_venta) * i.cantidad, 0);
  const visibles = productos.filter((p) => p.nombre.toLowerCase().includes(q.toLowerCase()));

  async function cobrar() {
    setError('');
    setOk('');
    try {
      const v = await api('/ventas/productos', {
        method: 'POST',
        body: {
          metodo_pago: metodo,
          ...(referencia ? { referencia_pago: referencia } : {}),
          ...(miembroId ? { miembro_id: Number(miembroId) } : {}),
          items: carrito.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })),
        },
      });
      setOk(`Venta registrada por ${pesos(v.total)}`);
      setCarrito([]);
      setReferencia('');
      setMiembroId('');
      cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h2>Vender</h2>
      <div className="pos">
        <section>
          <input
            className="buscar"
            placeholder="Buscar producto…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="grid-productos">
            {visibles.map((p) => (
              <button
                key={p.id}
                className="producto"
                disabled={p.stock_actual === 0}
                onClick={() => agregar(p)}
              >
                <b>{p.nombre}</b>
                <span>{pesos(p.precio_venta)}</span>
                <span className="muted">Stock: {p.stock_actual}</span>
              </button>
            ))}
            {visibles.length === 0 && <p className="muted">No hay productos.</p>}
          </div>
        </section>

        <aside className="card carrito">
          <h3>Carrito</h3>
          {carrito.length === 0 && <p className="muted">Toca un producto para agregarlo.</p>}
          {carrito.map((i) => (
            <div className="linea" key={i.producto.id}>
              <span>{i.producto.nombre}</span>
              <span className="cant">
                <button className="small secondary" onClick={() => cambiar(i.producto.id, -1)}>−</button>
                {i.cantidad}
                <button className="small secondary" onClick={() => cambiar(i.producto.id, 1)}>+</button>
              </span>
              <span>{pesos(Number(i.producto.precio_venta) * i.cantidad)}</span>
            </div>
          ))}

          <div className="total"><span>Total</span><b>{pesos(total)}</b></div>

          <label>Cliente (opcional)
            <select value={miembroId} onChange={(e) => setMiembroId(e.target.value)}>
              <option value="">Cliente ocasional</option>
              {miembros.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre} {m.apellido}</option>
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
          {ok && <p className="exito">{ok}</p>}
          <button disabled={carrito.length === 0} onClick={cobrar}>Cobrar</button>
        </aside>
      </div>
    </>
  );
}
