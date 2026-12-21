import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

function Formulario({ inicial, onGuardar, onCancelar, boton, tarjeta }) {
  const [f, setF] = useState(inicial);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      await onGuardar({
        nombre: f.nombre,
        precio: Number(f.precio),
        duracion_dias: Number(f.duracion_dias),
      });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className={tarjeta ? 'card inline' : 'inline'} onSubmit={enviar}>
      <input placeholder="Nombre (ej. Mensual)" value={f.nombre} onChange={set('nombre')} required />
      <input type="number" min="0" placeholder="Precio" value={f.precio} onChange={set('precio')} required />
      <input type="number" min="1" step="1" placeholder="Duración (días)" value={f.duracion_dias} onChange={set('duracion_dias')} required />
      <button type="submit">{boton}</button>
      {onCancelar && <button type="button" className="secondary" onClick={onCancelar}>Cancelar</button>}
      {error && <p className="error">{error}</p>}
    </form>
  );
}

export default function Planes() {
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const esAdmin = usuario.rol === 'administrador';
  const [lista, setLista] = useState([]);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');

  async function cargar() {
    try {
      setLista(await api('/planes'));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  async function crear(datos) {
    await api('/planes', { method: 'POST', body: datos });
    await cargar();
  }

  async function guardar(id, datos) {
    await api(`/planes/${id}`, { method: 'PUT', body: datos });
    setEditando(null);
    await cargar();
  }

  return (
    <>
      <h2>Planes de membresía</h2>
      {esAdmin && (
        <Formulario
          tarjeta
          boton="Agregar plan"
          inicial={{ nombre: '', precio: '', duracion_dias: '' }}
          onGuardar={crear}
        />
      )}
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr><th>Plan</th><th>Precio</th><th>Duración</th>{esAdmin && <th></th>}</tr>
        </thead>
        <tbody>
          {lista.map((p) =>
            editando === p.id ? (
              <tr key={p.id}>
                <td colSpan="4">
                  <Formulario
                    boton="Guardar"
                    inicial={{
                      nombre: p.nombre,
                      precio: String(Number(p.precio)),
                      duracion_dias: String(p.duracion_dias),
                    }}
                    onGuardar={(d) => guardar(p.id, d)}
                    onCancelar={() => setEditando(null)}
                  />
                </td>
              </tr>
            ) : (
              <tr key={p.id}>
                <td>{p.nombre}</td>
                <td>{pesos(p.precio)}</td>
                <td>{p.duracion_dias} días</td>
                {esAdmin && (
                  <td><button className="small" onClick={() => setEditando(p.id)}>Editar</button></td>
                )}
              </tr>
            )
          )}
          {lista.length === 0 && (
            <tr><td colSpan="4" className="muted">No hay planes.</td></tr>
          )}
        </tbody>
      </table>
      {esAdmin && (
        <p className="muted">
          Un cambio de precio solo afecta a las renovaciones nuevas. Las ventas anteriores conservan el precio al que se cobraron.
        </p>
      )}
    </>
  );
}
