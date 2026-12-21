import { Routes, Route, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Miembros from './pages/Miembros.jsx';
import Productos from './pages/Productos.jsx';
import Vender from './pages/Vender.jsx';
import Caja from './pages/Caja.jsx';
import Planes from './pages/Planes.jsx';

function Layout() {
  const nav = useNavigate();
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  const veCaja = usuario.rol === 'administrador' || usuario.rol === 'auditor';
  const vende = usuario.rol !== 'auditor';

  function salir() {
    localStorage.clear();
    nav('/login');
  }

  return (
    <>
      <header className="topbar">
        <strong>GymSaaS</strong>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/miembros">Miembros</NavLink>
          <NavLink to="/productos">Productos</NavLink>
          <NavLink to="/planes">Planes</NavLink>
          {vende && <NavLink to="/vender">Vender</NavLink>}
          {veCaja && <NavLink to="/caja">Caja</NavLink>}
        </nav>
        <span className="spacer" />
        <span className="muted">{usuario.nombre} ({usuario.rol})</span>
        <button className="link" onClick={salir}>Salir</button>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/miembros" element={<Miembros />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/planes" element={<Planes />} />
        <Route path="/vender" element={<Vender />} />
        <Route path="/caja" element={<Caja />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
