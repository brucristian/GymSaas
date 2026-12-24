// Página pública: landing premium + precios. Un solo plan, sin letra pequeña.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, BellRing, RefreshCw, PackageCheck, ShoppingCart, Wallet,
  BarChart3, ShieldCheck, Smartphone, Check, X, ArrowRight, Sparkles,
  NotebookPen, MessagesSquare, ClipboardList, TrendingUp, Zap,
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


// Contador animado al entrar en pantalla (respeta reduced-motion).
function Contador({ valor, formato = (n) => Math.round(n).toLocaleString('es-CO') }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(valor); return; }
    let raf;
    const obs = new IntersectionObserver((entradas) => {
      if (!entradas[0].isIntersecting) return;
      obs.disconnect();
      const inicio = performance.now();
      const paso = (t) => {
        const avance = Math.min((t - inicio) / 1400, 1);
        setN(valor * (1 - Math.pow(1 - avance, 3)));
        if (avance < 1) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(raf); };
  }, [valor]);
  return <span ref={ref}>{formato(n)}</span>;
}

// Tilt 3D suave + brillo que sigue el cursor (solo punteros finos).
function tiltProps() {
  return {
    onMouseMove: (e) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      e.currentTarget.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 9}deg) rotateX(${(0.5 - y) * 9}deg) translateY(-5px)`;
      e.currentTarget.style.setProperty('--mx', `${x * 100}%`);
      e.currentTarget.style.setProperty('--my', `${y * 100}%`);
    },
    onMouseLeave: (e) => { e.currentTarget.style.transform = ''; },
  };
}

const MARQUESINA = ['Miembros al día', 'Avisos por WhatsApp', 'Caja clara', 'Inventario en vivo', 'Renovaciones en un clic', 'Ingresos del mes', 'Roles y auditoría', 'App en tu celular'];

function Cabecera({ etiqueta, titulo, texto }) {
  return (
    <Reveal className="seccion-cabecera">
      <span className="eyebrow"><span className="punto-vivo" />{etiqueta}</span>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
    </Reveal>
  );
}


// Lata de energizante original en SVG (sin marcas, cero peso de imagen).
// Viaja, gira y escala con el scroll usando transform (GPU) y rAF con suavizado.
// Sin librerías: no aumenta la carga. Respeta prefers-reduced-motion.
function LataEnergizante() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, actual = 0, destino = 0, activo = true;
    const medir = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      destino = max > 0 ? Math.min(scrollY / max, 1) : 0;
    };
    const pintar = () => {
      actual += (destino - actual) * 0.08;
      const p = actual;
      // Trayectoria: baja por la derecha, cruza a la izquierda a mitad de página
      // y vuelve a la derecha al final, girando como si rodara.
      const x = Math.sin(p * Math.PI * 2) * -38; // vw aprox vía transform
      const y = p * 62; // vh recorridos
      const giro = p * 720;
      const escala = 0.85 + Math.sin(p * Math.PI) * 0.35;
      el.style.transform = `translate3d(${x}vw, ${y}vh, 0) rotate(${giro}deg) scale(${escala})`;
      el.style.opacity = p < 0.02 ? String(0.35 + p * 32) : '1';
      if (activo && Math.abs(destino - actual) > 0.0004) raf = requestAnimationFrame(pintar);
      else raf = 0;
    };
    const alScroll = () => { medir(); if (!raf) raf = requestAnimationFrame(pintar); };
    medir(); pintar();
    addEventListener('scroll', alScroll, { passive: true });
    addEventListener('resize', alScroll, { passive: true });
    return () => { activo = false; cancelAnimationFrame(raf); removeEventListener('scroll', alScroll); removeEventListener('resize', alScroll); };
  }, []);
  return (
    <div className="lata-viajera" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 120 220" role="presentation">
        <defs>
          <linearGradient id="lataCuerpo" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#001a66" /><stop offset="22%" stopColor="#0057ff" />
            <stop offset="48%" stopColor="#7cc4ff" /><stop offset="72%" stopColor="#0038d6" />
            <stop offset="100%" stopColor="#00124d" />
          </linearGradient>
          <linearGradient id="lataTapa" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8a93a6" /><stop offset="45%" stopColor="#e8ecf4" /><stop offset="100%" stopColor="#6b7280" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="212" rx="34" ry="6" fill="rgba(0,20,80,.28)" />
        <path d="M28 26 Q28 12 44 9 L76 9 Q92 12 92 26 L95 196 Q95 210 60 210 Q25 210 25 196 Z" fill="url(#lataCuerpo)" />
        <ellipse cx="60" cy="12" rx="27" ry="6" fill="url(#lataTapa)" />
        <ellipse cx="60" cy="12" rx="16" ry="3.4" fill="#c7cedd" />
        <rect x="54" y="8" width="12" height="7" rx="3" fill="#9aa3b5" />
        <path d="M25 74 L95 52 L95 92 L25 114 Z" fill="#05070d" opacity="0.88" />
        <path d="M25 122 L95 100 L95 112 L25 134 Z" fill="#7cc4ff" opacity="0.9" />
        <path d="M66 78 L46 118 L60 118 L52 146 L78 104 L63 104 Z" fill="#ffd60a" stroke="#05070d" strokeWidth="2" strokeLinejoin="round" />
        <text x="60" y="168" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="17" letterSpacing="2" fill="#ffffff">ENERGÍA</text>
        <text x="60" y="186" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="8.5" letterSpacing="3" fill="#bfe0ff">GYMSAAS · 0 AZÚCAR</text>
        <rect x="36" y="30" width="9" height="168" rx="4.5" fill="#ffffff" opacity="0.28" />
      </svg>
      <span className="lata-gotas"><i /><i /><i /></span>
    </div>
  );
}

export default function Precios() {
  return (
    <div className="landing">
      <LataEnergizante />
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

      <section className="hero-sport">
        <img className="hero-foto" src="/img/hero-atleta-3d.webp" alt="Atleta 3D levantando una mancuerna" fetchPriority="high" />
        <div className="hero-velo" />
        <div className="hero-contenido">
          <span className="hero-pildora"><Zap size={15} /> Prueba 14 días · Todo incluido · Sin tarjeta</span>
          <span className="hero-kicker">Software para gimnasios · Cartagena</span>
          <h1><span className="linea linea-1">TU GIMNASIO.</span><span className="linea linea-2">SIN LÍMITES.</span></h1>
          <p className="hero-sub">Miembros, vencimientos, ventas y caja en tiempo real.<br />Hecho para moverte a tu ritmo.</p>
          <div className="hero-ctas">
            <Link to="/registro" className="btn-pill">PROBAR GRATIS <ArrowRight size={18} /></Link>
            <a href="#precio" className="btn-pill fantasma">VER EL PLAN</a>
          </div>
          <div className="hero-notas claras">
            <span><Check size={16} />14 días gratis</span>
            <span><Check size={16} />Sin tarjeta</span>
            <span><Check size={16} />$70.000 COP/mes</span>
          </div>
        </div>
        <div className="hero-metricas" aria-label="Ejemplo de indicadores del panel">
          <div className="metrica-flotante m1"><Users size={18} /><div><b>128</b><span>miembros activos</span></div></div>
          <div className="metrica-flotante m2"><BellRing size={18} /><div><b>12</b><span>vencimientos avisados</span></div></div>
          <div className="metrica-flotante m3"><Wallet size={18} /><div><b>$485.000</b><span>caja del día · ejemplo</span></div></div>
        </div>
        <div className="hero-indicadores" aria-hidden="true">
          <span className="activo">01</span><i /><span>02</span><span>03</span>
        </div>
        <div className="hero-diagonal" aria-hidden="true" />
      </section>

      <div className="marquesina" aria-label="Beneficios de GymSaaS">
        <div className="marquesina-pista">
          {[0, 1].map((copia) => (
            <div className="marquesina-grupo" key={copia} aria-hidden={copia === 1}>
              {MARQUESINA.map((t) => <span key={t}>{t}<i>✦</i></span>)}
            </div>
          ))}
        </div>
      </div>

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
        <div className="cat-cabecera">
          <h2 className="titulo-sport">TODO<br />EN MOVIMIENTO</h2>
          <p>Tu operación completa, ordenada como un entrenamiento bien hecho.<br />Sin cuadernos. Sin cuentas a mano.</p>
        </div>
        <div className="categorias">
          <Reveal className="categoria tilt" {...tiltProps()}><img src="/img/cat-fuerza.webp" alt="Atleta levantando barra" loading="lazy" decoding="async" /><div><b>MIEMBROS</b><span>Planes y vencimientos al día</span></div></Reveal>
          <Reveal className="categoria tilt" delay={110} {...tiltProps()}><img src="/img/cat-entrena.webp" alt="Atleta entrenando con mancuernas" loading="lazy" decoding="async" /><div><b>ENTRENAMIENTO</b><span>Renovaciones en un clic</span></div></Reveal>
          <Reveal className="categoria tilt" delay={220} {...tiltProps()}><img src="/img/cat-recepcion.webp" alt="Recepción de gimnasio con tablet" loading="lazy" decoding="async" /><div><b>VENTAS Y CAJA</b><span>Productos, POS e ingresos claros</span></div></Reveal>
          <Reveal className="categoria azul tilt" delay={330} {...tiltProps()}><div className="cat-azul"><b>14 DÍAS<br />GRATIS</b><span>Todo incluido, sin tarjeta</span><Link to="/registro" className="btn-pill">EMPEZAR <ArrowRight size={16} /></Link></div></Reveal>
        </div>
      </section>


      <section className="seccion producto-seccion">
        <div className="producto-grid">
          <Reveal className="producto-texto">
            <span className="eyebrow"><span className="punto-vivo" />El panel en vivo</span>
            <h2 className="titulo-sport">TU GIMNASIO,<br />EN UNA PANTALLA</h2>
            <p>Ingresos, vencimientos y caja actualizándose mientras entrenas a tu gente. Así se ve tu mes, sin cuentas a mano.</p>
            <ul className="producto-lista">
              <li><TrendingUp size={18} /> Gráfica de ingresos: membresías vs. productos</li>
              <li><BellRing size={18} /> Quién vence esta semana, listo para avisar</li>
              <li><Smartphone size={18} /> El mismo panel en computador y celular</li>
            </ul>
            <Link to="/registro" className="btn-pill azul-pill">VERLO CON MI GIMNASIO <ArrowRight size={17} /></Link>
          </Reveal>
          <Reveal className="escena-dispositivos" delay={140}>
            <div className="mock-laptop">
              <div className="mock-laptop-barra"><i /><i /><i /><span>panel.gymsaas · ejemplo</span></div>
              <div className="mock-laptop-cuerpo">
                <div className="mock-laptop-stats">
                  <div><b>128</b><span>Activos</span></div>
                  <div><b>12</b><span>Por vencer</span></div>
                  <div><b>$1.54M</b><span>Ingresos mes</span></div>
                </div>
                <svg className="grafica-dibujo" viewBox="0 0 520 190" role="img" aria-label="Gráfica de ejemplo de ingresos del mes en aumento">
                  <defs>
                    <linearGradient id="rellenoGrafica" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0057ff" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#0057ff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[40, 85, 130].map((y) => <line key={y} x1="0" y1={y} x2="520" y2={y} className="grafica-guia" />)}
                  <path className="grafica-area" d="M0,158 C60,150 90,118 140,124 C190,130 220,92 275,96 C330,100 355,58 410,52 C455,47 490,30 520,22 L520,190 L0,190 Z" fill="url(#rellenoGrafica)" />
                  <path className="grafica-linea" d="M0,158 C60,150 90,118 140,124 C190,130 220,92 275,96 C330,100 355,58 410,52 C455,47 490,30 520,22" fill="none" />
                  <circle className="grafica-punto" cx="410" cy="52" r="6" />
                  <circle className="grafica-punto final" cx="516" cy="23" r="7" />
                </svg>
                <div className="mock-laptop-pie"><span>Ingresos del mes · datos de ejemplo</span><b><TrendingUp size={15} /> +38%</b></div>
              </div>
            </div>
            <div className="mock-movil" aria-hidden="true">
              <span className="mock-movil-notch" />
              <b>Vencen hoy</b>
              <div className="mock-movil-fila"><span>María G.</span><em>WhatsApp</em></div>
              <div className="mock-movil-fila"><span>Carlos R.</span><em>WhatsApp</em></div>
              <div className="mock-movil-fila"><span>Lucía P.</span><em>Renovó ✓</em></div>
            </div>
          </Reveal>
        </div>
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


      <section className="seccion microsecuencia-seccion">
        <div className="microsecuencia">
          {[
            ['01', 'EL PROBLEMA', 'Cuaderno, Excel y cuentas que no cuadran.', NotebookPen],
            ['02', 'EL PANEL', 'Miembros y vencimientos en vivo.', BarChart3],
            ['03', 'WHATSAPP', 'Aviso en un clic antes de que se vayan.', MessagesSquare],
            ['04', 'RESULTADO', 'Caja clara e ingresos que crecen.', TrendingUp],
          ].map(([num, rotulo, texto, Icono], i) => (
            <Reveal key={num} className="micro-paso" delay={i * 160}>
              <span className="micro-num">{num}</span>
              <Icono size={26} />
              <b>{rotulo}</b>
              <p>{texto}</p>
              {i < 3 && <ArrowRight className="micro-flecha" size={22} aria-hidden="true" />}
            </Reveal>
          ))}
        </div>
      </section>

      <section className="seccion" id="funciones">
        <Cabecera etiqueta="Funciones" titulo="Todo tu gimnasio, en un solo lugar"
          texto="Módulos que trabajan juntos para que siempre sepas quién está al día, qué se vendió y cuánto entró." />
        <div className="funciones">
          {FUNCIONES.map(([Icono, titulo, texto], i) => (
            <Reveal key={titulo} className="funcion tilt" delay={(i % 3) * 90} {...tiltProps()}>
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
          <Reveal className="cifra"><b><Contador valor={14} /> días</b><span>de prueba gratis, todo incluido</span></Reveal>
          <Reveal className="cifra" delay={90}><b>$<Contador valor={70000} /></b><span>COP al mes, un solo plan</span></Reveal>
          <Reveal className="cifra" delay={180}><b><Contador valor={0} /></b><span>instalaciones complicadas: va en el navegador</span></Reveal>
          <Reveal className="cifra" delay={270}><b><Contador valor={3} /> roles</b><span>administrador, recepción y auditor</span></Reveal>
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
          <MessagesSquare size={34} color="#7cc4ff" />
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
