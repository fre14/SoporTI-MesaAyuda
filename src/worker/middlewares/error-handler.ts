import type { Context, Next } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";
import type { AppBindings } from "../types.ts";

export class AppError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    status: ContentfulStatusCode,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function requestLogger(c: Context<AppBindings>, next: Next): Promise<void> {
  const requestId = crypto.randomUUID();
  c.set("requestId", requestId);
  const start = Date.now();

  await next();

  const durationMs = Date.now() - start;
  console.log(
    JSON.stringify({
      level: "info",
      requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs,
    }),
  );
}

export function handleAppError(err: Error, c: Context<AppBindings>): Response {
  const requestId = c.get("requestId") || "unknown";

  if (err instanceof AppError) {
    return c.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details ?? null,
          requestId,
        },
      },
      err.status,
    );
  }

  if (err instanceof ZodError) {
    return c.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Los datos enviados no son válidos.",
          details: err.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
          requestId,
        },
      },
      400,
    );
  }

  console.error(
    JSON.stringify({
      level: "error",
      requestId,
      path: c.req.path,
      method: c.req.method,
      message: err instanceof Error ? err.message : String(err),
    }),
  );

  return c.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocurrió un error interno en el servidor.",
        requestId,
      },
    },
    500,
  );
}
