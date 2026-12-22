// Activa/renueva manualmente la suscripción de un gimnasio (uso de Cristian
// tras recibir el pago por Nequi/transferencia).
//
// Uso:
//   node src/db/activar-suscripcion.js <id_gimnasio|correo_admin> <meses>
// Ejemplos:
//   node src/db/activar-suscripcion.js 3 1
//   node src/db/activar-suscripcion.js dueno@gimnasio.com 3
import { pool } from './pool.js';
import { ejecutarMigraciones } from './migraciones.js';

const [identificador, mesesArg] = process.argv.slice(2);
const meses = Number(mesesArg);
if (!identificador || !Number.isInteger(meses) || meses < 1 || meses > 24) {
  console.log('Uso: node src/db/activar-suscripcion.js <id_gimnasio|correo_admin> <meses>');
  process.exit(1);
}

await ejecutarMigraciones();

let gimnasioId = Number(identificador);
if (!Number.isInteger(gimnasioId)) {
  const { rows } = await pool.query(
    `SELECT gimnasio_id FROM usuarios
      WHERE email = $1 AND rol = 'administrador' ORDER BY id LIMIT 1`,
    [identificador.toLowerCase()]
  );
  gimnasioId = rows[0]?.gimnasio_id;
  if (!gimnasioId) {
    console.error(`No se encontró un administrador con el correo ${identificador}`);
    await pool.end();
    process.exit(1);
  }
}

const { rows } = await pool.query(
  `UPDATE gimnasios
      SET estado_suscripcion = 'activa',
          fecha_vencimiento_suscripcion =
            GREATEST(now(), COALESCE(fecha_vencimiento_suscripcion, now()))
            + ($2 || ' months')::interval
    WHERE id = $1
    RETURNING id, nombre, estado_suscripcion, fecha_vencimiento_suscripcion`,
  [gimnasioId, meses]
);

if (!rows[0]) {
  console.error(`No existe el gimnasio con id ${gimnasioId}`);
  await pool.end();
  process.exit(1);
}

console.log('Suscripción activada:', rows[0]);
await pool.end();
