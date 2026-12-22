# GymSaaS — Gestión integral para gimnasios

**GymSaaS** es un sistema web para administrar gimnasios pequeños y medianos:
miembros, planes y membresías, renovaciones, productos e inventario, ventas y
caja, todo en un solo lugar y pensado para el día a día de un gimnasio local
(precios en pesos colombianos, métodos de pago en efectivo, tarjeta y
transferencia).

> Demo de portafolio de **Cristian Alejandro Bru Cano**, estudiante de
> Ingeniería de Sistemas de la Universidad de Cartagena, creado para ofrecer
> el sistema a gimnasios pequeños y medianos de Cartagena.

## ¿Qué problema resuelve?

Muchos gimnasios de barrio llevan sus miembros en cuadernos o en Excel:
no saben quién está por vencer, cuánto vendieron en el día ni qué productos
quedan en inventario. GymSaaS centraliza eso en una pantalla simple que la
recepción puede usar sin capacitación complicada.

## Funcionalidades

- **Dashboard**: miembros activos, por vencer y vencidos de un vistazo, con
  lista de membresías próximas a vencer para hacer seguimiento y renovar.
- **Miembros**: registro, búsqueda y edición de miembros con su estado de
  membresía.
- **Planes**: tipos de membresía configurables (ej. quincenal, mensual,
  trimestral) con precio y duración.
- **Renovaciones**: renovación de membresía en un clic, registrando la venta
  y el método de pago.
- **Productos e inventario**: catálogo de suplementos, bebidas, ropa y
  accesorios, con stock actual, stock mínimo y entradas de inventario.
- **Ventas (punto de venta)**: venta de productos a miembros o clientes
  ocasionales, con descuento automático de inventario.
- **Caja**: resumen de ventas e ingresos por método de pago.
- **Usuarios y roles**: administrador, trabajador (recepción) y auditor,
  cada uno con permisos según su función.
- **Multi-gimnasio con suscripción**: cada gimnasio se registra en línea,
  prueba gratis 14 días y paga mensualidad; al vencer, el sistema se bloquea
  hasta renovar.
- **Vencimientos por WhatsApp**: lista de miembros por vencer con mensaje
  prellenado listo para enviar.
- **Usuarios del gimnasio**: el administrador crea y desactiva cuentas de
  recepción y auditoría.
- **Página de precios pública** (`/precios`): plan único de $70.000 COP/mes,
  prueba gratis de 14 días y preguntas frecuentes para dueños interesados.
- **Gráficas de ingresos**: el dashboard muestra los ingresos del mes por
  día, separando membresías y productos (`GET /reportes/ingresos`,
  también por semana con `?periodo=semana`).
- **Auditoría**: registro de quién creó/editó miembros, renovó, vendió o
  activó la suscripción, visible para administrador y auditor.
- **Instalable como app (PWA)**: desde el navegador del celular se puede
  instalar en la pantalla de inicio, con icono propio.

## Pantallas (para mostrar a un dueño de gimnasio)

### Acceso y precios
![Pantalla de acceso con presentación del producto](docs/capturas/login.png)
![Página pública de precios](docs/capturas/precios.png)

### Dashboard con gráfica de ingresos del mes
![Dashboard: miembros activos, por vencer, vencidos e ingresos](docs/capturas/dashboard.png)

### Miembros y vencimientos por WhatsApp
![Lista de miembros con estados](docs/capturas/miembros.png)
![Vencimientos con botón de WhatsApp](docs/capturas/vencimientos.png)

### Suscripción del gimnasio
![Estado de la suscripción y cómo pagar](docs/capturas/suscripcion.png)

Además: **Planes** (precios editables), **Productos** e inventario,
**Vender** (punto de venta), **Caja** diaria, **Usuarios** con roles y
**Auditoría** de cambios.

## Demo en un comando

Requisitos: Node.js 20+, PostgreSQL corriendo y una base de datos creada
(ver *Instalación desde cero*).

```bash
./demo.sh
```

