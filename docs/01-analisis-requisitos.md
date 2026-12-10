# Análisis de Requisitos — SoporTI: Mesa de Ayuda TI (UNSCH)

**Proyecto:** SoporTI – Mesa de Ayuda TI  
**Organización:** Oficina de Tecnologías de la Información (OTI) — Universidad Nacional de San Cristóbal de Huamanga (UNSCH)  
**Fase:** 1. Análisis de Requisitos  
**Versión del documento:** 1.0  
**Fecha:** 2026-12-10  

---

## 1. Visión, Alcance y Actores / Stakeholders

### 1.1 Contexto y Planteamiento del Problema
Actualmente, los estudiantes, docentes y personal administrativo de la Universidad Nacional de San Cristóbal de Huamanga (UNSCH) reportan incidencias y requerimientos de Tecnologías de la Información (conectividad Internet/WiFi institucional, correo electrónico institucional, equipos de laboratorios de cómputo, impresoras y periféricos, y acceso al sistema académico) a través de canales informales y dispersos: mensajes de WhatsApp, llamadas telefónicas o atención presencial en ventanilla/oficina.

Esta modalidad genera problemas críticos para la Oficina de Tecnologías de la Información (OTI):
- **Ausencia de registro centralizado:** las solicitudes se pierden o quedan sin seguimiento formal.
- **Falta de trazabilidad y responsabilidad:** no se conoce con certeza qué técnico atiende cada caso, en qué estado se encuentra ni el historial de acciones realizadas.
- **Desconocimiento de tiempos de respuesta y resolución:** no es posible medir demoras ni garantizar Acuerdos de Nivel de Servicio (SLA).
- **Carencia de indicadores de gestión:** la jefatura de la OTI no cuenta con estadísticas confiables por categoría, prioridad, estado o cumplimiento de SLA para tomar decisiones operativas ni planificar recursos.
- **Sobrecarga operativa evitable:** problemas frecuentes y sencillos no cuentan con una guía de autoatención accesible para la comunidad universitaria.

### 1.2 Visión del Producto
Para la **Oficina de Tecnologías de la Información (OTI) de la UNSCH** y su comunidad universitaria, **SoporTI – Mesa de Ayuda TI** es una plataforma web gratuita, libre y responsiva de gestión de incidencias y requerimientos de TI, que centraliza el ciclo de vida completo de cada solicitud mediante códigos únicos de seguimiento (`TK-XXXX`), estandariza la atención técnica con estados y SLA definidos, fomenta la autoatención mediante una base de conocimiento en español y dota a la jefatura de un tablero de indicadores en tiempo real, operando sobre infraestructura serverless en Cloudflare con costo cero.

### 1.3 Alcance del Sistema

#### En alcance (Versión 1.0 — MVP)
1. **Autenticación y control de acceso por roles:** inicio de sesión y cierre de sesión con tres roles diferenciados (`Usuario`, `Técnico`, `Administrador`).
2. **Gestión de tickets de soporte:** registro de solicitudes por usuarios finales (categoría, prioridad, título, descripción, ubicación/ambiente), generación automática de código (`TK-0001`), consulta de estado y seguimiento cronológico.
3. **Bandeja y flujo de atención técnica:** visualización de tickets en cola, autoasignación o asignación manual, transición por el ciclo de vida (`Abierto`, `En progreso`, `En espera`, `Resuelto`, `Cerrado`), registro de comentarios públicos y notas internas técnicas.
4. **Administración y gobierno OTI:** asignación y reasignación de tickets a técnicos, administración de usuarios y roles, gestión del catálogo de categorías de soporte, y panel de control (dashboard) con métricas operativas y cumplimiento de SLA.
5. **Base de conocimiento (KB):** repositorio de artículos de soluciones frecuentes organizado por categoría, con búsqueda por palabras clave para autoatención previa al registro de un ticket.
6. **Diseño web responsivo e idioma:** interfaz íntegramente en español, usable desde teléfonos móviles, tabletas y computadoras de escritorio.
7. **Despliegue de costo cero:** arquitectura compatible con el plan gratuito de Cloudflare (Workers / Pages + D1).

