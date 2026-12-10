import type { Context, Next } from "hono";
import type { AppBindings, UserRole } from "../types.ts";
import { AppError } from "./error-handler.ts";

export function requireRole(...allowedRoles: UserRole[]) {
  return async (c: Context<AppBindings>, next: Next): Promise<void> => {
    const user = c.get("user");
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Debes iniciar sesión para continuar.");
    }

    if (!allowedRoles.includes(user.role)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "No tienes permisos para realizar esta acción.",
      );
    }

    await next();
  };
}
