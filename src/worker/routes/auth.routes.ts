import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { AUTH_COOKIE_NAME, authMiddleware } from "../middlewares/auth.ts";
import { UserRepository } from "../repositories/user.repository.ts";
import { AuthService } from "../services/auth.service.ts";
import type { AppBindings } from "../types.ts";

const loginSchema = z.object({
  email: z.string().email("Ingresa un correo electrónico válido."),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

const registerSchema = z.object({
  fullName: z.string().min(3, "El nombre completo debe tener al menos 3 caracteres.").max(120),
  email: z.string().email("Ingresa un correo electrónico válido."),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(100),
  department: z.string().max(120).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Ingresa tu contraseña actual."),
  newPassword: z.string().min(8, "La nueva contraseña debe tener al menos 8 caracteres.").max(100),
});

export const authRoutes = new Hono<AppBindings>();

authRoutes.post("/login", async (c) => {
  const body = loginSchema.parse(await c.req.json());
  const service = new AuthService(new UserRepository(c.env.DB), c.env);
  const { user, token } = await service.login(body.email, body.password);

  const isHttps = new URL(c.req.url).protocol === "https:";
  setCookie(c, AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return c.json({ user });
});

authRoutes.post("/register", async (c) => {
  const body = registerSchema.parse(await c.req.json());
  const service = new AuthService(new UserRepository(c.env.DB), c.env);
  const { user, token } = await service.register(body);

  const isHttps = new URL(c.req.url).protocol === "https:";
  setCookie(c, AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return c.json({ user }, 201);
});

authRoutes.post("/logout", (c) => {
  deleteCookie(c, AUTH_COOKIE_NAME, { path: "/" });
  return c.json({ message: "Sesión cerrada correctamente." });
});

authRoutes.get("/me", authMiddleware, (c) => {
  return c.json({ user: c.get("user") });
});

authRoutes.patch("/password", authMiddleware, async (c) => {
  const body = changePasswordSchema.parse(await c.req.json());
  const user = c.get("user");
  const service = new AuthService(new UserRepository(c.env.DB), c.env);
  await service.changePassword(user.id, body.currentPassword, body.newPassword);
  return c.json({ message: "Contraseña actualizada correctamente." });
});
