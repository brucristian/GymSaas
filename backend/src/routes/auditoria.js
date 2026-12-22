// Vista de auditoría del gimnasio (solo administrador y auditor):
// últimas acciones registradas con el usuario que las hizo.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRol('administrador', 'auditor'));

router.get('/', async (req, res) => {
  const limite = Math.min(Math.max(Number(req.query.limite) || 100, 1), 500);
  const { rows } = await pool.query(
    `SELECT a.id, a.accion, a.entidad, a.entidad_id, a.detalle, a.fecha,
            u.nombre AS usuario, u.email AS usuario_email, u.rol AS usuario_rol
       FROM auditoria a
       LEFT JOIN usuarios u ON u.id = a.usuario_id
      WHERE a.gimnasio_id = $1
      ORDER BY a.fecha DESC, a.id DESC
      LIMIT $2`,
    [req.user.gimnasio_id, limite]
  );
  res.json(rows);
});

export default router;
