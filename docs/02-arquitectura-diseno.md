# Diseño de la Arquitectura — SoporTI: Mesa de Ayuda TI (UNSCH)

**Proyecto:** SoporTI – Mesa de Ayuda TI  
**Organización:** Oficina de Tecnologías de la Información (OTI) — Universidad Nacional de San Cristóbal de Huamanga (UNSCH)  
**Fase:** 2. Diseño de la Arquitectura  
**Documento previo:** [01-analisis-requisitos.md](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/docs/01-analisis-requisitos.md)  
**Fecha:** 2026-12-10  

---

## 1. Justificación de la Arquitectura y Patrones Utilizados

### 1.1 Estilo Arquitectónico: Monolito Modular Serverless en el Edge
SoporTI adopta una arquitectura **cliente-servidor serverless en el edge** estructurada como un **monolito modular desplegado en un único Cloudflare Worker** (`soporti-app`), combinando:
- **Frontend SPA** (React + Vite + TypeScript + Tailwind CSS) servido desde el mismo Worker mediante **Workers Static Assets**.
- **Backend API REST** (Hono + TypeScript) ejecutándose bajo `/api/*` con acceso directo mediante binding nativo a **Cloudflare D1** (`soporti-db`).

**Justificación técnica y económica (Plan Free de Cloudflare):**
1. **Costo cero garantizado (`RN-09`):** Todo el sistema corre dentro de los límites del plan gratuito de Cloudflare Workers y D1 sin servidores virtuales, contenedores ni bases de datos externas de pago.
2. **Mismo origen (Zero CORS / Cookies seguras):** Al servir la SPA y la API desde el mismo dominio y Worker (`run_worker_first: ["/api/*"]`), el navegador envía cookies `HttpOnly` de forma nativa sin fricciones de CORS ni preflight extra.
3. **Baja latencia (`RNF-01`):** El Worker responde desde el nodo edge más cercano y la comunicación hacia D1 ocurre mediante binding interno en lugar de llamadas HTTP externas.
4. **Simplicidad operativa y mantenibilidad (`RNF-09`):** Un solo repositorio, un solo despliegue (`wrangler deploy`) y separación estricta de responsabilidades por módulos y capas.

### 1.2 Estructura de Carpetas del Proyecto
```text
SoporTI-MesaAyuda/
├── docs/
│   ├── 01-analisis-requisitos.md
│   └── 02-arquitectura-diseno.md
├── migrations/
│   ├── 0001_init.sql
│   └── 0002_seed.sql
├── src/
│   ├── worker/
│   │   ├── index.ts                # Punto de entrada Hono + montaje de rutas y Static Assets
│   │   ├── routes/                 # Controladores HTTP (/api/auth, /api/tickets, /api/kb, etc.)
│   │   ├── middlewares/            # JWT Cookie, RBAC, Zod validator, logging JSON y errores
│   │   ├── services/               # Lógica de negocio (Auth, Ticket/SLA, Kb, Dashboard, User, Category)
│   │   └── repositories/           # Consultas SQL parametrizadas sobre Cloudflare D1
│   └── client/                     # Aplicación SPA React + Vite + TypeScript + Tailwind CSS
├── tests/                          # Pruebas unitarias y de integración (@cloudflare/vitest-plugin)
└── wrangler.jsonc                  # Configuración declarativa de Worker, Assets, D1 y Observabilidad
```

