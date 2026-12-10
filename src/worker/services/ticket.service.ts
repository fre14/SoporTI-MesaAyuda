import { AppError } from "../middlewares/error-handler.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { LocationRepository } from "../repositories/location.repository.ts";
import { TicketRepository, type TicketRow } from "../repositories/ticket.repository.ts";
import { UserRepository } from "../repositories/user.repository.ts";
import type {
  AuthUser,
  TicketCommentDto,
  TicketDetailDto,
  TicketPriority,
  TicketStatus,
  TicketSummaryDto,
} from "../types.ts";
import {
  computeInitialSlaDueAt,
  computeSlaInfo,
  getAllowedTransitionsForActor,
} from "./sla.ts";

export function mapTicketSummary(row: TicketRow, nowMs = Date.now()): TicketSummaryDto {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    categoryId: row.category_id,
    categoryName: row.category_name,
    locationId: row.location_id,
    locationName: row.location_name,
    locationDetail: row.location_detail,
    priority: row.priority,
    status: row.status,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_name,
    sla: computeSlaInfo(row, nowMs),
    resolvedAt: row.resolved_at,
    closedAt: row.closed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class TicketService {
  constructor(
    private readonly ticketRepo: TicketRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly locationRepo: LocationRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async createTicket(
    input: {
      title: string;
      description: string;
      categoryId: number;
      locationId?: number | null;
      locationDetail: string;
      priority: TicketPriority;
    },
    requester: AuthUser,
  ): Promise<TicketSummaryDto> {
    const category = await this.categoryRepo.findById(input.categoryId);
    if (!category || !category.isActive) {
      throw new AppError(400, "INVALID_CATEGORY", "La categoría seleccionada no existe o está inactiva.");
    }

    let resolvedLocationId: number | null = null;
    if (input.locationId) {
      const location = await this.locationRepo.findById(input.locationId);
      if (!location || !location.isActive) {
        throw new AppError(400, "INVALID_LOCATION", "La ubicación seleccionada no está activa.");
      }
      resolvedLocationId = location.id;
    }

    const nowIso = new Date().toISOString();
    const { slaHours, slaDueAt } = computeInitialSlaDueAt(nowIso, input.priority);

    const created = await this.ticketRepo.createWithAudit({
      title: input.title,
      description: input.description,
      categoryId: category.id,
      locationId: resolvedLocationId,
      locationDetail: input.locationDetail,
      priority: input.priority,
      requesterId: requester.id,
      slaHours,
      slaDueAt,
    });

    return mapTicketSummary(created);
  }

  async listTickets(
    filters: {
      assignee?: "unassigned" | "mine" | "all";
      status?: TicketStatus;
      priority?: TicketPriority;
      categoryId?: number;
      q?: string;
      page: number;
      limit: number;
    },
    currentUser: AuthUser,
  ): Promise<{ items: TicketSummaryDto[]; total: number; page: number; limit: number }> {
    const offset = (filters.page - 1) * filters.limit;

    const result = await this.ticketRepo.list({
      requesterId: currentUser.role === "usuario" ? currentUser.id : undefined,
      assigneeFilter: currentUser.role === "usuario" ? undefined : filters.assignee,
      currentUserId: currentUser.id,
      status: filters.status,
      priority: filters.priority,
      categoryId: filters.categoryId,
      q: filters.q,
      limit: filters.limit,
      offset,
    });

    const nowMs = Date.now();
    return {
      items: result.items.map((row) => mapTicketSummary(row, nowMs)),
      total: result.total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async getTicketDetail(code: string, currentUser: AuthUser): Promise<TicketDetailDto> {
    const row = await this.ticketRepo.findByCode(code);
    if (!row) {
      throw new AppError(404, "TICKET_NOT_FOUND", `No se encontró el ticket ${code}.`);
    }

    const isRequester = row.requester_id === currentUser.id;
    if (currentUser.role === "usuario" && !isRequester) {
      throw new AppError(403, "FORBIDDEN", "No tienes acceso para consultar este ticket.");
    }

    const includeInternal = currentUser.role !== "usuario";
    const [comments, events] = await Promise.all([
      this.ticketRepo.listCommentsByTicketId(row.id, includeInternal),
      this.ticketRepo.listEventsByTicketId(row.id),
    ]);

    return {
      ...mapTicketSummary(row),
      comments,
      events,
      allowedTransitions: getAllowedTransitionsForActor(
        row.status,
        currentUser.role,
        isRequester,
      ),
    };
  }

  async assignSelf(code: string, currentUser: AuthUser): Promise<TicketDetailDto> {
    const row = await this.ticketRepo.findByCode(code);
    if (!row) {
      throw new AppError(404, "TICKET_NOT_FOUND", `No se encontró el ticket ${code}.`);
    }

    if (row.status !== "abierto" || row.assignee_id !== null) {
      throw new AppError(
        409,
        "CANNOT_SELF_ASSIGN",
        "Solo puedes tomar tickets en estado Abierto que no tengan técnico asignado.",
      );
    }

    const assigned = await this.ticketRepo.assignTicket({
      ticketId: row.id,
      assigneeId: currentUser.id,
      actorId: currentUser.id,
      eventType: "asignado",
      oldAssigneeName: null,
      newAssigneeName: currentUser.fullName,
      onlyIfUnassigned: true,
    });

    if (!assigned) {
      throw new AppError(
        409,
        "CANNOT_SELF_ASSIGN",
        "El ticket ya fue tomado por otro técnico.",
      );
    }

    return this.getTicketDetail(row.code, currentUser);
  }

  async assignByAdmin(
    code: string,
    assigneeId: number,
    adminUser: AuthUser,
  ): Promise<TicketDetailDto> {
    const row = await this.ticketRepo.findByCode(code);
    if (!row) {
      throw new AppError(404, "TICKET_NOT_FOUND", `No se encontró el ticket ${code}.`);
    }

    const targetTech = await this.userRepo.findById(assigneeId);
    if (!targetTech || !targetTech.isActive || (targetTech.role !== "tecnico" && targetTech.role !== "admin")) {
      throw new AppError(
        400,
        "INVALID_ASSIGNEE",
        "El responsable seleccionado debe ser un técnico o administrador activo.",
      );
    }

    const eventType = row.assignee_id ? "reasignado" : "asignado";
    await this.ticketRepo.assignTicket({
      ticketId: row.id,
      assigneeId: targetTech.id,
      actorId: adminUser.id,
      eventType,
      oldAssigneeName: row.assignee_name,
      newAssigneeName: targetTech.fullName,
    });

    return this.getTicketDetail(row.code, adminUser);
  }

  async changeStatus(
    code: string,
    input: { status: TicketStatus; comment?: string },
    currentUser: AuthUser,
  ): Promise<TicketDetailDto> {
    const row = await this.ticketRepo.findByCode(code);
    if (!row) {
      throw new AppError(404, "TICKET_NOT_FOUND", `No se encontró el ticket ${code}.`);
    }

    const isRequester = row.requester_id === currentUser.id;
    if (currentUser.role === "usuario" && !isRequester) {
      throw new AppError(403, "FORBIDDEN", "No tienes permiso para modificar este ticket.");
    }

    const allowed = getAllowedTransitionsForActor(row.status, currentUser.role, isRequester);
    if (!allowed.includes(input.status)) {
      throw new AppError(
        400,
        "INVALID_STATUS_TRANSITION",
        `Transición de estado no permitida de "${row.status}" a "${input.status}".`,
      );
    }

    // RN-05: Asignación obligatoria antes de cierre técnico
    if (
      (input.status === "resuelto" || input.status === "cerrado") &&
      row.assignee_id === null
    ) {
      throw new AppError(
        400,
        "ASSIGNEE_REQUIRED",
        "El ticket debe tener un técnico asignado antes de marcarse como Resuelto o Cerrado.",
      );
    }

    // RF-15 y reapertura justificada
    const needsComment =
      input.status === "en_espera" ||
      input.status === "resuelto" ||
      (row.status === "resuelto" && input.status === "en_progreso");

    if (needsComment && (!input.comment || input.comment.trim().length < 5)) {
      throw new AppError(
        400,
        "COMMENT_REQUIRED",
        "Debes ingresar un motivo o resumen de solución (mínimo 5 caracteres) para este cambio de estado.",
      );
    }

    // RN-02: Pausa y reanudación de SLA
    const now = new Date();
    const nowIso = now.toISOString();
    let slaDueAt = row.sla_due_at;
    let slaPausedAt = row.sla_paused_at;
    let slaPausedSeconds = row.sla_paused_seconds;
    let resolvedAt = row.resolved_at;
    let closedAt = row.closed_at;

    // Si estaba en pausa y sale de en_espera, sumar segundos pausados y desplazar sla_due_at
    if (row.status === "en_espera" && row.sla_paused_at && input.status !== "en_espera") {
      const pausedDeltaSec = Math.max(
        0,
        Math.round((now.getTime() - Date.parse(row.sla_paused_at)) / 1000),
      );
      slaPausedSeconds += pausedDeltaSec;
      slaDueAt = new Date(Date.parse(row.sla_due_at) + pausedDeltaSec * 1000).toISOString();
      slaPausedAt = null;
    }

    if (input.status === "en_espera") {
      slaPausedAt = nowIso;
    } else if (input.status === "resuelto") {
      resolvedAt = nowIso;
    } else if (input.status === "cerrado") {
      resolvedAt = resolvedAt ?? nowIso;
      closedAt = nowIso;
    } else if (input.status === "en_progreso" && (row.status === "resuelto" || row.status === "cerrado")) {
      // Reapertura: si estuvo resuelto/cerrado, descontar tiempo fuera de atención activa
      const stoppedAt = row.resolved_at ?? row.closed_at;
      if (stoppedAt) {
        const reopenGapSec = Math.max(
          0,
          Math.round((now.getTime() - Date.parse(stoppedAt)) / 1000),
        );
        slaPausedSeconds += reopenGapSec;
        slaDueAt = new Date(Date.parse(slaDueAt) + reopenGapSec * 1000).toISOString();
      }
      resolvedAt = null;
      closedAt = null;
    }

    const eventType =
      (row.status === "resuelto" || row.status === "cerrado") && input.status === "en_progreso"
        ? "reabierto"
        : "cambio_estado";

    await this.ticketRepo.updateStatusWithAudit({
      ticketId: row.id,
      actorId: currentUser.id,
      oldStatus: row.status,
      newStatus: input.status,
      eventType,
      slaDueAt,
      slaPausedAt,
      slaPausedSeconds,
      resolvedAt,
      closedAt,
      commentBody: input.comment,
      isInternalComment: false,
    });

    return this.getTicketDetail(row.code, currentUser);
  }

  async addComment(
    code: string,
    input: { body: string; isInternal: boolean },
    currentUser: AuthUser,
  ): Promise<TicketCommentDto> {
    const row = await this.ticketRepo.findByCode(code);
    if (!row) {
      throw new AppError(404, "TICKET_NOT_FOUND", `No se encontró el ticket ${code}.`);
    }

    if (currentUser.role === "usuario" && row.requester_id !== currentUser.id) {
      throw new AppError(403, "FORBIDDEN", "No tienes permiso para comentar en este ticket.");
    }

    if (row.status === "cerrado") {
      throw new AppError(400, "TICKET_CLOSED", "No se pueden agregar comentarios a un ticket cerrado.");
    }

    if (input.isInternal && currentUser.role === "usuario") {
      throw new AppError(403, "FORBIDDEN", "Solo el personal de la OTI puede registrar notas internas.");
    }

    return this.ticketRepo.addCommentWithAudit({
      ticketId: row.id,
      authorId: currentUser.id,
      body: input.body,
      isInternal: input.isInternal,
    });
  }
}
