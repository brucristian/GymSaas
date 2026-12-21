import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Datos inválidos' });
  const { email, password } = parsed.data;

  const { rows } = await pool.query(
    'SELECT id, gimnasio_id, nombre, rol, password_hash, activo FROM usuarios WHERE email = $1',
    [email]
  );
  const u = rows[0];

  // mismo mensaje si el correo no existe o la clave es incorrecta
  const ok = u && u.activo && (await bcrypt.compare(password, u.password_hash));
  if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

  const token = jwt.sign(
    { id: u.id, gimnasio_id: u.gimnasio_id, rol: u.rol },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
  res.json({ token, usuario: { id: u.id, nombre: u.nombre, rol: u.rol } });
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

export default router;
