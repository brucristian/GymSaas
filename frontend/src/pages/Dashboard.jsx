import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, pesos } from '../api.js';
import { Cargando, EstadoVacio, formatearFecha, enlaceWhatsApp } from '../components/ui.jsx';

function Tabla({ titulo, filas, vacio, conWhatsapp }) {
  return (
    <section className="card">
      <h3>{titulo}</h3>
      {filas.length === 0 ? (
        <EstadoVacio titulo="Todo en orden 🎉" texto={vacio} />
      ) : (
        <div className="tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Miembro</th><th>Teléfono</th><th>Vence</th>
                {conWhatsapp && <th></th>}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const enlace = conWhatsapp
                  ? enlaceWhatsApp(
                      f.telefono,
                      `Hola ${f.nombre}, tu membresía vence el ${formatearFecha(f.fecha_fin)}. ¿Quieres renovarla y seguir entrenando con nosotros?`
                    )
                  : null;
                return (
                  <tr key={f.id}>
                    <td>{f.nombre} {f.apellido}</td>
                    <td>{f.telefono || '—'}</td>
                    <td>{formatearFecha(f.fecha_fin)}</td>
                    {conWhatsapp && (
                      <td>
                        {enlace ? (
                          <a href={enlace} target="_blank" rel="noreferrer">
                            <button type="button" className="small whatsapp">WhatsApp</button>
                          </a>
                        ) : (
                          <span className="muted">Sin teléfono</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function GraficaEstados({ conteos }) {
  const total =
    conteos.activos + conteos.por_vencer + conteos.vencidos + conteos.sin_membresia;
  if (!total) return null;
  const barras = [
    ['Activos', conteos.activos, '#1e8e3e'],
    ['Por vencer', conteos.por_vencer, '#e8a13a'],
    ['Vencidos', conteos.vencidos, '#d64541'],
    ['Sin membresía', conteos.sin_membresia, '#9aa5b1'],
  ];
  return (
    <section className="card">
      <h3>Estado de tus miembros ({total} en total)</h3>
      {barras.map(([etiqueta, valor, color]) => (
        <div className="barra-fila" key={etiqueta}>
          <span className="barra-etiqueta">{etiqueta}</span>
          <div className="barra-fondo">
            <div
              className="barra-relleno"
              style={{ width: `${Math.round((valor / total) * 100)}%`, background: color }}
            />
          </div>
          <strong>{valor}</strong>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');

  useEffect(() => {
    api('/dashboard').then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!d) return <Cargando texto="Cargando tu gimnasio…" />;

  const { conteos: c } = d;
  return (
    <>
      <h2>Hola{usuario.nombre ? `, ${usuario.nombre.split(' ')[0]}` : ''} 👋</h2>
      <p className="muted subtitulo">Así va tu gimnasio hoy.</p>

      <div className="stats">
        <div className="stat ok"><b>{c.activos}</b><span>Miembros activos</span></div>
        <div className="stat warn"><b>{c.por_vencer}</b><span>Por vencer (7 días)</span></div>
        <div className="stat bad"><b>{c.vencidos}</b><span>Vencidos</span></div>
        <div className="stat"><b>{c.sin_membresia}</b><span>Sin membresía</span></div>
        <div className="stat money">
          <b>{pesos(d.ingresos_mes.total)}</b>
          <span>Ingresos del mes ({d.ingresos_mes.ventas} ventas)</span>
        </div>
      </div>

      <div className="acciones-rapidas">
        <Link to="/miembros"><button type="button">+ Nuevo miembro</button></Link>
        <Link to="/vencimientos"><button type="button" className="secondary">Ver vencimientos</button></Link>
        <Link to="/vender"><button type="button" className="secondary">Vender producto</button></Link>
        <Link to="/caja"><button type="button" className="secondary">Ver caja</button></Link>
      </div>

      <GraficaEstados conteos={c} />
      <Tabla
        titulo="Por vencer esta semana"
        filas={d.por_vencer}
        vacio="Nadie vence en los próximos 7 días."
        conWhatsapp
      />
      <Tabla titulo="Vencidos" filas={d.vencidos} vacio="No hay membresías vencidas." conWhatsapp />
    </>
  );
}