### 1.3 Patrones de Diseño Aplicados
| Patrón | Ubicación | Propósito y Beneficio |
| :--- | :--- | :--- |
| **Arquitectura en Capas** | `routes → middlewares → services → repositories` | Separa el transporte HTTP, la seguridad/validación, las reglas de negocio (`RN-01`..`RN-09`) y la persistencia SQL. |
| **Repository Pattern** | `src/worker/repositories/*` | Encapsula todo acceso a Cloudflare D1 mediante sentencias preparadas (`db.prepare(...).bind(...)`) y `db.batch()`, protegiendo contra SQLi y aislando el esquema SQL de los servicios. |
| **Pipeline de Middlewares** | `src/worker/middlewares/*` | Aplica de forma transversal: logging estructurado JSON, manejo centralizado de errores HTTP, verificación de JWT en cookie `HttpOnly`, control RBAC y validación de esquemas con Zod (`>= 4.5.0`). |
| **Control de Acceso Basado en Roles (RBAC)** | `rbacMiddleware` + Servicios | Verifica en servidor que el rol del usuario autenticado (`usuario`, `tecnico`, `admin`) tenga permisos sobre cada endpoint y recurso (`RN-06`). |
| **Single Page Application (SPA)** | `src/client/*` | Renderiza la interfaz responsiva en español en el navegador (basada en los prototipos de Stitch), reduciendo tráfico al servidor al intercambiar únicamente JSON ligero con `/api/*`. |

### 1.4 Decisiones Clave para Cloudflare Workers
- **Configuración declarativa en `wrangler.jsonc`:** Uso de `compatibility_date` vigente, `compatibility_flags: ["nodejs_compat"]`, `observability.enabled: true` y `observability.traces.enabled: true` con logs en JSON estructurado.
- **Tipado seguro de bindings:** Generación de tipos `Env` mediante `wrangler types` (sin duplicar manualmente interfaces `Env`).
- **Criptografía nativa Web Crypto API:** `AuthService` usa `crypto.subtle` (PBKDF2-SHA256 con 100,000 iteraciones y salt aleatorio de 16 bytes vía `crypto.getRandomValues`) y comparación en tiempo constante (`crypto.subtle.timingSafeEqual`) para firmas HMAC-SHA256 de JWT.
- **Gestión de secretos:** `JWT_SECRET` nunca se almacena en código ni en `wrangler.jsonc`; se configura con `wrangler secret put JWT_SECRET` (y `.dev.vars` local ignorado por Git).

---

## 2. Diagrama de Componentes (Mermaid)

```mermaid
flowchart TB
    subgraph Client ["Capa de Presentación — SPA (src/client)"]
        UI["React + Vite + TypeScript + Tailwind CSS"]
        Pages["Vistas: Login, Mis Tickets, Nuevo Ticket, Bandeja Técnica, KB, Admin y Dashboard"]
        ApiClient["Cliente HTTP Fetch (Cookies HttpOnly)"]
        UI --> Pages --> ApiClient
    end

    subgraph Worker ["Cloudflare Worker Único — Monolito Modular (src/worker)"]
        Entry["index.ts (Hono App + Fallback Assets)"]

        subgraph MW ["Capa Transversal (middlewares/)"]
            ErrMW["ErrorHandler & Logger JSON"]
            AuthMW["AuthMiddleware (JWT Cookie HttpOnly)"]
            RbacMW["RbacMiddleware (usuario / tecnico / admin)"]
            ZodMW["Validación Zod (>= 4.5.0)"]
        end

        subgraph Routes ["Capa de API REST (routes/)"]
            RAuth["auth.routes.ts"]
            RTicket["tickets.routes.ts"]
            RKb["kb.routes.ts"]
            RDash["dashboard.routes.ts"]
            RAdmin["users / categories / locations routes"]
        end

        subgraph Services ["Capa de Negocio (services/)"]
            SAuth["AuthService (PBKDF2 + JWT Web Crypto)"]
            STicket["TicketService (TK-XXXX, RN-04, Motor SLA)"]
            SKb["KbService (Búsqueda y publicación KB)"]
            SDash["DashboardService (KPIs y cumplimiento SLA)"]
            SCat["UserService & CategoryService"]
        end

        subgraph Repos ["Capa de Acceso a Datos (repositories/)"]
            RepUser["UserRepository"]
            RepTicket["TicketRepository (SQL + batch)"]
            RepKb["KbRepository"]
            RepMeta["Category & Location Repositories"]
            RepDash["DashboardRepository (Agregaciones SQL)"]
        end

        Entry --> ErrMW --> AuthMW --> RbacMW --> ZodMW --> Routes
        RAuth --> SAuth
        RTicket --> STicket
        RKb --> SKb
        RDash --> SDash
        RAdmin --> SCat

        SAuth --> RepUser
        STicket --> RepTicket
        STicket --> RepMeta
        SKb --> RepKb
        SDash --> RepDash
        SCat --> RepUser
        SCat --> RepMeta
    end

    subgraph Storage ["Persistencia y Activos (Bindings Cloudflare)"]
        Assets["env.ASSETS (Static Assets SPA)"]
        D1[("env.DB — Cloudflare D1 (soporti-db)")]
    end

    ApiClient -- "HTTPS JSON (/api/*)" --> Entry
    Client -- "HTTPS GET (HTML/JS/CSS)" --> Entry
    Entry --> Assets
    Repos -- "SQL parametrizado" --> D1
```

