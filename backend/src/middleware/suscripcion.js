// Bloquea el uso del sistema si la suscripción del gimnasio venció o está
// suspendida. El login y GET /auth/suscripcion NO pasan por aquí, para que el
// administrador siempre pueda entrar a ver su estado y cómo pagar.
import { pool } from '../db/pool.js';

export async function requireSuscripcionActiva(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT estado_suscripcion, fecha_vencimiento_suscripcion
         FROM gimnasios WHERE id = $1`,
      [req.user.gimnasio_id]
    );
    const g = rows[0];
    if (!g) return res.status(404).json({ error: 'Gimnasio no encontrado' });

    const vencida =
      g.estado_suscripcion === 'suspendida' ||
      g.estado_suscripcion === 'vencida' ||
      (g.fecha_vencimiento_suscripcion &&
        new Date(g.fecha_vencimiento_suscripcion) < new Date());

    if (vencida) {
      return res.status(402).json({
        error:
          'La suscripción de tu gimnasio venció. Renueva tu plan para seguir usando GymSaaS.',
        codigo: 'suscripcion_vencida',
        estado_suscripcion: g.estado_suscripcion,
        fecha_vencimiento_suscripcion: g.fecha_vencimiento_suscripcion,
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}
