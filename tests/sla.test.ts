import { describe, expect, it } from "vitest";
import type { TicketRow } from "../src/worker/repositories/ticket.repository.ts";
import {
  SLA_HOURS_BY_PRIORITY,
  computeInitialSlaDueAt,
  computeSlaInfo,
} from "../src/worker/services/sla.ts";

function makeTicketRow(overrides: Partial<TicketRow> = {}): TicketRow {
  return {
    id: 1,
    code: "TK-0001",
    title: "Falla de red en laboratorio",
    description: "Sin conectividad en Pabellón H",
    category_id: 1,
    category_name: "Internet y WiFi Institucional",
    location_id: 1,
    location_name: "Lab 01",
    location_detail: "Pabellón H - Lab 01",
    priority: "critica",
    status: "abierto",
    requester_id: 3,
    requester_name: "Lucía Huamán",
    requester_email: "usuario@unsch.edu.pe",
    assignee_id: null,
    assignee_name: null,
    sla_hours: 4,
    sla_due_at: "2026-12-10T14:00:00.000Z",
    sla_paused_at: null,
    sla_paused_seconds: 0,
    resolved_at: null,
    closed_at: null,
    created_at: "2026-12-10T10:00:00.000Z",
    updated_at: "2026-12-10T10:00:00.000Z",
    ...overrides,
  };
}

describe("Cálculo de SLA (RN-01 y RN-02)", () => {
  it("asigna las horas de SLA correctas por prioridad (RN-01)", () => {
    expect(SLA_HOURS_BY_PRIORITY.critica).toBe(4);
    expect(SLA_HOURS_BY_PRIORITY.alta).toBe(8);
    expect(SLA_HOURS_BY_PRIORITY.media).toBe(24);
    expect(SLA_HOURS_BY_PRIORITY.baja).toBe(72);

    const created = "2026-12-10T08:00:00.000Z";
    expect(computeInitialSlaDueAt(created, "critica")).toEqual({
      slaHours: 4,
      slaDueAt: "2026-12-10T12:00:00.000Z",
    });
    expect(computeInitialSlaDueAt(created, "alta")).toEqual({
      slaHours: 8,
      slaDueAt: "2026-12-10T16:00:00.000Z",
    });
    expect(computeInitialSlaDueAt(created, "media")).toEqual({
      slaHours: 24,
      slaDueAt: "2026-12-11T08:00:00.000Z",
    });
    expect(computeInitialSlaDueAt(created, "baja")).toEqual({
      slaHours: 72,
      slaDueAt: "2026-12-13T08:00:00.000Z",
    });
  });

  it("clasifica como En tiempo cuando el consumo es menor al 80%", () => {
    const row = makeTicketRow();
    // 2 horas de 4 horas = 50%
    const nowMs = Date.parse("2026-12-10T12:00:00.000Z");
    const sla = computeSlaInfo(row, nowMs);

    expect(sla.state).toBe("en_tiempo");
    expect(sla.consumedPercent).toBe(50);
    expect(sla.remainingMinutes).toBe(120);
    expect(sla.isPaused).toBe(false);
    expect(sla.isStopped).toBe(false);
  });

  it("clasifica como En riesgo entre 80% y 100% del SLA", () => {
    const row = makeTicketRow();
    // 3.5 horas de 4 horas = 87.5%
    const nowRisk = Date.parse("2026-12-10T13:30:00.000Z");
    const slaRisk = computeSlaInfo(row, nowRisk);
    expect(slaRisk.state).toBe("en_riesgo");
    expect(slaRisk.consumedPercent).toBe(87.5);
    expect(slaRisk.remainingMinutes).toBe(30);

    // Límite exacto 100% (4 horas)
    const nowExact = Date.parse("2026-12-10T14:00:00.000Z");
    expect(computeSlaInfo(row, nowExact).state).toBe("en_riesgo");
  });

  it("clasifica como Vencido cuando supera el 100% del SLA", () => {
    const row = makeTicketRow();
    const nowBreach = Date.parse("2026-12-10T14:30:00.000Z");
    const sla = computeSlaInfo(row, nowBreach);

    expect(sla.state).toBe("vencido");
    expect(sla.consumedPercent).toBe(112.5);
    expect(sla.remainingMinutes).toBe(-30);
  });

  it("pausa el reloj cuando el ticket está En espera y descuenta pausas previas (RN-02)", () => {
    // Creado a las 10:00, puesto en espera a las 11:00 (1h activa), ya tenía 30m (1800s) pausados antes
    const row = makeTicketRow({
      status: "en_espera",
      sla_paused_at: "2026-12-10T11:30:00.000Z",
      sla_paused_seconds: 1800,
    });
    // Aunque hayan pasado 10 horas desde creación, el reloj sigue congelado en 11:30 - 10:00 - 30m = 1h (25%)
    const farFutureMs = Date.parse("2026-12-10T20:00:00.000Z");
    const sla = computeSlaInfo(row, farFutureMs);

    expect(sla.isPaused).toBe(true);
    expect(sla.state).toBe("en_tiempo");
    expect(sla.consumedPercent).toBe(25);
    expect(sla.remainingMinutes).toBe(180);
  });

  it("detiene el reloj definitivamente al pasar a Resuelto o Cerrado", () => {
    const row = makeTicketRow({
      status: "resuelto",
      resolved_at: "2026-12-10T12:00:00.000Z",
    });
    const daysLaterMs = Date.parse("2026-12-15T12:00:00.000Z");
    const sla = computeSlaInfo(row, daysLaterMs);

    expect(sla.isStopped).toBe(true);
    expect(sla.state).toBe("en_tiempo");
    expect(sla.consumedPercent).toBe(50);
  });
});
