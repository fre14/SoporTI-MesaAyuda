# Prototipos de Interfaz — SoporTI: Mesa de Ayuda TI (UNSCH)

**Proyecto:** SoporTI – Mesa de Ayuda TI  
**Organización:** Oficina de Tecnologías de la Información (OTI) — Universidad Nacional de San Cristóbal de Huamanga (UNSCH)  
**Fase:** 3. Prototipado de Interfaz con Stitch  
**Documentos previos:** [01-analisis-requisitos.md](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/01-analisis-requisitos.md) · [02-arquitectura-diseno.md](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/02-arquitectura-diseno.md)  
**Fecha:** 2026-12-10  

---

## 1. Identificadores del Proyecto en Stitch

- **Nombre del proyecto:** `SoporTI – Mesa de Ayuda TI`
- **Project ID:** `3379203101279276098` (`projects/3379203101279276098`)
- **Design System Asset ID:** `assets/18211596298039983604` (`SoporTI OTI UNSCH`)
- **Configuración visual aplicada:** Modo claro (`LIGHT`), color primario `#0B3D91`, acento institucional `#F2A900`, tipografía `Inter`, bordes redondeados (`ROUND_EIGHT`), variante cromática `FIDELITY` y textos 100% en español.
- **Sistema de diseño documentado para implementación:** [DESIGN.md](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/DESIGN.md)

---

## 2. Inventario de Pantallas Prototipadas y Cobertura de Requisitos

| Código | Pantalla | ID en Stitch | Archivos Descargados | Rol(es) Objetivo | Requisitos Cubiertos (RF / RNF / RN) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P1** | **Inicio de sesión** | `6b5fbbef4c3d4884b2ecdfacf382b7d1` | [P1-login.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P1-login.html) · [P1-login.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P1-login.png) | Público / Todos los roles | `RF-01`, `RF-03`, `RF-04`, `RF-23`, `RNF-03`, `RNF-05` |
| **P2** | **Mis tickets (Usuario Final)** | `071046a606fa409182ca9c60b0637d6f` | [P2-mis-tickets.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P2-mis-tickets.html) · [P2-mis-tickets.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P2-mis-tickets.png) | `usuario` | `RF-02`, `RF-07`, `RF-16`, `RNF-02`, `RNF-05`, `RN-03`, `RN-06` |
| **P3** | **Formulario Nuevo ticket** | `3a3ad340394147f58ab6f4891588dc33` | [P3-nuevo-ticket.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P3-nuevo-ticket.html) · [P3-nuevo-ticket.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P3-nuevo-ticket.png) | `usuario`, `tecnico`, `admin` | `RF-05`, `RF-06`, `RF-09`, `RF-20`, `RNF-06`, `RN-01` |
| **P4** | **Detalle del ticket** | `9ae18651ae9b4745b1966e29c3f52f2c` | [P4-detalle-ticket.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P4-detalle-ticket.html) · [P4-detalle-ticket.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P4-detalle-ticket.png) | `usuario`, `tecnico`, `admin` | `RF-08`, `RF-10`, `RF-13`, `RF-14`, `RF-15`, `RF-16`, `RF-17`, `RF-26`, `RN-02`, `RN-04`, `RN-06` |
| **P5** | **Bandeja del técnico** | `06f6e930905e4c04b45961b776967754` | [P5-bandeja-tecnico.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P5-bandeja-tecnico.html) · [P5-bandeja-tecnico.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P5-bandeja-tecnico.png) | `tecnico`, `admin` | `RF-11`, `RF-12`, `RF-16`, `RNF-02`, `RNF-05`, `RN-02`, `RN-05` |
| **P6** | **Dashboard del administrador** | `2950158439354c54920035d8246001b0` | [P6-dashboard-admin.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P6-dashboard-admin.html) · [P6-dashboard-admin.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P6-dashboard-admin.png) | `admin` | `RF-17`, `RF-18`, `RF-19`, `RF-21`, `RF-22`, `RNF-01`, `RNF-05` |
| **P7** | **Base de conocimiento** | `e58782cddb5646829b94c1abdd65de5c` | [P7-base-conocimiento.html](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P7-base-conocimiento.html) · [P7-base-conocimiento.png](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/prototipos/P7-base-conocimiento.png) | Todos los roles (y visitante) | `RF-23`, `RF-24`, `RF-25`, `RNF-05`, `RNF-06`, `RN-08` |