#### Fuera de alcance (Exclusiones explícitas)
- **Comercio electrónico y transacciones financieras:** el sistema **NO** es una plataforma de comercio electrónico; no incluye carritos de compra, pasarelas de pago, facturación, cotizaciones ni cobros por servicio.
- **Integración directa con sistemas externos de la UNSCH en Fase 1:** no se contempla integración SSO/LDAP institucional ni sincronización automática con el sistema académico o inventario patrimonial (se deja previsto para fases posteriores).
- **Soporte multicanal automatizado (bots de WhatsApp/correo entrante):** en esta versión el registro se realiza directamente en la aplicación web.
- **Aplicaciones móviles nativas (Android/iOS):** se cubre el acceso móvil mediante diseño web responsivo (PWA/responsive).
- **Gestión de inventario físico (CMDB completo) y compras:** solo se registra la ubicación/ambiente y categoría de la falla como texto/catálogo en el ticket.

### 1.4 Actores del Sistema y Stakeholders

#### Actores directos del sistema
| Actor | Rol en el sistema | Descripción y responsabilidades principales |
| :--- | :--- | :--- |
| **Usuario Final** | `usuario` | Estudiantes, docentes y personal administrativo de la UNSCH. Consulta la base de conocimiento, registra nuevos tickets, adjunta detalles de ubicación/ambiente, revisa el estado de sus solicitudes mediante código y responde comentarios. |
| **Técnico de Soporte** | `tecnico` | Personal operativo de la OTI. Revisa la bandeja de tickets, toma/autoasigna tickets pendientes, diagnostica y atiende incidencias, actualiza estados, registra comentarios públicos y notas internas, y consulta la base de conocimiento. |
| **Administrador (Jefe de OTI)** | `admin` | Responsable de la oficina. Supervisa toda la operación, asigna o reasigna tickets a los técnicos, gestiona cuentas de usuario/roles y categorías de atención, administra artículos de la base de conocimiento y analiza indicadores en el dashboard gerencial. |
| **Motor de SLA / Sistema** | Interno | Componente lógico encargado de generar códigos correlativos (`TK-XXXX`), registrar marcas de tiempo, calcular el tiempo transcurrido y determinar el estado de cumplimiento del SLA. |

#### Stakeholders (Partes interesadas)
- **Jefatura de la OTI (UNSCH):** patrocinador principal; requiere visibilidad, trazabilidad, reducción de tiempos de atención y métricas de cumplimiento.
- **Equipo Técnico de la OTI:** operadores diarios; requieren una herramienta clara, rápida desde PC o celular y sin fricción para documentar atenciones.
- **Comunidad Universitaria (Estudiantes, Docentes, Administrativos):** beneficiarios finales; buscan rapidez en el reporte, transparencia del estado de su caso y soluciones rápidas de autoatención.
- **Autoridades Universitarias / Dirección General de Administración:** interesados indirectos en reportes periódicos de eficiencia del soporte TI institucional.

---

## 2. Requisitos Funcionales (RF)

Los requisitos funcionales se priorizan mediante el método **MoSCoW**:
- **Must Have (M):** Indispensable para el funcionamiento del MVP en producción.
- **Should Have (S):** Importante y aporta alto valor operativo, implementable tras cubrir los Must.
- **Could Have (C):** Deseable si el cronograma y recursos lo permiten.
- **Won't Have (W):** Excluido explícitamente de la Versión 1.0.

### 2.1 Autenticación, Usuarios y Control de Acceso
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-01** | El sistema debe permitir el inicio de sesión mediante correo electrónico (o usuario institucional) y contraseña, validando credenciales y manteniendo una sesión segura. | **Must** |
| **RF-02** | El sistema debe permitir el cierre de sesión seguro en cualquier momento, invalidando el token/sesión activa. | **Must** |
| **RF-03** | El sistema debe aplicar control de acceso basado en roles (`usuario`, `tecnico`, `admin`), restringiendo vistas, acciones y endpoints según el rol autenticado. | **Must** |
| **RF-04** | El sistema debe permitir el registro o alta de usuarios finales (auto-registro controlado o creación por administrador) y el cambio de contraseña del usuario autenticado. | **Should** |

