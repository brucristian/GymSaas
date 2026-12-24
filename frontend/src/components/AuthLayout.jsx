// Pantalla de acceso con presentación premium del producto.
import { Link } from 'react-router-dom';
import { BellRing, RefreshCw, PackageCheck, Wallet, ShieldCheck, Sparkles } from 'lucide-react';
import Logo from './Logo.jsx';

const BENEFICIOS = [
  [BellRing, 'Sabe quién vence esta semana y avísale por WhatsApp en un clic'],
  [RefreshCw, 'Renueva membresías y registra la venta al instante'],
  [PackageCheck, 'Controla inventario de suplementos y bebidas sin perder stock'],
  [Wallet, 'Caja clara: cuánto entró hoy y por qué método de pago'],
  [ShieldCheck, 'Roles para administración, recepción y auditoría'],
];

export function MockPanel() {
  const barras = [38, 52, 44, 66, 58, 82, 74, 96];
  return (
    <div className="mock" aria-hidden="true">
      <div className="mock-cabecera">
        <span className="mock-punto" style={{ background: '#ff6b7a' }} />
        <span className="mock-punto" style={{ background: '#ffb84d' }} />
        <span className="mock-punto" style={{ background: '#2ee6a8' }} />
        <span style={{ marginLeft: 8 }}>Panel de tu gimnasio · en vivo</span>
      </div>
      <div className="mock-stats">
        <div className="mock-stat"><b style={{ color: '#2ee6a8' }}>248</b><span>Miembros activos</span></div>
        <div className="mock-stat"><b style={{ color: '#ffb84d' }}>17</b><span>Por vencer</span></div>
        <div className="mock-stat"><b>$1.9M</b><span>Ingresos del mes</span></div>
      </div>
      <div className="mock-barras">
        {barras.map((h, i) => (
          <span key={i} className="mock-barra" style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }} />
        ))}
      </div>
    </div>
  );
}

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <Logo />
        <h1>Tu gimnasio, <span className="grad-texto">organizado</span> sin cuadernos ni Excel.</h1>
        <p className="auth-sub">
          Miembros, membresías, renovaciones, productos, ventas y caja en un
          solo lugar, pensado para gimnasios pequeños y medianos de Cartagena.
        </p>
        <ul className="auth-beneficios">
          {BENEFICIOS.map(([Icono, texto]) => (
            <li key={texto}><Icono size={19} />{texto}</li>
          ))}
        </ul>
        <MockPanel />
        <p className="auth-precio">
          <Sparkles size={18} color="#2ee6a8" />
          <span><strong>Prueba gratis 14 días</strong> · luego $70.000 COP/mes · pagas por Nequi o transferencia</span>
          <Link to="/precios">Ver precios</Link>
        </p>
      </section>
      <section className="auth-form">{children}</section>
    </div>
  );
}
