import { DashboardRepository } from "../repositories/dashboard.repository.ts";
import type { DashboardMetricsDto, TicketStatus } from "../types.ts";
import { computeSlaInfo } from "./sla.ts";
import { mapTicketSummary } from "./ticket.service.ts";

const ALL_STATUSES: TicketStatus[] = [
  "abierto",
  "en_progreso",
  "en_espera",
  "resuelto",
  "cerrado",
];

function csvEscape(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export class DashboardService {
  constructor(private readonly dashboardRepo: DashboardRepository) {}

  async getMetrics(from?: string, to?: string): Promise<DashboardMetricsDto> {
    const raw = await this.dashboardRepo.fetchDashboardData(from, to);
    const nowMs = Date.now();

    const mappedTickets = raw.tickets.map((row) => mapTicketSummary(row, nowMs));

    const totalTickets = mappedTickets.length;
    const activeTickets = mappedTickets.filter(
      (t) => t.status !== "resuelto" && t.status !== "cerrado",
    ).length;

    const resolvedList = raw.tickets.filter((t) => t.resolved_at !== null);
    let avgResolutionHours: number | null = null;
    if (resolvedList.length > 0) {
      const totalHours = resolvedList.reduce((acc, row) => {
        const createdMs = Date.parse(row.created_at);
        const resolvedMs = Date.parse(row.resolved_at as string);
        const activeMs = Math.max(0, resolvedMs - createdMs - row.sla_paused_seconds * 1000);
        return acc + activeMs / 3_600_000;
      }, 0);
      avgResolutionHours = Math.round((totalHours / resolvedList.length) * 10) / 10;
    }

    let slaCompliancePercent: number | null = null;
    if (totalTickets > 0) {
      const compliantCount = raw.tickets.filter((row) => {
        const sla = computeSlaInfo(row, nowMs);
        return sla.state !== "vencido";
      }).length;
      slaCompliancePercent = Math.round((compliantCount / totalTickets) * 1000) / 10;
    }

    const criticalOrAtRiskTickets = mappedTickets
      .filter(
        (t) =>
          t.status !== "resuelto" &&
          t.status !== "cerrado" &&
          (t.priority === "critica" || t.sla.state === "en_riesgo" || t.sla.state === "vencido"),
      )
      .slice(0, 15);

    const statusMap = new Map(raw.byStatus.map((item) => [item.status, item.count]));
    const byStatus = ALL_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) ?? 0,
    }));

    return {
      summary: {
        totalTickets,
        activeTickets,
        resolvedTickets: resolvedList.length,
        avgResolutionHours,
        slaCompliancePercent,
        atRiskOrBreachedCount: mappedTickets.filter(
          (t) =>
            t.status !== "resuelto" &&
            t.status !== "cerrado" &&
            (t.sla.state === "en_riesgo" || t.sla.state === "vencido"),
        ).length,
      },
      byStatus,
      byCategory: raw.byCategory,
      byPriority: raw.byPriority,
      criticalOrAtRiskTickets,
    };
  }

  async exportCsv(from?: string, to?: string): Promise<string> {
    const raw = await this.dashboardRepo.fetchDashboardData(from, to);
    const nowMs = Date.now();

    const headers = [
      "Codigo",
      "Titulo",
      "Categoria",
      "Prioridad",
      "Estado",
      "Solicitante",
      "Ubicacion",
      "Tecnico Asignado",
      "SLA Horas",
      "Estado SLA",
      "Creado",
      "Resuelto",
    ];

    const lines = [headers.join(",")];
    for (const row of raw.tickets) {
      const sla = computeSlaInfo(row, nowMs);
      lines.push(
        [
          csvEscape(row.code),
          csvEscape(row.title),
          csvEscape(row.category_name),
          csvEscape(row.priority),
          csvEscape(row.status),
          csvEscape(row.requester_name),
          csvEscape(row.location_detail),
          csvEscape(row.assignee_name ?? "Sin asignar"),
          csvEscape(row.sla_hours),
          csvEscape(sla.state),
          csvEscape(row.created_at),
          csvEscape(row.resolved_at ?? ""),
        ].join(","),
      );
    }

    return "\uFEFF" + lines.join("\n");
  }
}
