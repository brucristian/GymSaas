import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const gym = req.user.gimnasio_id;

  // última fecha de vencimiento por miembro (sin contar canceladas)
  const base = `
    WITH ultima AS (
      SELECT m.id, m.nombre, m.apellido, m.telefono,
             (SELECT max(fecha_fin) FROM membresias
              WHERE miembro_id = m.id AND estado <> 'cancelada') AS fecha_fin
      FROM miembros m
      WHERE m.gimnasio_id = $1
    )`;

  const [conteos, porVencer, vencidos, ingresos] = await Promise.all([
    pool.query(
      `${base}
       SELECT
         count(*) FILTER (WHERE fecha_fin > current_date + 7)                        AS activos,
         count(*) FILTER (WHERE fecha_fin BETWEEN current_date AND current_date + 7) AS por_vencer,
         count(*) FILTER (WHERE fecha_fin < current_date)                            AS vencidos,
         count(*) FILTER (WHERE fecha_fin IS NULL)                                   AS sin_membresia
       FROM ultima`,
      [gym]
    ),
    pool.query(
      `${base}
       SELECT id, nombre, apellido, telefono, fecha_fin
       FROM ultima
       WHERE fecha_fin BETWEEN current_date AND current_date + 7
       ORDER BY fecha_fin, apellido`,
      [gym]
    ),
    pool.query(
      `${base}
       SELECT id, nombre, apellido, telefono, fecha_fin
       FROM ultima
       WHERE fecha_fin < current_date
       ORDER BY fecha_fin DESC
       LIMIT 50`,
      [gym]
    ),
    pool.query(
      `SELECT coalesce(sum(total), 0) AS total, count(*) AS ventas
       FROM ventas
       WHERE gimnasio_id = $1
         AND fecha_venta >= date_trunc('month', now() AT TIME ZONE 'America/Bogota') AT TIME ZONE 'America/Bogota'`,
      [gym]
    ),
  ]);

  const c = conteos.rows[0];
  res.json({
    conteos: {
      activos: Number(c.activos),
      por_vencer: Number(c.por_vencer),
      vencidos: Number(c.vencidos),
      sin_membresia: Number(c.sin_membresia),
    },
    por_vencer: porVencer.rows,
    vencidos: vencidos.rows,
    ingresos_mes: {
      total: ingresos.rows[0].total,
      ventas: Number(ingresos.rows[0].ventas),
    },
  });
});

export default router;
