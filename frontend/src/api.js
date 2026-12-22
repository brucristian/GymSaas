const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && !path.startsWith('/auth/')) {
    localStorage.clear();
    window.location.href = '/login';
    throw new Error('Sesión vencida');
  }

  const data = await res.json().catch(() => ({}));

  // Suscripción vencida: llevar al administrador a la pantalla de renovación
  if (res.status === 402 && data.codigo === 'suscripcion_vencida') {
    if (window.location.pathname !== '/suscripcion') {
      window.location.href = '/suscripcion';
    }
    throw new Error(data.error || 'Suscripción vencida');
  }

  if (!res.ok) throw new Error(data.error || 'Error en la petición');
  return data;
}

export const pesos = (n) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(n));
