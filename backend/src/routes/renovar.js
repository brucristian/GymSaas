import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();

const renovarSchema = z.object({
  tipo_membresia_id: z.number().int().positive(),
  metodo_pago: z.enum(['efectivo', 'tarjeta', 'transferencia']),
  referencia_pago: z.string().trim().optional(),
});

router.post('/:id/renovar', requireAuth, requireRol('administrador', 'trabajador'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const p = renovarSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;
  const gym = req.user.gimnasio_id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // el miembro debe ser de este gimnasio; FOR UPDATE evita renovaciones simultáneas
    const m = await client.query(
      'SELECT id FROM miembros WHERE id = $1 AND gimnasio_id = $2 FOR UPDATE',
      [id, gym]
    );
    if (!m.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Miembro no encontrado' });
    }

    const plan = await client.query(
      'SELECT id, precio, duracion_dias FROM tipos_membresia WHERE id = $1 AND gimnasio_id = $2',
      [d.tipo_membresia_id, gym]
    );
    if (!plan.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Plan no encontrado' });
    }
    const { precio, duracion_dias } = plan.rows[0];

    // si aún tiene membresía vigente, la nueva empieza cuando termina esa; si no, hoy
    const vigente = await client.query(
      `SELECT max(fecha_fin) AS fin FROM membresias
       WHERE miembro_id = $1 AND estado <> 'cancelada' AND fecha_fin >= current_date`,
      [id]
    );
    const inicio = vigente.rows[0].fin; // 'YYYY-MM-DD' o null

    const ms = await client.query(
      `INSERT INTO membresias (gimnasio_id, miembro_id, tipo_membresia_id, fecha_inicio, fecha_fin)
       VALUES ($1, $2, $3, COALESCE($4::date, current_date), COALESCE($4::date, current_date) + $5::int)
       RETURNING *`,
      [gym, id, d.tipo_membresia_id, inicio, duracion_dias]
    );

    const venta = await client.query(
      `INSERT INTO ventas (gimnasio_id, miembro_id, total, metodo_pago, referencia_pago, usuario_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, total, fecha_venta`,
      [gym, id, precio, d.metodo_pago, d.referencia_pago || null, req.user.id]
    );

    await client.query(
      `INSERT INTO detalle_ventas (venta_id, membresia_id, cantidad, precio_unitario, tipo_venta)
       VALUES ($1, $2, 1, $3, 'membresia')`,
      [venta.rows[0].id, ms.rows[0].id, precio]
    );

    await client.query('COMMIT');
    await registrarAuditoria({
      gimnasio_id: gym, usuario_id: req.user.id,
      accion: 'membresia_renovada', entidad: 'miembro', entidad_id: id,
      detalle: { total: Number(precio), metodo_pago: d.metodo_pago, fecha_fin: ms.rows[0].fecha_fin },
    });
    res.status(201).json({ membresia: ms.rows[0], venta: venta.rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

export default router;
