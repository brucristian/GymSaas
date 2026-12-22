import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();
router.use(requireAuth);

const ventaSchema = z.object({
  miembro_id: z.number().int().positive().optional(),
  metodo_pago: z.enum(['efectivo', 'tarjeta', 'transferencia']),
  referencia_pago: z.string().trim().optional(),
  items: z
    .array(z.object({
      producto_id: z.number().int().positive(),
      cantidad: z.number().int().positive(),
    }))
    .min(1),
});

router.post('/productos', requireRol('administrador', 'trabajador'), async (req, res) => {
  const p = ventaSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;
  const gym = req.user.gimnasio_id;

  // si el mismo producto viene repetido, se suman las cantidades
  const cantidades = new Map();
  for (const it of d.items) {
    cantidades.set(it.producto_id, (cantidades.get(it.producto_id) || 0) + it.cantidad);
  }
  const ids = [...cantidades.keys()].sort((a, b) => a - b);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (d.miembro_id) {
      const m = await client.query(
        'SELECT id FROM miembros WHERE id = $1 AND gimnasio_id = $2',
        [d.miembro_id, gym]
      );
      if (!m.rows[0]) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Miembro no encontrado' });
      }
    }

    // bloquea las filas de inventario en orden de id (evita bloqueos cruzados)
    const prods = await client.query(
      `SELECT p.id, p.nombre, p.precio_venta, i.id AS inventario_id, i.stock_actual
       FROM productos p JOIN inventario i ON i.producto_id = p.id
       WHERE p.gimnasio_id = $1 AND p.id = ANY($2::int[])
       ORDER BY p.id FOR UPDATE OF i`,
      [gym, ids]
    );
    if (prods.rows.length !== ids.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    for (const pr of prods.rows) {
      const pedido = cantidades.get(pr.id);
      if (pr.stock_actual < pedido) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: `Stock insuficiente de ${pr.nombre} (quedan ${pr.stock_actual})` });
      }
    }

    const venta = await client.query(
      `INSERT INTO ventas (gimnasio_id, miembro_id, total, metodo_pago, referencia_pago, usuario_id)
       VALUES ($1, $2, 0, $3, $4, $5) RETURNING id`,
      [gym, d.miembro_id || null, d.metodo_pago, d.referencia_pago || null, req.user.id]
    );
    const ventaId = venta.rows[0].id;

    for (const pr of prods.rows) {
      const cant = cantidades.get(pr.id);
      await client.query(
        `INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, tipo_venta)
         VALUES ($1, $2, $3, $4, 'productos')`,
        [ventaId, pr.id, cant, pr.precio_venta]
      );
      await client.query(
        'UPDATE inventario SET stock_actual = stock_actual - $1 WHERE id = $2',
        [cant, pr.inventario_id]
      );
      await client.query(
        `INSERT INTO movimientos_inventario (inventario_id, tipo_movimiento, cantidad, motivo, venta_id)
         VALUES ($1, 'salida', $2, 'venta', $3)`,
        [pr.inventario_id, cant, ventaId]
      );
    }

    const fin = await client.query(
      `UPDATE ventas SET total = (SELECT sum(subtotal) FROM detalle_ventas WHERE venta_id = $1)
       WHERE id = $1 RETURNING id, total, fecha_venta, metodo_pago`,
      [ventaId]
    );
    await client.query('COMMIT');
    await registrarAuditoria({
      gimnasio_id: gym, usuario_id: req.user.id,
      accion: 'venta_productos', entidad: 'venta', entidad_id: fin.rows[0].id,
      detalle: { total: Number(fin.rows[0].total), metodo_pago: d.metodo_pago },
    });
    res.status(201).json(fin.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// Cuadre de caja de un día (por defecto, hoy en hora de Colombia)
router.get('/caja', requireRol('administrador', 'auditor'), async (req, res) => {
  const f = z.string().date().safeParse(req.query.fecha);
  const fecha = f.success ? f.data : null;
  const gym = req.user.gimnasio_id;

  const rango = `
    fecha_venta >= (coalesce($2::date, (now() AT TIME ZONE 'America/Bogota')::date))::timestamp AT TIME ZONE 'America/Bogota'
    AND fecha_venta < (coalesce($2::date, (now() AT TIME ZONE 'America/Bogota')::date) + 1)::timestamp AT TIME ZONE 'America/Bogota'`;

  const [porMetodo, porTipo, dia] = await Promise.all([
    pool.query(
      `SELECT metodo_pago, count(*)::int AS ventas, sum(total) AS total
       FROM ventas WHERE gimnasio_id = $1 AND ${rango} GROUP BY metodo_pago ORDER BY metodo_pago`,
      [gym, fecha]
    ),
    pool.query(
      `SELECT d.tipo_venta, sum(d.subtotal) AS total
       FROM detalle_ventas d JOIN ventas v ON v.id = d.venta_id
       WHERE v.gimnasio_id = $1 AND ${rango.replaceAll('fecha_venta', 'v.fecha_venta')}
       GROUP BY d.tipo_venta ORDER BY d.tipo_venta`,
      [gym, fecha]
    ),
    pool.query(
      `SELECT coalesce($1::date, (now() AT TIME ZONE 'America/Bogota')::date) AS fecha`,
      [fecha]
    ),
  ]);

  const total = porMetodo.rows.reduce((s, r) => s + Number(r.total), 0);
  res.json({
    fecha: dia.rows[0].fecha,
    por_metodo: porMetodo.rows,
    por_tipo: porTipo.rows,
    total,
  });
});

export default router;
