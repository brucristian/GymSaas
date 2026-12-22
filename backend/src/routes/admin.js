// Administración de la plataforma (solo Cristian, dueño de GymSaaS).
// Protegido con la clave secreta SUPERADMIN_KEY (variable de entorno en el
// servidor, nunca en el código). Se envía en el encabezado x-superadmin-key.
//
// Ejemplos:
//   curl -H "x-superadmin-key: TU_CLAVE" https://TU-API/admin/gimnasios
//   curl -X POST -H "x-superadmin-key: TU_CLAVE" -H "Content-Type: application/json" \
//     -d '{"meses":1}' https://TU-API/admin/gimnasios/3/activar
import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();

function requireSuperadmin(req, res, next) {
  const esperada = process.env.SUPERADMIN_KEY;
  if (!esperada) {
    return res.status(503).json({
      error: 'SUPERADMIN_KEY no está configurada en el servidor',
    });
  }
  const recibida = req.headers['x-superadmin-key'] || '';
  const a = Buffer.from(String(recibida));
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Clave de superadministrador inválida' });
  }
  next();
}

router.use(requireSuperadmin);

router.get('/gimnasios', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT g.id, g.nombre, g.ciudad, g.plan_suscripcion, g.estado_suscripcion,
            g.fecha_vencimiento_suscripcion, g.fecha_creacion,
            (SELECT email FROM usuarios
              WHERE gimnasio_id = g.id AND rol = 'administrador'
              ORDER BY id LIMIT 1) AS admin_email,
            (SELECT count(*)::int FROM miembros WHERE gimnasio_id = g.id) AS miembros
       FROM gimnasios g
      ORDER BY g.id`
  );
  res.json(rows);
});

const activarSchema = z.object({
  meses: z.number().int().min(1).max(24),
  plan_suscripcion: z.string().trim().max(40).optional(),
});

// Activa/renueva: suma N meses desde hoy o desde el vencimiento actual,
// lo que sea mayor (renovar antes de vencer no pierde días).
router.post('/gimnasios/:id/activar', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const parsed = activarSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Datos inválidos' });
  const { meses, plan_suscripcion } = parsed.data;

  try {
    const { rows } = await pool.query(
      `UPDATE gimnasios
          SET estado_suscripcion = 'activa',
              plan_suscripcion = COALESCE($3, plan_suscripcion),
              fecha_vencimiento_suscripcion =
                GREATEST(now(), COALESCE(fecha_vencimiento_suscripcion, now()))
                + ($2 || ' months')::interval
        WHERE id = $1
        RETURNING id, nombre, plan_suscripcion, estado_suscripcion,
                  fecha_vencimiento_suscripcion`,
      [id, meses, plan_suscripcion || null]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Gimnasio no encontrado' });
    await registrarAuditoria({
      gimnasio_id: id, accion: 'suscripcion_activada', entidad: 'gimnasio', entidad_id: id,
      detalle: { meses, fecha_vencimiento_suscripcion: rows[0].fecha_vencimiento_suscripcion },
    });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

const estadoSchema = z.object({
  estado_suscripcion: z.enum(['prueba', 'activa', 'vencida', 'suspendida']),
});

router.patch('/gimnasios/:id/estado', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const parsed = estadoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Datos inválidos' });
  try {
    const { rows } = await pool.query(
      `UPDATE gimnasios SET estado_suscripcion = $2 WHERE id = $1
        RETURNING id, nombre, estado_suscripcion, fecha_vencimiento_suscripcion`,
      [id, parsed.data.estado_suscripcion]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Gimnasio no encontrado' });
    await registrarAuditoria({
      gimnasio_id: id, accion: 'suscripcion_estado', entidad: 'gimnasio', entidad_id: id,
      detalle: { estado_suscripcion: parsed.data.estado_suscripcion },
    });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
