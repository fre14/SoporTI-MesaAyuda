-- SoporTI – Mesa de Ayuda TI (OTI - UNSCH)
-- Migración 0002: Datos semilla iniciales (categorías, ubicaciones UNSCH, usuarios por rol y base de conocimiento)
-- Contraseña demo para los usuarios iniciales: SoporTI2026! (PBKDF2-SHA256, 100000 iteraciones)

INSERT OR IGNORE INTO users (id, full_name, email, password_hash, role, department, is_active) VALUES
  (
    1,
    'Jefe de OTI UNSCH',
    'admin@unsch.edu.pe',
    'pbkdf2_sha256$100000$ed762ca2c06d2a3c82fcf41a57463c14$0d7f3a4111c6b71bfbc962353da838f256f280c9242ba2bdb48ee924cce56ad7',
    'admin',
    'Oficina de Tecnologías de la Información',
    1
  ),
  (
    2,
    'Carlos Mendoza Quispe',
    'tecnico@unsch.edu.pe',
    'pbkdf2_sha256$100000$0930bdcaf467118084eab8b106fb57d2$1281f4562a37a86a33d2d0edd26a163bde152b827a46e51ad08913e403355621',
    'tecnico',
    'Oficina de Tecnologías de la Información',
    1
  ),
  (
    3,
    'Lucía Huamán Rojas',
    'usuario@unsch.edu.pe',
    'pbkdf2_sha256$100000$6f1f899573b8a948592aebb3b8dec566$040b54b1236da8380d816208798f751d8b94d47e7b82fc5ee977d3bb06d196c8',
    'usuario',
    'Escuela Profesional de Ingeniería de Sistemas',
    1
  );

INSERT OR IGNORE INTO categories (id, name, description, is_active) VALUES
  (1, 'Internet y WiFi Institucional', 'Fallas de conectividad cableada, red inalámbrica campus UNSCH y puntos de acceso.', 1),
  (2, 'Correo Institucional', 'Problemas de acceso, recuperación de clave o configuración de cuentas @unsch.edu.pe.', 1),
  (3, 'Equipos de Laboratorio', 'Incidencias de hardware, sistema operativo o software en laboratorios de cómputo.', 1),
  (4, 'Impresoras y Periféricos', 'Atascos, configuración de impresoras en red, escáneres y proyectores multimedia.', 1),
  (5, 'Sistema Académico', 'Errores de inicio de sesión, matrícula, registro de notas o módulos académicos.', 1),
  (6, 'Otros Requerimientos TI', 'Solicitudes generales de soporte técnico no cubiertas por las categorías anteriores.', 1);

INSERT OR IGNORE INTO locations (id, name, building, is_active) VALUES
  (1, 'Laboratorio de Cómputo 01 - Sistemas', 'Ciudad Universitaria - Pabellón H', 1),
  (2, 'Aulas Generales - Pabellón J', 'Ciudad Universitaria - Pabellón J', 1),
  (3, 'Biblioteca Central - Sala de Lectura', 'Ciudad Universitaria - Biblioteca Central', 1),
  (4, 'Oficina de Tecnologías de la Información (OTI)', 'Ciudad Universitaria - Edificio OTI', 1),
  (5, 'Dirección General de Administración', 'Rectorado - Sede Central', 1),
  (6, 'Laboratorio de Redes y Telemática', 'Ciudad Universitaria - Pabellón H', 1);

INSERT OR IGNORE INTO kb_articles (id, title, slug, summary, content, category_id, author_id, is_published) VALUES
  (
    1,
    'Cómo conectarse a la red WiFi institucional de la UNSCH',
    'conectar-wifi-institucional-unsch',
    'Guía paso a paso para configurar la red inalámbrica institucional en laptop o celular.',
    '1. Seleccione la red WiFi **UNSCH-Campus** desde su dispositivo.\n2. Ingrese su usuario institucional (sin el dominio @unsch.edu.pe) y su contraseña vigente.\n3. En dispositivos Android, seleccione método EAP **PEAP**, autenticación Fase 2 **MSCHAPV2** y elija "No validar" o el certificado institucional si se solicita.\n4. Si el error persiste tras 3 intentos, registre un ticket indicando el pabellón exacto.',
    1,
    2,
    1
  ),
  (
    2,
    'Recuperación y desbloqueo de correo institucional @unsch.edu.pe',
    'recuperar-correo-institucional-unsch',
    'Pasos para verificar su cuenta y solicitar el restablecimiento de contraseña del correo institucional.',
    '1. Verifique que está ingresando con su dirección completa `usuario@unsch.edu.pe`.\n2. Intente la opción "¿Olvidó su contraseña?" si tiene correo alternativo o teléfono de recuperación vinculado.\n3. Si la cuenta figura bloqueada o no recuerda el método de recuperación, registre un ticket en la categoría **Correo Institucional** indicando su código universitario o DNI y oficina/escuela.',
    2,
    1,
    1
  ),
  (
    3,
    'Solución rápida cuando una impresora en red aparece Sin conexión',
    'impresora-en-red-sin-conexion',
    'Verificaciones básicas antes de reportar una falla de impresión en oficinas administrativas.',
    '1. Compruebe que la impresora esté encendida y no muestre alertas de papel o tóner en su pantalla.\n2. Verifique que el cable de red Ethernet esté conectado correctamente al equipo o punto de pared.\n3. Reinicie la cola de impresión en Windows (`services.msc` -> Cola de impresión -> Reiniciar) o apague y encienda la impresora esperando 15 segundos.\n4. Si continúa sin imprimir, cree un ticket indicando el modelo de impresora y la oficina.',
    4,
    2,
    1
  ),
  (
    4,
    'Qué hacer si el Sistema Académico no carga o muestra sesión expirada',
    'sistema-academico-no-carga-sesion-expirada',
    'Recomendaciones de navegador y limpieza de caché para acceder correctamente al portal académico.',
    '1. Pruebe abrir el portal desde una ventana de incógnito para descartar cookies dañadas.\n2. Limpie la caché y cookies del sitio en su navegador (Ctrl + Shift + Supr).\n3. Evite tener múltiples pestañas abiertas con sesiones distintas al mismo tiempo.\n4. Si visualiza un error HTTP 500 o restricción de matrícula, adjunte una descripción exacta del mensaje en un nuevo ticket.',
    5,
    1,
    1
  );
