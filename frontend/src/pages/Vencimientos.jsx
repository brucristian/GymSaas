import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatearFecha } from '../components/ui.jsx';

export default function Vencimientos() {
  const [dias, setDias] = useState(7);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/vencimientos?dias=${dias}`).then(setDatos).catch((e) => setError(e.message));
  }, [dias]);

  return (
    <>
      <h2>Vencimientos de membresías</h2>
      <p className="muted">
        Miembros que vencen pronto (y vencidos de la última semana).
        Avísales por WhatsApp con un clic: se abre el chat con el mensaje listo.
      </p>
      <label className="fecha">
        Próximos días
        <select value={dias} onChange={(e) => setDias(Number(e.target.value))}>
          <option value={3}>3 días</option>
          <option value={7}>7 días</option>
          <option value={15}>15 días</option>
          <option value={30}>30 días</option>
        </select>
      </label>

      {error && <p className="error">{error}</p>}
      {!datos && !error && <p className="muted">Cargando…</p>}
      {datos && datos.vencimientos.length === 0 && (
        <p className="muted">Nadie vence en los próximos {dias} días. 🎉</p>
      )}
      {datos && datos.vencimientos.length > 0 && (
        <table>
          <thead>
            <tr><th>Miembro</th><th>Teléfono</th><th>Vence</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {datos.vencimientos.map((v) => (
              <tr key={v.id}>
                <td>{v.nombre} {v.apellido}</td>
                <td>{v.telefono || '—'}</td>
                <td>{formatearFecha(v.fecha_fin)}</td>
                <td>
                  {v.dias_restantes < 0 ? (
                    <span className="badge vencida">Venció hace {Math.abs(v.dias_restantes)} d</span>
                  ) : v.dias_restantes === 0 ? (
                    <span className="badge por_vencer">Vence hoy</span>
                  ) : (
                    <span className="badge por_vencer">En {v.dias_restantes} d</span>
                  )}
                </td>
                <td>
                  {v.enlace_whatsapp ? (
                    <a href={v.enlace_whatsapp} target="_blank" rel="noreferrer">
                      <button type="button" className="small">WhatsApp</button>
                    </a>
                  ) : (
                    <span className="muted">Sin teléfono</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
