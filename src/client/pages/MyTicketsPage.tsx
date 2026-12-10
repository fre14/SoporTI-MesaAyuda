import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Ticket } from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { CodePill, PriorityBadge, SlaBadge, StatusBadge } from "../components/Badges.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  STATUS_LABELS,
  formatDateTimeEs,
  formatRemainingSla,
  type TicketStatus,
  type TicketSummary,
} from "../types/index.ts";

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | TicketStatus>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      params.set("limit", "30");

      const data = await apiRequest<{ items: TicketSummary[]; total: number }>(
        `/api/tickets?${params.toString()}`,
      );
      setTickets(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar tus tickets.");
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B1C30]">Mis tickets</h1>
            <p className="text-sm text-[#434652] mt-1">
              Consulta el seguimiento, prioridad y tiempos de atención de tus solicitudes de soporte TI.
            </p>
          </div>
          <Link
            to="/nuevo-ticket"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B3D91] hover:bg-[#002869] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo ticket</span>
          </Link>
        </div>

        {/* Barra de filtros */}
        <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-4 shadow-sm flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#747783] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por código TK-XXXX o título..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "" | TicketStatus)}
            aria-label="Filtrar por estado"
            className="px-3.5 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
          >
            <option value="">Todos los estados</option>
            {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((key) => (
              <option key={key} value={key}>
                {STATUS_LABELS[key]}
              </option>
            ))}
          </select>

          {(q || status) ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setStatus("");
              }}
              className="px-3.5 py-2 text-sm font-medium text-[#434652] hover:text-[#0B1C30] border border-[#C4C6D3] rounded-lg hover:bg-[#EFF4FF]"
            >
              Limpiar
            </button>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-xl border border-[#BA1A1A]/30 bg-[#FFDAD6] p-4 text-sm text-[#93000A]">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-8 text-center text-sm text-[#434652]">
            Cargando solicitudes...
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#EFF4FF] text-[#0B3D91] flex items-center justify-center">
              <Ticket className="h-6 w-6" />
            </div>
            <h2 className="text-base font-semibold text-[#0B1C30]">No hay tickets para mostrar</h2>
            <p className="text-sm text-[#434652] max-w-md mx-auto">
              {q || status
                ? "Prueba ajustando los filtros de búsqueda."
                : "Aún no has registrado incidencias. Crea tu primer ticket para recibir atención de la OTI."}
            </p>
            <div>
              <Link
                to="/nuevo-ticket"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B3D91] px-4 py-2 text-sm font-semibold text-white hover:bg-[#002869]"
              >
                <Plus className="h-4 w-4" />
                Registrar ticket
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs font-medium text-[#434652]">
              Mostrando {tickets.length} de {total} solicitudes
            </p>

            {/* Tabla en escritorio */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-[#C4C6D3]/60 bg-white shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF4FF] border-b border-[#C4C6D3]/60 text-xs font-semibold uppercase tracking-wider text-[#434652]">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Título y categoría</th>
                    <th className="px-4 py-3">Prioridad</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Técnico asignado</th>
                    <th className="px-4 py-3">Semáforo SLA</th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C4C6D3]/40 text-sm">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8F9FF] transition-colors">
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <CodePill code={t.code} />
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <Link
                          to={`/tickets/${t.code}`}
                          className="font-semibold text-[#0B1C30] hover:text-[#0B3D91] block"
                        >
                          {t.title}
                        </Link>
                        <span className="text-xs text-[#434652] mt-0.5 block">
                          {t.categoryName} · {t.locationDetail}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-[#434652] whitespace-nowrap">
                        {t.assigneeName ?? <span className="italic text-[#747783]">Por asignar</span>}
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <SlaBadge state={t.sla.state} extra={formatRemainingSla(t.sla)} />
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <Link
                          to={`/tickets/${t.code}`}
                          className="inline-flex items-center rounded-lg border border-[#C4C6D3] px-3 py-1.5 text-xs font-semibold text-[#0B3D91] hover:bg-[#EFF4FF]"
                        >
                          Ver detalle
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tarjetas en móvil */}
            <div className="md:hidden space-y-3">
              {tickets.map((t) => (
                <Link
                  key={t.id}
                  to={`/tickets/${t.code}`}
                  className="block rounded-xl border border-[#C4C6D3]/60 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <CodePill code={t.code} />
                    <StatusBadge status={t.status} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-[#0B1C30]">{t.title}</h3>
                    <p className="text-xs text-[#434652] mt-1">
                      {t.categoryName} · {t.locationDetail}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={t.priority} />
                    <SlaBadge state={t.sla.state} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#434652] pt-2 border-t border-[#C4C6D3]/40">
                    <span>Técnico: {t.assigneeName ?? "Por asignar"}</span>
                    <span>{formatDateTimeEs(t.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
