import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();
router.use(requireAuth);

const miembroSchema = z.object({
  nombre: z.string().trim().min(1),
  apellido: z.string().trim().min(1),
  email: z.string().trim().email().optional().or(z.literal('')),
  telefono: z.string().trim().optional(),
  fecha_nacimiento: z.string().date().optional().or(z.literal('')),
});

const vacioANull = (v) => (v === '' || v === undefined ? null : v);
const puedeEscribir = requireRol('administrador', 'trabajador');

// Lista con estado calculado (activa / por_vencer / vencida / sin_membresia)
router.get('/', async (req, res) => {
  const q = req.query.q ? String(req.query.q) : null;
  const { rows } = await pool.query(
    `SELECT m.id, m.nombre, m.apellido, m.email, m.telefono, ult.fecha_fin,
       CASE
         WHEN ult.fecha_fin IS NULL THEN 'sin_membresia'
         WHEN ult.fecha_fin < current_date THEN 'vencida'
         WHEN ult.fecha_fin <= current_date + 7 THEN 'por_vencer'
         ELSE 'activa'
       END AS estado
     FROM miembros m
     LEFT JOIN LATERAL (
       SELECT max(fecha_fin) AS fecha_fin
       FROM membresias
       WHERE miembro_id = m.id AND estado <> 'cancelada'
     ) ult ON true
     WHERE m.gimnasio_id = $1
       AND ($2::text IS NULL OR (m.nombre || ' ' || m.apellido) ILIKE '%' || $2 || '%')
     ORDER BY m.apellido, m.nombre
     LIMIT 100`,
    [req.user.gimnasio_id, q]
  );
  res.json(rows);
});

// Ficha del miembro con historial de membresías
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });

  const m = await pool.query(
    'SELECT * FROM miembros WHERE id = $1 AND gimnasio_id = $2',
    [id, req.user.gimnasio_id]
  );
  if (!m.rows[0]) return res.status(404).json({ error: 'Miembro no encontrado' });

  const hist = await pool.query(
    `SELECT ms.id, t.nombre AS plan, ms.fecha_inicio, ms.fecha_fin, ms.estado
     FROM membresias ms
     JOIN tipos_membresia t ON t.id = ms.tipo_membresia_id
     WHERE ms.miembro_id = $1 AND ms.gimnasio_id = $2
     ORDER BY ms.fecha_inicio DESC`,
    [id, req.user.gimnasio_id]
  );
  res.json({ ...m.rows[0], membresias: hist.rows });
});

router.post('/', puedeEscribir, async (req, res) => {
  const p = miembroSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;

  try {
    const { rows } = await pool.query(
      `INSERT INTO miembros (gimnasio_id, nombre, apellido, email, telefono, fecha_nacimiento)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.gimnasio_id, d.nombre, d.apellido, vacioANull(d.email), vacioANull(d.telefono), vacioANull(d.fecha_nacimiento)]
    );
    await registrarAuditoria({
      gimnasio_id: req.user.gimnasio_id, usuario_id: req.user.id,
      accion: 'miembro_creado', entidad: 'miembro', entidad_id: rows[0].id,
      detalle: { nombre: `${d.nombre} ${d.apellido}` },
    });
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un miembro con ese email' });
    throw e;
  }
});

router.put('/:id', puedeEscribir, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const p = miembroSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;

  try {
    const { rows } = await pool.query(
      `UPDATE miembros
       SET nombre = $1, apellido = $2, email = $3, telefono = $4, fecha_nacimiento = $5
       WHERE id = $6 AND gimnasio_id = $7 RETURNING *`,
      [d.nombre, d.apellido, vacioANull(d.email), vacioANull(d.telefono), vacioANull(d.fecha_nacimiento), id, req.user.gimnasio_id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Miembro no encontrado' });
    await registrarAuditoria({
      gimnasio_id: req.user.gimnasio_id, usuario_id: req.user.id,
      accion: 'miembro_editado', entidad: 'miembro', entidad_id: rows[0].id,
      detalle: { nombre: `${d.nombre} ${d.apellido}` },
    });
    res.json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ya existe un miembro con ese email' });
    throw e;
  }
});

export default router;
