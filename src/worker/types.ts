export type UserRole = "usuario" | "tecnico" | "admin";

export type TicketPriority = "critica" | "alta" | "media" | "baja";

export type TicketStatus =
  | "abierto"
  | "en_progreso"
  | "en_espera"
  | "resuelto"
  | "cerrado";

export type SlaState = "en_tiempo" | "en_riesgo" | "vencido";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string | null;
  isActive: boolean;
}

export interface AppBindings {
  Bindings: Env;
  Variables: {
    user: AuthUser;
    optionalUser: AuthUser | null;
    requestId: string;
  };
}

export interface CategoryDto {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface LocationDto {
  id: number;
  name: string;
  building: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface SlaInfo {
  hours: number;
  dueAt: string;
  state: SlaState;
  consumedPercent: number;
  remainingMinutes: number;
  isPaused: boolean;
  isStopped: boolean;
}

export interface TicketSummaryDto {
  id: number;
  code: string;
  title: string;
  description: string;
  categoryId: number;
  categoryName: string;
  locationId: number | null;
  locationName: string | null;
  locationDetail: string;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: number;
  requesterName: string;
  requesterEmail: string;
  assigneeId: number | null;
  assigneeName: string | null;
  sla: SlaInfo;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketCommentDto {
  id: number;
  ticketId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketEventDto {
  id: number;
  ticketId: number;
  actorId: number;
  actorName: string;
  actorRole: UserRole;
  eventType: string;
  oldValue: string | null;
  newValue: string | null;
  metadataJson: string | null;
  createdAt: string;
}

export interface TicketDetailDto extends TicketSummaryDto {
  comments: TicketCommentDto[];
  events: TicketEventDto[];
  allowedTransitions: TicketStatus[];
}

export interface KbArticleDto {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  categoryId: number;
  categoryName: string;
  authorId: number;
  authorName: string;
  isPublished: boolean;
  helpfulYes: number;
  helpfulNo: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardMetricsDto {
  summary: {
    totalTickets: number;
    activeTickets: number;
    resolvedTickets: number;
    avgResolutionHours: number | null;
    slaCompliancePercent: number | null;
    atRiskOrBreachedCount: number;
  };
  byStatus: Array<{ status: TicketStatus; count: number }>;
  byCategory: Array<{ categoryId: number; categoryName: string; count: number }>;
  byPriority: Array<{ priority: TicketPriority; count: number }>;
  criticalOrAtRiskTickets: TicketSummaryDto[];
}