### 2.2 Gestión de Tickets por el Usuario Final
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-05** | El usuario final debe poder registrar un nuevo ticket indicando: categoría, prioridad, título, descripción detallada y ubicación/ambiente (ej. Pabellón, Facultad, Laboratorio, Oficina). | **Must** |
| **RF-06** | Al crear un ticket, el sistema debe asignar automáticamente un código único correlativo con formato `TK-XXXX` (ej. `TK-0001`), estado inicial `Abierto` y marca de fecha/hora de creación. | **Must** |
| **RF-07** | El usuario final debe poder listar sus propios tickets y consultar el detalle de un ticket específico buscando por su código (`TK-XXXX`) o filtrando por estado. | **Must** |
| **RF-08** | El usuario final debe poder visualizar la línea de tiempo del ticket (cambios de estado, técnico asignado, fecha límite de SLA) y agregar comentarios de seguimiento cuando el ticket no esté `Cerrado`. | **Must** |
| **RF-09** | El sistema debe sugerir artículos relevantes de la base de conocimiento mientras el usuario redacta el título o selecciona la categoría del ticket para incentivar la autoatención antes del envío. | **Should** |
| **RF-10** | El usuario final debe poder confirmar la solución o solicitar la reapertura de un ticket en estado `Resuelto` indicando el motivo, antes de que pase a `Cerrado`. | **Should** |

### 2.3 Bandeja de Atención y Gestión Técnica
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-11** | El técnico debe disponer de una bandeja unificada de tickets con filtros por estado, prioridad, categoría, asignación (`Sin asignar`, `Mis tickets`, `Todos`) y búsqueda por código `TK-XXXX` o palabra clave. | **Must** |
| **RF-12** | El técnico debe poder autoasignarse un ticket que se encuentre en estado `Abierto` y sin técnico asignado. | **Must** |
| **RF-13** | El técnico asignado (y el administrador) debe poder cambiar el estado del ticket respetando las transiciones válidas: `Abierto`, `En progreso`, `En espera`, `Resuelto` y `Cerrado`. | **Must** |
| **RF-14** | El técnico debe poder registrar comentarios públicos (visibles para el usuario solicitante) y notas internas técnicas (visibles únicamente para técnicos y administradores). | **Must** |
| **RF-15** | Al pasar un ticket a `En espera` o `Resuelto`, el sistema debe solicitar obligatoriamente un comentario o resumen de motivo/solución para documentar la acción. | **Should** |
| **RF-16** | El técnico debe poder visualizar un indicador visual del estado del SLA de cada ticket en su bandeja (`En tiempo`, `En riesgo`, `Vencido`). | **Must** |

### 2.4 Administración, Catálogos y Dashboard Gerencial
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-17** | El administrador debe poder asignar o reasignar cualquier ticket activo a un técnico específico de la OTI. | **Must** |
| **RF-18** | El administrador debe poder crear, editar, activar o desactivar categorías de soporte (ej. Red/WiFi, Correo Institucional, Equipos de Laboratorio, Impresoras, Sistema Académico, Otros). | **Must** |
| **RF-19** | El administrador debe poder gestionar cuentas de usuario: crear usuarios, editar datos básicos, asignar o cambiar roles (`usuario`, `tecnico`, `admin`) y activar/desactivar cuentas. | **Must** |
| **RF-20** | El administrador debe poder gestionar un catálogo básico de ubicaciones/ambientes frecuentes de la UNSCH para estandarizar el llenado de tickets. | **Could** |
| **RF-21** | El administrador debe contar con un dashboard gerencial con indicadores en tiempo real: total de tickets, distribución por estado y por categoría, tiempo promedio de resolución y porcentaje de cumplimiento de SLA. | **Must** |
| **RF-22** | El dashboard debe permitir filtrar las métricas por rango de fechas y exportar un resumen de tickets/indicadores en formato CSV. | **Could** |

### 2.5 Base de Conocimiento (Autoatención)
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-23** | Cualquier usuario autenticado (y opcionalmente visitante de la portada) debe poder explorar y buscar artículos en la base de conocimiento filtrando por categoría o palabras clave. | **Must** |
| **RF-24** | El administrador y los técnicos deben poder crear, editar, publicar o despublicar artículos de soluciones frecuentes (título, categoría, contenido paso a paso, estado publicado/borrador). | **Must** |
| **RF-25** | El usuario debe poder marcar si un artículo de la base de conocimiento le fue útil (`Sí / No`) para medir efectividad de la autoatención. | **Could** |

### 2.6 Auditoría y Exclusiones Explícitas
| ID | Requisito Funcional | Prioridad MoSCoW |
| :--- | :--- | :---: |
| **RF-26** | El sistema debe registrar automáticamente un historial auditable de eventos por ticket (creación, asignación, cambio de estado, cambio de prioridad, comentarios) con autor y marca temporal. | **Must** |
| **RF-27** | El sistema puede enviar notificaciones por correo electrónico o alertas dentro de la aplicación ante asignación o cambio de estado del ticket. | **Could** |
| **RF-28** | Integración con WhatsApp Business API, pasarelas de pago/comercio electrónico o autenticación SSO institucional externa. | **Won't** |

