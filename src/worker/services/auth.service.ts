import { AppError } from "../middlewares/error-handler.ts";
import { UserRepository, type UserRecord } from "../repositories/user.repository.ts";
import type { AuthUser, UserRole } from "../types.ts";

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;
const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 horas

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
  exp: number;
  iat: number;
}

export function getJwtSecret(env: Env): string {
  const secret = (env as unknown as Record<string, unknown>).JWT_SECRET;
  if (typeof secret === "string" && secret.trim().length >= 16) {
    return secret;
  }
  throw new AppError(
    500,
    "MISSING_JWT_SECRET",
    "La configuración de seguridad del servidor está incompleta.",
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  if (clean.length % 2 !== 0) {
    throw new Error("Hex inválido.");
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function derivePbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    HASH_BYTES * 8,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

/**
 * Comparación en tiempo constante (evita ataques de temporización).
 * Usa crypto.subtle.timingSafeEqual del runtime de Cloudflare Workers y,
 * si no existe (por ejemplo en Node durante las pruebas), una comparación XOR equivalente.
 */
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (x: ArrayBufferView, y: ArrayBufferView) => boolean;
  };
  if (typeof subtle.timingSafeEqual === "function") {
    return subtle.timingSafeEqual(a, b);
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") {
    return false;
  }

  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  const salt = hexToBytes(parts[2]);
  const expectedBytes = hexToBytes(parts[3]);
  const actualBytes = await derivePbkdf2(password, salt, iterations);

  if (actualBytes.length !== expectedBytes.length) {
    return false;
  }
  return constantTimeEqual(actualBytes, expectedBytes);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signJwtToken(user: AuthUser, secret: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    } satisfies JwtPayload),
  );
  const unsigned = `${header}.${payload}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(unsigned),
  );
  return `${unsigned}.${base64UrlEncode(new Uint8Array(signature))}`;
}

export async function verifyJwtToken(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  try {
    const [headerB64, payloadB64, signatureB64] = parts;
    const unsigned = `${headerB64}.${payloadB64}`;
    const key = await importHmacKey(secret);
    const expectedSig = new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(unsigned)),
    );
    const providedSig = base64UrlDecode(signatureB64);

    if (expectedSig.length !== providedSig.length) {
      return null;
    }
    if (!constantTimeEqual(expectedSig, providedSig)) {
      return null;
    }

    const payloadJson = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const payload = JSON.parse(payloadJson) as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || !payload.exp || payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly env: Env,
  ) {}

  async login(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const found = await this.userRepo.findByEmail(email);
    if (!found || !found.isActive) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }

    const valid = await verifyPassword(password, found.passwordHash);
    if (!valid) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
    }

    const user: AuthUser = {
      id: found.id,
      fullName: found.fullName,
      email: found.email,
      role: found.role,
      department: found.department,
      isActive: found.isActive,
    };

    const token = await signJwtToken(user, getJwtSecret(this.env));
    return { user, token };
  }

  async register(input: {
    fullName: string;
    email: string;
    password: string;
    department?: string;
  }): Promise<{ user: UserRecord; token: string }> {
    const existing = await this.userRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, "EMAIL_EXISTS", "Ya existe una cuenta registrada con ese correo.");
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepo.create({
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      role: "usuario",
      department: input.department ?? null,
    });

    const token = await signJwtToken(created, getJwtSecret(this.env));
    return { user: created, token };
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new AppError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    }

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(400, "INVALID_CURRENT_PASSWORD", "La contraseña actual no es correcta.");
    }

    const nextHash = await hashPassword(newPassword);
    await this.userRepo.updatePasswordHash(userId, nextHash);
  }
}
