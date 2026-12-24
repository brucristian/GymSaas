import { useEffect, useRef } from 'react';
// Componentes pequeños compartidos: cargas, estados vacíos y fechas.
export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="estado-vacio" role="status">
      <div className="spinner" aria-hidden="true" />
      <p className="muted">{texto}</p>
    </div>
  );
}

export function EstadoVacio({ titulo, texto, children }) {
  return (
    <div className="estado-vacio">
      <p className="estado-vacio-titulo">{titulo}</p>
      {texto && <p className="muted">{texto}</p>}
      {children}
    </div>
  );
}

export function formatearFecha(valor) {
  if (!valor) return '—';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function enlaceWhatsApp(telefono, mensaje) {
  if (!telefono) return null;
  let tel = String(telefono).replace(/\D/g, '');
  if (tel.length === 10) tel = `57${tel}`;
  return `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`;
}

// Aparece con animación cuando entra en pantalla (respeta reduced-motion vía CSS).
export function Reveal({ children, className = '', as: Tag = 'div', delay = 0, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => e.isIntersecting && e.target.classList.add('visible')),
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined} {...props}>
      {children}
    </Tag>
  );
}
