import { describe, expect, it } from "vitest";
import {
  ALLOWED_TRANSITIONS,
  getAllowedTransitionsForActor,
} from "../src/worker/services/sla.ts";

describe("Máquina de estados del ticket (RN-04)", () => {
  it("define las transiciones permitidas entre los 5 estados", () => {
    expect(ALLOWED_TRANSITIONS.abierto).toEqual(["en_progreso", "en_espera", "resuelto"]);
    expect(ALLOWED_TRANSITIONS.en_progreso).toEqual(["en_espera", "resuelto"]);
    expect(ALLOWED_TRANSITIONS.en_espera).toEqual(["en_progreso", "resuelto"]);
    expect(ALLOWED_TRANSITIONS.resuelto).toEqual(["cerrado", "en_progreso"]);
    expect(ALLOWED_TRANSITIONS.cerrado).toEqual(["en_progreso"]);
  });

  it("permite al usuario solicitante confirmar cierre o reabrir solo desde Resuelto", () => {
    expect(getAllowedTransitionsForActor("abierto", "usuario", true)).toEqual([]);
    expect(getAllowedTransitionsForActor("en_progreso", "usuario", true)).toEqual([]);
    expect(getAllowedTransitionsForActor("en_espera", "usuario", true)).toEqual([]);
    expect(getAllowedTransitionsForActor("resuelto", "usuario", true)).toEqual([
      "cerrado",
      "en_progreso",
    ]);
    expect(getAllowedTransitionsForActor("cerrado", "usuario", true)).toEqual([]);
    // Un usuario que no es el solicitante no puede transicionar
    expect(getAllowedTransitionsForActor("resuelto", "usuario", false)).toEqual([]);
  });

  it("impide al técnico reabrir tickets Cerrados, pero le permite el flujo operativo", () => {
    expect(getAllowedTransitionsForActor("abierto", "tecnico", false)).toContain("en_progreso");
    expect(getAllowedTransitionsForActor("abierto", "tecnico", false)).not.toContain("cerrado");
    expect(getAllowedTransitionsForActor("resuelto", "tecnico", false)).toEqual([
      "cerrado",
      "en_progreso",
    ]);
    expect(getAllowedTransitionsForActor("cerrado", "tecnico", false)).toEqual([]);
  });

  it("permite únicamente al administrador reabrir excepcionalmente un ticket Cerrado", () => {
    expect(getAllowedTransitionsForActor("cerrado", "admin", false)).toEqual(["en_progreso"]);
  });
});
