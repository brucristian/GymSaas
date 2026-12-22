import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Cargando, EstadoVacio } from '../components/ui.jsx';

const ETIQUETAS = {
  gimnasio_registrado: '🏋️ Gimnasio registrado',
  miembro_creado: '➕ Miembro creado',
  miembro_editado: '✏️ Miembro editado',
  membresia_renovada: '🔄 Membresía renovada',
  venta_productos: '🛒 Venta de productos',
  usuario_creado: '👤 Usuario creado',
  usuario_activado: '✅ Usuario activado',
  usuario_desactivado: '🚫 Usuario desactivado',
  suscripcion_activada: '💳 Suscripción activada',
  suscripcion_estado: '💳 Estado de suscripción',
};

function detalleTexto(d) {
  if (!d) return '—';
  const partes = [];
  if (d.nombre) partes.push(d.nombre);
  if (d.email) partes.push(d.email);
  if (d.total != null) partes.push(`$${Number(d.total).toLocaleString('es-CO')}`);
  if (d.metodo_pago) partes.push(d.metodo_pago);
  if (d.fecha_fin) partes.push(`vence ${d.fecha_fin}`);
  if (d.meses) partes.push(`${d.meses} mes(es)`);
  if (d.estado_suscripcion) partes.push(d.estado_suscripcion);
  if (d.rol) partes.push(d.rol);
  return partes.join(' · ') || '—';
}

export default function Auditoria() {
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/auditoria?limite=100').then(setFilas).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!filas) return <Cargando texto="Cargando auditoría…" />;

  return (
    <>
      <h2>Auditoría</h2>
      <p className="muted subtitulo">Quién hizo cada cambio en tu gimnasio.</p>
      <section className="card">
        {filas.length === 0 ? (
          <EstadoVacio titulo="Sin movimientos todavía" texto="Las acciones del equipo aparecerán aquí." />
        ) : (
          <div className="tabla-wrap">
            <table>
              <thead>
                <tr><th>Fecha</th><th>Acción</th><th>Usuario</th><th>Detalle</th></tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.id}>
                    <td>{new Date(f.fecha).toLocaleString('es-CO')}</td>
                    <td>{ETIQUETAS[f.accion] || f.accion}</td>
                    <td>{f.usuario ? `${f.usuario} (${f.usuario_rol})` : 'Plataforma'}</td>
                    <td>{detalleTexto(f.detalle)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
