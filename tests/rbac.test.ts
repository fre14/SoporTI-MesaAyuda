import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { handleAppError } from "../src/worker/middlewares/error-handler.ts";
import { requireRole } from "../src/worker/middlewares/rbac.ts";
import type { AppBindings, UserRole } from "../src/worker/types.ts";

function buildTestApp(simulatedRole: UserRole | null) {
  const app = new Hono<AppBindings>();
  app.onError(handleAppError);

  app.use("*", async (c, next) => {
    if (simulatedRole) {
      c.set("user", {
        id: 1,
        fullName: "Prueba Rol",
        email: "prueba@unsch.edu.pe",
        role: simulatedRole,
        department: "UNSCH",
        isActive: true,
      });
    }
    await next();
  });

  app.get("/admin-only", requireRole("admin"), (c) => c.json({ ok: true }));
  app.get("/staff-only", requireRole("tecnico", "admin"), (c) => c.json({ ok: true }));
  app.get("/any-auth", requireRole("usuario", "tecnico", "admin"), (c) => c.json({ ok: true }));

  return app;
}

describe("Reglas RBAC por rol (RF-03 / RN-06)", () => {
  it("rechaza con 401 si no hay usuario autenticado", async () => {
    const app = buildTestApp(null);
    const res = await app.request("/any-auth");
    expect(res.status).toBe(401);
  });

  it("permite a usuario solo rutas habilitadas para su rol y bloquea staff/admin con 403", async () => {
    const app = buildTestApp("usuario");
    expect((await app.request("/any-auth")).status).toBe(200);
    expect((await app.request("/staff-only")).status).toBe(403);
    expect((await app.request("/admin-only")).status).toBe(403);
  });

  it("permite a técnico rutas de soporte pero bloquea rutas exclusivas de admin con 403", async () => {
    const app = buildTestApp("tecnico");
    expect((await app.request("/any-auth")).status).toBe(200);
    expect((await app.request("/staff-only")).status).toBe(200);
    expect((await app.request("/admin-only")).status).toBe(403);
  });

  it("permite a admin acceder a todos los niveles", async () => {
    const app = buildTestApp("admin");
    expect((await app.request("/any-auth")).status).toBe(200);
    expect((await app.request("/staff-only")).status).toBe(200);
    expect((await app.request("/admin-only")).status).toBe(200);
  });
});