Esto siembra los datos de demostración (gimnasio demo en Cartagena, 33
miembros con membresías activas, por vencer y vencidas, 10 productos con
inventario y ventas de ejemplo) y levanta todo:

- **Frontend:** http://localhost:5173
- **API:** http://localhost:3000/health

### Credenciales demo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@demo.com` | `demo1234` |
| Recepción (trabajador) | `recepcion@demo.com` | `demo1234` |

El seed es idempotente: se puede correr varias veces sin duplicar datos ni
borrar lo existente (`cd backend && npm run seed:demo`).

## Instalación desde cero

```bash
# 1. Base de datos (PostgreSQL)
createdb gymsaas
psql gymsaas -f backend/sql/schema.sql

# 2. Backend
cd backend
cp .env.example .env   # edita DATABASE_URL y JWT_SECRET
npm install
npm run seed:demo      # datos de demostración + usuarios demo
npm start              # API en http://localhost:3000

# 3. Frontend (otra terminal)
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3000
npm install
npm run dev            # http://localhost:5173
```

Para crear un administrador real en vez del demo:

```bash
cd backend
node src/db/crear-admin.js "Tu Nombre" tu@correo.com tu_clave
```

## Pruebas automáticas

```bash
cd backend
npm test
```

Suite de integración con `node:test` (sin dependencias nuevas) que levanta
la API contra un **esquema temporal** de PostgreSQL, creado y borrado en la
misma corrida: no toca los datos reales ni el demo. Cubre registro con
prueba gratis, login, creación de miembros y renovación, reporte de
ingresos, auditoría, aislamiento entre gimnasios, bloqueo 402 por
suscripción vencida, activación superadmin y recuperación de contraseña.

## Copias de seguridad

```bash
./scripts/respaldo.sh   # usa DATABASE_URL de backend/.env
```

Crea un respaldo comprimido con `pg_dump` en `respaldos/` (conserva los 14
más recientes) y documenta cómo restaurar con `pg_restore`. En Render, los
planes pagos de PostgreSQL incluyen backups automáticos diarios; el plan
gratuito no, así que mientras tanto conviene correr el script con la
*External Database URL* de Render al menos una vez por semana y guardar el
archivo fuera del servidor.

## Stack técnico

- **Frontend:** React + Vite, React Router.
- **Backend:** Node.js + Express, validación con Zod.
- **Base de datos:** PostgreSQL (consultas parametrizadas, transacciones en
  ventas y renovaciones).
- **Autenticación:** JWT con vencimiento, contraseñas con bcrypt, permisos
  por rol.

## Estructura del proyecto

```
gymsaas/
├── demo.sh               # levanta el demo completo
├── scripts/respaldo.sh   # copia de seguridad con pg_dump
├── docs/capturas/        # capturas de pantalla de esta guía
├── backend/
│   ├── sql/              # schema.sql y seed_demo.sql (miembros demo)
│   ├── test/             # pruebas de integración (node:test)
│   └── src/
│       ├── db/           # pool, migraciones idempotentes, seed-demo
│       ├── middleware/   # autenticación, roles y suscripción
│       ├── routes/       # auth, miembros, ventas, reportes, auditoría…
│       └── utils/        # correo de recuperación y auditoría
└── frontend/
    ├── public/           # manifest PWA, service worker e iconos
    └── src/pages/        # Login, Precios, Dashboard, Miembros, Auditoría…
```

## Suscripción (modelo de negocio)

GymSaaS se vende por suscripción mensual a gimnasios pequeños y medianos:

- **Registro en línea** (`/registro`): el dueño crea su gimnasio y su cuenta
  de administrador, con **14 días de prueba gratis** y planes de membresía
  por defecto listos para usar.
- **Estados de suscripción**: `prueba`, `activa`, `vencida`, `suspendida`.
  Al vencer la prueba o el periodo pagado, el sistema se bloquea (HTTP 402)
  excepto el login y la pantalla **Suscripción**, donde el administrador ve
  días restantes, precio y cómo pagar.
