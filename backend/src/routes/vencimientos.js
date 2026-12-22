// Miembros cuya membresía vence pronto, para avisarles por WhatsApp
// (enlace wa.me con mensaje prellenado; sin API paga).
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// GET /vencimientos?dias=7  (también incluye vencidos de los últimos 7 días)
router.get('/', async (req, res) => {
  const dias = Math.min(Math.max(Number(req.query.dias) || 7, 1), 60);
  const gym = req.user.gimnasio_id;

  const gymRow = await pool.query('SELECT nombre FROM gimnasios WHERE id = $1', [gym]);
  const nombreGimnasio = gymRow.rows[0]?.nombre || 'tu gimnasio';

  const { rows } = await pool.query(
    `WITH ultima AS (
       SELECT m.id, m.nombre, m.apellido, m.telefono,
              (SELECT max(fecha_fin) FROM membresias
                WHERE miembro_id = m.id AND estado <> 'cancelada') AS fecha_fin
         FROM miembros m
        WHERE m.gimnasio_id = $1
     )
     SELECT id, nombre, apellido, telefono, fecha_fin,
            (fecha_fin - current_date) AS dias_restantes
       FROM ultima
      WHERE fecha_fin BETWEEN current_date - 7 AND current_date + $2::int
      ORDER BY fecha_fin, apellido, nombre`,
    [gym, dias]
  );

  const resultado = rows.map((r) => {
    let enlaceWhatsapp = null;
    if (r.telefono) {
      let tel = String(r.telefono).replace(/\D/g, '');
      if (tel.length === 10) tel = `57${tel}`; // celular colombiano sin indicativo
      const fecha = new Date(r.fecha_fin).toLocaleDateString('es-CO', { timeZone: 'UTC',
        day: 'numeric', month: 'long',
      });
      const vencio = Number(r.dias_restantes) < 0;
      const mensaje = vencio
        ? `Hola ${r.nombre}, te saludamos de ${nombreGimnasio}. Tu membresía venció el ${fecha}. ¿Quieres renovarla y seguir entrenando con nosotros?`
        : `Hola ${r.nombre}, te saludamos de ${nombreGimnasio}. Tu membresía vence el ${fecha}. ¿Quieres renovarla y seguir entrenando con nosotros?`;
      enlaceWhatsapp = `https://wa.me/${tel}?text=${encodeURIComponent(mensaje)}`;
    }
    return { ...r, dias_restantes: Number(r.dias_restantes), enlace_whatsapp: enlaceWhatsapp };
  });

  res.json({ gimnasio: nombreGimnasio, dias, vencimientos: resultado });
});

export default router;
