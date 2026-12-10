import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Inbox, Search, UserCheck, Wrench } from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { CodePill, PriorityBadge, SlaBadge, StatusBadge } from "../components/Badges.tsx";
import { KpiCard } from "../components/KpiCard.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  formatRemainingSla,
  type Category,
  type TicketPriority,
  type TicketStatus,
  type TicketSummary,
} from "../types/index.ts";

export function TechQueuePage() {
  const [assigneeTab, setAssigneeTab] = useState<"unassigned" | "mine" | "all">("unassigned");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | TicketStatus>("");
  const [priority, setPriority] = useState<"" | TicketPriority>("");
  const [categoryId, setCategoryId] = useState<string>("");

  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [counts, setCounts] = useState({ unassigned: 0, mine: 0, atRisk: 0 });
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiRequest<{ items: Category[] }>("/api/categories");
        setCategories(res.items);
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ assignee: assigneeTab, limit: "40" });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (priority) params.set("priority", priority);
      if (categoryId) params.set("categoryId", categoryId);

      const [queueRes, unassignedRes, mineRes, allRes] = await Promise.all([
        apiRequest<{ items: TicketSummary[]; total: number }>(`/api/tickets?${params.toString()}`),
        apiRequest<{ total: number }>("/api/tickets?assignee=unassigned&limit=1"),
        apiRequest<{ items: TicketSummary[]; total: number }>("/api/tickets?assignee=mine&limit=50"),
        apiRequest<{ items: TicketSummary[] }>("/api/tickets?assignee=all&limit=50"),
      ]);

      setTickets(queueRes.items);
      setCounts({
        unassigned: unassignedRes.total,
        mine: mineRes.items.filter((t) => t.status !== "resuelto" && t.status !== "cerrado").length,
        atRisk: allRes.items.filter(
          (t) =>
            t.status !== "resuelto" &&
            t.status !== "cerrado" &&
            (t.sla.state === "en_riesgo" || t.sla.state === "vencido"),
        ).length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la bandeja.");
    } finally {
      setLoading(false);
    }
  }, [assigneeTab, q, status, priority, categoryId]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleSelfAssign = async (code: string) => {
    setBusyCode(code);
    setError(null);
    try {
      await apiRequest(`/api/tickets/${code}/assign-self`, { method: "POST" });
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo tomar el ticket.");
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1C30]">Bandeja de atención técnica</h1>
          <p className="text-sm text-[#434652] mt-1">
            Supervisa la cola de incidencias, toma tickets disponibles y controla los plazos SLA.
          </p>
        </div>

        {/* 3 tarjetas resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard
            title="Sin asignar"
            value={counts.unassigned}
            subtitle="Pendientes de asignación"
            icon={<Inbox className="h-5 w-5" />}
            tone="primary"
          />
          <KpiCard
            title="Mis tickets activos"
            value={counts.mine}
            subtitle="En curso bajo tu atención"
            icon={<Wrench className="h-5 w-5" />}
            tone="default"
          />
          <KpiCard
            title="En riesgo / vencidos"
            value={counts.atRisk}
            subtitle="Prioridad de respuesta SLA"
            icon={<AlertTriangle className="h-5 w-5" />}
            tone={counts.atRisk > 0 ? "danger" : "success"}
          />
        </div>

        {/* Filtros segmentados + buscador */}
        <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-[#EFF4FF] p-1 text-xs font-semibold">
              {(
                [
                  ["unassigned", "Sin asignar"],
                  ["mine", "Mis tickets"],
                  ["all", "Todos"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAssigneeTab(key)}
                  className={`px-3.5 py-2 rounded-md transition-colors cursor-pointer ${
                    assigneeTab === key
                      ? "bg-[#0B3D91] text-white shadow-xs"
                      : "text-[#434652] hover:text-[#0B1C30]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-[#747783] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar TK-XXXX, título o aula..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25"
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "" | TicketStatus)}
              className="px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white"
            >
              <option value="">Estado: Todos</option>
              {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((k) => (
                <option key={k} value={k}>
                  {STATUS_LABELS[k]}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as "" | TicketPriority)}
              className="px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white"
            >
              <option value="">Prioridad: Todas</option>
              {(Object.keys(PRIORITY_LABELS) as TicketPriority[]).map((k) => (
                <option key={k} value={k}>
                  {PRIORITY_LABELS[k]}
                </option>
              ))}
            </select>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white"
            >
              <option value="">Categoría: Todas</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl bg-[#FFDAD6] p-4 text-sm text-[#93000A]">{error}</div>
        ) : null}

        {loading ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
            Cargando bandeja técnica...
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
            No hay tickets que coincidan con los filtros seleccionados.
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-hidden rounded-xl border border-[#C4C6D3]/60 bg-white shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF4FF] border-b border-[#C4C6D3]/60 text-xs font-semibold uppercase tracking-wider text-[#434652]">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Solicitante y ubicación</th>
                    <th className="px-4 py-3">Título y categoría</th>
                    <th className="px-4 py-3">Prioridad</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Semáforo SLA</th>
                    <th className="px-4 py-3">Responsable</th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C4C6D3]/40 text-sm">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8F9FF]">
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <CodePill code={t.code} />
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="font-semibold text-[#0B1C30] block text-xs">
                          {t.requesterName}
                        </span>
                        <span className="text-xs text-[#434652] block mt-0.5">
                          {t.locationDetail}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <Link
                          to={`/tickets/${t.code}`}
                          className="font-semibold text-[#0B1C30] hover:text-[#0B3D91] block"
                        >
                          {t.title}
                        </Link>
                        <span className="text-xs text-[#434652]">{t.categoryName}</span>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <SlaBadge state={t.sla.state} extra={formatRemainingSla(t.sla)} />
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-[#434652] whitespace-nowrap">
                        {t.assigneeName ?? <span className="italic text-[#747783]">Por asignar</span>}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        {t.status === "abierto" && !t.assigneeId ? (
                          <button
                            type="button"
                            disabled={busyCode === t.code}
                            onClick={() => void handleSelfAssign(t.code)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3D91] hover:bg-[#002869] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>{busyCode === t.code ? "Tomando..." : "Tomar ticket"}</span>
                          </button>
                        ) : (
                          <Link
                            to={`/tickets/${t.code}`}
                            className="inline-flex items-center rounded-lg border border-[#C4C6D3] px-3 py-1.5 text-xs font-semibold text-[#0B3D91] hover:bg-[#EFF4FF]"
                          >
                            Atender
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:hidden space-y-3">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[#C4C6D3]/60 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <CodePill code={t.code} />
                    <StatusBadge status={t.status} />
                  </div>
                  <div>
                    <Link
                      to={`/tickets/${t.code}`}
                      className="font-semibold text-sm text-[#0B1C30] hover:text-[#0B3D91]"
                    >
                      {t.title}
                    </Link>
                    <p className="text-xs text-[#434652] mt-1">
                      {t.requesterName} · {t.locationDetail}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <PriorityBadge priority={t.priority} />
                    <SlaBadge state={t.sla.state} />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#C4C6D3]/40">
                    <span className="text-xs text-[#434652]">
                      {t.assigneeName ?? "Sin asignar"}
                    </span>
                    {t.status === "abierto" && !t.assigneeId ? (
                      <button
                        type="button"
                        onClick={() => void handleSelfAssign(t.code)}
                        className="rounded-lg bg-[#0B3D91] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Tomar ticket
                      </button>
                    ) : (
                      <Link
                        to={`/tickets/${t.code}`}
                        className="rounded-lg border border-[#C4C6D3] px-3 py-1.5 text-xs font-semibold text-[#0B3D91]"
                      >
                        Atender
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