---

## 3. Requisitos No Funcionales (RNF) — ISO/IEC 25010

Los requisitos no funcionales se clasifican conforme al modelo de calidad de producto software **ISO/IEC 25010**:

| ID | Categoría ISO/IEC 25010 | Subcaracterística | Requisito No Funcional | Métrica / Criterio de Verificación |
| :--- | :--- | :--- | :--- | :--- |
| **RNF-01** | **Eficiencia de desempeño** | Comportamiento temporal | Las operaciones de consulta de tickets, carga de bandeja y artículos de la base de conocimiento deben responder con baja latencia desde el borde (Cloudflare Edge). | Tiempo de respuesta API p95 ≤ 400 ms; renderizado inicial (FCP) ≤ 2.0 s en conexión 4G estándar. |
| **RNF-02** | **Eficiencia de desempeño** | Utilización de recursos | Las consultas de listado (tickets, usuarios, dashboard) deben implementar paginación y agregaciones SQL eficientes para respetar las cuotas del plan gratuito de Cloudflare Workers y D1. | Máximo 20-50 registros por página; ≤ 10 ms de CPU time promedio por petición en Worker. |
| **RNF-03** | **Seguridad** | Confidencialidad | Las contraseñas de todos los usuarios deben almacenarse cifradas mediante funciones criptográficas de derivación seguras con salt único; las comunicaciones deben viajar cifradas. | Uso de PBKDF2 / scrypt / Argon2id (compatible con Web Crypto API) y tráfico obligatorio HTTPS/TLS 1.2+. |
| **RNF-04** | **Seguridad** | Control de acceso e Integridad | Toda ruta API protegida debe validar el token de sesión firmado (JWT/Cookie HttpOnly) y verificar el rol autorizado en servidor, protegiendo contra SQLi, XSS y CSRF. | 100% de endpoints privados rechazan peticiones sin sesión válida (`401`) o sin rol permitido (`403`); uso estricto de consultas parametrizadas. |
| **RNF-05** | **Usabilidad** | Operabilidad y Estética | La interfaz debe estar 100% en español, emplear diseño responsivo (*mobile-first*) adaptable a pantallas desde 360 px (móvil) hasta 1920 px (escritorio), con mensajes de error claros. | Cero desbordamientos horizontales en viewports de 360 px y 1280 px; contraste mínimo WCAG 2.1 AA (4.5:1 en texto). |
| **RNF-06** | **Usabilidad** | Capacidad de aprendizaje | El flujo de registro de un ticket por un usuario nuevo debe completarse de forma intuitiva sin manuales extensos, con ayuda contextual y categorías claras. | Un usuario sin capacitación previa logra registrar un ticket en ≤ 90 segundos y ≤ 4 pasos/interacciones clave. |
| **RNF-07** | **Fiabilidad** | Disponibilidad y Tolerancia a fallos | El sistema debe desplegarse en la red global de Cloudflare garantizando alta disponibilidad y manejando fallos de red o validaciones mediante mensajes controlados sin exponer trazas internas. | Disponibilidad objetivo ≥ 99.5% mensual; cero caídas por excepciones no capturadas en respuestas HTTP. |
| **RNF-08** | **Fiabilidad** | Recuperabilidad e Integridad | La base de datos relacional debe garantizar integridad referencial mediante claves foráneas y transacciones atómicas en creación de código `TK-XXXX` y registro de historial. | Cero códigos `TK-XXXX` duplicados bajo concurrencia; respaldo periódico exportable de D1. |
| **RNF-09** | **Mantenibilidad** | Modularidad y Capacidad de prueba | El código fuente debe estructurarse en capas separadas (rutas/controladores, lógica de negocio/SLA, acceso a datos, interfaz) con tipado estático y pruebas unitarias/integración automatizadas. | Cobertura de pruebas en reglas críticas (SLA, transiciones de estado, RBAC) y cero errores de linter/compilación antes de despliegue. |
| **RNF-10** | **Portabilidad** | Adaptabilidad e Instalabilidad | La aplicación web debe funcionar en navegadores modernos sin requerir plugins y desplegarse de manera reproducible en Cloudflare con costo cero mediante infraestructura declarativa. | Compatibilidad verificada en Chrome, Edge, Firefox y Safari móviles/escritorio; despliegue automatizable con Wrangler/CLI en plan Free. |