- **Cobro manual al inicio**: el gimnasio paga por Nequi/transferencia y
  envía el comprobante por WhatsApp; Cristian activa o renueva la cuenta.
  Renovar antes de vencer suma los meses a la fecha actual (no pierde días).
- **Usuarios del gimnasio**: el administrador crea trabajadores (recepción)
  y auditores, y puede desactivarlos.
- **Avisos de vencimiento**: pantalla **Vencimientos** con botón de WhatsApp
  (enlace `wa.me` con mensaje prellenado) para miembros por vencer o vencidos.
- **Recuperación de contraseña** con enlace temporal de 1 hora (por correo
  si hay SMTP configurado; en demo local el enlace se muestra en pantalla).

### Activar/renovar un gimnasio (solo Cristian)

Con la clave secreta `SUPERADMIN_KEY` configurada en el servidor:

```bash
# Ver gimnasios y su estado
curl -H "x-superadmin-key: TU_CLAVE" https://TU-API.onrender.com/admin/gimnasios

# Activar/renovar 1 mes el gimnasio con id 3
curl -X POST -H "x-superadmin-key: TU_CLAVE" -H "Content-Type: application/json" \
  -d '{"meses":1}' https://TU-API.onrender.com/admin/gimnasios/3/activar
```

O por consola, conectado a la base de datos:

```bash
cd backend
node src/db/activar-suscripcion.js dueno@gimnasio.com 1   # correo del admin, meses
node src/db/activar-suscripcion.js 3 3                    # id del gimnasio, meses
```

## Despliegue (Render + Vercel)

- **Backend en Render** (`render.yaml` en la raíz): servicio web Node,
  `rootDir: backend`, build `npm install`, start `npm start`. Escucha en
  `process.env.PORT`. Las migraciones de base de datos son idempotentes y se
  ejecutan solas al arrancar, así que cada push actualiza producción sin
  pasos manuales ni borrar datos.
- **Frontend en Vercel** (carpeta `frontend/`): `frontend/vercel.json` ya
  trae el rewrite para que rutas como `/registro` funcionen al recargar.

### Variables de entorno

**Render (backend):**

| Variable | Valor |
|---|---|
| `DATABASE_URL` | PostgreSQL de producción |
| `JWT_SECRET` | secreto largo y aleatorio |
| `FRONTEND_URL` | `https://gym-saas-seven-drab.vercel.app` |
| `SUPERADMIN_KEY` | clave secreta para activar suscripciones |
| `PRECIO_SUSCRIPCION_COP` | `70000` |
| `PAGO_NEQUI` | número Nequi de Cristian |
| `PAGO_INSTRUCCIONES` | texto de cómo pagar |
| `WHATSAPP_SOPORTE` | WhatsApp de Cristian, ej. `573001234567` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | opcional, para correos de recuperación |
| `NODE_ENV` | `production` |

**Vercel (frontend):**

| Variable | Valor |
|---|---|
| `VITE_API_URL` | URL pública del backend en Render, ej. `https://gymsaas-api.onrender.com` |

> Importante: `FRONTEND_URL` en Render debe ser exactamente el dominio de
> Vercel, o el navegador bloqueará las peticiones por CORS. Y si cambias
> `VITE_API_URL` en Vercel hay que redesplegar el frontend para que tome el
> nuevo valor.

## Estado y próximos pasos

SaaS multi-gimnasio con registro en línea, prueba gratis de 14 días,
suscripción mensual con activación manual, página de precios, gráficas de
ingresos, auditoría de cambios, PWA instalable, pruebas automáticas y
despliegue en Render (backend) + Vercel (frontend).
En el camino: pasarela de pago automática (Wompi/ePayco, requiere cuenta y
llaves del comercio) y correos automáticos con SMTP configurado.

## Autor

**Cristian Alejandro Bru Cano** — Ingeniería de Sistemas, Universidad de
Cartagena. ¿Tienes un gimnasio en Cartagena y quieres probarlo? Este demo es
el punto de partida.
