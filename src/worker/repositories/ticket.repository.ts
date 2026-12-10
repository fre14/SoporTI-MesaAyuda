import type {
  TicketCommentDto,
  TicketEventDto,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "../types.ts";

export interface TicketRow {
  id: number;
  code: string;
  title: string;
  description: string;
  category_id: number;
  category_name: string;
  location_id: number | null;
  location_name: string | null;
  location_detail: string;
  priority: TicketPriority;
  status: TicketStatus;
  requester_id: number;
  requester_name: string;
  requester_email: string;
  assignee_id: number | null;
  assignee_name: string | null;
  sla_hours: number;
  sla_due_at: string;
  sla_paused_at: string | null;
  sla_paused_seconds: number;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface TicketCommentRow {
  id: number;
  ticket_id: number;
  author_id: number;
  author_name: string;
  author_role: UserRole;
  body: string;
  is_internal: number;
  created_at: string;
}

interface TicketEventRow {
  id: number;
  ticket_id: number;
  actor_id: number;
  actor_name: string;
  actor_role: UserRole;
  event_type: string;
  old_value: string | null;
  new_value: string | null;
  metadata_json: string | null;
  created_at: string;
}

const TICKET_BASE_SELECT = `
  SELECT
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
`;

export class TicketRepository {
  constructor(private readonly db: D1Database) {}

  async createWithAudit(input: {
    title: string;
    description: string;
    categoryId: number;
    locationId: number | null;
    locationDetail: string;
    priority: TicketPriority;
    requesterId: number;
    slaHours: number;
    slaDueAt: string;
  }): Promise<TicketRow> {
    const insertTicket = this.db
      .prepare(
        `INSERT INTO tickets (
          title, description, category_id, location_id, location_detail,
          priority, status, requester_id, sla_hours, sla_due_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'abierto', ?, ?, ?)`,
      )
      .bind(
        input.title.trim(),
        input.description.trim(),
        input.categoryId,
        input.locationId,
        input.locationDetail.trim(),
        input.priority,
        input.requesterId,
        input.slaHours,
        input.slaDueAt,
      );

    const selectInserted = this.db.prepare(
      `${TICKET_BASE_SELECT} WHERE t.id = last_insert_rowid() LIMIT 1`,
    );

    const batchResults = await this.db.batch<TicketRow>([insertTicket, selectInserted]);
    const created = batchResults[1]?.results?.[0];
    if (!created) {
      throw new Error("No se pudo recuperar el ticket recién creado.");
    }

    await this.db
      .prepare(
        `INSERT INTO ticket_events (ticket_id, actor_id, event_type, new_value, metadata_json)
         VALUES (?, ?, 'creado', ?, ?)`,
      )
      .bind(
        created.id,
        input.requesterId,
        "abierto",
        JSON.stringify({ code: created.code, priority: input.priority, slaHours: input.slaHours }),
      )
      .run();

    return created;
  }

  async findByCode(code: string): Promise<TicketRow | null> {
    const row = await this.db
      .prepare(`${TICKET_BASE_SELECT} WHERE UPPER(t.code) = UPPER(?) LIMIT 1`)
      .bind(code.trim())
      .first<TicketRow>();
    return row ?? null;
  }

  async list(filters: {
    requesterId?: number;
    assigneeFilter?: "unassigned" | "mine" | "all";
    currentUserId?: number;
    status?: TicketStatus;
    priority?: TicketPriority;
    categoryId?: number;
    q?: string;
    limit: number;
    offset: number;
  }): Promise<{ items: TicketRow[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.requesterId !== undefined) {
      conditions.push("t.requester_id = ?");
      params.push(filters.requesterId);
    }

    if (filters.assigneeFilter === "unassigned") {
      conditions.push("t.assignee_id IS NULL");
    } else if (filters.assigneeFilter === "mine" && filters.currentUserId !== undefined) {
      conditions.push("t.assignee_id = ?");
      params.push(filters.currentUserId);
    }

    if (filters.status) {
      conditions.push("t.status = ?");
      params.push(filters.status);
    }
    if (filters.priority) {
      conditions.push("t.priority = ?");
      params.push(filters.priority);
    }
    if (filters.categoryId) {
      conditions.push("t.category_id = ?");
      params.push(filters.categoryId);
    }
    if (filters.q && filters.q.trim() !== "") {
      const term = `%${filters.q.trim()}%`;
      conditions.push(
        "(UPPER(t.code) LIKE UPPER(?) OR LOWER(t.title) LIKE LOWER(?) OR LOWER(t.location_detail) LIKE LOWER(?))",
      );
      params.push(term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRow = await this.db
      .prepare(`SELECT COUNT(*) AS total FROM tickets t ${whereClause}`)
      .bind(...params)
      .first<{ total: number }>();

    const rows = await this.db
      .prepare(
        `${TICKET_BASE_SELECT}
         ${whereClause}
         ORDER BY
           CASE t.status
             WHEN 'abierto' THEN 1
             WHEN 'en_progreso' THEN 2
             WHEN 'en_espera' THEN 3
             WHEN 'resuelto' THEN 4
             ELSE 5
           END ASC,
           CASE t.priority
             WHEN 'critica' THEN 1
             WHEN 'alta' THEN 2
             WHEN 'media' THEN 3
             ELSE 4
           END ASC,
           t.created_at DESC
         LIMIT ? OFFSET ?`,
      )
      .bind(...params, filters.limit, filters.offset)
      .all<TicketRow>();

    return {
      items: rows.results,
      total: countRow?.total ?? 0,
    };
  }

  async assignTicket(input: {
    ticketId: number;
    assigneeId: number;
    actorId: number;
    eventType: "asignado" | "reasignado";
    oldAssigneeName: string | null;
    newAssigneeName: string;
    onlyIfUnassigned?: boolean;
  }): Promise<boolean> {
    const whereUnassigned = input.onlyIfUnassigned
      ? "AND assignee_id IS NULL AND status = 'abierto'"
      : "";

    const updateResult = await this.db
      .prepare(
        `UPDATE tickets
         SET assignee_id = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? ${whereUnassigned}`,
      )
      .bind(input.assigneeId, input.ticketId)
      .run();

    if ((updateResult.meta.changes ?? 0) === 0) {
      return false;
    }

    await this.db
      .prepare(
        `INSERT INTO ticket_events (ticket_id, actor_id, event_type, old_value, new_value)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(
        input.ticketId,
        input.actorId,
        input.eventType,
        input.oldAssigneeName,
        input.newAssigneeName,
      )
      .run();

    return true;
  }

  async updateStatusWithAudit(input: {
    ticketId: number;
    actorId: number;
    oldStatus: TicketStatus;
    newStatus: TicketStatus;
    eventType: "cambio_estado" | "reabierto";
    slaDueAt: string;
    slaPausedAt: string | null;
    slaPausedSeconds: number;
    resolvedAt: string | null;
    closedAt: string | null;
    commentBody?: string;
    isInternalComment?: boolean;
  }): Promise<void> {
    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          `UPDATE tickets
           SET status = ?,
               sla_due_at = ?,
               sla_paused_at = ?,
               sla_paused_seconds = ?,
               resolved_at = ?,
               closed_at = ?,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`,
        )
        .bind(
          input.newStatus,
          input.slaDueAt,
          input.slaPausedAt,
          input.slaPausedSeconds,
          input.resolvedAt,
          input.closedAt,
          input.ticketId,
        ),
      this.db
        .prepare(
          `INSERT INTO ticket_events (ticket_id, actor_id, event_type, old_value, new_value)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(input.ticketId, input.actorId, input.eventType, input.oldStatus, input.newStatus),
    ];

    if (input.commentBody && input.commentBody.trim() !== "") {
      const isInternal = input.isInternalComment ? 1 : 0;
      statements.push(
        this.db
          .prepare(
            `INSERT INTO ticket_comments (ticket_id, author_id, body, is_internal)
             VALUES (?, ?, ?, ?)`,
          )
          .bind(input.ticketId, input.actorId, input.commentBody.trim(), isInternal),
      );
    }

    await this.db.batch(statements);
  }

  async addCommentWithAudit(input: {
    ticketId: number;
    authorId: number;
    body: string;
    isInternal: boolean;
  }): Promise<TicketCommentDto> {
    const isInternalFlag = input.isInternal ? 1 : 0;
    const eventType = input.isInternal ? "nota_interna" : "comentario";

    const insertComment = this.db
      .prepare(
        `INSERT INTO ticket_comments (ticket_id, author_id, body, is_internal)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(input.ticketId, input.authorId, input.body.trim(), isInternalFlag);

    const selectComment = this.db.prepare(
      `SELECT c.id, c.ticket_id, c.author_id, u.full_name AS author_name, u.role AS author_role,
              c.body, c.is_internal, c.created_at
       FROM ticket_comments c
       JOIN users u ON u.id = c.author_id
       WHERE c.id = last_insert_rowid() LIMIT 1`,
    );

    const touchTicket = this.db
      .prepare(
        `UPDATE tickets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
      )
      .bind(input.ticketId);

    const insertEvent = this.db
      .prepare(
        `INSERT INTO ticket_events (ticket_id, actor_id, event_type, new_value)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(
        input.ticketId,
        input.authorId,
        eventType,
        input.isInternal ? "Nota interna registrada" : "Comentario público agregado",
      );

    const results = await this.db.batch<TicketCommentRow>([
      insertComment,
      selectComment,
      touchTicket,
      insertEvent,
    ]);

    const row = results[1]?.results?.[0];
    if (!row) {
      throw new Error("No se pudo recuperar el comentario creado.");
    }

    return {
      id: row.id,
      ticketId: row.ticket_id,
      authorId: row.author_id,
      authorName: row.author_name,
      authorRole: row.author_role,
      body: row.body,
      isInternal: row.is_internal === 1,
      createdAt: row.created_at,
    };
  }

  async listCommentsByTicketId(
    ticketId: number,
    includeInternal: boolean,
  ): Promise<TicketCommentDto[]> {
    const internalClause = includeInternal ? "" : "AND c.is_internal = 0";
    const rows = await this.db
      .prepare(
        `SELECT c.id, c.ticket_id, c.author_id, u.full_name AS author_name, u.role AS author_role,
                c.body, c.is_internal, c.created_at
         FROM ticket_comments c
         JOIN users u ON u.id = c.author_id
         WHERE c.ticket_id = ? ${internalClause}
         ORDER BY c.created_at ASC, c.id ASC`,
      )
      .bind(ticketId)
      .all<TicketCommentRow>();

    return rows.results.map((r) => ({
      id: r.id,
      ticketId: r.ticket_id,
      authorId: r.author_id,
      authorName: r.author_name,
      authorRole: r.author_role,
      body: r.body,
      isInternal: r.is_internal === 1,
      createdAt: r.created_at,
    }));
  }

  async listEventsByTicketId(ticketId: number): Promise<TicketEventDto[]> {
    const rows = await this.db
      .prepare(
        `SELECT e.id, e.ticket_id, e.actor_id, u.full_name AS actor_name, u.role AS actor_role,
                e.event_type, e.old_value, e.new_value, e.metadata_json, e.created_at
         FROM ticket_events e
         JOIN users u ON u.id = e.actor_id
         WHERE e.ticket_id = ?
         ORDER BY e.created_at ASC, e.id ASC`,
      )
      .bind(ticketId)
      .all<TicketEventRow>();

    return rows.results.map((r) => ({
      id: r.id,
      ticketId: r.ticket_id,
      actorId: r.actor_id,
      actorName: r.actor_name,
      actorRole: r.actor_role,
      eventType: r.event_type,
      oldValue: r.old_value,
      newValue: r.new_value,
      metadataJson: r.metadata_json,
      createdAt: r.created_at,
    }));
  }
}