---

## 4. Historias de Usuario y Criterios de Aceptación

A continuación se detallan las historias de usuario principales vinculadas a los requisitos funcionales clave.

### HU-01: Inicio de sesión con roles (`RF-01`, `RF-03`)
**Como** usuario registrado de la UNSCH (usuario final, técnico o administrador),  
**quiero** iniciar sesión con mi correo y contraseña,  
**para** acceder únicamente a las funcionalidades correspondientes a mi rol.

**Criterios de aceptación:**
- **Dado** que me encuentro en la pantalla de inicio de sesión con credenciales válidas,  
  **cuando** ingreso mi correo y contraseña y presiono "Ingresar",  
  **entonces** el sistema valida mi cuenta, inicia sesión y me redirige a mi vista principal según mi rol (`Mis Tickets` para usuario, `Bandeja de Atención` para técnico, `Dashboard` para administrador).
- **Dado** que ingreso una contraseña incorrecta o una cuenta desactivada,  
  **cuando** intento iniciar sesión,  
  **entonces** el sistema deniega el acceso y muestra un mensaje claro en español sin revelar si el correo existe.

---

### HU-02: Registro de ticket de soporte (`RF-05`, `RF-06`)
**Como** estudiante, docente o administrativo (Usuario Final),  
**quiero** registrar un ticket especificando categoría, prioridad, título, descripción y ubicación/ambiente,  
**para** reportar una falla de TI y obtener un código único de seguimiento.

**Criterios de aceptación:**
- **Dado** que estoy autenticado como `usuario` en el formulario "Nuevo Ticket",  
  **cuando** completo todos los campos obligatorios (categoría activa, prioridad, título, descripción y ubicación/ambiente) y envío el formulario,  
  **entonces** el sistema crea el ticket en estado `Abierto`, genera el código correlativo único `TK-XXXX` (ej. `TK-0001`), calcula la fecha límite según el SLA y muestra el código al usuario.
- **Dado** que omito algún campo obligatorio (como la ubicación o descripción),  
  **cuando** intento enviar el ticket,  
  **entonces** el sistema impide el envío y resalta los campos faltantes con mensajes de validación en español.

---

### HU-03: Consulta y seguimiento de ticket por código (`RF-07`, `RF-08`)
**Como** Usuario Final,  
**quiero** buscar y visualizar mis tickets mediante su código `TK-XXXX`,  
**para** saber en qué estado se encuentra mi solicitud, qué técnico la atiende y responder consultas.

**Criterios de aceptación:**
- **Dado** que he registrado uno o más tickets,  
  **cuando** accedo a "Mis Tickets" o busco por el código `TK-0001`,  
  **entonces** veo el estado actual, técnico asignado (si aplica), historial cronológico de eventos y comentarios públicos.
- **Dado** que intento consultar un código de ticket que pertenece a otro usuario final,  
  **cuando** accedo a ese recurso siendo rol `usuario`,  
  **entonces** el sistema bloquea el acceso (HTTP `403`) y no expone datos ni comentarios de terceros.

---

### HU-04: Consulta de base de conocimiento antes y durante la autoatención (`RF-09`, `RF-23`)
**Como** Usuario Final,  
**quiero** buscar artículos de soluciones frecuentes en la base de conocimiento,  
**para** resolver problemas comunes (ej. conexión al WiFi institucional o restablecimiento de correo) sin esperar atención técnica.

**Criterios de aceptación:**
- **Dado** que accedo a la sección "Base de Conocimiento",  
  **cuando** escribo una palabra clave (ej. "WiFi") o filtro por una categoría,  
  **entonces** el sistema lista únicamente los artículos publicados que coinciden con el criterio y permite abrir la guía paso a paso.
- **Dado** que estoy redactando un nuevo ticket y escribo un título relacionado con un artículo existente,  
  **cuando** el sistema detecta coincidencias en artículos publicados,  
  **entonces** muestra sugerencias de artículos relacionados sin bloquear la creación del ticket si la guía no resuelve el problema.

---

### HU-05: Bandeja técnica y autoasignación de tickets (`RF-11`, `RF-12`, `RF-16`)
**Como** Técnico de Soporte de la OTI,  
**quiero** visualizar la bandeja de tickets filtrable y autoasignarme tickets abiertos sin responsable,  
**para** organizar mi carga de trabajo y comenzar la atención oportunamente.

