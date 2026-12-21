import bcrypt from 'bcrypt';
import { pool } from './pool.js';

const [nombre, email, password] = process.argv.slice(2);
if (!nombre || !email || !password) {
  console.log('Uso: node src/db/crear-admin.js "Nombre" correo@ejemplo.com clave');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
const { rows } = await pool.query(
  `INSERT INTO usuarios (gimnasio_id, nombre, email, password_hash, rol)
   VALUES (1, $1, $2, $3, 'administrador') RETURNING id, email`,
  [nombre, email, hash]
);
console.log('Administrador creado:', rows[0]);
await pool.end();
