import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { enviarCorreoRecuperacion } from '../utils/correo.js';
import { registrarAuditoria } from '../utils/auditoria.js';

const router = Router();

export const DIAS_PRUEBA_GRATIS = 14;

function firmarToken(u) {
  return jwt.sign(
    { id: u.id, gimnasio_id: u.gimnasio_id, rol: u.rol },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Datos inválidos' });
  const { email, password } = parsed.data;

  const { rows } = await pool.query(
    'SELECT id, gimnasio_id, nombre, rol, password_hash, activo FROM usuarios WHERE email = $1',
    [email.toLowerCase()]
  );
  const u = rows[0];

  // mismo mensaje si el correo no existe o la clave es incorrecta
  const ok = u && u.activo && (await bcrypt.compare(password, u.password_hash));
  if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

  res.json({
    token: firmarToken(u),
    usuario: { id: u.id, nombre: u.nombre, rol: u.rol },
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

// ===== Registro de un gimnasio nuevo (prueba gratis) =====
const registroSchema = z.object({
  nombre_gimnasio: z.string().trim().min(2).max(120),
  ciudad: z.string().trim().max(80).optional().or(z.literal('')),
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

router.post('/registro', async (req, res, next) => {
  const parsed = registroSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Datos inválidos',
    });
  }
  const { nombre_gimnasio, ciudad, nombre, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existe = await client.query('SELECT id FROM usuarios WHERE email = $1', [email]);
    if (existe.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }

    const gym = await client.query(
      `INSERT INTO gimnasios
         (nombre, ciudad, plan_suscripcion, estado_suscripcion, fecha_vencimiento_suscripcion)
       VALUES ($1, $2, 'basico', 'prueba', now() + ($3 || ' days')::interval)
       RETURNING id, nombre, estado_suscripcion, fecha_vencimiento_suscripcion`,
      [nombre_gimnasio, ciudad || 'Cartagena', DIAS_PRUEBA_GRATIS]
    );
    const gimnasio = gym.rows[0];

    const hash = await bcrypt.hash(password, 10);
    const usr = await client.query(
      `INSERT INTO usuarios (gimnasio_id, nombre, email, password_hash, rol)
       VALUES ($1, $2, $3, $4, 'administrador')
       RETURNING id, gimnasio_id, nombre, rol`,
      [gimnasio.id, nombre, email, hash]
    );
    const usuario = usr.rows[0];

    // Planes de membresía por defecto, editables luego por el administrador
    const planes = [
      ['Quincenal', 40000, 15],
      ['Mensual', 70000, 30],
      ['Trimestral', 180000, 90],
    ];
    for (const [n, precio, dias] of planes) {
      await client.query(
        `INSERT INTO tipos_membresia (gimnasio_id, nombre, precio, duracion_dias)
         VALUES ($1, $2, $3, $4)`,
        [gimnasio.id, n, precio, dias]
      );
    }

    await client.query('COMMIT');
    await registrarAuditoria({
      gimnasio_id: gimnasio.id, usuario_id: usuario.id,
      accion: 'gimnasio_registrado', entidad: 'gimnasio', entidad_id: gimnasio.id,
      detalle: { nombre: nombre_gimnasio, dias_prueba: DIAS_PRUEBA_GRATIS },
    });
    res.status(201).json({
      token: firmarToken(usuario),
      usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol },
      gimnasio: {
        id: gimnasio.id,
        nombre: gimnasio.nombre,
        estado_suscripcion: gimnasio.estado_suscripcion,
        fecha_vencimiento_suscripcion: gimnasio.fecha_vencimiento_suscripcion,
        dias_prueba: DIAS_PRUEBA_GRATIS,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }
    next(err);
  } finally {
    client.release();
  }
});

// ===== Estado de la suscripción del gimnasio =====
router.get('/suscripcion', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, nombre, ciudad, plan_suscripcion, estado_suscripcion,
            fecha_vencimiento_suscripcion
       FROM gimnasios WHERE id = $1`,
    [req.user.gimnasio_id]
  );
  const g = rows[0];
  if (!g) return res.status(404).json({ error: 'Gimnasio no encontrado' });

  const vencimiento = g.fecha_vencimiento_suscripcion
    ? new Date(g.fecha_vencimiento_suscripcion)
    : null;
  const diasRestantes = vencimiento
    ? Math.ceil((vencimiento - new Date()) / 86400000)
    : null;
  const vencida =
    g.estado_suscripcion === 'suspendida' ||
    g.estado_suscripcion === 'vencida' ||
    (vencimiento && vencimiento < new Date());

  res.json({
    gimnasio: g.nombre,
    ciudad: g.ciudad,
    plan_suscripcion: g.plan_suscripcion,
    estado_suscripcion: vencida && g.estado_suscripcion !== 'suspendida'
      ? 'vencida'
      : g.estado_suscripcion,
    fecha_vencimiento_suscripcion: g.fecha_vencimiento_suscripcion,
    dias_restantes: diasRestantes,
    precio_mensual: Number(process.env.PRECIO_SUSCRIPCION_COP || 70000),
    como_pagar:
      process.env.PAGO_INSTRUCCIONES ||
      'Paga tu suscripción por Nequi o transferencia y envía el comprobante por WhatsApp para activar tu cuenta.',
    nequi: process.env.PAGO_NEQUI || null,
    whatsapp_soporte: process.env.WHATSAPP_SOPORTE || null,
  });
});

// ===== Recuperación de contraseña =====
const recuperarSchema = z.object({ email: z.string().trim().email() });

router.post('/recuperar', async (req, res, next) => {
  const parsed = recuperarSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Correo inválido' });
  const email = parsed.data.email.toLowerCase();

  try {
    const { rows } = await pool.query(
      'SELECT id FROM usuarios WHERE email = $1 AND activo = true',
      [email]
    );
    let enlaceDemo;
    if (rows[0]) {
      const token = crypto.randomBytes(32).toString('hex');
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      await pool.query(
        `UPDATE usuarios
            SET reset_token_hash = $1, reset_token_expira = now() + interval '1 hour'
          WHERE id = $2`,
        [hash, rows[0].id]
      );
      const base = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
      const enlace = `${base}/restablecer?token=${token}`;
      const r = await enviarCorreoRecuperacion(email, enlace);
      enlaceDemo = r.enlaceDemo;
    }
    // Respuesta genérica: no revelar si el correo existe.
    // En desarrollo (sin SMTP) se devuelve el enlace para poder probar.
    res.json({
      mensaje:
        'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña.',
      ...(enlaceDemo ? { enlace_demo: enlaceDemo } : {}),
    });
  } catch (err) {
    next(err);
  }
});

const restablecerSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

router.post('/restablecer', async (req, res, next) => {
  const parsed = restablecerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Datos inválidos',
    });
  }
  const { token, password } = parsed.data;
  const hash = crypto.createHash('sha256').update(token).digest('hex');

  try {
    const { rows } = await pool.query(
      `SELECT id FROM usuarios
        WHERE reset_token_hash = $1 AND reset_token_expira > now() AND activo = true`,
      [hash]
    );
    if (!rows[0]) {
      return res.status(400).json({
        error: 'El enlace es inválido o ya venció. Solicita uno nuevo.',
      });
    }
    const nuevoHash = await bcrypt.hash(password, 10);
    await pool.query(
      `UPDATE usuarios
          SET password_hash = $1, reset_token_hash = NULL, reset_token_expira = NULL
        WHERE id = $2`,
      [nuevoHash, rows[0].id]
    );
    res.json({ mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' });
  } catch (err) {
    next(err);
  }
});

export default router;
