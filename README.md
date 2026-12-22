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

## Pantallas (para mostrar a un dueño de gimnasio)

1. **Login** — acceso seguro con correo y contraseña.
2. **Dashboard** — activos / por vencer / vencidos y próximos vencimientos.
3. **Miembros** — lista con estados y búsqueda rápida.
4. **Planes** — precios y duraciones editables por el administrador.
5. **Productos** — inventario con alertas de stock bajo.
6. **Vender** — punto de venta de productos.
7. **Caja** — cuánto entró hoy y por qué método de pago.

<!-- TODO: agregar capturas de pantalla en docs/capturas/ y enlazarlas aquí. -->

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
├── backend/
│   ├── sql/              # schema.sql y seed_demo.sql (miembros demo)
│   └── src/
│       ├── db/           # pool de PostgreSQL, crear-admin, seed-demo
│       ├── middleware/   # autenticación y roles
│       └── routes/       # auth, miembros, planes, productos, ventas, caja
└── frontend/
    └── src/pages/        # Login, Dashboard, Miembros, Planes, Productos, Vender, Caja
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
suscripción mensual con activación manual, avisos de vencimiento por
WhatsApp y despliegue en Render (backend) + Vercel (frontend).
En el camino: pasarela de pago automática (Wompi/ePayco), reportes de
ingresos por periodo y capturas de pantalla para esta guía.

## Autor

**Cristian Alejandro Bru Cano** — Ingeniería de Sistemas, Universidad de
Cartagena. ¿Tienes un gimnasio en Cartagena y quieres probarlo? Este demo es
el punto de partida.
