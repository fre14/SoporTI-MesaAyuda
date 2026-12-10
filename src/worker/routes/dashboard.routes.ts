import { Hono } from "hono";
import { z } from "zod";
import { authMiddleware } from "../middlewares/auth.ts";
import { requireRole } from "../middlewares/rbac.ts";
import { DashboardRepository } from "../repositories/dashboard.repository.ts";
import { DashboardService } from "../services/dashboard.service.ts";
import type { AppBindings } from "../types.ts";

const dateFilterSchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (YYYY-MM-DD).")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (YYYY-MM-DD).")
    .optional(),
});

export const dashboardRoutes = new Hono<AppBindings>();

dashboardRoutes.use("*", authMiddleware, requireRole("admin"));

dashboardRoutes.get("/metrics", async (c) => {
  const query = dateFilterSchema.parse(c.req.query());
  const service = new DashboardService(new DashboardRepository(c.env.DB));
  const metrics = await service.getMetrics(query.from, query.to);
  return c.json({ metrics });
});

dashboardRoutes.get("/export", async (c) => {
  const query = dateFilterSchema.parse(c.req.query());
  const service = new DashboardService(new DashboardRepository(c.env.DB));
  const csv = await service.exportCsv(query.from, query.to);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="soporti-reporte-tickets.csv"',
    },
  });
});
