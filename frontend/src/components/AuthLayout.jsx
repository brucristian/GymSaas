// Pantalla de acceso con presentación del producto para dueños de gimnasios.
import { Link } from 'react-router-dom';
export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <p className="auth-logo">🏋️ GymSaaS</p>
        <h1>Tu gimnasio, organizado sin cuadernos ni Excel.</h1>
        <p className="auth-sub">
          Miembros, membresías, renovaciones, productos, ventas y caja en un
          solo lugar, pensado para gimnasios pequeños y medianos de Cartagena.
        </p>
        <ul className="auth-beneficios">
          <li>✅ Sabe quién vence esta semana y avísale por WhatsApp en un clic</li>
          <li>✅ Renueva membresías y registra la venta al instante</li>
          <li>✅ Controla inventario de suplementos y bebidas sin perder stock</li>
          <li>✅ Caja clara: cuánto entró hoy y por qué método de pago</li>
          <li>✅ Roles para administración, recepción y auditoría</li>
        </ul>
        <p className="auth-precio">
          <strong>Prueba gratis 14 días</strong> · luego $70.000 COP/mes ·
          pagas por Nequi o transferencia ·{' '}
          <Link to="/precios" className="auth-precios-link">Ver precios</Link>
        </p>
      </section>
      <section className="auth-form">{children}</section>
    </div>
  );
}
