import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const planSchema = z.object({
  nombre: z.string().trim().min(1),
  precio: z.number().nonnegative(),
  duracion_dias: z.number().int().positive(),
});

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, nombre, precio, duracion_dias FROM tipos_membresia WHERE gimnasio_id = $1 ORDER BY duracion_dias',
    [req.user.gimnasio_id]
  );
  res.json(rows);
});

router.post('/', requireRol('administrador'), async (req, res) => {
  const p = planSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;
  try {
    const { rows } = await pool.query(
      `INSERT INTO tipos_membresia (gimnasio_id, nombre, precio, duracion_dias)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.user.gimnasio_id, d.nombre, d.precio, d.duracion_dias]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un plan con ese nombre' });
    throw e;
  }
});

router.put('/:id', requireRol('administrador'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const p = planSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;
  try {
    const { rows } = await pool.query(
      `UPDATE tipos_membresia SET nombre = $1, precio = $2, duracion_dias = $3
       WHERE id = $4 AND gimnasio_id = $5 RETURNING *`,
      [d.nombre, d.precio, d.duracion_dias, id, req.user.gimnasio_id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Plan no encontrado' });
    res.json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un plan con ese nombre' });
    throw e;
  }
});

export default router;
