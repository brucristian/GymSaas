DO $$
DECLARE
  v_gym_id        INT := 1;
  v_admin_id      INT;
  v_plan_quinc    INT;
  v_plan_mens     INT;
  v_plan_trim     INT;
  v_miembro_id    INT;
  v_membresia_id  INT;
  v_venta_id      INT;
  v_precio        NUMERIC(10,2);
  v_duracion      INT;
  v_plan_id       INT;
  v_metodo        metodo_pago;
  v_ref           VARCHAR;
  v_fecha_ini     DATE;
  v_fecha_fin     DATE;
  v_fecha_venta   TIMESTAMPTZ;
  r               RECORD;
BEGIN
  -- Buscar el primer usuario del gimnasio 1 (tu admin)
  SELECT id INTO v_admin_id FROM usuarios WHERE gimnasio_id = v_gym_id ORDER BY id LIMIT 1;
  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'No hay usuarios creados en el gimnasio 1. Ejecuta primero crear-admin.js';
  END IF;

  -- Buscar los planes existentes
  SELECT id INTO v_plan_quinc FROM tipos_membresia WHERE gimnasio_id = v_gym_id ORDER BY duracion_dias ASC LIMIT 1;
  SELECT id INTO v_plan_mens  FROM tipos_membresia WHERE gimnasio_id = v_gym_id ORDER BY duracion_dias ASC OFFSET 1 LIMIT 1;
  SELECT id INTO v_plan_trim  FROM tipos_membresia WHERE gimnasio_id = v_gym_id ORDER BY duracion_dias ASC OFFSET 2 LIMIT 1;

  -- Respaldo por si solo hay 1 o 2 planes
  v_plan_mens := COALESCE(v_plan_mens, v_plan_quinc);
  v_plan_trim := COALESCE(v_plan_trim, v_plan_mens);

  -- Lista de 20 miembros realistas con distintos estados (dias_offset respecto a hoy)
  FOR r IN (
    SELECT * FROM (VALUES
      -- 10 ACTIVOS (vencen en 15 a 75 días)
      ('Andrés',    'Martínez',  'andres.m@demo.co',    '3001112201', 'mens',  -5),
      ('Camila',    'Gómez',     'camila.g@demo.co',    '3001112202', 'mens',  -2),
      ('Mateo',     'Rodríguez', 'mateo.r@demo.co',     '3001112203', 'trim', -10),
      ('Valentina', 'López',     'valentina.l@demo.co', '3001112204', 'mens',  -8),
      ('Sebastián', 'Hernández', 'sebas.h@demo.co',     '3001112205', 'trim', -15),
      ('Sofía',     'Díaz',      'sofia.d@demo.co',     '3001112206', 'mens',  -1),
      ('Alejandro', 'Torres',    'alejo.t@demo.co',     '3001112207', 'quinc', -2),
      ('Mariana',   'Castro',    'mariana.c@demo.co',   '3001112208', 'mens',  -6),
      ('Daniel',    'Vargas',    'daniel.v@demo.co',    '3001112209', 'trim',  -4),
      ('Laura',     'Morales',   'laura.m@demo.co',     '3001112210', 'mens',  -3),

      -- 5 POR VENCER (vencen entre mañana y 6 días)
      ('Carlos',    'Pérez',     'carlos.p@demo.co',    '3002223301', 'mens', -29),
      ('Paula',     'Sánchez',   'paula.s@demo.co',     '3002223302', 'mens', -27),
      ('Diego',     'Ramírez',   'diego.r@demo.co',     '3002223303', 'quinc',-13),
      ('Natalia',   'Ortiz',     'natalia.o@demo.co',   '3002223304', 'mens', -25),
      ('Felipe',    'Rojas',     'felipe.r@demo.co',    '3002223305', 'mens', -24),

      -- 5 VENCIDOS (vencieron hace 2 a 12 días)
      ('Julián',    'Mendoza',   'julian.m@demo.co',    '3003334401', 'mens', -32),
      ('Isabella',  'Navarro',   'isabella.n@demo.co',  '3003334402', 'mens', -35),
      ('Nicolás',   'Silva',     'nicolas.s@demo.co',   '3003334403', 'quinc',-20),
      ('Gabriela',  'Reyes',     'gabriela.r@demo.co',  '3003334404', 'mens', -40),
      ('Esteban',   'Cruz',      'esteban.c@demo.co',   '3003334405', 'mens', -33)
    ) AS t(nombre, apellido, email, telefono, tipo, dias_offset)
  ) LOOP
    -- Evitar duplicados si se corre el script dos veces
    SELECT id INTO v_miembro_id FROM miembros WHERE gimnasio_id = v_gym_id AND email = r.email;
    IF v_miembro_id IS NOT NULL THEN
      CONTINUE;
    END IF;

    -- Seleccionar plan
    v_plan_id := CASE r.tipo
      WHEN 'quinc' THEN v_plan_quinc
      WHEN 'trim'  THEN v_plan_trim
      ELSE v_plan_mens
    END;

    SELECT precio, duracion_dias INTO v_precio, v_duracion
    FROM tipos_membresia WHERE id = v_plan_id;

    -- Insertar miembro
    INSERT INTO miembros (gimnasio_id, nombre, apellido, email, telefono, fecha_registro)
    VALUES (v_gym_id, r.nombre, r.apellido, r.email, r.telefono, CURRENT_DATE + r.dias_offset)
    RETURNING id INTO v_miembro_id;

    -- Calcular fechas de membresía
    v_fecha_ini := CURRENT_DATE + r.dias_offset;
    v_fecha_fin := v_fecha_ini + v_duracion;

    INSERT INTO membresias (gimnasio_id, miembro_id, tipo_membresia_id, fecha_inicio, fecha_fin, estado)
    VALUES (v_gym_id, v_miembro_id, v_plan_id, v_fecha_ini, v_fecha_fin, 'activa')
    RETURNING id INTO v_membresia_id;

    -- Variar método de pago
    v_metodo := CASE (v_miembro_id % 3)
      WHEN 0 THEN 'transferencia'::metodo_pago
      WHEN 1 THEN 'efectivo'::metodo_pago
      ELSE 'tarjeta'::metodo_pago
    END;
    v_ref := CASE WHEN v_metodo = 'efectivo' THEN NULL ELSE 'REF-' || (1000 + v_miembro_id) END;
    v_fecha_venta := v_fecha_ini::timestamptz + INTERVAL '10 hours';

    -- Registrar venta y detalle
    INSERT INTO ventas (gimnasio_id, miembro_id, fecha_venta, total, metodo_pago, referencia_pago, usuario_id)
    VALUES (v_gym_id, v_miembro_id, v_fecha_venta, v_precio, v_metodo, v_ref, v_admin_id)
    RETURNING id INTO v_venta_id;

    INSERT INTO detalle_ventas (venta_id, producto_id, membresia_id, cantidad, precio_unitario, tipo_venta)
    VALUES (v_venta_id, NULL, v_membresia_id, 1, v_precio, 'membresia');
  END LOOP;
END $$;
