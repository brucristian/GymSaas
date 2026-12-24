import { useEffect, useState, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { api } from './api.js';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import Recuperar from './pages/Recuperar.jsx';
import Restablecer from './pages/Restablecer.jsx';
const Dashboard = lazy(() => import('./pages/Dashboard.jsx')); // carga diferida: la landing no paga el panel
const Miembros = lazy(() => import('./pages/Miembros.jsx')); // carga diferida: la landing no paga el panel
const Productos = lazy(() => import('./pages/Productos.jsx')); // carga diferida: la landing no paga el panel
const Vender = lazy(() => import('./pages/Vender.jsx')); // carga diferida: la landing no paga el panel
const Caja = lazy(() => import('./pages/Caja.jsx')); // carga diferida: la landing no paga el panel
const Planes = lazy(() => import('./pages/Planes.jsx')); // carga diferida: la landing no paga el panel
const Vencimientos = lazy(() => import('./pages/Vencimientos.jsx')); // carga diferida: la landing no paga el panel
const Usuarios = lazy(() => import('./pages/Usuarios.jsx')); // carga diferida: la landing no paga el panel
const Suscripcion = lazy(() => import('./pages/Suscripcion.jsx')); // carga diferida: la landing no paga el panel
import Precios from './pages/Precios.jsx';
const Auditoria = lazy(() => import('./pages/Auditoria.jsx')); // carga diferida: la landing no paga el panel
import Logo from './components/Logo.jsx';
import { LayoutDashboard, Users, BellRing, PackageCheck, ClipboardList, ShoppingCart, Wallet, UserCog, CreditCard, ShieldCheck, TriangleAlert, LogOut } from 'lucide-react';

function BannerSuscripcion() {
  const [s, setS] = useState(null);
  useEffect(() => {
    api('/auth/suscripcion').then(setS).catch(() => {});
  }, []);
  if (!s) return null;
  const vencida = s.estado_suscripcion === 'vencida' || s.estado_suscripcion === 'suspendida';
  if (vencida) {
    return (
      <div className="card aviso peligro">
        <TriangleAlert size={19} color="#a93428" /> La suscripción de tu gimnasio venció y el sistema está bloqueado.{' '}
        <Link to="/suscripcion">Renueva aquí para seguir usándolo</Link>.
      </div>
    );
  }
  if (s.dias_restantes != null && s.dias_restantes <= 14) {
    return (
      <div className="card aviso alerta">
        <TriangleAlert size={19} color="#9a742f" />
        {s.estado_suscripcion === 'prueba'
          ? `Estás en prueba gratis: te quedan ${s.dias_restantes} días.`
          : `Tu suscripción vence en ${s.dias_restantes} días.`}{' '}
        <Link to="/suscripcion">Ver cómo renovar</Link>.
      </div>
    );
  }
  return null;
}

function Layout() {
  const nav = useNavigate();
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const esAdmin = usuario.rol === 'administrador';
  const veCaja = usuario.rol === 'administrador' || usuario.rol === 'auditor';
  const vende = usuario.rol !== 'auditor';

  function salir() {
    localStorage.clear();
    nav('/login');
  }

  return (
    <div className="panel-brutal">
      <header className="topbar">
        <Logo to="/" />
        <nav>
          <NavLink to="/" end><LayoutDashboard size={16} />Dashboard</NavLink>
          <NavLink to="/miembros"><Users size={16} />Miembros</NavLink>
          <NavLink to="/vencimientos"><BellRing size={16} />Vencimientos</NavLink>
          <NavLink to="/productos"><PackageCheck size={16} />Productos</NavLink>
          <NavLink to="/planes"><ClipboardList size={16} />Planes</NavLink>
          {vende && <NavLink to="/vender"><ShoppingCart size={16} />Vender</NavLink>}
          {veCaja && <NavLink to="/caja"><Wallet size={16} />Caja</NavLink>}
          {esAdmin && <NavLink to="/usuarios"><UserCog size={16} />Usuarios</NavLink>}
          {esAdmin && <NavLink to="/suscripcion"><CreditCard size={16} />Suscripción</NavLink>}
          {veCaja && <NavLink to="/auditoria"><ShieldCheck size={16} />Auditoría</NavLink>}
        </nav>
        <span className="spacer" />
        <span className="usuario">{usuario.nombre} · {usuario.rol}</span>
        <button className="link" onClick={salir}><LogOut size={16} />Salir</button>
      </header>
      <main className="container">
        <BannerSuscripcion />
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<p className="muted" style={{padding:24}}>Cargando…</p>}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar" element={<Recuperar />} />
      <Route path="/restablecer" element={<Restablecer />} />
      <Route path="/precios" element={<Precios />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/miembros" element={<Miembros />} />
        <Route path="/vencimientos" element={<Vencimientos />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/planes" element={<Planes />} />
        <Route path="/vender" element={<Vender />} />
        <Route path="/caja" element={<Caja />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/suscripcion" element={<Suscripcion />} />
        <Route path="/auditoria" element={<Auditoria />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
