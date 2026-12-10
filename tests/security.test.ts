import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signJwtToken,
  verifyJwtToken,
  verifyPassword,
} from "../src/worker/services/auth.service.ts";
import type { AuthUser } from "../src/worker/types.ts";

const TEST_SECRET = "test-secret-key-soporti-unsch-2026";

const sampleUser: AuthUser = {
  id: 2,
  fullName: "Carlos Mendoza Quispe",
  email: "tecnico@unsch.edu.pe",
  role: "tecnico",
  department: "OTI",
  isActive: true,
};

describe("Seguridad: PBKDF2 y JWT (Web Crypto)", () => {
  it("genera hashes PBKDF2-SHA256 con salt único y verifica contraseñas válidas e inválidas", async () => {
    const hash1 = await hashPassword("SoporTI2026!");
    const hash2 = await hashPassword("SoporTI2026!");

    expect(hash1).toMatch(/^pbkdf2_sha256\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(hash1).not.toBe(hash2);

    expect(await verifyPassword("SoporTI2026!", hash1)).toBe(true);
    expect(await verifyPassword("SoporTI2026!", hash2)).toBe(true);
    expect(await verifyPassword("ClaveIncorrecta", hash1)).toBe(false);
    expect(await verifyPassword("SoporTI2026!", "formato-invalido")).toBe(false);
  });

  it("verifica correctamente el hash semilla de 0002_seed.sql", async () => {
    const seedAdminHash =
      "pbkdf2_sha256$100000$ed762ca2c06d2a3c82fcf41a57463c14$0d7f3a4111c6b71bfbc962353da838f256f280c9242ba2bdb48ee924cce56ad7";
    expect(await verifyPassword("SoporTI2026!", seedAdminHash)).toBe(true);
    expect(await verifyPassword("otra-clave", seedAdminHash)).toBe(false);
  });

  it("firma y verifica JWT HMAC-SHA256 y rechaza tokens alterados o con secreto distinto", async () => {
    const token = await signJwtToken(sampleUser, TEST_SECRET);
    expect(token.split(".")).toHaveLength(3);

    const payload = await verifyJwtToken(token, TEST_SECRET);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe(sampleUser.id);
    expect(payload?.email).toBe(sampleUser.email);
    expect(payload?.role).toBe("tecnico");

    // Secreto inválido
    expect(await verifyJwtToken(token, "otro-secreto-diferente-12345")).toBeNull();

    // Token manipulado
    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.AAAA${parts[2].slice(4)}`;
    expect(await verifyJwtToken(tampered, TEST_SECRET)).toBeNull();
  });
});