---

## 3. Detalle Funcional por Pantalla

### P1 — Inicio de sesión
- **Layout:** Diseño dividido responsivo; panel izquierdo institucional (`#0B3D91` con detalles `#F2A900`) mostrando marca OTI – UNSCH y horarios de atención; panel derecho sobre fondo claro con tarjeta blanca de acceso.
- **Elementos clave:** Correo institucional (`usuario@unsch.edu.pe`), contraseña con toggle de visibilidad, botón primario **Iniciar sesión**, enlace a registro (`RF-04`), tarjeta de acceso directo a **Base de Conocimiento (Autoatención)** (`RF-23`) y nota de perfiles soportados (`RF-03`).

### P2 — Mis tickets (Usuario Final)
- **Layout:** Barra superior institucional, encabezado con acción primaria **+ Nuevo ticket**, barra de filtros por código `TK-XXXX` y estado, y tabla responsiva.
- **Elementos clave:** Códigos en fuente monoespaciada (`JetBrains Mono`), categoría, prioridad, pill de estado, técnico asignado, semáforo SLA (**En tiempo** / **En riesgo** / **Vencido**) y botón **Ver detalle**.

### P3 — Formulario Nuevo ticket
- **Layout:** Dos columnas responsivas (`65%` formulario / `35%` panel de autoatención).
- **Elementos clave:** Breadcrumb `Mis tickets / Nuevo ticket`, selector de categoría activa, tarjetas seleccionables de prioridad con SLA visible (**Crítica 4 h**, **Alta 8 h**, **Media 24 h**, **Baja 72 h**), selector/campo de ubicación en la UNSCH, título, descripción y panel lateral en acento dorado (`#F2A900`) con artículos sugeridos en tiempo real (`RF-09`).

### P4 — Detalle del ticket
- **Layout:** Cabecera con código `TK-XXXX`, badges de estado/prioridad y barra de progreso SLA; cuerpo en dos columnas (descripción + conversación a la izquierda; metadatos + selector de estado + línea de tiempo vertical a la derecha).
- **Elementos clave:** Pestañas **Comentarios públicos** y **Notas internas (Solo OTI)** con diferenciación visual ámbar suave para privacidad (`RN-06`), selector de transición de estado (`RN-04`) y auditoría cronológica (`RF-26`).

### P5 — Bandeja del técnico
- **Layout:** Encabezado operativo con 3 tarjetas KPI rápidas (**Sin asignar**, **Mis tickets activos**, **En riesgo/vencidos**), filtros segmentados (**Sin asignar**, **Mis tickets**, **Todos**) y tabla operativa.
- **Elementos clave:** Filtros combinados por código, estado, prioridad y categoría, semáforo SLA visible por fila y botón de acción contextual (**Tomar ticket** para autoasignación según `RF-12`, o **Atender** para tickets asignados).

### P6 — Dashboard del administrador
- **Layout:** Navegación completa (`Dashboard`, `Tickets`, `Usuarios y Categorías`, `Base de conocimiento`), selector de rango de fechas (**Últimos 30 días**) y botón **Exportar CSV** (`RF-22`).
- **Elementos clave:** 4 tarjetas KPI (**Total de tickets**, **Tickets abiertos/activos**, **Tiempo promedio de resolución**, **Cumplimiento de SLA**), dos gráficos (**Tickets por estado** y **Tickets por categoría**) y tabla inferior de tickets críticos o con SLA en riesgo para asignación rápida (`RF-17`).

### P7 — Base de conocimiento
- **Layout:** Hero institucional compacto con buscador central prominente, chips horizontales de filtro por categoría, botón **+ Nuevo artículo** (para `tecnico`/`admin`) y grilla responsiva de 3 columnas.
- **Elementos clave:** Tarjetas con categoría, título, resumen, fecha de actualización, indicador de utilidad (`% útil`, `RF-25`), enlace **Leer guía completa** y bloque inferior CTA hacia **Registrar nuevo ticket**.
