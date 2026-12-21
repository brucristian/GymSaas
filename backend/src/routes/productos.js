import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
const soloAdmin = requireRol('administrador');

const productoSchema = z.object({
  nombre: z.string().trim().min(1),
  descripcion: z.string().trim().optional(),
  categoria: z.enum(['suplementos', 'bebidas', 'ropa', 'accesorios']),
  precio_venta: z.number().nonnegative(),
  precio_costo: z.number().nonnegative(),
  stock_minimo: z.number().int().nonnegative().default(0),
});
const crearSchema = productoSchema.extend({
  stock_inicial: z.number().int().nonnegative().default(0),
});
const entradaSchema = z.object({ cantidad: z.number().int().positive() });

// Lista con stock. El costo solo lo ve el administrador.
router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.id, p.nombre, p.descripcion, p.categoria, p.precio_venta, p.precio_costo,
            i.stock_actual, i.stock_minimo, (i.stock_actual <= i.stock_minimo) AS bajo_stock
     FROM productos p
     JOIN inventario i ON i.producto_id = p.id
     WHERE p.gimnasio_id = $1
     ORDER BY p.nombre`,
    [req.user.gimnasio_id]
  );
  if (req.user.rol !== 'administrador') rows.forEach((r) => delete r.precio_costo);
  res.json(rows);
});

router.post('/', soloAdmin, async (req, res) => {
  const p = crearSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const prod = await client.query(
      `INSERT INTO productos (gimnasio_id, nombre, descripcion, categoria, precio_venta, precio_costo)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.gimnasio_id, d.nombre, d.descripcion || null, d.categoria, d.precio_venta, d.precio_costo]
    );
    const inv = await client.query(
      `INSERT INTO inventario (producto_id, stock_actual, stock_minimo)
       VALUES ($1, $2, $3) RETURNING id, stock_actual, stock_minimo`,
      [prod.rows[0].id, d.stock_inicial, d.stock_minimo]
    );
    if (d.stock_inicial > 0) {
      await client.query(
        `INSERT INTO movimientos_inventario (inventario_id, tipo_movimiento, cantidad, motivo)
         VALUES ($1, 'entrada', $2, 'compra_proveedor')`,
        [inv.rows[0].id, d.stock_inicial]
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ ...prod.rows[0], stock_actual: inv.rows[0].stock_actual, stock_minimo: inv.rows[0].stock_minimo });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

router.put('/:id', soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const p = productoSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });
  const d = p.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const r = await client.query(
      `UPDATE productos SET nombre=$1, descripcion=$2, categoria=$3, precio_venta=$4, precio_costo=$5
       WHERE id=$6 AND gimnasio_id=$7 RETURNING *`,
      [d.nombre, d.descripcion || null, d.categoria, d.precio_venta, d.precio_costo, id, req.user.gimnasio_id]
    );
    if (!r.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    await client.query('UPDATE inventario SET stock_minimo=$1 WHERE producto_id=$2', [d.stock_minimo, id]);
    await client.query('COMMIT');
    res.json(r.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// Entrada de mercancía (compra a proveedor)
router.post('/:id/entrada', soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const p = entradaSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Datos inválidos', detalle: p.error.issues });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inv = await client.query(
      `SELECT i.id FROM inventario i JOIN productos p ON p.id = i.producto_id
       WHERE p.id = $1 AND p.gimnasio_id = $2 FOR UPDATE OF i`,
      [id, req.user.gimnasio_id]
    );
    if (!inv.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    const upd = await client.query(
      'UPDATE inventario SET stock_actual = stock_actual + $1 WHERE id = $2 RETURNING stock_actual',
      [p.data.cantidad, inv.rows[0].id]
    );
    await client.query(
      `INSERT INTO movimientos_inventario (inventario_id, tipo_movimiento, cantidad, motivo)
       VALUES ($1, 'entrada', $2, 'compra_proveedor')`,
      [inv.rows[0].id, p.data.cantidad]
    );
    await client.query('COMMIT');
    res.json({ producto_id: id, stock_actual: upd.rows[0].stock_actual });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

export default router;
