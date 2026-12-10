import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  Tag,
  UserCheck,
} from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { CodePill, PriorityBadge, SlaBadge, StatusBadge } from "../components/Badges.tsx";
import { useAuth } from "../context/AuthContext.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  ROLE_LABELS,
  STATUS_LABELS,
  formatDateTimeEs,
  formatRemainingSla,
  type TicketDetail,
  type TicketStatus,
  type User,
} from "../types/index.ts";

const EVENT_LABELS: Record<string, string> = {
  creado: "Ticket registrado",
  asignado: "Técnico asignado",
  reasignado: "Ticket reasignado",
  cambio_estado: "Cambio de estado",
  cambio_prioridad: "Cambio de prioridad",
  comentario: "Comentario público",
  nota_interna: "Nota interna (OTI)",
  reabierto: "Ticket reabierto",
};

export function TicketDetailPage() {
  const { code = "" } = useParams();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"all" | "public" | "internal">("all");
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);

  const [nextStatus, setNextStatus] = useState<TicketStatus | "">("");
  const [statusComment, setStatusComment] = useState("");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isStaff = user?.role === "tecnico" || user?.role === "admin";

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ ticket: TicketDetail }>(`/api/tickets/${code}`);
      setTicket(data.ticket);
      setAssigneeId(data.ticket.assigneeId ? String(data.ticket.assigneeId) : "");
      setNextStatus("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el ticket.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (user?.role === "admin") {
      void (async () => {
        try {
          const res = await apiRequest<{ items: User[] }>("/api/users?isActive=true&limit=50");
          setTechnicians(res.items.filter((u) => u.role === "tecnico" || u.role === "admin"));
        } catch {
          // ignore
        }
      })();
    }
  }, [user?.role]);

  const handleAssignSelf = async () => {
    if (!ticket) return;
    setBusy(true);
    setActionErr(null);
    setActionMsg(null);
    try {
      const data = await apiRequest<{ ticket: TicketDetail }>(
        `/api/tickets/${ticket.code}/assign-self`,
        { method: "POST" },
      );
      setTicket(data.ticket);
      setActionMsg("Ticket asignado a tu bandeja.");
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "No se pudo tomar el ticket.");
    } finally {
      setBusy(false);
    }
  };

  const handleAssignAdmin = async () => {
    if (!ticket || !assigneeId) return;
    setBusy(true);
    setActionErr(null);
    setActionMsg(null);
    try {
      const data = await apiRequest<{ ticket: TicketDetail }>(
        `/api/tickets/${ticket.code}/assign`,
        {
          method: "PATCH",
          body: JSON.stringify({ assigneeId: Number(assigneeId) }),
        },
      );
      setTicket(data.ticket);
      setActionMsg("Responsable actualizado correctamente.");
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "No se pudo asignar.");
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !nextStatus) return;
    setBusy(true);
    setActionErr(null);
    setActionMsg(null);
    try {
      const data = await apiRequest<{ ticket: TicketDetail }>(
        `/api/tickets/${ticket.code}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
            comment: statusComment.trim() || undefined,
          }),
        },
      );
      setTicket(data.ticket);
      setNextStatus("");
      setStatusComment("");
      setActionMsg("Estado del ticket actualizado.");
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !commentBody.trim()) return;
    setBusy(true);
    setActionErr(null);
    try {
      await apiRequest(`/api/tickets/${ticket.code}/comments`, {
        method: "POST",
        body: JSON.stringify({
          body: commentBody,
          isInternal: isStaff ? isInternal : false,
        }),
      });
      setCommentBody("");
      await loadTicket();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : "No se pudo guardar el comentario.");
    } finally {
      setBusy(false);
    }
  };

  const backHref = user?.role === "usuario" ? "/mis-tickets" : "/bandeja";
  const backLabel = user?.role === "usuario" ? "Mis tickets" : "Bandeja de tickets";

  const filteredComments = (ticket?.comments ?? []).filter((c) => {
    if (tab === "public") return !c.isInternal;
    if (tab === "internal") return c.isInternal;
    return true;
  });

  const needsStatusReason =
    nextStatus === "en_espera" ||
    nextStatus === "resuelto" ||
    (ticket?.status === "resuelto" && nextStatus === "en_progreso");

  const progressWidth = Math.min(100, Math.max(4, ticket?.sla.consumedPercent ?? 0));
  const progressColor =
    ticket?.sla.state === "vencido"
      ? "bg-[#DC2626]"
      : ticket?.sla.state === "en_riesgo"
        ? "bg-[#D97706]"
        : "bg-[#16A34A]";

  return (
    <AppShell>
      {loading ? (
        <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
          Cargando detalle del ticket...
        </div>
      ) : error || !ticket ? (
        <div className="rounded-xl border border-[#BA1A1A]/30 bg-[#FFDAD6] p-6 text-sm text-[#93000A]">
          {error ?? "Ticket no encontrado."}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Breadcrumb y Cabecera */}
          <div className="space-y-3">
            <nav className="flex items-center gap-1.5 text-xs font-medium text-[#434652]">
              <Link to={backHref} className="hover:text-[#0B3D91]">
                {backLabel}
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="tabular-mono font-semibold text-[#0B1C30]">{ticket.code}</span>
            </nav>

            <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CodePill code={ticket.code} />
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} showHours />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#0B1C30]">{ticket.title}</h1>
                </div>

                <div className="lg:min-w-[270px] rounded-lg bg-[#F8F9FF] border border-[#C4C6D3]/50 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <SlaBadge state={ticket.sla.state} extra={formatRemainingSla(ticket.sla)} />
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${progressColor}`}
                      style={{ width: `${progressWidth}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#434652]">
                    Límite SLA: {formatDateTimeEs(ticket.sla.dueAt)} ({ticket.sla.consumedPercent}% consumido)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {actionMsg ? (
            <div className="rounded-lg bg-[#DCFCE7] text-[#166534] px-4 py-2.5 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{actionMsg}</span>
            </div>
          ) : null}

          {actionErr ? (
            <div className="rounded-lg bg-[#FFDAD6] text-[#93000A] px-4 py-2.5 text-xs font-semibold">
              {actionErr}
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna izquierda: Descripción y Conversación */}
            <div className="lg:col-span-8 space-y-6">
              <section className="rounded-xl border border-[#C4C6D3]/60 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#434652]">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EFF4FF] px-2.5 py-1 font-medium text-[#0B3D91]">
                    <Tag className="h-3.5 w-3.5" />
                    {ticket.categoryName}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F1F5F9] px-2.5 py-1 font-medium text-[#334155]">
                    <MapPin className="h-3.5 w-3.5" />
                    {ticket.locationDetail}
                  </span>
                </div>
                <div className="text-sm text-[#0B1C30] whitespace-pre-line leading-relaxed">
                  {ticket.description}
                </div>
              </section>

              {/* Conversación */}
              <section className="rounded-xl border border-[#C4C6D3]/60 bg-white p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#C4C6D3]/50 pb-4">
                  <h2 className="text-base font-bold text-[#0B1C30] flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#0B3D91]" />
                    <span>Conversación y seguimiento</span>
                  </h2>

                  {isStaff ? (
                    <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setTab("all")}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          tab === "all" ? "bg-white text-[#0B3D91] shadow-xs" : "text-[#434652]"
                        }`}
                      >
                        Todos ({ticket.comments.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("public")}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          tab === "public" ? "bg-white text-[#0B3D91] shadow-xs" : "text-[#434652]"
                        }`}
                      >
                        Públicos
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab("internal")}
                        className={`px-3 py-1 rounded-md cursor-pointer ${
                          tab === "internal" ? "bg-[#FEF3C7] text-[#92400E] shadow-xs" : "text-[#434652]"
                        }`}
                      >
                        Notas internas (Solo OTI)
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-3">
                  {filteredComments.length === 0 ? (
                    <p className="text-sm text-[#434652] py-4 text-center">
                      No hay comentarios registrados aún.
                    </p>
                  ) : (
                    filteredComments.map((c) => (
                      <div
                        key={c.id}
                        className={`rounded-xl p-4 border ${
                          c.isInternal
                            ? "bg-[#FEF3C7]/45 border-[#F59E0B]/40"
                            : "bg-[#F8F9FF] border-[#C4C6D3]/50"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#0B1C30]">{c.authorName}</span>
                            <span className="text-[11px] rounded-full bg-white px-2 py-0.5 border border-[#C4C6D3]/60 text-[#434652]">
                              {ROLE_LABELS[c.authorRole]}
                            </span>
                            {c.isInternal ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                <Lock className="h-3 w-3" />
                                Solo OTI
                              </span>
                            ) : null}
                          </div>
                          <span className="text-[11px] text-[#434652]">
                            {formatDateTimeEs(c.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-[#0B1C30] whitespace-pre-line">{c.body}</p>
                      </div>
                    ))
                  )}
                </div>

                {ticket.status !== "cerrado" ? (
                  <form onSubmit={(e) => void handleAddComment(e)} className="space-y-3 pt-3 border-t border-[#C4C6D3]/50">
                    <textarea
                      rows={3}
                      required
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder={
                        isInternal
                          ? "Escribe una nota interna técnica (invisible para el usuario)..."
                          : "Escribe un comentario de seguimiento..."
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {isStaff ? (
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#434652] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isInternal}
                            onChange={(e) => setIsInternal(e.target.checked)}
                            className="rounded border-[#C4C6D3] text-[#0B3D91] focus:ring-[#0B3D91]"
                          />
                          <span>Marcar como nota interna (Solo OTI)</span>
                        </label>
                      ) : (
                        <span className="text-xs text-[#434652]">
                          Tu respuesta será visible para el técnico asignado.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={busy || !commentBody.trim()}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B3D91] hover:bg-[#002869] disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                        <span>{isInternal ? "Guardar nota" : "Enviar comentario"}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-[#434652] italic pt-2 border-t border-[#C4C6D3]/50">
                    Este ticket está cerrado y no admite nuevos comentarios.
                  </p>
                )}
              </section>
            </div>

            {/* Columna derecha: Metadatos, Acciones y Línea de tiempo */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-[#0B1C30]">Gestión y Metadatos</h2>

                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#434652]">Solicitante:</dt>
                    <dd className="font-semibold text-right text-[#0B1C30]">{ticket.requesterName}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#434652]">Técnico asignado:</dt>
                    <dd className="font-semibold text-right text-[#0B1C30]">
                      {ticket.assigneeName ?? "Sin asignar"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#434652]">Creado:</dt>
                    <dd className="text-right text-[#0B1C30]">{formatDateTimeEs(ticket.createdAt)}</dd>
                  </div>
                </dl>

                {/* Autoasignar (técnico/admin) */}
                {isStaff && ticket.status === "abierto" && !ticket.assigneeId ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAssignSelf()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#F2A900] hover:bg-[#D99700] text-[#001947] font-bold text-xs py-2.5 px-3 cursor-pointer"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>Tomar ticket (Autoasignarme)</span>
                  </button>
                ) : null}

                {/* Asignación por administrador */}
                {user?.role === "admin" && technicians.length > 0 ? (
                  <div className="pt-3 border-t border-[#C4C6D3]/50 space-y-2">
                    <label htmlFor="assignTech" className="block text-xs font-semibold text-[#434652]">
                      Asignar / Reasignar técnico
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="assignTech"
                        value={assigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        className="flex-1 px-2.5 py-2 text-xs border border-[#C4C6D3] rounded-lg bg-white"
                      >
                        <option value="">Seleccionar técnico...</option>
                        {technicians.map((tech) => (
                          <option key={tech.id} value={tech.id}>
                            {tech.fullName}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy || !assigneeId}
                        onClick={() => void handleAssignAdmin()}
                        className="rounded-lg bg-[#0B3D91] px-3 py-2 text-xs font-semibold text-white hover:bg-[#002869] disabled:opacity-50 cursor-pointer"
                      >
                        Asignar
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Cambio de estado según transiciones permitidas */}
                {ticket.allowedTransitions.length > 0 ? (
                  <form
                    onSubmit={(e) => void handleStatusChange(e)}
                    className="pt-3 border-t border-[#C4C6D3]/50 space-y-2.5"
                  >
                    <label htmlFor="nextStatus" className="block text-xs font-semibold text-[#434652]">
                      Cambiar estado
                    </label>
                    <select
                      id="nextStatus"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as TicketStatus | "")}
                      className="w-full px-3 py-2 text-xs border border-[#C4C6D3] rounded-lg bg-white"
                    >
                      <option value="">Seleccionar nuevo estado...</option>
                      {ticket.allowedTransitions.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>

                    {nextStatus ? (
                      <textarea
                        rows={2}
                        required={needsStatusReason}
                        value={statusComment}
                        onChange={(e) => setStatusComment(e.target.value)}
                        placeholder={
                          needsStatusReason
                            ? "Motivo o resumen de solución (obligatorio)..."
                            : "Comentario opcional del cambio..."
                        }
                        className="w-full px-3 py-2 text-xs border border-[#C4C6D3] rounded-lg"
                      />
                    ) : null}

                    <button
                      type="submit"
                      disabled={busy || !nextStatus}
                      className="w-full rounded-lg bg-[#0B3D91] hover:bg-[#002869] disabled:opacity-50 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Actualizar estado
                    </button>
                  </form>
                ) : null}
              </div>

              {/* Línea de tiempo / Auditoría */}
              <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-[#0B1C30] flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#0B3D91]" />
                  <span>Línea de tiempo / Auditoría</span>
                </h2>

                <ol className="relative border-l-2 border-[#DAE2FF] ml-2 space-y-4">
                  {ticket.events.map((ev) => (
                    <li key={ev.id} className="ml-4">
                      <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full bg-[#0B3D91] ring-4 ring-white" />
                      <p className="text-xs font-semibold text-[#0B1C30]">
                        {EVENT_LABELS[ev.eventType] ?? ev.eventType}
                      </p>
                      <p className="text-xs text-[#434652] mt-0.5">
                        {ev.actorName}
                        {ev.oldValue && ev.newValue
                          ? ` · ${ev.oldValue} → ${ev.newValue}`
                          : ev.newValue
                            ? ` · ${ev.newValue}`
                            : ""}
                      </p>
                      <time className="block text-[11px] text-[#747783] mt-0.5">
                        {formatDateTimeEs(ev.createdAt)}
                      </time>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
