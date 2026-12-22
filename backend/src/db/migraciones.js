// Migraciones idempotentes: se ejecutan al arrancar el backend.
// Solo agregan columnas/tablas si no existen; nunca borran datos.
// Así, producción (Render) se actualiza con cada despliegue sin pasos manuales.
import { pool } from './pool.js';

export async function ejecutarMigraciones() {
  await pool.query(`
    ALTER TABLE gimnasios
      ADD COLUMN IF NOT EXISTS plan_suscripcion varchar NOT NULL DEFAULT 'basico',
      ADD COLUMN IF NOT EXISTS estado_suscripcion varchar NOT NULL DEFAULT 'prueba',
      ADD COLUMN IF NOT EXISTS fecha_vencimiento_suscripcion timestamptz;

    ALTER TABLE usuarios
      ADD COLUMN IF NOT EXISTS reset_token_hash varchar,
      ADD COLUMN IF NOT EXISTS reset_token_expira timestamptz;

    -- Gimnasios que ya existían antes de la suscripción (ej. el demo o el
    -- primer cliente): quedan activos con 30 días para no bloquearlos de golpe.
    UPDATE gimnasios
       SET estado_suscripcion = 'activa',
           fecha_vencimiento_suscripcion = now() + interval '30 days'
     WHERE fecha_vencimiento_suscripcion IS NULL;

    -- Auditoría: quién hizo qué en cada gimnasio
    CREATE TABLE IF NOT EXISTS auditoria (
      id serial PRIMARY KEY,
      gimnasio_id int NOT NULL REFERENCES gimnasios(id),
      usuario_id int REFERENCES usuarios(id),
      accion varchar NOT NULL,
      entidad varchar,
      entidad_id int,
      detalle jsonb,
      fecha timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_auditoria_gimnasio_fecha
      ON auditoria (gimnasio_id, fecha DESC);
  `);
}