**Criterios de aceptación:**
- **Dado** que estoy autenticado como `tecnico` en la bandeja de tickets,  
  **cuando** filtro por "Sin asignar" o prioridad "Crítica",  
  **entonces** el sistema muestra los tickets correspondientes junto con el indicador visual de estado SLA (`En tiempo`, `En riesgo`, `Vencido`).
- **Dado** que existe un ticket en estado `Abierto` sin técnico asignado,  
  **cuando** presiono "Tomar ticket" (autoasignar),  
  **entonces** el sistema me asigna como técnico responsable, registra el evento en el historial y actualiza la vista inmediatamente.

---

### HU-06: Actualización de estado y registro de comentarios/notas (`RF-13`, `RF-14`, `RF-15`)
**Como** Técnico de Soporte,  
**quiero** cambiar el estado del ticket asignado y registrar comentarios públicos o notas internas,  
**para** documentar los avances, solicitar aclaraciones al usuario y cerrar técnicamente la incidencia.

**Criterios de aceptación:**
- **Dado** que tengo un ticket asignado en estado `Abierto` o `En progreso`,  
  **cuando** cambio su estado a `En espera` o `Resuelto` ingresando el motivo o detalle de solución,  
  **entonces** el sistema valida la transición permitida, actualiza el estado, registra la acción en el historial de auditoría y ajusta el cómputo de SLA según las reglas de negocio.
- **Dado** que agrego una nota marcada como "Nota interna",  
  **cuando** el usuario final consulta el detalle de su ticket,  
  **entonces** dicha nota interna NO es visible para el usuario final, permaneciendo visible solo para técnicos y administradores.

---

### HU-07: Asignación de tickets y gestión de catálogos por el Administrador (`RF-17`, `RF-18`, `RF-19`)
**Como** Administrador (Jefe de la OTI),  
**quiero** asignar o reasignar tickets a técnicos, gestionar usuarios y mantener el catálogo de categorías,  
**para** equilibrar la carga operativa del equipo y mantener ordenados los tipos de soporte.

**Criterios de aceptación:**
- **Dado** que estoy autenticado como `admin` en el detalle de un ticket,  
  **cuando** selecciono un técnico activo y confirmo la asignación/reasignación,  
  **entonces** el ticket queda asignado a ese técnico y se guarda el registro en el historial con mi usuario y fecha/hora.
- **Dado** que desactivo una categoría obsoleta desde el panel de administración,  
  **cuando** un usuario intenta crear un ticket nuevo,  
  **entonces** la categoría desactivada ya no aparece como opción elegible, pero los tickets históricos que la usaron conservan su integridad y nombre.

---

### HU-08: Dashboard gerencial con métricas e indicadores de SLA (`RF-21`)
**Como** Administrador (Jefe de la OTI),  
**quiero** visualizar un dashboard con estadísticas de tickets por estado, por categoría, tiempo promedio de resolución y cumplimiento de SLA,  
**para** evaluar el desempeño de la OTI y tomar decisiones basadas en datos.

**Criterios de aceptación:**
- **Dado** que accedo al módulo "Dashboard" como `admin`,  
  **cuando** carga la vista,  
  **entonces** visualizo tarjetas resumen y gráficos/tablas actualizados con: conteo por estado, conteo por categoría, tiempo promedio de resolución (en horas) y porcentaje de cumplimiento de SLA.
- **Dado** que no existen tickets en el sistema o en un filtro seleccionado,  
  **cuando** se calculan los promedios y porcentajes,  
  **entonces** el sistema maneja la división por cero mostrando `0` o `N/A` sin errores de ejecución.

---

## 5. Reglas de Negocio (RN)

