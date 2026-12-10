# SoporTI – Mesa de Ayuda TI (OTI · UNSCH)

Sistema libre (no es comercio electrónico) de mesa de ayuda para la Oficina de Tecnologías de la Información de la Universidad Nacional de San Cristóbal de Huamanga. Construido de principio a fin con un agente de IA (Google Antigravity) y extensiones (Stitch y Cloudflare), como Examen Final del curso **IS488 – Laboratorio de Arquitectura de Software**.

- **Sistema en línea:** https://soporti-app.creative-pedestrian.workers.dev
- **Alumno:** Bonilla Rey, Fredy Arturo (27220129)
- **Docente:** Richard Zapata Casaverde

## Qué hace

| Rol | Funciones principales |
| --- | --- |
| Usuario (estudiante, docente, administrativo) | Registra tickets con categoría, prioridad y ubicación; sigue su ticket por código `TK-0001`; consulta la base de conocimiento |
| Técnico | Bandeja con filtros y semáforo de SLA; se autoasigna tickets; cambia estados; comentarios y notas internas |
| Administrador (jefe de OTI) | Asigna tickets, gestiona usuarios, categorías y ubicaciones; dashboard con indicadores y cumplimiento de SLA |

SLA por prioridad: Crítica 4 h · Alta 8 h · Media 24 h · Baja 72 h (el reloj se pausa en *En espera*).

Cuentas de prueba (contraseña `SoporTI2026!`): `admin@unsch.edu.pe`, `tecnico@unsch.edu.pe`, `usuario@unsch.edu.pe`.

## Arquitectura

Monolito modular **serverless en el edge**: un único Cloudflare Worker sirve la SPA y la API REST.

```
Navegador (SPA React + Vite + Tailwind)
        │ HTML/JS/CSS          │ JSON /api/*
        ▼                      ▼
Cloudflare Worker "soporti-app"
  Static Assets │ Middlewares (JWT HttpOnly, RBAC, Zod, errores)
                │ Rutas REST (Hono)
                │ Servicios (Auth PBKDF2, Tickets + SLA, KB, Dashboard)
                │ Repositorios (SQL parametrizado)
                ▼
        Cloudflare D1 "soporti-db" (SQLite)
```

Detalle completo en [`docs/02-arquitectura-diseno.md`](docs/02-arquitectura-diseno.md).

## Ciclo de vida (un commit por fase)

| Fase | Entregable |
| --- | --- |
| 1. Análisis | [`docs/01-analisis-requisitos.md`](docs/01-analisis-requisitos.md): 28 RF (MoSCoW), 10 RNF (ISO/IEC 25010), historias de usuario, reglas de negocio, casos de uso |
| 2. Diseño | [`docs/02-arquitectura-diseno.md`](docs/02-arquitectura-diseno.md) + [`migrations/`](migrations/): componentes, despliegue, E-R, 28 endpoints, trazabilidad |
| 3. Prototipado | [`docs/03-prototipos.md`](docs/03-prototipos.md), [`docs/prototipos/`](docs/prototipos/) y [`DESIGN.md`](DESIGN.md): 7 pantallas generadas con Stitch (MCP) |
| 4. Implementación | [`src/worker`](src/worker) (Hono + D1) y [`src/client`](src/client) (React + Vite + Tailwind) |
| 5. Pruebas | [`tests/`](tests/): 17/17 unitarias (Vitest) y 11/11 de integración de la API |
| 6. Despliegue | [`scripts/`](scripts/) y [`docs/evidencias/`](docs/evidencias/): Cloudflare Workers + D1 |

## Ejecutar en local

```bash
npm install
echo JWT_SECRET=una-clave-local-de-al-menos-16-caracteres > .dev.vars
npm run db:migrate:local
npm run dev:wrangler      # http://127.0.0.1:8787
npm test                  # pruebas unitarias
npm run test:smoke        # pruebas de integración contra el Worker local
```

## Desplegar en Cloudflare

- Con sesión iniciada: `DESPLEGAR-CLOUDFLARE.bat` (`wrangler login`, D1, migraciones remotas, build, deploy y `JWT_SECRET` como secreto).
- Sin sesión: `DESPLEGAR-TEMPORAL.bat` (`wrangler deploy --temporary`; D1 se aprovisiona sola y el Worker carga el esquema y la semilla en su primera petición mediante `src/worker/bootstrap.ts`).
