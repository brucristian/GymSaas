import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db/pool.js';
import { ejecutarMigraciones } from './db/migraciones.js';
import { requireAuth } from './middleware/auth.js';
import { requireSuscripcionActiva } from './middleware/suscripcion.js';
import authRoutes from './routes/auth.js';
import miembrosRoutes from './routes/miembros.js';
import planesRoutes from './routes/planes.js';
import renovarRoutes from './routes/renovar.js';
import dashboardRoutes from './routes/dashboard.js';
import productosRoutes from './routes/productos.js';
import ventasRoutes from './routes/ventas.js';
import usuariosRoutes from './routes/usuarios.js';
import vencimientosRoutes from './routes/vencimientos.js';
import adminRoutes from './routes/admin.js';
import reportesRoutes from './routes/reportes.js';
import auditoriaRoutes from './routes/auditoria.js';

const app = express();

// CORS: en producción, FRONTEND_URL limita los orígenes permitidos
// (puede llevar varias URLs separadas por coma). Sin la variable, abierto (demo local).
const origenes = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors(origenes.length ? { origin: origenes } : undefined));
app.use(express.json());

app.get('/health', async (req, res) => {
  const r = await pool.query('SELECT now() AS ahora');
  res.json({ ok: true, ahora: r.rows[0].ahora });
});

// Rutas públicas / de cuenta: login, registro, recuperación y estado de
// suscripción siempre accesibles (aunque la suscripción haya vencido).
app.use('/auth', authRoutes);
// Administración de la plataforma (protegida con SUPERADMIN_KEY)
app.use('/admin', adminRoutes);

// Rutas del gimnasio: exigen sesión y suscripción vigente (prueba o activa)
const protegido = [requireAuth, requireSuscripcionActiva];
app.use('/miembros', protegido, miembrosRoutes);
app.use('/planes', protegido, planesRoutes);
app.use('/miembros', protegido, renovarRoutes);
app.use('/dashboard', protegido, dashboardRoutes);
app.use('/productos', protegido, productosRoutes);
app.use('/ventas', protegido, ventasRoutes);
app.use('/usuarios', protegido, usuariosRoutes);
app.use('/vencimientos', protegido, vencimientosRoutes);
app.use('/reportes', protegido, reportesRoutes);
app.use('/auditoria', protegido, auditoriaRoutes);

// errores inesperados: responder en vez de dejar la petición colgada
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;

ejecutarMigraciones()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Error ejecutando migraciones:', err);
    process.exit(1);
  });
