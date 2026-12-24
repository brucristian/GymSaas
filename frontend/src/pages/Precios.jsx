// Página pública: landing premium + precios. Un solo plan, sin letra pequeña.
import { Link } from 'react-router-dom';
import {
  Users, BellRing, RefreshCw, PackageCheck, ShoppingCart, Wallet,
  BarChart3, ShieldCheck, Smartphone, Check, X, ArrowRight, Sparkles,
  NotebookPen, MessagesSquare, ClipboardList,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { MockPanel } from '../components/AuthLayout.jsx';
import { Reveal } from '../components/ui.jsx';

const FUNCIONES = [
  [Users, 'Miembros y membresías', 'Cada miembro con su plan, fecha de vencimiento y estado al día, por vencer o vencido, sin buscar en cuadernos.'],
  [BellRing, 'Vencimientos por WhatsApp', 'La lista de quién vence esta semana y el botón para avisarle por WhatsApp en un clic, antes de que se vaya.'],
  [RefreshCw, 'Renovaciones al instante', 'Renueva, registra el pago y el método en el mismo paso. La membresía se extiende sola desde su vencimiento.'],
  [PackageCheck, 'Productos e inventario', 'Suplementos, bebidas y accesorios con stock controlado: cada venta descuenta y sabes qué queda.'],
  [ShoppingCart, 'Punto de venta', 'Vende en recepción desde el computador o el celular, con carrito rápido y registro de cada venta.'],
  [Wallet, 'Caja clara', 'Cuánto entró hoy, por membresías y por productos, y por qué método de pago. Sin cuentas a mano al cerrar.'],
  [BarChart3, 'Gráficas de ingresos', 'El mes en una gráfica: membresías vs. productos, para decidir con datos y no a ojo.'],
  [ShieldCheck, 'Roles y auditoría', 'Administrador, recepción y auditor, cada uno con su acceso. Y registro de quién hizo cada cambio.'],
  [Smartphone, 'En tu celular, como app', 'Se instala desde el navegador, sin tiendas de aplicaciones. Tu gimnasio en el bolsillo.'],
];

const INCLUYE = [
  'Miembros y membresías ilimitados',
  'Avisos de vencimiento por WhatsApp en un clic',
  'Renovaciones con registro de venta y método de pago',
  'Productos, inventario y punto de venta',
  'Caja diaria y gráficas de ingresos del mes',
  'Usuarios con roles: administrador, recepción y auditor',
  'Registro de auditoría: quién hizo cada cambio',
  'Funciona en computador y celular (instalable como app)',
];

const FAQ = [
  ['¿Necesito tarjeta para la prueba gratis?', 'No. Te registras con tu correo, pruebas 14 días con todas las funciones y solo pagas si te sirve.'],
  ['¿Cómo pago la suscripción?', 'Por Nequi o transferencia bancaria. Envías el comprobante por WhatsApp y tu cuenta queda activa por el mes pagado.'],
  ['¿Qué pasa si se me vence la suscripción?', 'El sistema se bloquea temporalmente, pero tus datos quedan guardados. Al renovar, sigues justo donde ibas.'],
  ['¿Puedo usarlo desde el celular?', 'Sí. GymSaaS se puede instalar como app en el celular desde el navegador, sin pasar por tiendas de aplicaciones.'],
  ['¿Mis datos se mezclan con los de otros gimnasios?', 'No. Cada gimnasio tiene su cuenta separada y solo ve sus propios miembros, ventas y caja.'],
  ['¿Sirve para un gimnasio pequeño?', 'Sí, está pensado justo para eso: gimnasios pequeños y medianos que hoy llevan todo en cuaderno o Excel y quieren orden sin pagar un sistema gigante.'],
];

function Cabecera({ etiqueta, titulo, texto }) {
  return (
    <Reveal className="seccion-cabecera">
      <span className="eyebrow"><span className="punto-vivo" />{etiqueta}</span>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
    </Reveal>
  );
}

export default function Precios() {
  return (
    <div className="landing">
      <header className="landing-header">
        <Logo />
        <nav>
          <a className="enlace" href="#funciones">Funciones</a>
          <a className="enlace" href="#como-funciona">Cómo funciona</a>
          <a className="enlace" href="#precio">Precio</a>
          <a className="enlace" href="#faq">Preguntas</a>
          <Link to="/login" className="enlace">Iniciar sesión</Link>
          <Link to="/registro" className="btn">Probar gratis <ArrowRight size={16} /></Link>
        </nav>
      </header>

      <section className="hero">
        <Reveal>
          <span className="eyebrow"><span className="punto-vivo" />Software para gimnasios · Cartagena</span>
          <h1>Controla tu gimnasio <span className="grad-texto">en tiempo real</span>, sin cuadernos.</h1>
          <p className="lead">
            Miembros, membresías, renovaciones, productos, ventas y caja en una
            sola plataforma. Sabe quién vence, quién pagó y cuánto entró hoy,
            desde el computador de recepción o desde tu celular.
          </p>
          <div className="hero-ctas">
            <Link to="/registro" className="btn btn-grande">Registrar mi gimnasio gratis <ArrowRight size={18} /></Link>
            <a href="#precio" className="btn secondary btn-grande">Ver el plan</a>
          </div>
          <div className="hero-notas">
            <span><Check size={16} />14 días gratis, todo incluido</span>
            <span><Check size={16} />Sin tarjeta</span>
            <span><Check size={16} />En el navegador, nada que instalar</span>
          </div>
        </Reveal>
        <Reveal delay={140}><MockPanel /></Reveal>
      </section>

      <section className="seccion">
        <Cabecera etiqueta="Para quién es" titulo="Hecho para gimnasios que quieren orden"
          texto="Si hoy llevas las membresías en un cuaderno, en Excel o en la memoria de recepción, esto es para ti." />
        <Reveal className="para-quien">
          {['Gimnasios de barrio', 'Boxes y estudios funcionales', 'Centros de entrenamiento', 'Gimnasios con tienda de suplementos', 'Equipos con recepción y turnos'].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </Reveal>
      </section>

      <section className="seccion">
        <Cabecera etiqueta="El problema" titulo="El cuaderno no escala con tu gimnasio"
          texto="Cuando crecen los miembros, las cuentas dejan de cuadrar y los vencimientos se pierden. GymSaaS convierte cada movimiento en un registro claro." />
        <div className="antes-despues">
          <Reveal className="vs-card antes">
            <h3><NotebookPen size={20} /> Antes</h3>
            <ul>
              <li><X size={17} />Membresías anotadas en un cuaderno que nadie actualiza a tiempo.</li>
              <li><X size={17} />Miembros que vencen y se van sin que nadie les avise.</li>
              <li><X size={17} />Caja que no cuadra al cerrar y stock que nadie sabe cuánto queda.</li>
              <li><X size={17} />Cada quien anota a su manera y no hay forma de auditar.</li>
            </ul>
          </Reveal>
          <Reveal className="vs-card despues" delay={120}>
            <h3><Sparkles size={20} /> Con GymSaaS</h3>
            <ul>
              <li><Check size={17} />Estado de cada membresía en vivo: activa, por vencer o vencida.</li>
              <li><Check size={17} />Aviso por WhatsApp en un clic antes de que el miembro se pierda.</li>
              <li><Check size={17} />Ventas, caja e inventario registrados al momento, con gráficas del mes.</li>
              <li><Check size={17} />Roles por usuario y auditoría de cada cambio importante.</li>
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="seccion" id="funciones">
        <Cabecera etiqueta="Funciones" titulo="Todo tu gimnasio, en un solo lugar"
          texto="Módulos que trabajan juntos para que siempre sepas quién está al día, qué se vendió y cuánto entró." />
        <div className="funciones">
          {FUNCIONES.map(([Icono, titulo, texto], i) => (
            <Reveal key={titulo} className="funcion" delay={(i % 3) * 90}>
              <span className="icono"><Icono size={23} /></span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="seccion" id="como-funciona">
        <Cabecera etiqueta="Cómo funciona" titulo="Funcionando en tres pasos" />
        <div className="pasos">
          <Reveal className="paso">
            <div className="numero">01</div>
            <h3>Crea tu gimnasio</h3>
            <p>Te registras con tu correo y empiezas la prueba de 14 días con todo incluido, sin tarjeta.</p>
          </Reveal>
          <Reveal className="paso" delay={110}>
            <div className="numero">02</div>
            <h3>Carga planes y miembros</h3>
            <p>Define tus planes, registra a tus miembros y productos, e invita a recepción con su propio usuario.</p>
          </Reveal>
          <Reveal className="paso" delay={220}>
            <div className="numero">03</div>
            <h3>Vende y mide</h3>
            <p>Renueva, vende y avisa vencimientos por WhatsApp mientras la caja y las gráficas se actualizan solas.</p>
          </Reveal>
        </div>
      </section>

      <section className="seccion">
        <div className="cifras">
          <Reveal className="cifra"><b>14 días</b><span>de prueba gratis, todo incluido</span></Reveal>
          <Reveal className="cifra" delay={90}><b>$70.000</b><span>COP al mes, un solo plan</span></Reveal>
          <Reveal className="cifra" delay={180}><b>0</b><span>instalaciones complicadas: va en el navegador</span></Reveal>
          <Reveal className="cifra" delay={270}><b>3 roles</b><span>administrador, recepción y auditor</span></Reveal>
        </div>
      </section>

      <section className="seccion" id="precio">
        <Cabecera etiqueta="Precio" titulo="Un solo plan, todo incluido"
          texto="Sin contratos, sin instalación complicada y pagando por Nequi o transferencia. Empiezas con 14 días gratis." />
        <Reveal className="precio-wrap">
          <section className="card precio-card">
            <p className="precio-nombre">Plan GymSaaS</p>
            <p className="precio-valor">$70.000 <span>COP / mes</span></p>
            <p className="precio-prueba"><Sparkles size={18} /> Prueba gratis 14 días, sin tarjeta</p>
            <ul className="precio-incluye">
              {INCLUYE.map((t) => <li key={t}><Check size={18} />{t}</li>)}
            </ul>
            <Link to="/registro" className="btn btn-grande precio-boton">
              Registrar mi gimnasio gratis <ArrowRight size={18} />
            </Link>
            <p className="muted precio-nota">
              Al terminar la prueba pagas por Nequi o transferencia y tu cuenta
              se activa el mismo día. Si renuevas antes de vencer, no pierdes días.
            </p>
          </section>
        </Reveal>
      </section>

      <section className="seccion" id="faq">
        <Cabecera etiqueta="Preguntas frecuentes" titulo="Lo que suelen preguntar" />
        <div className="faq">
          {FAQ.map(([q, a]) => (
            <Reveal key={q} as="details">
              <summary>{q}</summary>
              <p>{a}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="cta-final">
        <Reveal className="cta-final-caja">
          <MessagesSquare size={34} color="#9a742f" />
          <h2>Deja el cuaderno. <span className="grad-texto">Empieza hoy.</span></h2>
          <p>Prueba GymSaaS 14 días con todas las funciones, sin tarjeta. Si te sirve, sigues por $70.000 al mes.</p>
          <Link to="/registro" className="btn btn-grande">Crear mi cuenta gratis <ArrowRight size={18} /></Link>
        </Reveal>
      </section>

      <footer className="landing-footer">
        <Logo />
        <nav>
          <a href="#funciones">Funciones</a>
          <a href="#precio">Precio</a>
          <Link to="/login">Iniciar sesión</Link>
          <Link to="/registro">Probar gratis</Link>
        </nav>
        <p><ClipboardList size={14} style={{ verticalAlign: -2 }} /> GymSaaS · Software para gimnasios pequeños y medianos de Cartagena.</p>
      </footer>
    </div>
  );
}
