// Registro de auditoría: quién hizo qué en cada gimnasio.
// Nunca debe tumbar la operación principal: si falla, solo se registra en log.
import { pool } from '../db/pool.js';

export async function registrarAuditoria({ gimnasio_id, usuario_id = null, accion, entidad = null, entidad_id = null, detalle = null }) {
  try {
    await pool.query(
      `INSERT INTO auditoria (gimnasio_id, usuario_id, accion, entidad, entidad_id, detalle)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [gimnasio_id, usuario_id, accion, entidad, entidad_id, detalle ? JSON.stringify(detalle) : null]
    );
  } catch (err) {
    console.warn('No se pudo registrar auditoría:', err.message);
  }
}
