import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { api } from './api.js';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import Recuperar from './pages/Recuperar.jsx';
import Restablecer from './pages/Restablecer.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Miembros from './pages/Miembros.jsx';
import Productos from './pages/Productos.jsx';
import Vender from './pages/Vender.jsx';
import Caja from './pages/Caja.jsx';
import Planes from './pages/Planes.jsx';
import Vencimientos from './pages/Vencimientos.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Suscripcion from './pages/Suscripcion.jsx';
import Precios from './pages/Precios.jsx';
import Auditoria from './pages/Auditoria.jsx';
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
        <TriangleAlert size={19} color="#ff6b7a" /> La suscripción de tu gimnasio venció y el sistema está bloqueado.{' '}
        <Link to="/suscripcion">Renueva aquí para seguir usándolo</Link>.
      </div>
    );
  }
  if (s.dias_restantes != null && s.dias_restantes <= 14) {
    return (
      <div className="card aviso alerta">
        <TriangleAlert size={19} color="#ffb84d" />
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
    <>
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
    </>
  );
}

export default function App() {
  return (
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
  );
}
