import { useEffect, useState } from 'react';
import { api, pesos } from '../api.js';

const ETIQUETAS = {
  prueba: 'Prueba gratis',
  activa: 'Activa',
  vencida: 'Vencida',
  suspendida: 'Suspendida',
};

export default function Suscripcion() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/auth/suscripcion').then(setS).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p className="muted">Cargando…</p>;

  const vencida = s.estado_suscripcion === 'vencida' || s.estado_suscripcion === 'suspendida';
  const fecha = s.fecha_vencimiento_suscripcion
    ? new Date(s.fecha_vencimiento_suscripcion).toLocaleDateString('es-CO', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '—';
  const enlaceSoporte = s.whatsapp_soporte
    ? `https://wa.me/${String(s.whatsapp_soporte).replace(/\D/g, '')}?text=${encodeURIComponent(
        `Hola, soy de ${s.gimnasio}. Quiero activar/renovar mi suscripción de GymSaaS.`
      )}`
    : null;

  return (
    <>
      <h2>Mi suscripción</h2>
      <section className="card">
        <p><strong>Gimnasio:</strong> {s.gimnasio} ({s.ciudad || 'Cartagena'})</p>
        <p>
          <strong>Estado:</strong>{' '}
          <span className={`badge ${vencida ? 'vencida' : 'activa'}`}>
            {ETIQUETAS[s.estado_suscripcion] || s.estado_suscripcion}
          </span>
        </p>
        <p><strong>Plan:</strong> {s.plan_suscripcion} — {pesos(s.precio_mensual)} / mes</p>
        <p>
          <strong>{vencida ? 'Venció el' : 'Vence el'}:</strong> {fecha}
          {!vencida && s.dias_restantes != null && (
            <> (te quedan <strong>{s.dias_restantes} días</strong>)</>
          )}
        </p>
        {vencida && (
          <p className="error">
            Tu suscripción venció y el sistema está bloqueado hasta renovar.
          </p>
        )}
      </section>

      <section className="card">
        <h3>Cómo pagar / renovar</h3>
        <p>{s.como_pagar}</p>
        {s.nequi && <p><strong>Nequi:</strong> {s.nequi}</p>}
        <p className="muted">
          Al confirmar tu pago activamos tu cuenta por el tiempo pagado.
          Renovar antes de vencer no pierde días: se suma a tu fecha actual.
        </p>
        {enlaceSoporte && (
          <p>
            <a href={enlaceSoporte} target="_blank" rel="noreferrer">
              <button type="button">Enviar comprobante por WhatsApp</button>
            </a>
          </p>
        )}
      </section>
    </>
  );
}
