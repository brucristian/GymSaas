-- ===== Enums =====
CREATE TYPE estado_membresia AS ENUM ('activa', 'vencida', 'cancelada');
CREATE TYPE metodo_pago AS ENUM ('efectivo', 'tarjeta', 'transferencia');
CREATE TYPE categoria_producto AS ENUM ('suplementos', 'bebidas', 'ropa', 'accesorios');
CREATE TYPE tipo_movimiento_inventario AS ENUM ('entrada', 'salida', 'ajuste');
CREATE TYPE motivo_movimiento AS ENUM ('compra_proveedor', 'venta', 'merma', 'conteo_fisico');
CREATE TYPE rol_usuario AS ENUM ('administrador', 'trabajador', 'auditor');
CREATE TYPE tipo_ventas AS ENUM ('productos', 'membresia');

-- ===== Tenant =====
CREATE TABLE gimnasios (
  id serial PRIMARY KEY,
  nombre varchar NOT NULL,
  ciudad varchar,
  fecha_creacion timestamptz NOT NULL DEFAULT now()
);

-- ===== Usuarios =====
CREATE TABLE usuarios (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  nombre varchar NOT NULL,
  email varchar NOT NULL UNIQUE,
  password_hash varchar NOT NULL,
  rol rol_usuario NOT NULL,
  activo boolean NOT NULL DEFAULT true,
  fecha_creacion timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_usuarios_gimnasio ON usuarios(gimnasio_id);
CREATE INDEX idx_usuarios_rol ON usuarios(rol);

-- ===== Miembros =====
CREATE TABLE miembros (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  nombre varchar NOT NULL,
  apellido varchar NOT NULL,
  email varchar,
  telefono varchar,
  fecha_nacimiento date,
  fecha_registro date NOT NULL DEFAULT current_date,
  CONSTRAINT uq_miembros_email UNIQUE (gimnasio_id, email)
);
CREATE INDEX idx_miembros_nombre ON miembros(gimnasio_id, apellido, nombre);

-- ===== Planes y membresías =====
CREATE TABLE tipos_membresia (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  nombre varchar NOT NULL,
  precio numeric(10,2) NOT NULL,
  duracion_dias int NOT NULL,
  CONSTRAINT uq_tipos_nombre UNIQUE (gimnasio_id, nombre),
  CONSTRAINT chk_tipos_membresia_precio CHECK (precio >= 0),
  CONSTRAINT chk_tipos_membresia_duracion CHECK (duracion_dias > 0)
);

CREATE TABLE membresias (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  miembro_id int NOT NULL REFERENCES miembros(id),
  tipo_membresia_id int NOT NULL REFERENCES tipos_membresia(id),
  fecha_inicio date NOT NULL,
  fecha_fin date NOT NULL,
  estado estado_membresia NOT NULL DEFAULT 'activa',
  CONSTRAINT chk_membresias_fechas CHECK (fecha_fin >= fecha_inicio)
);
CREATE INDEX idx_membresias_gimnasio ON membresias(gimnasio_id);
CREATE INDEX idx_membresias_miembro ON membresias(miembro_id);
CREATE INDEX idx_membresias_tipo ON membresias(tipo_membresia_id);
CREATE INDEX idx_membresias_estado ON membresias(estado);
CREATE INDEX idx_membresias_fecha_fin ON membresias(gimnasio_id, fecha_fin);
CREATE INDEX idx_membresias_miembro_estado ON membresias(miembro_id, estado);

-- ===== Productos e inventario (v2) =====
CREATE TABLE productos (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  nombre varchar NOT NULL,
  descripcion text,
  categoria categoria_producto NOT NULL,
  precio_venta numeric(10,2) NOT NULL,
  precio_costo numeric(10,2) NOT NULL,
  CONSTRAINT chk_productos_precio_venta CHECK (precio_venta >= 0),
  CONSTRAINT chk_productos_precio_costo CHECK (precio_costo >= 0)
);
CREATE INDEX idx_productos_nombre ON productos(gimnasio_id, nombre);

CREATE TABLE inventario (
  id serial PRIMARY KEY,
  producto_id int NOT NULL UNIQUE REFERENCES productos(id),
  stock_actual int NOT NULL,
  stock_minimo int NOT NULL,
  CONSTRAINT chk_inventario_stock_actual CHECK (stock_actual >= 0),
  CONSTRAINT chk_inventario_stock_minimo CHECK (stock_minimo >= 0)
);

-- ===== Ventas =====
CREATE TABLE ventas (
  id serial PRIMARY KEY,
  gimnasio_id int NOT NULL REFERENCES gimnasios(id),
  miembro_id int REFERENCES miembros(id),
  fecha_venta timestamptz NOT NULL DEFAULT now(),
  total numeric(10,2) NOT NULL DEFAULT 0,
  metodo_pago metodo_pago NOT NULL,
  referencia_pago varchar,
  usuario_id int NOT NULL REFERENCES usuarios(id),
  CONSTRAINT chk_ventas_total CHECK (total >= 0)
);
CREATE INDEX idx_ventas_gimnasio_fecha ON ventas(gimnasio_id, fecha_venta);
CREATE INDEX idx_ventas_miembro ON ventas(miembro_id);
CREATE INDEX idx_ventas_usuario ON ventas(usuario_id);

CREATE TABLE detalle_ventas (
  id serial PRIMARY KEY,
  venta_id int NOT NULL REFERENCES ventas(id),
  producto_id int REFERENCES productos(id),
  membresia_id int REFERENCES membresias(id),
  cantidad int NOT NULL,
  precio_unitario numeric(10,2) NOT NULL,
  subtotal numeric(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
  tipo_venta tipo_ventas NOT NULL,
  CONSTRAINT chk_detalle_ventas_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_detalle_ventas_tipo_producto CHECK (
    (tipo_venta = 'productos' AND producto_id IS NOT NULL AND membresia_id IS NULL) OR
    (tipo_venta = 'membresia' AND producto_id IS NULL AND membresia_id IS NOT NULL)
  )
);
CREATE INDEX idx_detalle_venta ON detalle_ventas(venta_id);
CREATE INDEX idx_detalle_producto ON detalle_ventas(producto_id);
CREATE INDEX idx_detalle_membresia ON detalle_ventas(membresia_id);

CREATE TABLE movimientos_inventario (
  id serial PRIMARY KEY,
  inventario_id int NOT NULL REFERENCES inventario(id),
  tipo_movimiento tipo_movimiento_inventario NOT NULL,
  cantidad int NOT NULL,
  fecha timestamptz NOT NULL DEFAULT now(),
  motivo motivo_movimiento NOT NULL,
  venta_id int REFERENCES ventas(id),
  CONSTRAINT chk_movimientos_cantidad CHECK (cantidad > 0)
);
CREATE INDEX idx_movimientos_fecha ON movimientos_inventario(fecha);
CREATE INDEX idx_movimientos_venta ON movimientos_inventario(venta_id);

-- ===== Datos de prueba =====
INSERT INTO gimnasios (nombre, ciudad) VALUES ('Gimnasio Demo', 'Cartagena');
INSERT INTO tipos_membresia (gimnasio_id, nombre, precio, duracion_dias) VALUES
  (1, 'Quincenal', 40000, 15),
  (1, 'Mensual', 70000, 30),
  (1, 'Trimestral', 180000, 90);
