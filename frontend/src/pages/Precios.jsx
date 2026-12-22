import { Link } from 'react-router-dom';

// Página pública de precios: un solo plan, sin letra pequeña.
export default function Precios() {
  return (
    <div className="precios">
      <header className="precios-header">
        <p className="auth-logo">🏋️ GymSaaS</p>
        <nav>
          <Link to="/login">Iniciar sesión</Link>
          <Link to="/registro" className="precios-cta-mini">Probar gratis</Link>
        </nav>
      </header>

      <main className="precios-main">
        <h1>Un solo plan, todo incluido.</h1>
        <p className="precios-sub">
          Pensado para gimnasios pequeños y medianos de Cartagena: sin
          contratos, sin instalación complicada y pagando por Nequi o
          transferencia.
        </p>

        <section className="card precio-card">
          <p className="precio-nombre">Plan GymSaaS</p>
          <p className="precio-valor">
            $70.000 <span>COP / mes</span>
          </p>
          <p className="precio-prueba">🎉 Prueba gratis 14 días, sin tarjeta</p>
          <ul className="precio-incluye">
            <li>✅ Miembros y membresías ilimitados</li>
            <li>✅ Avisos de vencimiento por WhatsApp en un clic</li>
            <li>✅ Renovaciones con registro de venta y método de pago</li>
            <li>✅ Productos, inventario y punto de venta</li>
            <li>✅ Caja diaria y gráficas de ingresos del mes</li>
            <li>✅ Usuarios con roles: administrador, recepción y auditor</li>
            <li>✅ Registro de auditoría: quién hizo cada cambio</li>
            <li>✅ Funciona en computador y celular (instalable como app)</li>
          </ul>
          <Link to="/registro">
            <button type="button" className="precio-boton">
              Registrar mi gimnasio gratis
            </button>
          </Link>
          <p className="muted precio-nota">
            Al terminar la prueba pagas por Nequi o transferencia y tu cuenta
            se activa el mismo día. Si renuevas antes de vencer, no pierdes días.
          </p>
        </section>

        <section className="precios-faq">
          <h2>Preguntas frecuentes</h2>
          <details>
            <summary>¿Necesito tarjeta para la prueba gratis?</summary>
            <p>No. Te registras con tu correo, pruebas 14 días con todas las
            funciones y solo pagas si te sirve.</p>
          </details>
          <details>
            <summary>¿Cómo pago la suscripción?</summary>
            <p>Por Nequi o transferencia bancaria. Envías el comprobante por
            WhatsApp y tu cuenta queda activa por el mes pagado.</p>
          </details>
          <details>
            <summary>¿Qué pasa si se me vence la suscripción?</summary>
            <p>El sistema se bloquea temporalmente, pero tus datos quedan
            guardados. Al renovar, sigues justo donde ibas.</p>
          </details>
          <details>
            <summary>¿Puedo usarlo desde el celular?</summary>
            <p>Sí. GymSaaS se puede instalar como app en el celular desde el
            navegador, sin pasar por tiendas de aplicaciones.</p>
          </details>
          <details>
            <summary>¿Mis datos se mezclan con los de otros gimnasios?</summary>
            <p>No. Cada gimnasio tiene su cuenta separada y solo ve sus
            propios miembros, ventas y caja.</p>
          </details>
        </section>
      </main>
    </div>
  );
}
