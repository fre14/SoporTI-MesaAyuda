import type { Context, Next } from "hono";
import { getCookie } from "hono/cookie";
import type { AppBindings, AuthUser } from "../types.ts";
import { AppError } from "./error-handler.ts";
import { verifyJwtToken, getJwtSecret } from "../services/auth.service.ts";
import { UserRepository } from "../repositories/user.repository.ts";

export const AUTH_COOKIE_NAME = "soporti_token";

async function resolveUserFromCookie(c: Context<AppBindings>): Promise<AuthUser | null> {
  const token = getCookie(c, AUTH_COOKIE_NAME);
  if (!token) {
    return null;
  }

  const secret = getJwtSecret(c.env);
  const payload = await verifyJwtToken(token, secret);
  if (!payload) {
    return null;
  }

  const userRepo = new UserRepository(c.env.DB);
  const user = await userRepo.findById(payload.sub);
  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    department: user.department,
    isActive: user.isActive,
  };
}

export async function authMiddleware(c: Context<AppBindings>, next: Next): Promise<void> {
  const user = await resolveUserFromCookie(c);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Debes iniciar sesión para continuar.");
  }

  c.set("user", user);
  c.set("optionalUser", user);
  await next();
}

export async function optionalAuthMiddleware(
  c: Context<AppBindings>,
  next: Next,
): Promise<void> {
  const user = await resolveUserFromCookie(c);
  c.set("optionalUser", user);
  if (user) {
    c.set("user", user);
  }
  await next();
}
