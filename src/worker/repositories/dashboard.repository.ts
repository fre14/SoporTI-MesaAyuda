import type { TicketPriority, TicketStatus } from "../types.ts";
import type { TicketRow } from "./ticket.repository.ts";

export interface DashboardRawData {
  tickets: TicketRow[];
  byStatus: Array<{ status: TicketStatus; count: number }>;
  byCategory: Array<{ categoryId: number; categoryName: string; count: number }>;
  byPriority: Array<{ priority: TicketPriority; count: number }>;
}

export class DashboardRepository {
  constructor(private readonly db: D1Database) {}

  async fetchDashboardData(from?: string, to?: string): Promise<DashboardRawData> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (from) {
      conditions.push("t.created_at >= ?");
      params.push(`${from}T00:00:00.000Z`);
    }
    if (to) {
      conditions.push("t.created_at <= ?");
      params.push(`${to}T23:59:59.999Z`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const ticketsQuery = this.db
      .prepare(
        `SELECT
          t.id, t.code, t.title, t.description,
          t.category_id, c.name AS category_name,
          t.location_id, l.name AS location_name, t.location_detail,
          t.priority, t.status,
          t.requester_id, req.full_name AS requester_name, req.email AS requester_email,
          t.assignee_id, asg.full_name AS assignee_name,
          t.sla_hours, t.sla_due_at, t.sla_paused_at, t.sla_paused_seconds,
          t.resolved_at, t.closed_at, t.created_at, t.updated_at
         FROM tickets t
         JOIN categories c ON c.id = t.category_id
         LEFT JOIN locations l ON l.id = t.location_id
         JOIN users req ON req.id = t.requester_id
         LEFT JOIN users asg ON asg.id = t.assignee_id
         ${whereClause}
         ORDER BY t.created_at DESC`,
      )
      .bind(...params);

    const statusQuery = this.db
      .prepare(`SELECT t.status, COUNT(*) AS count FROM tickets t ${whereClause} GROUP BY t.status`)
      .bind(...params);

    const categoryQuery = this.db
      .prepare(
        `SELECT t.category_id AS categoryId, c.name AS categoryName, COUNT(*) AS count
         FROM tickets t
         JOIN categories c ON c.id = t.category_id
         ${whereClause}
         GROUP BY t.category_id, c.name
         ORDER BY count DESC`,
      )
      .bind(...params);

    const priorityQuery = this.db
      .prepare(`SELECT t.priority, COUNT(*) AS count FROM tickets t ${whereClause} GROUP BY t.priority`)
      .bind(...params);

    const [ticketsRes, statusRes, categoryRes, priorityRes] = await Promise.all([
      ticketsQuery.all<TicketRow>(),
      statusQuery.all<{ status: TicketStatus; count: number }>(),
      categoryQuery.all<{ categoryId: number; categoryName: string; count: number }>(),
      priorityQuery.all<{ priority: TicketPriority; count: number }>(),
    ]);

    return {
      tickets: ticketsRes.results,
      byStatus: statusRes.results,
      byCategory: categoryRes.results,
      byPriority: priorityRes.results,
    };
  }
}
