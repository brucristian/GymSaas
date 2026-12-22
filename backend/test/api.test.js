// Pruebas de integración de la API con node:test (sin dependencias nuevas).
// Corren contra un esquema temporal de PostgreSQL (gymsaas_test_*) que se
// crea al inicio y se borra al final: no tocan los datos reales ni el demo.
// Requieren DATABASE_URL en backend/.env (la misma BD local sirve).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import 'dotenv/config';

const ESQUEMA = `gymsaas_test_${process.pid}_${Math.floor(Math.random() * 1e6)}`;
const PUERTO = 3200 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PUERTO}`;
const SUPER = 'clave-superadmin-de-prueba';

let servidor;
let cliente; // conexión directa para preparar/verificar estado
const estado = {};

function urlConEsquema() {
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set('options', `-c search_path=${ESQUEMA}`);
  return url.toString();
}

async function api(ruta, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(BASE + ruta, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const datos = await res.json().catch(() => ({}));
  return { status: res.status, datos };
}

before(async () => {
  assert.ok(process.env.DATABASE_URL, 'Falta DATABASE_URL en backend/.env');
  cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  await cliente.query(`CREATE SCHEMA "${ESQUEMA}"`);
  await cliente.query(`SET search_path TO "${ESQUEMA}"`);
  const schema = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
  await cliente.query(schema);

  const env = { ...process.env };
  delete env.SMTP_HOST; delete env.SMTP_USER; delete env.SMTP_PASS;
  servidor = spawn('node', ['src/index.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {
      ...env,
      NODE_ENV: 'test',
      PORT: String(PUERTO),
      DATABASE_URL: urlConEsquema(),
      JWT_SECRET: 'secreto-de-pruebas',
      SUPERADMIN_KEY: SUPER,
      FRONTEND_URL: 'http://localhost:5173',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  servidor.stderr.on('data', (d) => process.stderr.write(`[api] ${d}`));

  for (let i = 0; i < 75; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch { /* aún no levanta */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('La API de pruebas no levantó');
});

after(async () => {
  servidor?.kill();
  if (cliente) {
    await cliente.query(`DROP SCHEMA IF EXISTS "${ESQUEMA}" CASCADE`).catch(() => {});
    await cliente.end().catch(() => {});
  }
});

test('registro de gimnasio crea cuenta con 14 días de prueba', async () => {
  const r = await api('/auth/registro', {
    method: 'POST',
    body: {
      nombre_gimnasio: 'Gym Prueba A', ciudad: 'Cartagena',
      nombre: 'Admin A', email: 'admin-a@prueba.co', password: 'clave12345',
    },
  });
  assert.equal(r.status, 201);
  assert.ok(r.datos.token);
  assert.equal(r.datos.gimnasio.estado_suscripcion, 'prueba');
  assert.equal(r.datos.gimnasio.dias_prueba, 14);
  estado.tokenA = r.datos.token;
  estado.gymA = r.datos.gimnasio.id;

  const dup = await api('/auth/registro', {
    method: 'POST',
    body: {
      nombre_gimnasio: 'Otro', nombre: 'Admin A',
      email: 'admin-a@prueba.co', password: 'clave12345',
    },
  });
  assert.equal(dup.status, 409);
});

test('login correcto e incorrecto', async () => {
  const ok = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin-a@prueba.co', password: 'clave12345' },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.datos.token);

  const mal = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin-a@prueba.co', password: 'incorrecta' },
  });
  assert.equal(mal.status, 401);
});

test('crear miembro, renovar y ver ingresos + auditoría', async () => {
  const m = await api('/miembros', {
    method: 'POST', token: estado.tokenA,
    body: { nombre: 'Juan', apellido: 'Pérez', telefono: '3001234567' },
  });
  assert.equal(m.status, 201);
  estado.miembroA = m.datos.id;

  const planes = await api('/planes', { token: estado.tokenA });
  assert.equal(planes.status, 200);
  const mensual = planes.datos.find((p) => p.nombre === 'Mensual');
  assert.ok(mensual);

  const ren = await api(`/miembros/${estado.miembroA}/renovar`, {
    method: 'POST', token: estado.tokenA,
    body: { tipo_membresia_id: mensual.id, metodo_pago: 'efectivo' },
  });
  assert.equal(ren.status, 201);

  const rep = await api('/reportes/ingresos', { token: estado.tokenA });
  assert.equal(rep.status, 200);
  assert.ok(rep.datos.totales.membresias >= 70000);
  assert.ok(Array.isArray(rep.datos.serie) && rep.datos.serie.length >= 1);

  const aud = await api('/auditoria', { token: estado.tokenA });
  assert.equal(aud.status, 200);
  const acciones = aud.datos.map((a) => a.accion);
  assert.ok(acciones.includes('gimnasio_registrado'));
  assert.ok(acciones.includes('miembro_creado'));
  assert.ok(acciones.includes('membresia_renovada'));
});

test('aislamiento entre gimnasios', async () => {
  const b = await api('/auth/registro', {
    method: 'POST',
    body: {
      nombre_gimnasio: 'Gym Prueba B', nombre: 'Admin B',
      email: 'admin-b@prueba.co', password: 'clave12345',
    },
  });
  assert.equal(b.status, 201);
  const tokenB = b.datos.token;

  const lista = await api('/miembros', { token: tokenB });
  assert.equal(lista.status, 200);
  assert.equal(lista.datos.length, 0);

  const ajeno = await api(`/miembros/${estado.miembroA}`, { token: tokenB });
  assert.equal(ajeno.status, 404);
});

test('suscripción vencida bloquea con 402 pero deja entrar a renovar', async () => {
  await cliente.query(
    `UPDATE gimnasios
        SET estado_suscripcion = 'vencida',
            fecha_vencimiento_suscripcion = now() - interval '1 day'
      WHERE id = $1`,
    [estado.gymA]
  );

  const dash = await api('/dashboard', { token: estado.tokenA });
  assert.equal(dash.status, 402);
  assert.equal(dash.datos.codigo, 'suscripcion_vencida');

  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin-a@prueba.co', password: 'clave12345' },
  });
  assert.equal(login.status, 200);

  const sus = await api('/auth/suscripcion', { token: estado.tokenA });
  assert.equal(sus.status, 200);
  assert.equal(sus.datos.estado_suscripcion, 'vencida');
});

test('activación superadmin exige clave y desbloquea', async () => {
  const sinClave = await api(`/admin/gimnasios/${estado.gymA}/activar`, {
    method: 'POST', body: { meses: 1 },
  });
  assert.equal(sinClave.status, 401);

  const ok = await api(`/admin/gimnasios/${estado.gymA}/activar`, {
    method: 'POST', body: { meses: 1 },
    headers: { 'x-superadmin-key': SUPER },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.datos.estado_suscripcion, 'activa');

  const dash = await api('/dashboard', { token: estado.tokenA });
  assert.equal(dash.status, 200);
});

test('recuperación de contraseña con enlace temporal', async () => {
  const rec = await api('/auth/recuperar', {
    method: 'POST', body: { email: 'admin-a@prueba.co' },
  });
  assert.equal(rec.status, 200);
  assert.ok(rec.datos.enlace_demo, 'en pruebas el enlace viene en la respuesta');
  const token = new URL(rec.datos.enlace_demo).searchParams.get('token');
  assert.ok(token);

  const res = await api('/auth/restablecer', {
    method: 'POST', body: { token, password: 'nueva-clave-123' },
  });
  assert.equal(res.status, 200);

  const vieja = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin-a@prueba.co', password: 'clave12345' },
  });
  assert.equal(vieja.status, 401);

  const nueva = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin-a@prueba.co', password: 'nueva-clave-123' },
  });
  assert.equal(nueva.status, 200);
});