---

## 3. Diagrama de Despliegue (Mermaid)

```mermaid
flowchart LR
    subgraph Dispositivos ["Clientes (Comunidad UNSCH y OTI)"]
        Mobile["Navegador Móvil (Android / iOS)"]
        Desktop["Navegador Escritorio (Windows / Linux / macOS)"]
    end

    subgraph Edge ["Red Edge Global de Cloudflare (Plan Free)"]
        TLS["Proxy Edge (DNS + HTTPS / TLS 1.3)"]
        subgraph WorkerNode ["Cloudflare Worker: soporti-app"]
            Router["Router Worker (run_worker_first: /api/*)"]
            StaticAssets["Binding env.ASSETS (SPA React compilada)"]
            HonoAPI["Hono API Runtime + Servicios + Repositorios"]
            Secrets["Secrets Runtime (JWT_SECRET)"]
            Obs["Observabilidad (Workers Logs JSON + Traces)"]
        end
        D1DB[("Cloudflare D1: soporti-db (SQLite Serverless)")]
    end

    Mobile -- "HTTPS" --> TLS
    Desktop -- "HTTPS" --> TLS
    TLS --> Router
    Router -- "Rutas SPA (/ , /tickets , /kb)" --> StaticAssets
    Router -- "Rutas API (/api/*)" --> HonoAPI
    HonoAPI -- "Lectura de secreto" --> Secrets
    HonoAPI -- "Binding env.DB" --> D1DB
    HonoAPI -. "Telemetría" .-> Obs
```

---

## 4. Modelo de Datos

### 4.1 Diagrama Entidad–Relación (Mermaid)

```mermaid
erDiagram
    USERS {
        INTEGER id PK
        TEXT full_name
        TEXT email UK
        TEXT password_hash
        TEXT role "usuario | tecnico | admin"
        TEXT department
        INTEGER is_active
        TEXT created_at
        TEXT updated_at
    }

    CATEGORIES {
        INTEGER id PK
        TEXT name UK
        TEXT description
        INTEGER is_active
        TEXT created_at
    }

    LOCATIONS {
        INTEGER id PK
        TEXT name UK
        TEXT building
        INTEGER is_active
        TEXT created_at
    }

    TICKETS {
        INTEGER id PK
        TEXT code UK "TK-0001 (Trigger)"
        TEXT title
        TEXT description
        INTEGER category_id FK
        INTEGER location_id FK
        TEXT location_detail
        TEXT priority "critica | alta | media | baja"
        TEXT status "abierto | en_progreso | en_espera | resuelto | cerrado"
        INTEGER requester_id FK
        INTEGER assignee_id FK
        INTEGER sla_hours "4 | 8 | 24 | 72"
        TEXT sla_due_at
        TEXT sla_paused_at
        INTEGER sla_paused_seconds
        TEXT resolved_at
        TEXT closed_at
        TEXT created_at
        TEXT updated_at
    }

    TICKET_COMMENTS {
        INTEGER id PK
        INTEGER ticket_id FK
        INTEGER author_id FK
        TEXT body
        INTEGER is_internal "0 publico | 1 nota interna"
        TEXT created_at
    }

    TICKET_EVENTS {
        INTEGER id PK
        INTEGER ticket_id FK
        INTEGER actor_id FK
        TEXT event_type
        TEXT old_value
        TEXT new_value
        TEXT metadata_json
        TEXT created_at
    }

    KB_ARTICLES {
        INTEGER id PK
        TEXT title
        TEXT slug UK
        TEXT summary
        TEXT content
        INTEGER category_id FK
        INTEGER author_id FK
        INTEGER is_published
        INTEGER helpful_yes
        INTEGER helpful_no
        TEXT created_at
        TEXT updated_at
    }

    USERS ||--o{ TICKETS : "solicita (requester_id)"
    USERS ||--o{ TICKETS : "atiende (assignee_id)"
    CATEGORIES ||--o{ TICKETS : "clasifica"
    LOCATIONS ||--o{ TICKETS : "ubica (opcional)"
    TICKETS ||--o{ TICKET_COMMENTS : "contiene"
    USERS ||--o{ TICKET_COMMENTS : "escribe"
    TICKETS ||--o{ TICKET_EVENTS : "registra auditoria"
    USERS ||--o{ TICKET_EVENTS : "ejecuta"
    CATEGORIES ||--o{ KB_ARTICLES : "agrupa"
    USERS ||--o{ KB_ARTICLES : "redacta"
```

