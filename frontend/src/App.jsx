import { Routes, Route, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Miembros from './pages/Miembros.jsx';
import Planes from './pages/Planes.jsx';

function Layout() {
  const nav = useNavigate();
  if (!localStorage.getItem('token')) return <Navigate to="/login" replace />;
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');

  function salir() {
    localStorage.clear();
    nav('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-dot" />
          <span>GymSaaS</span>
        </div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/miembros">Miembros</NavLink>
          <NavLink to="/planes">Planes</NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <span className="user-name">{usuario.nombre}</span>
            <span className="user-role">{usuario.rol}</span>
          </div>
          <button className="btn-logout" onClick={salir}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/miembros" element={<Miembros />} />
        <Route path="/planes" element={<Planes />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
