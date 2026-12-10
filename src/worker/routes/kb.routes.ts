import { Hono } from "hono";
import { z } from "zod";
import { authMiddleware, optionalAuthMiddleware } from "../middlewares/auth.ts";
import { requireRole } from "../middlewares/rbac.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { KbRepository } from "../repositories/kb.repository.ts";
import { KbService } from "../services/kb.service.ts";
import type { AppBindings } from "../types.ts";

const listKbSchema = z.object({
  q: z.string().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

const createArticleSchema = z.object({
  title: z.string().min(5, "El título debe tener al menos 5 caracteres.").max(180),
  summary: z.string().min(10, "El resumen debe tener al menos 10 caracteres.").max(320),
  content: z.string().min(20, "El contenido paso a paso es obligatorio.").max(15000),
  categoryId: z.coerce.number().int().positive("Selecciona una categoría."),
  isPublished: z.boolean().default(true),
});

const updateArticleSchema = z.object({
  title: z.string().min(5).max(180).optional(),
  summary: z.string().min(10).max(320).optional(),
  content: z.string().min(20).max(15000).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  isPublished: z.boolean().optional(),
});

const feedbackSchema = z.object({
  helpful: z.boolean(),
});

function buildKbService(env: Env): KbService {
  return new KbService(new KbRepository(env.DB), new CategoryRepository(env.DB));
}

export const kbRoutes = new Hono<AppBindings>();

kbRoutes.get("/articles", optionalAuthMiddleware, async (c) => {
  const query = listKbSchema.parse(c.req.query());
  const service = buildKbService(c.env);
  const result = await service.listArticles(query, c.get("optionalUser"));
  return c.json(result);
});

kbRoutes.get("/articles/:slug", optionalAuthMiddleware, async (c) => {
  const slug = c.req.param("slug") ?? "";
  const service = buildKbService(c.env);
  const article = await service.getBySlug(slug, c.get("optionalUser"));
  return c.json({ article });
});

kbRoutes.post(
  "/articles",
  authMiddleware,
  requireRole("tecnico", "admin"),
  async (c) => {
    const body = createArticleSchema.parse(await c.req.json());
    const service = buildKbService(c.env);
    const article = await service.createArticle(body, c.get("user"));
    return c.json({ article }, 201);
  },
);

kbRoutes.patch(
  "/articles/:id",
  authMiddleware,
  requireRole("tecnico", "admin"),
  async (c) => {
    const id = z.coerce.number().int().positive().parse(c.req.param("id"));
    const body = updateArticleSchema.parse(await c.req.json());
    const service = buildKbService(c.env);
    const article = await service.updateArticle(id, body);
    return c.json({ article });
  },
);

kbRoutes.post("/articles/:id/feedback", authMiddleware, async (c) => {
  const id = z.coerce.number().int().positive().parse(c.req.param("id"));
  const body = feedbackSchema.parse(await c.req.json());
  const service = buildKbService(c.env);
  const article = await service.recordFeedback(id, body.helpful);
  return c.json({ article });
});
