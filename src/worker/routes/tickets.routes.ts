import { Hono } from "hono";
import { z } from "zod";
import { authMiddleware } from "../middlewares/auth.ts";
import { requireRole } from "../middlewares/rbac.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { LocationRepository } from "../repositories/location.repository.ts";
import { TicketRepository } from "../repositories/ticket.repository.ts";
import { UserRepository } from "../repositories/user.repository.ts";
import { TicketService } from "../services/ticket.service.ts";
import type { AppBindings } from "../types.ts";

const createTicketSchema = z.object({
  title: z.string().min(5, "El título debe tener al menos 5 caracteres.").max(180),
  description: z.string().min(10, "La descripción debe detallar el problema (mín. 10 caracteres).").max(4000),
  categoryId: z.coerce.number().int().positive("Selecciona una categoría válida."),
  locationId: z.coerce.number().int().positive().nullable().optional(),
  locationDetail: z.string().min(3, "Indica la ubicación o ambiente exacto.").max(180),
  priority: z.enum(["critica", "alta", "media", "baja"]),
});

const listQuerySchema = z.object({
  assignee: z.enum(["unassigned", "mine", "all"]).optional(),
  status: z.enum(["abierto", "en_progreso", "en_espera", "resuelto", "cerrado"]).optional(),
  priority: z.enum(["critica", "alta", "media", "baja"]).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  q: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const assignSchema = z.object({
  assigneeId: z.coerce.number().int().positive("Selecciona un técnico válido."),
});

const statusSchema = z.object({
  status: z.enum(["abierto", "en_progreso", "en_espera", "resuelto", "cerrado"]),
  comment: z.string().max(2000).optional(),
});

const commentSchema = z.object({
  body: z.string().min(2, "Escribe un comentario válido.").max(3000),
  isInternal: z.boolean().optional().default(false),
});

function buildTicketService(env: Env): TicketService {
  return new TicketService(
    new TicketRepository(env.DB),
    new CategoryRepository(env.DB),
    new LocationRepository(env.DB),
    new UserRepository(env.DB),
  );
}

export const ticketsRoutes = new Hono<AppBindings>();

ticketsRoutes.use("*", authMiddleware);

ticketsRoutes.get("/", async (c) => {
  const query = listQuerySchema.parse(c.req.query());
  const service = buildTicketService(c.env);
  const result = await service.listTickets(query, c.get("user"));
  return c.json(result);
});

ticketsRoutes.post("/", async (c) => {
  const body = createTicketSchema.parse(await c.req.json());
  const service = buildTicketService(c.env);
  const ticket = await service.createTicket(body, c.get("user"));
  return c.json({ ticket }, 201);
});

ticketsRoutes.get("/:code", async (c) => {
  const code = c.req.param("code");
  const service = buildTicketService(c.env);
  const ticket = await service.getTicketDetail(code, c.get("user"));
  return c.json({ ticket });
});

ticketsRoutes.post("/:code/assign-self", requireRole("tecnico", "admin"), async (c) => {
  const code = c.req.param("code") ?? "";
  const service = buildTicketService(c.env);
  const ticket = await service.assignSelf(code, c.get("user"));
  return c.json({ ticket });
});

ticketsRoutes.patch("/:code/assign", requireRole("admin"), async (c) => {
  const code = c.req.param("code") ?? "";
  const body = assignSchema.parse(await c.req.json());
  const service = buildTicketService(c.env);
  const ticket = await service.assignByAdmin(code, body.assigneeId, c.get("user"));
  return c.json({ ticket });
});

ticketsRoutes.patch("/:code/status", async (c) => {
  const code = c.req.param("code");
  const body = statusSchema.parse(await c.req.json());
  const service = buildTicketService(c.env);
  const ticket = await service.changeStatus(code, body, c.get("user"));
  return c.json({ ticket });
});

ticketsRoutes.post("/:code/comments", async (c) => {
  const code = c.req.param("code");
  const body = commentSchema.parse(await c.req.json());
  const service = buildTicketService(c.env);
  const comment = await service.addComment(code, body, c.get("user"));
  return c.json({ comment }, 201);
});
