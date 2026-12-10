import { Hono } from "hono";
import { handleAppError, requestLogger } from "./middlewares/error-handler.ts";
import {
  categoriesRoutes,
  locationsRoutes,
  usersRoutes,
} from "./routes/admin.routes.ts";
import { authRoutes } from "./routes/auth.routes.ts";
import { dashboardRoutes } from "./routes/dashboard.routes.ts";
import { kbRoutes } from "./routes/kb.routes.ts";
import { ticketsRoutes } from "./routes/tickets.routes.ts";
import type { AppBindings } from "./types.ts";
import { ensureDatabase } from "./bootstrap.ts";

const app = new Hono<AppBindings>();

app.use("/api/*", requestLogger);
app.use("/api/*", async (c, next) => {
  await ensureDatabase(c.env.DB);
  await next();
});
app.onError(handleAppError);

app.get("/api/health", async (c) => {
  try {
    await c.env.DB.prepare("SELECT 1 AS ok").first();
    return c.json({ status: "ok", service: "soporti-app", database: "connected" });
  } catch {
    return c.json({ status: "degraded", service: "soporti-app", database: "error" }, 503);
  }
});

app.route("/api/auth", authRoutes);
app.route("/api/tickets", ticketsRoutes);
app.route("/api/kb", kbRoutes);
app.route("/api/categories", categoriesRoutes);
app.route("/api/locations", locationsRoutes);
app.route("/api/users", usersRoutes);
app.route("/api/dashboard", dashboardRoutes);

app.all("/api/*", (c) => {
  return c.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "Recurso API no encontrado.",
      },
    },
    404,
  );
});

app.all("*", (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