### 4.2 Scripts SQL de Migración Versionada
Los scripts SQL ejecutables para Cloudflare D1 se encuentran en:
- **Esquema inicial (tablas, claves foráneas, restricciones `CHECK`, índices y trigger `TK-XXXX`):** [0001_init.sql](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/migrations/0001_init.sql)
- **Datos semilla iniciales (usuarios por rol, categorías, ubicaciones UNSCH y artículos KB):** [0002_seed.sql](file:///c:/Users/usuario/Downloads/UNSCH/SoporTI-MesaAyuda/migrations/0002_seed.sql)

**Decisiones clave del esquema:**
- **Generación atómica de `TK-XXXX` (`RN-03`):** El trigger `trg_tickets_generate_code` asigna `'TK-' || printf('%04d', NEW.id)` inmediatamente tras el `INSERT` en `tickets`, eliminando condiciones de carrera bajo concurrencia (`RNF-08`).
- **Control exacto de SLA con pausa (`RN-01`, `RN-02`):** Se almacenan `sla_hours`, `sla_due_at`, `sla_paused_at` y `sla_paused_seconds`. Al entrar en `en_espera`, se guarda `sla_paused_at`; al reanudar a `en_progreso` o resolver, se suma la duración de la pausa a `sla_paused_seconds` y se desplaza `sla_due_at`.
- **Integridad histórica (`RN-07`):** Todas las claves foráneas hacia `users` y `categories` usan `ON DELETE RESTRICT`, forzando desactivación lógica (`is_active = 0`).

---

## 5. Diseño de la API REST

Todas las rutas responden bajo el prefijo `/api` en formato JSON (`Content-Type: application/json`), salvo la exportación CSV del dashboard.

| Método | Ruta | Rol(es) Permitido(s) | Descripción | RF / RNF |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Verifica disponibilidad del Worker y conectividad con D1 (`soporti-db`). | `RNF-07` |
| `POST` | `/api/auth/login` | Público | Valida credenciales (PBKDF2), emite JWT firmado en cookie `HttpOnly` y devuelve perfil de usuario. | `RF-01`, `RNF-03` |
| `POST` | `/api/auth/logout` | Autenticado | Limpia la cookie de sesión JWT invalidando la sesión en el cliente. | `RF-02` |
| `POST` | `/api/auth/register` | Público | Registra una nueva cuenta con rol fijo `usuario` (auto-registro controlado). | `RF-04` |
| `GET` | `/api/auth/me` | Autenticado | Retorna el usuario autenticado actual y su rol para hidratar la SPA. | `RF-01`, `RF-03` |
| `PATCH` | `/api/auth/password` | Autenticado | Permite cambiar la contraseña validando la clave actual. | `RF-04`, `RNF-03` |
| `GET` | `/api/tickets` | Autenticado | Lista paginada con filtros (`status`, `priority`, `categoryId`, `assignee`, `q`). Si rol es `usuario`, filtra obligatoriamente por sus propios tickets. Incluye indicador de SLA. | `RF-07`, `RF-11`, `RF-16`, `RNF-02` |
| `POST` | `/api/tickets` | `usuario`, `tecnico`, `admin` | Crea un ticket en estado `abierto`, genera `TK-XXXX`, calcula SLA y registra evento `creado`. | `RF-05`, `RF-06`, `RF-26` |
| `GET` | `/api/tickets/:code` | Autenticado | Obtiene detalle, comentarios (ocultando `is_internal=1` si es `usuario`) y línea de tiempo (`ticket_events`). Valida propiedad si es `usuario`. | `RF-07`, `RF-08`, `RF-14`, `RF-26` |
| `POST` | `/api/tickets/:code/assign-self` | `tecnico` | Autoasigna un ticket `abierto` sin técnico asignado y registra evento `asignado`. | `RF-12`, `RF-26` |
| `PATCH` | `/api/tickets/:code/assign` | `admin` | Asigna o reasigna un ticket a un técnico activo y registra evento `asignado`/`reasignado`. | `RF-17`, `RF-26` |
| `PATCH` | `/api/tickets/:code/status` | `tecnico`, `admin`, `usuario`* | Cambia estado validando máquina de estados (`RN-04`), comentario obligatorio en `en_espera`/`resuelto` (`RF-15`) y recalcula pausa SLA (`RN-02`). *`usuario` solo puede confirmar cierre o reabrir desde `resuelto`. | `RF-10`, `RF-13`, `RF-15`, `RF-26` |
| `POST` | `/api/tickets/:code/comments` | Autenticado | Agrega comentario público (o nota interna si es `tecnico`/`admin`) mientras el ticket no esté `cerrado`. | `RF-08`, `RF-14`, `RF-26` |
| `GET` | `/api/kb/articles` | Público / Autenticado | Lista/busca artículos KB por `q` y `categoryId`. Rol `usuario` o visitante solo ve `is_published=1`; `tecnico`/`admin` pueden ver borradores. | `RF-09`, `RF-23`, `RN-08` |
| `GET` | `/api/kb/articles/:slug` | Público / Autenticado | Obtiene el contenido completo de un artículo KB (restringiendo borradores a `tecnico`/`admin`). | `RF-23`, `RN-08` |
| `POST` | `/api/kb/articles` | `tecnico`, `admin` | Crea un nuevo artículo de la base de conocimiento (borrador o publicado). | `RF-24` |
| `PATCH` | `/api/kb/articles/:id` | `tecnico`, `admin` | Edita contenido, categoría o estado de publicación de un artículo KB. | `RF-24` |
| `POST` | `/api/kb/articles/:id/feedback` | Autenticado | Registra voto de utilidad (`helpful: true | false`) sobre un artículo publicado. | `RF-25` |
| `GET` | `/api/categories` | Autenticado | Lista categorías (solo activas para `usuario`; todas con filtro opcional para `admin`/`tecnico`). | `RF-05`, `RF-18` |
| `POST` | `/api/categories` | `admin` | Crea una nueva categoría de soporte. | `RF-18` |
| `PATCH` | `/api/categories/:id` | `admin` | Edita nombre/descripción o activa/desactiva lógicamente una categoría. | `RF-18`, `RN-07` |
| `GET` | `/api/locations` | Autenticado | Lista ubicaciones/ambientes frecuentes de la UNSCH. | `RF-05`, `RF-20` |
| `POST` | `/api/locations` | `admin` | Crea una nueva ubicación en el catálogo UNSCH. | `RF-20` |
| `PATCH` | `/api/locations/:id` | `admin` | Edita o activa/desactiva lógicamente una ubicación. | `RF-20` |
| `GET` | `/api/users` | `admin` | Lista paginada de usuarios con filtro por rol y estado (permite listar técnicos activos). | `RF-17`, `RF-19` |
| `POST` | `/api/users` | `admin` | Crea usuario asignando rol (`usuario`, `tecnico`, `admin`) y contraseña inicial cifrada. | `RF-19` |
| `PATCH` | `/api/users/:id` | `admin` | Actualiza datos, cambia rol o activa/desactiva cuenta (`is_active`). | `RF-19`, `RN-07` |
| `GET` | `/api/dashboard/metrics` | `admin` | Devuelve KPIs filtrables por fecha: totales, conteo por estado/categoría, tiempo promedio de resolución y % cumplimiento SLA. | `RF-21`, `RF-22` |
| `GET` | `/api/dashboard/export` | `admin` | Exporta resumen de tickets e indicadores en archivo CSV (`text/csv`). | `RF-22` |

---

## 6. Diagrama de Secuencia: Registro de un Ticket (`RF-05`, `RF-06`, `RF-09`)

```mermaid
sequenceDiagram
    actor U as Usuario Final
    participant SPA as SPA React (src/client)
    participant API as Hono API (/api/tickets)
    participant MW as Auth + RBAC + Zod
    participant SVC as TicketService
    participant REPO as TicketRepository
    participant D1 as Cloudflare D1 (soporti-db)

    U->>SPA: Completa título y categoría en Nuevo Ticket
    SPA->>API: GET /api/kb/articles?q=...&categoryId=...
    API->>D1: Consulta artículos publicados coincidentes
    D1-->>API: Artículos sugeridos
    API-->>SPA: 200 OK (sugerencias de autoatención RF-09)

    U->>SPA: Completa prioridad, ubicación, descripción y envía
    SPA->>API: POST /api/tickets (Cookie JWT HttpOnly + JSON)
    API->>MW: Verifica JWT, rol permitido y esquema Zod
    alt Token inválido o datos incompletos
        MW-->>SPA: 401 / 400 JSON con errores en español
        SPA-->>U: Muestra mensaje de validación
    else Petición válida
        MW->>SVC: createTicket(payload, currentUser.id)
        SVC->>REPO: Verifica category_id activa (y location_id si aplica)
        REPO->>D1: SELECT id, is_active FROM categories WHERE id = ?
        D1-->>REPO: Categoría válida
        SVC->>SVC: Calcula sla_hours (RN-01) y sla_due_at
        SVC->>REPO: createWithAudit(ticketData, actorId)
        REPO->>D1: db.batch([INSERT tickets, SELECT last_insert_rowid()])
        Note over D1: Trigger trg_tickets_generate_code asigna code TK-0001 atomicamente
        D1-->>REPO: Ticket creado con code TK-0001
        REPO->>D1: INSERT INTO ticket_events (event_type='creado')
        D1-->>REPO: Evento registrado
        REPO-->>SVC: Ticket completo
        SVC-->>API: TicketDto (code: TK-0001, status: abierto, sla_due_at)
        API-->>SPA: 201 Created (JSON)
        SPA-->>U: Muestra confirmación con código TK-0001 y acceso al seguimiento
    end
```

---

## 7. Matriz de Trazabilidad

### 7.1 Trazabilidad de Requisitos Funcionales (`RF-01` – `RF-28`)

| ID RF | Prioridad | Rutas API / Mecanismo | Servicio(s) | Repositorio(s) / Tabla(s) | Vista SPA (`src/client`) |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **RF-01** | Must | `POST /api/auth/login`, `GET /api/auth/me` | `AuthService` | `UserRepository` (`users`) | Pantalla Login |
| **RF-02** | Must | `POST /api/auth/logout` | `AuthService` | — (Cookie HttpOnly) | Barra superior / Menú |
| **RF-03** | Must | `AuthMiddleware`, `RbacMiddleware` | `AuthService` | `UserRepository` (`users`) | Rutas protegidas (`RoleGuard`) |
| **RF-04** | Should | `POST /api/auth/register`, `PATCH /api/auth/password` | `AuthService`, `UserService` | `UserRepository` (`users`) | Registro / Perfil de usuario |
| **RF-05** | Must | `POST /api/tickets`, `GET /api/categories`, `GET /api/locations` | `TicketService`, `CategoryService` | `TicketRepository`, `CategoryRepository`, `LocationRepository` | Formulario Nuevo Ticket |
| **RF-06** | Must | `POST /api/tickets` + Trigger SQL | `TicketService` | `TicketRepository` (`tickets`) | Confirmación de creación |
| **RF-07** | Must | `GET /api/tickets`, `GET /api/tickets/:code` | `TicketService` | `TicketRepository` (`tickets`) | Mis Tickets / Buscador `TK-XXXX` |
| **RF-08** | Must | `GET /api/tickets/:code`, `POST /api/tickets/:code/comments` | `TicketService` | `TicketRepository` (`tickets`, `ticket_comments`, `ticket_events`) | Detalle de Ticket (Línea de tiempo) |
| **RF-09** | Should | `GET /api/kb/articles?q=...` | `KbService` | `KbRepository` (`kb_articles`) | Panel sugerencias en Nuevo Ticket |
| **RF-10** | Should | `PATCH /api/tickets/:code/status` | `TicketService` | `TicketRepository` (`tickets`, `ticket_events`) | Acciones de usuario en Ticket `Resuelto` |
| **RF-11** | Must | `GET /api/tickets` (filtros operativos) | `TicketService` | `TicketRepository` (`tickets`, `categories`, `users`) | Bandeja de Atención Técnica |
| **RF-12** | Must | `POST /api/tickets/:code/assign-self` | `TicketService` | `TicketRepository` (`tickets`, `ticket_events`) | Botón "Tomar ticket" en Bandeja/Detalle |
| **RF-13** | Must | `PATCH /api/tickets/:code/status` | `TicketService` | `TicketRepository` (`tickets`, `ticket_events`) | Selector de transición de estado |
| **RF-14** | Must | `POST /api/tickets/:code/comments`, `GET /api/tickets/:code` | `TicketService` | `TicketRepository` (`ticket_comments`, `ticket_events`) | Pestaña Comentarios / Nota Interna |
| **RF-15** | Should | `PATCH /api/tickets/:code/status` (validación Zod + Servicio) | `TicketService` | `TicketRepository` (`ticket_comments`, `tickets`) | Modal de motivo/solución |
| **RF-16** | Must | `GET /api/tickets`, `GET /api/tickets/:code` | `TicketService` (cálculo SLA) | `TicketRepository` (`tickets`) | Badge SLA (`En tiempo` / `En riesgo` / `Vencido`) |
| **RF-17** | Must | `PATCH /api/tickets/:code/assign`, `GET /api/users?role=tecnico` | `TicketService`, `UserService` | `TicketRepository`, `UserRepository` | Selector de asignación en Detalle/Bandeja |
| **RF-18** | Must | `GET/POST/PATCH /api/categories` | `CategoryService` | `CategoryRepository` (`categories`) | Administración > Categorías |
| **RF-19** | Must | `GET/POST/PATCH /api/users` | `UserService` | `UserRepository` (`users`) | Administración > Usuarios y Roles |
| **RF-20** | Could | `GET/POST/PATCH /api/locations` | `CategoryService` / `LocationService` | `LocationRepository` (`locations`) | Administración > Ubicaciones UNSCH |
| **RF-21** | Must | `GET /api/dashboard/metrics` | `DashboardService` | `DashboardRepository` (`tickets`, `categories`) | Dashboard Gerencial OTI |
| **RF-22** | Could | `GET /api/dashboard/metrics`, `GET /api/dashboard/export` | `DashboardService` | `DashboardRepository` (`tickets`, `categories`) | Filtros de fecha y botón Exportar CSV |
| **RF-23** | Must | `GET /api/kb/articles`, `GET /api/kb/articles/:slug` | `KbService` | `KbRepository` (`kb_articles`, `categories`) | Portal Base de Conocimiento |
| **RF-24** | Must | `POST /api/kb/articles`, `PATCH /api/kb/articles/:id` | `KbService` | `KbRepository` (`kb_articles`) | Editor de Artículos KB |
| **RF-25** | Could | `POST /api/kb/articles/:id/feedback` | `KbService` | `KbRepository` (`kb_articles`) | Botón "¿Te fue útil? Sí / No" |
| **RF-26** | Must | Transversal en creación, asignación, estado y comentarios | `TicketService` | `TicketRepository` (`ticket_events`) | Historial cronológico del ticket |
| **RF-27** | Could | Extensión futura vía `ctx.waitUntil()` / alertas in-app | `TicketService` (hook post-evento) | `ticket_events` | Campana/indicador opcional |
| **RF-28** | Won't | Excluido explícitamente de la arquitectura v1.0 | — | — | — |

### 7.2 Trazabilidad de Requisitos No Funcionales (`RNF-01` – `RNF-10` — ISO/IEC 25010)

| ID RNF | Categoría ISO/IEC 25010 | Mecanismo Arquitectónico y Componente Responsable |
| :--- | :--- | :--- |
| **RNF-01** | Eficiencia de desempeño (Comportamiento temporal) | Despliegue en la red edge de Cloudflare, SPA en `env.ASSETS`, API Hono ligera y conexión directa por binding `env.DB` hacia D1. |
| **RNF-02** | Eficiencia de desempeño (Utilización de recursos) | Paginación obligatoria (`limit`/`offset`) en `TicketRepository` y `UserRepository`, índices SQL en `0001_init.sql` y consultas de agregación directa en `DashboardRepository`. |
| **RNF-03** | Seguridad (Confidencialidad) | `AuthService` implementa PBKDF2-SHA256 (100,000 iteraciones, salt aleatorio 16 bytes) sobre Web Crypto API; tráfico HTTPS/TLS forzado por Cloudflare. |
| **RNF-04** | Seguridad (Control de acceso e Integridad) | `AuthMiddleware` (JWT en cookie `HttpOnly`, `SameSite=Lax`, `Secure`), `RbacMiddleware`, validación Zod (`>= 4.5.0`), `timingSafeEqual` y consultas SQL 100% parametrizadas en `repositories/`. |
| **RNF-05** | Usabilidad (Operabilidad y Estética) | Frontend SPA en `src/client` con Tailwind CSS (*mobile-first*, 360 px a 1920 px), interfaz 100% en español basada en prototipos Stitch y mensajes de error JSON normalizados por `ErrorHandler`. |
| **RNF-06** | Usabilidad (Capacidad de aprendizaje) | Flujo guiado en la vista `Nuevo Ticket`, catálogos pre-cargados (`0002_seed.sql`) y sugerencias automáticas de KB (`RF-09`) antes de enviar. |
| **RNF-07** | Fiabilidad (Disponibilidad y Tolerancia a fallos) | Ejecución serverless distribuida en Cloudflare Workers, manejo centralizado `try/catch` en Hono (`ErrorHandler`) sin `passThroughOnException()` y endpoint `/api/health`. |
| **RNF-08** | Fiabilidad (Recuperabilidad e Integridad) | Claves foráneas `RESTRICT`/`CASCADE` en `0001_init.sql`, trigger atómico `trg_tickets_generate_code` + `db.batch()` en `TicketRepository`, y migraciones versionadas en `/migrations`. |
| **RNF-09** | Mantenibilidad (Modularidad y Capacidad de prueba) | Separación estricta `routes / middlewares / services / repositories`, tipos `Env` generados con `wrangler types`, logs JSON estructurados y suite en `/tests` con `@cloudflare/vitest-plugin`. |
| **RNF-10** | Portabilidad (Adaptabilidad e Instalabilidad) | Estándares web modernos en SPA (React/Vite) y configuración declarativa reproducible en `wrangler.jsonc` para despliegue en plan Free de Cloudflare. |
