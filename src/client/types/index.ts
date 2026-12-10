export type UserRole = "usuario" | "tecnico" | "admin";
export type TicketPriority = "critica" | "alta" | "media" | "baja";
export type TicketStatus = "abierto" | "en_progreso" | "en_espera" | "resuelto" | "cerrado";
export type SlaState = "en_tiempo" | "en_riesgo" | "vencido";

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  department: string | null;
  isActive: boolean;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface LocationItem {
  id: number;
  name: string;
  building: string | null;
  isActive: boolean;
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

export interface TicketSummary {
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

export interface TicketComment {
  id: number;
  ticketId: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketEvent {
  id: number;
  ticketId: number;
  actorId: number;
  actorName: string;
  actorRole: UserRole;
  eventType: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface TicketDetail extends TicketSummary {
  comments: TicketComment[];
  events: TicketEvent[];
  allowedTransitions: TicketStatus[];
}

export interface KbArticle {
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

export interface DashboardMetrics {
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
  criticalOrAtRiskTickets: TicketSummary[];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  usuario: "Usuario",
  tecnico: "Técnico OTI",
  admin: "Administrador",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  abierto: "Abierto",
  en_progreso: "En progreso",
  en_espera: "En espera",
  resuelto: "Resuelto",
  cerrado: "Cerrado",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  critica: "Crítica",
  alta: "Alta",
  media: "Media",
  baja: "Baja",
};

export const PRIORITY_SLA_HOURS: Record<TicketPriority, number> = {
  critica: 4,
  alta: 8,
  media: 24,
  baja: 72,
};

export const SLA_STATE_LABELS: Record<SlaState, string> = {
  en_tiempo: "En tiempo",
  en_riesgo: "En riesgo",
  vencido: "Vencido",
};

export function formatDateTimeEs(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRemainingSla(sla: SlaInfo): string {
  if (sla.isStopped) {
    return sla.state === "vencido" ? "Cerrado fuera de SLA" : "Cumplido";
  }
  if (sla.isPaused) {
    return "Pausado (En espera)";
  }
  const absMins = Math.abs(sla.remainingMinutes);
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  const formatted = hours > 0 ? `${hours} h ${mins} m` : `${mins} m`;
  return sla.remainingMinutes < 0 ? `Vencido hace ${formatted}` : `${formatted} restantes`;
}
