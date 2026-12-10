import { Hono } from "hono";
import { z } from "zod";
import { authMiddleware, optionalAuthMiddleware } from "../middlewares/auth.ts";
import { requireRole } from "../middlewares/rbac.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { LocationRepository } from "../repositories/location.repository.ts";
import { UserRepository } from "../repositories/user.repository.ts";
import { CategoryService, LocationService, UserService } from "../services/admin.service.ts";
import type { AppBindings } from "../types.ts";

const createCategorySchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres.").max(100),
  description: z.string().max(300).nullable().optional(),
});

const updateCategorySchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().max(300).nullable().optional(),
  isActive: z.boolean().optional(),
});

const createLocationSchema = z.object({
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres.").max(120),
  building: z.string().max(120).nullable().optional(),
});

const updateLocationSchema = z.object({
  name: z.string().min(3).max(120).optional(),
  building: z.string().max(120).nullable().optional(),
  isActive: z.boolean().optional(),
});

const listUsersSchema = z.object({
  role: z.enum(["usuario", "tecnico", "admin"]).optional(),
  isActive: z
    .enum(["true", "false", "1", "0"])
    .transform((v) => v === "true" || v === "1")
    .optional(),
  q: z.string().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

const createUserSchema = z.object({
  fullName: z.string().min(3, "El nombre completo es obligatorio.").max(120),
  email: z.string().email("Correo inválido."),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(100),
  role: z.enum(["usuario", "tecnico", "admin"]),
  department: z.string().max(120).nullable().optional(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(3).max(120).optional(),
  role: z.enum(["usuario", "tecnico", "admin"]).optional(),
  department: z.string().max(120).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const categoriesRoutes = new Hono<AppBindings>();

categoriesRoutes.get("/", optionalAuthMiddleware, async (c) => {
  const user = c.get("optionalUser");
  const includeAll =
    user !== null && (user.role === "admin" || user.role === "tecnico") && c.req.query("all") === "1";
  const service = new CategoryService(new CategoryRepository(c.env.DB));
  const items = await service.list(!includeAll);
  return c.json({ items });
});

categoriesRoutes.post("/", authMiddleware, requireRole("admin"), async (c) => {
  const body = createCategorySchema.parse(await c.req.json());
  const service = new CategoryService(new CategoryRepository(c.env.DB));
  const category = await service.create(body);
  return c.json({ category }, 201);
});

categoriesRoutes.patch("/:id", authMiddleware, requireRole("admin"), async (c) => {
  const id = z.coerce.number().int().positive().parse(c.req.param("id"));
  const body = updateCategorySchema.parse(await c.req.json());
  const service = new CategoryService(new CategoryRepository(c.env.DB));
  const category = await service.update(id, body);
  return c.json({ category });
});

export const locationsRoutes = new Hono<AppBindings>();

locationsRoutes.use("*", authMiddleware);

locationsRoutes.get("/", async (c) => {
  const user = c.get("user");
  const includeAll = user.role === "admin" && c.req.query("all") === "1";
  const service = new LocationService(new LocationRepository(c.env.DB));
  const items = await service.list(!includeAll);
  return c.json({ items });
});

locationsRoutes.post("/", requireRole("admin"), async (c) => {
  const body = createLocationSchema.parse(await c.req.json());
  const service = new LocationService(new LocationRepository(c.env.DB));
  const location = await service.create(body);
  return c.json({ location }, 201);
});

locationsRoutes.patch("/:id", requireRole("admin"), async (c) => {
  const id = z.coerce.number().int().positive().parse(c.req.param("id"));
  const body = updateLocationSchema.parse(await c.req.json());
  const service = new LocationService(new LocationRepository(c.env.DB));
  const location = await service.update(id, body);
  return c.json({ location });
});

export const usersRoutes = new Hono<AppBindings>();

usersRoutes.use("*", authMiddleware, requireRole("admin"));

usersRoutes.get("/", async (c) => {
  const query = listUsersSchema.parse(c.req.query());
  const service = new UserService(new UserRepository(c.env.DB));
  const result = await service.listUsers(query);
  return c.json(result);
});

usersRoutes.post("/", async (c) => {
  const body = createUserSchema.parse(await c.req.json());
  const service = new UserService(new UserRepository(c.env.DB));
  const user = await service.createUser(body);
  return c.json({ user }, 201);
});

usersRoutes.patch("/:id", async (c) => {
  const id = z.coerce.number().int().positive().parse(c.req.param("id"));
  const body = updateUserSchema.parse(await c.req.json());
  const service = new UserService(new UserRepository(c.env.DB));
  const user = await service.updateUser(id, body, c.get("user").id);
  return c.json({ user });
});
