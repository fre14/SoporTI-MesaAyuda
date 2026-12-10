import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Ticket,
} from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { CodePill, PriorityBadge, SlaBadge, StatusBadge } from "../components/Badges.tsx";
import { KpiCard } from "../components/KpiCard.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  STATUS_LABELS,
  formatRemainingSla,
  type DashboardMetrics,
  type TicketStatus,
  type User,
} from "../types/index.ts";

const STATUS_BAR_COLORS: Record<TicketStatus, string> = {
  abierto: "bg-[#2563EB]",
  en_progreso: "bg-[#4F46E5]",
  en_espera: "bg-[#D97706]",
  resuelto: "bg-[#16A34A]",
  cerrado: "bg-[#64748B]",
};

export function AdminDashboardPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const [metricsRes, usersRes] = await Promise.all([
        apiRequest<{ metrics: DashboardMetrics }>(`/api/dashboard/metrics?${params.toString()}`),
        apiRequest<{ items: User[] }>("/api/users?isActive=true&limit=50"),
      ]);
      setMetrics(metricsRes.metrics);
      setTechnicians(usersRes.items.filter((u) => u.role === "tecnico" || u.role === "admin"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el dashboard.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleQuickAssign = async (code: string, assigneeId: string) => {
    if (!assigneeId) return;
    try {
      await apiRequest(`/api/tickets/${code}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assigneeId: Number(assigneeId) }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al asignar técnico.");
    }
  };

  const exportUrl = `/api/dashboard/export${
    from || to
      ? `?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}) }).toString()}`
      : ""
  }`;

  const maxCategoryCount = Math.max(
    1,
    ...(metrics?.byCategory.map((c) => c.count) ?? [1]),
  );
  const totalForStatus = Math.max(1, metrics?.summary.totalTickets ?? 1);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1C30]">Panel de control gerencial OTI</h1>
            <p className="text-sm text-[#434652] mt-1">
              Indicadores operativos, distribución de incidencias y cumplimiento de SLA en la UNSCH.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              aria-label="Fecha inicio"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-2 text-xs border border-[#C4C6D3] rounded-lg bg-white"
            />
            <span className="text-xs text-[#434652]">a</span>
            <input
              type="date"
              aria-label="Fecha fin"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-2 text-xs border border-[#C4C6D3] rounded-lg bg-white"
            />
            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4C6D3] bg-white hover:bg-[#EFF4FF] px-3.5 py-2 text-xs font-semibold text-[#0B3D91]"
            >
              <Download className="h-4 w-4" />
              <span>Exportar CSV</span>
            </a>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl bg-[#FFDAD6] p-4 text-sm text-[#93000A]">{error}</div>
        ) : null}

        {loading || !metrics ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
            Consolidando métricas de SoporTI...
          </div>
        ) : (
          <>
            {/* 4 Tarjetas KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard
                title="Total de tickets"
                value={metrics.summary.totalTickets}
                subtitle={`${metrics.summary.resolvedTickets} resueltos`}
                icon={<Ticket className="h-5 w-5" />}
                tone="primary"
              />
              <KpiCard
                title="Tickets activos"
                value={metrics.summary.activeTickets}
                subtitle={`${metrics.summary.atRiskOrBreachedCount} en riesgo o vencidos`}
                icon={<FolderKanban className="h-5 w-5" />}
                tone={metrics.summary.atRiskOrBreachedCount > 0 ? "warning" : "default"}
              />
              <KpiCard
                title="Tiempo prom. resolución"
                value={
                  metrics.summary.avgResolutionHours !== null
                    ? `${metrics.summary.avgResolutionHours} h`
                    : "N/A"
                }
                subtitle="Excluye pausas En espera"
                icon={<Clock className="h-5 w-5" />}
                tone="default"
              />
              <KpiCard
                title="Cumplimiento de SLA"
                value={
                  metrics.summary.slaCompliancePercent !== null
                    ? `${metrics.summary.slaCompliancePercent}%`
                    : "N/A"
                }
                subtitle="Meta institucional OTI"
                icon={<CheckCircle2 className="h-5 w-5" />}
                tone={
                  (metrics.summary.slaCompliancePercent ?? 100) >= 85 ? "success" : "danger"
                }
              />
            </div>

            {/* Gráficos en 2 columnas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="rounded-xl border border-[#C4C6D3]/60 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1C30] flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#0B3D91]" />
                  <span>Tickets por estado</span>
                </h2>
                <div className="space-y-3">
                  {metrics.byStatus.map((item) => {
                    const pct = Math.round((item.count / totalForStatus) * 100);
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span className="text-[#0B1C30]">{STATUS_LABELS[item.status]}</span>
                          <span className="tabular-mono text-[#434652]">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#EFF4FF] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${STATUS_BAR_COLORS[item.status]}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-xl border border-[#C4C6D3]/60 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1C30]">Tickets por categoría</h2>
                {metrics.byCategory.length === 0 ? (
                  <p className="text-sm text-[#434652] py-6 text-center">
                    No existen tickets registrados en este rango.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {metrics.byCategory.map((cat) => {
                      const width = Math.round((cat.count / maxCategoryCount) * 100);
                      return (
                        <div key={cat.categoryId} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-[#0B1C30]">{cat.categoryName}</span>
                            <span className="tabular-mono text-[#0B3D91] font-semibold">
                              {cat.count}
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#EFF4FF] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0B3D91]"
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Tabla inferior: Críticos o con SLA en riesgo */}
            <section className="rounded-xl border border-[#C4C6D3]/60 bg-white shadow-sm overflow-hidden">
              <div className="p-5 border-b border-[#C4C6D3]/50 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#0B1C30]">
                    Tickets críticos o con SLA en riesgo
                  </h2>
                  <p className="text-xs text-[#434652] mt-0.5">
                    Asigna rápidamente un responsable para evitar incumplimientos de SLA.
                  </p>
                </div>
              </div>

              {metrics.criticalOrAtRiskTickets.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#434652]">
                  No hay tickets críticos ni con SLA en riesgo en este momento.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#EFF4FF] border-b border-[#C4C6D3]/60 text-xs font-semibold uppercase tracking-wider text-[#434652]">
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Título y solicitante</th>
                        <th className="px-4 py-3">Prioridad</th>
                        <th className="px-4 py-3">Estado</th>
                        <th className="px-4 py-3">Semáforo SLA</th>
                        <th className="px-4 py-3">Asignar técnico</th>
                        <th className="px-4 py-3 text-right">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6D3]/40 text-sm">
                      {metrics.criticalOrAtRiskTickets.map((t) => (
                        <tr key={t.id} className="hover:bg-[#F8F9FF]">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <CodePill code={t.code} />
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              to={`/tickets/${t.code}`}
                              className="font-semibold text-[#0B1C30] hover:text-[#0B3D91] block"
                            >
                              {t.title}
                            </Link>
                            <span className="text-xs text-[#434652]">
                              {t.requesterName} · {t.categoryName}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <PriorityBadge priority={t.priority} />
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={t.status} />
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <SlaBadge state={t.sla.state} extra={formatRemainingSla(t.sla)} />
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              aria-label={`Asignar técnico a ${t.code}`}
                              value={t.assigneeId ? String(t.assigneeId) : ""}
                              onChange={(e) => void handleQuickAssign(t.code, e.target.value)}
                              className="px-2.5 py-1.5 text-xs border border-[#C4C6D3] rounded-lg bg-white"
                            >
                              <option value="">Por asignar...</option>
                              {technicians.map((tech) => (
                                <option key={tech.id} value={tech.id}>
                                  {tech.fullName}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <Link
                              to={`/tickets/${t.code}`}
                              className="text-xs font-semibold text-[#0B3D91] hover:underline"
                            >
                              Ver detalle
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
