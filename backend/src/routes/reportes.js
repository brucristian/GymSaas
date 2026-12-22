// Reportes de ingresos del mes actual (hora de Colombia), separando
// membresías y productos. ?periodo=dia (defecto) o ?periodo=semana.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/ingresos', async (req, res) => {
  const periodo = req.query.periodo === 'semana' ? 'semana' : 'dia';
  const gym = req.user.gimnasio_id;

  // Serie completa del mes (días o semanas) con ceros donde no hubo ventas,
  // para que la gráfica no tenga huecos.
  const paso = periodo === 'semana' ? "interval '7 days'" : "interval '1 day'";
  const trunc = periodo === 'semana' ? "'week'" : "'day'";

  const { rows } = await pool.query(
    `WITH rango AS (
       SELECT date_trunc('month', (now() AT TIME ZONE 'America/Bogota'))::date AS inicio,
              (now() AT TIME ZONE 'America/Bogota')::date AS hoy
     ),
     serie AS (
       SELECT generate_series(
                (SELECT date_trunc(${trunc}, inicio)::date FROM rango),
                (SELECT hoy FROM rango),
                ${paso}
              )::date AS fecha
     ),
     ventas_dia AS (
       SELECT date_trunc(${trunc}, (v.fecha_venta AT TIME ZONE 'America/Bogota'))::date AS fecha,
              coalesce(sum(d.subtotal) FILTER (WHERE d.tipo_venta = 'membresia'), 0) AS membresias,
              coalesce(sum(d.subtotal) FILTER (WHERE d.tipo_venta = 'productos'), 0) AS productos
         FROM ventas v
         JOIN detalle_ventas d ON d.venta_id = v.id
        WHERE v.gimnasio_id = $1
          AND (v.fecha_venta AT TIME ZONE 'America/Bogota')::date >= (SELECT inicio FROM rango)
        GROUP BY 1
     )
     SELECT s.fecha,
            coalesce(v.membresias, 0) AS membresias,
            coalesce(v.productos, 0) AS productos,
            coalesce(v.membresias, 0) + coalesce(v.productos, 0) AS total
       FROM serie s
       LEFT JOIN ventas_dia v ON v.fecha = s.fecha
      ORDER BY s.fecha`,
    [gym]
  );

  const serie = rows.map((r) => ({
    fecha: r.fecha,
    membresias: Number(r.membresias),
    productos: Number(r.productos),
    total: Number(r.total),
  }));
  const totales = serie.reduce(
    (acc, r) => ({
      membresias: acc.membresias + r.membresias,
      productos: acc.productos + r.productos,
      total: acc.total + r.total,
    }),
    { membresias: 0, productos: 0, total: 0 }
  );

  res.json({ periodo, serie, totales });
});

export default router;
