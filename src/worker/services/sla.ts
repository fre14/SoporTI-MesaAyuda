import type { TicketRow } from "../repositories/ticket.repository.ts";
import type { SlaInfo, SlaState, TicketPriority, TicketStatus, UserRole } from "../types.ts";

export const SLA_HOURS_BY_PRIORITY: Record<TicketPriority, number> = {
  critica: 4,
  alta: 8,
  media: 24,
  baja: 72,
};

export const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  abierto: ["en_progreso", "en_espera", "resuelto"],
  en_progreso: ["en_espera", "resuelto"],
  en_espera: ["en_progreso", "resuelto"],
  resuelto: ["cerrado", "en_progreso"],
  cerrado: ["en_progreso"], // Solo admin excepcionalmente (RN-04)
};

export function getAllowedTransitionsForActor(
  currentStatus: TicketStatus,
  role: UserRole,
  isRequester: boolean,
): TicketStatus[] {
  if (role === "usuario") {
    if (isRequester && currentStatus === "resuelto") {
      return ["cerrado", "en_progreso"];
    }
    return [];
  }

  if (currentStatus === "cerrado") {
    return role === "admin" ? ["en_progreso"] : [];
  }

  return ALLOWED_TRANSITIONS[currentStatus];
}

export function computeInitialSlaDueAt(createdAtIso: string, priority: TicketPriority): {
  slaHours: number;
  slaDueAt: string;
} {
  const slaHours = SLA_HOURS_BY_PRIORITY[priority];
  const createdMs = Date.parse(createdAtIso);
  const dueMs = createdMs + slaHours * 3600 * 1000;
  return {
    slaHours,
    slaDueAt: new Date(dueMs).toISOString(),
  };
}

export function computeSlaInfo(row: TicketRow, nowMs = Date.now()): SlaInfo {
  const totalMs = row.sla_hours * 3600 * 1000;
  const createdMs = Date.parse(row.created_at);
  const isStopped = row.status === "resuelto" || row.status === "cerrado";
  const isPaused = row.status === "en_espera" && row.sla_paused_at !== null;

  let effectiveEndMs = nowMs;
  if (isStopped && row.resolved_at) {
    effectiveEndMs = Date.parse(row.resolved_at);
  } else if (isStopped && row.closed_at) {
    effectiveEndMs = Date.parse(row.closed_at);
  } else if (isPaused && row.sla_paused_at) {
    effectiveEndMs = Date.parse(row.sla_paused_at);
  }

  const pausedMs = row.sla_paused_seconds * 1000;
  const activeElapsedMs = Math.max(0, effectiveEndMs - createdMs - pausedMs);
  const consumedPercent = Math.round((activeElapsedMs / totalMs) * 1000) / 10;
  const remainingMinutes = Math.round((totalMs - activeElapsedMs) / 60_000);

  let state: SlaState = "en_tiempo";
  if (consumedPercent > 100) {
    state = "vencido";
  } else if (consumedPercent >= 80) {
    state = "en_riesgo";
  }

  return {
    hours: row.sla_hours,
    dueAt: row.sla_due_at,
    state,
    consumedPercent,
    remainingMinutes,
    isPaused,
    isStopped,
  };
}