| ID | Regla de Negocio | Detalle y Aplicación en el Sistema |
| :--- | :--- | :--- |
| **RN-01** | **Tiempos de SLA por prioridad** | Cada ticket tiene un tiempo máximo objetivo de resolución según su prioridad:<br>• **Crítica:** 4 horas<br>• **Alta:** 8 horas<br>• **Media:** 24 horas<br>• **Baja:** 72 horas |
| **RN-02** | **Cómputo, pausa y estado del SLA** | El reloj del SLA inicia al crearse el ticket (`Abierto`). Mientras el ticket permanece en estado **`En espera`** (ej. aguardando confirmación del usuario o repuesto externo), el tiempo transcurrido en ese estado **se descuenta/pausa** del cómputo de SLA. Al llegar a `Resuelto` o `Cerrado`, el reloj se detiene definitivamente.<br>Indicadores:<br>• **En tiempo:** tiempo consumido < 80% del SLA.<br>• **En riesgo:** tiempo consumido ≥ 80% y ≤ 100% del SLA.<br>• **Vencido:** tiempo consumido > 100% del SLA. |
| **RN-03** | **Formato e inmutabilidad del código de ticket** | Todo ticket recibe un identificador legible único con formato `TK-XXXX` (4 dígitos con ceros a la izquierda desde `TK-0001`, expandible automáticamente a 5 o más dígitos tras superar `TK-9999`). El código no puede editarse ni reutilizarse tras crearse. |
| **RN-04** | **Ciclo de vida y transiciones válidas de estado** | Los estados permitidos son exactamente 5: `Abierto`, `En progreso`, `En espera`, `Resuelto`, `Cerrado`.<br>Transiciones válidas:<br>• `Abierto` → `En progreso`, `En espera`, `Resuelto`<br>• `En progreso` → `En espera`, `Resuelto`<br>• `En espera` → `En progreso`, `Resuelto`<br>• `Resuelto` → `Cerrado`, o `En progreso` (por reapertura justificada)<br>• `Cerrado` → Estado terminal (solo el `admin` puede reabrir excepcionalmente a `En progreso`, o requiere nuevo ticket). |
| **RN-05** | **Asignación obligatoria antes de cierre técnico** | Un ticket no puede pasar a `Resuelto` o `Cerrado` sin tener un técnico asignado (si el administrador lo resuelve directamente, queda registrado como responsable o debe asignar técnico). |
| **RN-06** | **Privacidad y visibilidad por rol** | • Un `usuario` solo accede a los tickets que él mismo creó y no puede ver notas internas.<br>• Un `tecnico` accede a todos los tickets para atención operativa y a las notas internas, pero no puede administrar usuarios, categorías ni el dashboard gerencial completo.<br>• Un `admin` tiene visibilidad total sobre tickets, notas, usuarios, categorías, base de conocimiento y dashboard. |
| **RN-07** | **Integridad de catálogos y usuarios** | No se permite eliminar físicamente usuarios con tickets/comentarios asociados ni categorías con tickets vinculados; en su lugar se utiliza desactivación lógica (`activo = false`) para preservar el historial estadístico. |
| **RN-08** | **Gobierno de la Base de Conocimiento** | Solo artículos en estado `Publicado` son visibles para el rol `usuario`. Los artículos en estado `Borrador` solo son visibles para `tecnico` y `admin`. |
| **RN-09** | **Naturaleza no comercial y restricción de costo cero** | SoporTI es exclusivamente un sistema de mesa de ayuda interna sin transacciones económicas. Todo componente técnico debe ejecutarse dentro de los límites del plan gratuito de Cloudflare (sin servicios pagos obligatorios). |

---

## 6. Casos de Uso Principales y Diagrama Mermaid

### 6.1 Especificación de Casos de Uso Principales

