// Gestión de usuarios del gimnasio (solo administrador):
// crear/listar/activar-desactivar trabajadores y auditores de su gimnasio.
import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, requireRol } from '../middleware/auth.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();
router.use(requireAuth, requireRol('administrador'));

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre, email, rol, activo, fecha_creacion
       FROM usuarios
      WHERE gimnasio_id = $1
      ORDER BY rol, nombre`,
    [req.user.gimnasio_id]
  );
  res.json(rows);
});

const crearSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  rol: z.enum(['trabajador', 'auditor']),
});

router.post('/', async (req, res, next) => {
  const parsed = crearSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Datos inválidos',
    });
  }
  const { nombre, password, rol } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  try {
    const existe = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existe.rows.length) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO usuarios (gimnasio_id, nombre, email, password_hash, rol)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre, email, rol, activo, fecha_creacion`,
      [req.user.gimnasio_id, nombre, email, hash, rol]
    );
    await registrarAuditoria({
      gimnasio_id: req.user.gimnasio_id, usuario_id: req.user.id,
      accion: 'usuario_creado', entidad: 'usuario', entidad_id: rows[0].id,
      detalle: { nombre, email, rol },
    });
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }
    next(err);
  }
});

const activoSchema = z.object({ activo: z.boolean() });

router.patch('/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'ID inválido' });
  const parsed = activoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Datos inválidos' });
  if (id === req.user.id && parsed.data.activo === false) {
    return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta' });
  }
  try {
    const { rows } = await pool.query(
      `UPDATE usuarios SET activo = $1
        WHERE id = $2 AND gimnasio_id = $3
        RETURNING id, nombre, email, rol, activo, fecha_creacion`,
      [parsed.data.activo, id, req.user.gimnasio_id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Usuario no encontrado' });
    await registrarAuditoria({
      gimnasio_id: req.user.gimnasio_id, usuario_id: req.user.id,
      accion: parsed.data.activo ? 'usuario_activado' : 'usuario_desactivado',
      entidad: 'usuario', entidad_id: rows[0].id,
      detalle: { nombre: rows[0].nombre, email: rows[0].email },
    });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
