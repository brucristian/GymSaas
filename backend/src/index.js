import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db/pool.js';
import authRoutes from './routes/auth.js';
import miembrosRoutes from './routes/miembros.js';
import planesRoutes from './routes/planes.js';
import renovarRoutes from './routes/renovar.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', async (req, res) => {
  const r = await pool.query('SELECT now() AS ahora');
  res.json({ ok: true, ahora: r.rows[0].ahora });
});

app.use('/auth', authRoutes);
app.use('/miembros', miembrosRoutes);
app.use('/planes', planesRoutes);
app.use('/miembros', renovarRoutes);
app.use('/dashboard', dashboardRoutes);

app.listen(process.env.PORT, () => {
  console.log(`API en http://localhost:${process.env.PORT}`);
});
