// Datos de demostración de GymSaaS (idempotente: se puede correr varias veces).
// Crea/actualiza el gimnasio demo, usuarios demo, planes, miembros (seed_demo.sql),
// productos con inventario y ventas de productos de ejemplo. No borra datos existentes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { pool } from './pool.js';
import { ejecutarMigraciones } from './migraciones.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GYM_ID = 1;
export const DEMO_PASSWORD = 'demo1234';

async function ensureGym() {
  await pool.query(
    `INSERT INTO gimnasios (id, nombre, ciudad) VALUES ($1, 'Gimnasio Demo', 'Cartagena')
     ON CONFLICT (id) DO UPDATE SET ciudad = COALESCE(gimnasios.ciudad, EXCLUDED.ciudad),
       estado_suscripcion = 'activa',
       fecha_vencimiento_suscripcion = now() + interval '365 days'`,
    [GYM_ID]
  );
}

async function ensureUser(nombre, email, rol) {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const { rows } = await pool.query(
    `INSERT INTO usuarios (gimnasio_id, nombre, email, password_hash, rol, activo)
     VALUES ($1, $2, $3, $4, $5, true)
     ON CONFLICT (email) DO UPDATE
       SET nombre = EXCLUDED.nombre, password_hash = EXCLUDED.password_hash,
           rol = EXCLUDED.rol, activo = true
     RETURNING id, email, rol`,
    [GYM_ID, nombre, email, hash, rol]
  );
  return rows[0];
}

async function ensurePlanes() {
  const planes = [
    ['Quincenal', 40000, 15],
    ['Mensual', 70000, 30],
    ['Trimestral', 180000, 90],
  ];
  for (const [nombre, precio, dias] of planes) {
    await pool.query(
      `INSERT INTO tipos_membresia (gimnasio_id, nombre, precio, duracion_dias)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (gimnasio_id, nombre) DO UPDATE SET precio = EXCLUDED.precio, duracion_dias = EXCLUDED.duracion_dias`,
      [GYM_ID, nombre, precio, dias]
    );
  }
}

async function ensureMiembros() {
  const sqlPath = path.join(__dirname, '..', '..', 'sql', 'seed_demo.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await pool.query(sql);
}

const PRODUCTOS = [
  // nombre, descripcion, categoria, precio_venta, precio_costo, stock, stock_minimo
  ['Proteína Whey 1kg', 'Proteína de suero sabor chocolate', 'suplementos', 120000, 85000, 12, 3],
  ['Creatina monohidratada 300g', 'Creatina sin sabor, 60 servicios', 'suplementos', 75000, 48000, 15, 4],
  ['Pre-entreno 30 servicios', 'Energía y enfoque antes de entrenar', 'suplementos', 68000, 42000, 9, 3],
  ['Barra de proteína', 'Barra de 20g de proteína', 'suplementos', 6000, 3500, 48, 12],
  ['Agua mineral 600ml', 'Botella de agua fría', 'bebidas', 2000, 900, 60, 20],
  ['Bebida hidratante 500ml', 'Electrolitos sabor frutos rojos', 'bebidas', 3500, 1800, 36, 10],
  ['Camiseta de entrenamiento', 'Camiseta dry-fit del gimnasio', 'ropa', 45000, 26000, 14, 4],
  ['Guantes de gimnasio', 'Guantes con muñequera', 'accesorios', 38000, 21000, 10, 3],
  ['Shaker 700ml', 'Vaso mezclador con rejilla', 'accesorios', 22000, 12000, 18, 5],
  ['Toalla de microfibra', 'Toalla deportiva de secado rápido', 'accesorios', 18000, 9000, 7, 5],
];

async function ensureProductos() {
  const ids = {};
  for (const [nombre, descripcion, categoria, venta, costo, stock, minimo] of PRODUCTOS) {
    let { rows } = await pool.query(
      'SELECT id FROM productos WHERE gimnasio_id = $1 AND nombre = $2', [GYM_ID, nombre]);
    let id = rows[0]?.id;
    if (!id) {
      ({ rows } = await pool.query(
        `INSERT INTO productos (gimnasio_id, nombre, descripcion, categoria, precio_venta, precio_costo)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [GYM_ID, nombre, descripcion, categoria, venta, costo]));
      id = rows[0].id;
    }
    await pool.query(
      `INSERT INTO inventario (producto_id, stock_actual, stock_minimo) VALUES ($1,$2,$3)
       ON CONFLICT (producto_id) DO NOTHING`, [id, stock, minimo]);
    ids[nombre] = { id, venta };
  }
  return ids;
}

async function ensureVentasProductos(adminId, productos) {
  const ventas = [
    // referencia, producto, cantidad, metodo, dias_atras
    ['DEMO-VTA-01', 'Proteína Whey 1kg', 1, 'transferencia', 1],
    ['DEMO-VTA-02', 'Agua mineral 600ml', 2, 'efectivo', 1],
    ['DEMO-VTA-03', 'Creatina monohidratada 300g', 1, 'tarjeta', 2],
    ['DEMO-VTA-04', 'Barra de proteína', 3, 'efectivo', 3],
    ['DEMO-VTA-05', 'Camiseta de entrenamiento', 1, 'transferencia', 4],
    ['DEMO-VTA-06', 'Bebida hidratante 500ml', 2, 'efectivo', 5],
    ['DEMO-VTA-07', 'Agua mineral 600ml', 1, 'efectivo', 0],
    ['DEMO-VTA-08', 'Barra de proteína', 2, 'transferencia', 0],
  ];
  for (const [ref, nombre, cantidad, metodo, dias] of ventas) {
    const existe = await pool.query('SELECT id FROM ventas WHERE referencia_pago = $1', [ref]);
    if (existe.rows.length) continue;
    const p = productos[nombre];
    const { rows } = await pool.query(
      `INSERT INTO ventas (gimnasio_id, miembro_id, fecha_venta, total, metodo_pago, referencia_pago, usuario_id)
       VALUES ($1, NULL, now() - ($2 || ' days')::interval, $3, $4, $5, $6) RETURNING id`,
      [GYM_ID, dias, p.venta * cantidad, metodo, ref, adminId]);
    await pool.query(
      `INSERT INTO detalle_ventas (venta_id, producto_id, membresia_id, cantidad, precio_unitario, tipo_venta)
       VALUES ($1, $2, NULL, $3, $4, 'productos')`,
      [rows[0].id, p.id, cantidad, p.venta]);
  }
}

async function main() {
  await ejecutarMigraciones();
  await ensureGym();
  const admin = await ensureUser('Admin Demo', 'admin@demo.com', 'administrador');
  const recepcion = await ensureUser('Recepción Demo', 'recepcion@demo.com', 'trabajador');
  await ensurePlanes();
  await ensureMiembros();
  const productos = await ensureProductos();
  await ensureVentasProductos(admin.id, productos);

  const counts = {};
  for (const t of ['miembros', 'membresias', 'productos', 'ventas']) {
    const r = await pool.query(`SELECT count(*)::int c FROM ${t} WHERE gimnasio_id = $1`, [GYM_ID]);
    counts[t] = r.rows[0].c;
  }
  console.log('Demo listo:', counts);
  console.log(`Admin:     ${admin.email} / ${DEMO_PASSWORD}`);
  console.log(`Recepción: ${recepcion.email} / ${DEMO_PASSWORD}`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('Error en seed demo:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