| ID | Caso de Uso | Actor(es) | Precondiciones | Flujo Principal Resumido |
| :--- | :--- | :--- | :--- | :--- |
| **CU-01** | **Autenticarse en el sistema** | Usuario Final, Técnico, Administrador | Tener cuenta activa registrada. | El actor ingresa correo y contraseña; el sistema valida credenciales y rol, genera sesión segura y redirige a su panel correspondiente. |
| **CU-02** | **Consultar Base de Conocimiento** | Usuario Final, Técnico, Administrador | Sesión iniciada (o acceso público según configuración). | El actor ingresa palabras clave o selecciona categoría; el sistema lista artículos publicados y muestra las instrucciones paso a paso. |
| **CU-03** | **Registrar Ticket de Soporte** | Usuario Final | Sesión iniciada con rol `usuario`; existir categorías activas. | El usuario elige categoría, prioridad, ubicación/ambiente, título y descripción; el sistema sugiere artículos KB relacionados; al confirmar, crea el ticket `TK-XXXX` en `Abierto` con fecha límite SLA. |
| **CU-04** | **Consultar y Comentar Ticket Propio** | Usuario Final | Sesión iniciada; ser propietario del ticket. | El usuario busca por `TK-XXXX` o lista sus tickets, revisa historial/estado actual y añade un comentario público si no está `Cerrado`. |
| **CU-05** | **Gestionar Bandeja y Autoasignarse Ticket** | Técnico de Soporte | Sesión iniciada con rol `tecnico`. | El técnico filtra la bandeja por estado, prioridad o estado SLA, selecciona un ticket `Abierto` sin asignar y ejecuta la autoasignación. |
| **CU-06** | **Atender, Actualizar Estado y Documentar Ticket** | Técnico de Soporte, Administrador | Sesión iniciada; ticket asignado. | El actor cambia el estado conforme a `RN-04`, registra comentario público o nota interna y actualiza el progreso hasta marcar `Resuelto`. |
| **CU-07** | **Asignar o Reasignar Ticket** | Administrador | Sesión iniciada con rol `admin`; existir técnicos activos. | El administrador selecciona un ticket y lo asigna o reasigna a un técnico; el sistema registra el cambio en el historial. |
| **CU-08** | **Gestionar Usuarios y Categorías** | Administrador | Sesión iniciada con rol `admin`. | El administrador crea/edita usuarios, cambia roles o activa/desactiva categorías y cuentas preservando integridad referencial (`RN-07`). |
| **CU-09** | **Visualizar Dashboard e Indicadores SLA** | Administrador | Sesión iniciada con rol `admin`. | El sistema consolida métricas de tickets por estado y categoría, tiempo promedio de resolución y cumplimiento de SLA; el administrador aplica filtros de fecha. |
| **CU-10** | **Administrar Artículos de Base de Conocimiento** | Técnico de Soporte, Administrador | Sesión iniciada con rol `tecnico` o `admin`. | El actor redacta o actualiza un artículo de solución frecuente, lo asocia a una categoría y define su publicación (`Borrador` / `Publicado`). |

### 6.2 Diagrama de Casos de Uso (Mermaid)

```mermaid
flowchart LR
    %% Actores
    U(["Usuario Final - Estudiante, Docente o Admin."])
    T(["Técnico de Soporte OTI"])
    A(["Administrador - Jefe de OTI"])
    SLA(["Motor de SLA / Sistema"])

    %% Límite del Sistema
    subgraph SoporTI ["Sistema SoporTI — Mesa de Ayuda TI (UNSCH)"]
        direction TB
        CU01["CU-01: Autenticarse en el sistema"]
        CU02["CU-02: Consultar Base de Conocimiento"]
        CU03["CU-03: Registrar Ticket de Soporte"]
        CU04["CU-04: Consultar y Comentar Ticket Propio"]
        CU05["CU-05: Gestionar Bandeja y Autoasignarse"]
        CU06["CU-06: Atender y Actualizar Estado de Ticket"]
        CU07["CU-07: Asignar o Reasignar Ticket"]
        CU08["CU-08: Gestionar Usuarios y Categorías"]
        CU09["CU-09: Visualizar Dashboard e Indicadores SLA"]
        CU10["CU-10: Administrar Base de Conocimiento"]
    end

    %% Relaciones Usuario Final
    U --> CU01
    U --> CU02
    U --> CU03
    U --> CU04

    %% Relaciones Técnico
    T --> CU01
    T --> CU02
    T --> CU05
    T --> CU06
    T --> CU10

    %% Relaciones Administrador
    A --> CU01
    A --> CU06
    A --> CU07
    A --> CU08
    A --> CU09
    A --> CU10

    %% Relaciones internas / sistema
    CU03 -. "<<include>>" .-> CU02
    CU03 --> SLA
    CU06 --> SLA
    CU09 -. "<<consulta>>" .-> SLA
```

### 6.3 Diagrama Complementario del Ciclo de Vida del Ticket

```mermaid
stateDiagram-v2
    [*] --> Abierto: Usuario registra ticket (TK-XXXX)
    Abierto --> En_progreso: Técnico toma o inicia atención
    Abierto --> En_espera: Falta información o dependencia externa
    Abierto --> Resuelto: Solución inmediata documentada
    En_progreso --> En_espera: Pausa SLA (espera de usuario/tercero)
    En_espera --> En_progreso: Reanuda SLA y atención
    En_espera --> Resuelto: Se resuelve tras respuesta
    En_progreso --> Resuelto: Técnico registra solución
    Resuelto --> En_progreso: Usuario/Técnico reabre por persistir falla
    Resuelto --> Cerrado: Confirmación de cierre definitivo
    Cerrado --> [*]
```
