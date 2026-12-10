export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("Content-Type") || "";
  if (!response.ok) {
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as {
        error?: { code?: string; message?: string; details?: Array<{ message?: string }> };
      };
      const detailMsg = payload.error?.details?.[0]?.message;
      throw new ApiError(
        response.status,
        payload.error?.code || "API_ERROR",
        detailMsg || payload.error?.message || "No se pudo completar la operación.",
      );
    }
    throw new ApiError(response.status, "HTTP_ERROR", "Error de comunicación con el servidor.");
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
