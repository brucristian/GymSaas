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
