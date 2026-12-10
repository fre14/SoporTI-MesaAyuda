import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronRight, Lightbulb, Send, X } from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  PRIORITY_LABELS,
  PRIORITY_SLA_HOURS,
  type Category,
  type KbArticle,
  type LocationItem,
  type TicketPriority,
  type TicketSummary,
} from "../types/index.ts";

const PRIORITIES: TicketPriority[] = ["critica", "alta", "media", "baja"];

export function NewTicketPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [suggestions, setSuggestions] = useState<KbArticle[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<KbArticle | null>(null);

  const [categoryId, setCategoryId] = useState<number>(0);
  const [priority, setPriority] = useState<TicketPriority>("media");
  const [locationId, setLocationId] = useState<string>("");
  const [locationDetail, setLocationDetail] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [cats, locs] = await Promise.all([
          apiRequest<{ items: Category[] }>("/api/categories"),
          apiRequest<{ items: LocationItem[] }>("/api/locations"),
        ]);
        setCategories(cats.items);
        setLocations(locs.items);
        if (cats.items.length > 0) {
          setCategoryId(cats.items[0].id);
        }
      } catch {
        // Silencioso; se mostrará al enviar si falla
      }
    })();
  }, []);

  // Sugerencias automáticas de Base de Conocimiento (RF-09)
  useEffect(() => {
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const params = new URLSearchParams({ limit: "3" });
          if (title.trim().length >= 3) params.set("q", title.trim());
          if (categoryId > 0) params.set("categoryId", String(categoryId));
          const data = await apiRequest<{ items: KbArticle[] }>(
            `/api/kb/articles?${params.toString()}`,
          );
          setSuggestions(data.items);
        } catch {
          setSuggestions([]);
        }
      })();
    }, 250);

    return () => clearTimeout(timer);
  }, [title, categoryId]);

  const handleLocationPreset = (val: string) => {
    setLocationId(val);
    const chosen = locations.find((l) => String(l.id) === val);
    if (chosen && !locationDetail.trim()) {
      setLocationDetail(chosen.building ? `${chosen.building} - ${chosen.name}` : chosen.name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        categoryId,
        locationId: locationId ? Number(locationId) : null,
        locationDetail,
        priority,
      };
      const data = await apiRequest<{ ticket: TicketSummary }>("/api/tickets", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      navigate(`/tickets/${data.ticket.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar el ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <nav className="flex items-center gap-1.5 text-xs font-medium text-[#434652]">
          <Link to="/mis-tickets" className="hover:text-[#0B3D91]">
            Mis tickets
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#0B1C30] font-semibold">Nuevo ticket</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna principal: Formulario */}
          <div className="lg:col-span-8 rounded-xl border border-[#C4C6D3]/60 bg-white p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-[#0B1C30]">
                Registrar nueva solicitud de soporte TI
              </h1>
              <p className="text-sm text-[#434652] mt-1">
                Describe la falla y su ubicación exacta. Al enviar recibirás un código{" "}
                <span className="tabular-mono font-semibold text-[#0B3D91]">TK-XXXX</span> para seguimiento.
              </p>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <div>
                <label htmlFor="category" className="block text-sm font-medium mb-1.5">
                  Categoría del problema
                </label>
                <select
                  id="category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-medium mb-2">
                  Prioridad y tiempo máximo de atención (SLA)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PRIORITIES.map((p) => {
                    const selected = priority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? "border-[#0B3D91] bg-[#EFF4FF] ring-2 ring-[#0B3D91]/20"
                            : "border-[#C4C6D3] bg-white hover:bg-[#F8F9FF]"
                        }`}
                      >
                        <span className="block text-sm font-bold text-[#0B1C30]">
                          {PRIORITY_LABELS[p]}
                        </span>
                        <span className="tabular-mono block text-xs font-semibold text-[#0B3D91] mt-0.5">
                          SLA: {PRIORITY_SLA_HOURS[p]} h
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="locationId" className="block text-sm font-medium mb-1.5">
                    Ambiente frecuente UNSCH (opcional)
                  </label>
                  <select
                    id="locationId"
                    value={locationId}
                    onChange={(e) => handleLocationPreset(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                  >
                    <option value="">Seleccionar catálogo...</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.building ? `${loc.building} – ${loc.name}` : loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="locationDetail" className="block text-sm font-medium mb-1.5">
                    Ubicación / Ambiente específico *
                  </label>
                  <input
                    id="locationDetail"
                    type="text"
                    required
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    placeholder="Ej. Pabellón H - Lab 01, PC-08"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="title" className="block text-sm font-medium mb-1.5">
                  Título breve del problema *
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  minLength={5}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Sin acceso a la red WiFi institucional en Pabellón H"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium mb-1.5">
                  Descripción detallada *
                </label>
                <textarea
                  id="description"
                  rows={5}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Indica qué ocurre, desde cuándo, mensajes de error o equipo afectado..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                />
              </div>

              {error ? (
                <div className="rounded-lg bg-[#FFDAD6] text-[#93000A] px-3.5 py-2.5 text-xs font-medium">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <Link
                  to="/mis-tickets"
                  className="inline-flex items-center justify-center rounded-lg border border-[#C4C6D3] px-5 py-2.5 text-sm font-semibold text-[#434652] hover:bg-[#EFF4FF]"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B3D91] hover:bg-[#002869] disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? "Enviando..." : "Enviar ticket"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Columna lateral derecha: Sugerencias KB (RF-09) */}
          <aside className="lg:col-span-4 rounded-xl border border-[#C4C6D3]/60 border-t-4 border-t-[#F2A900] bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0B1C30]">
                  Artículos sugeridos de la Base de Conocimiento
                </h2>
                <p className="text-xs text-[#434652] mt-0.5">
                  Revisa estas guías rápidas antes de enviar tu solicitud.
                </p>
              </div>
            </div>

            {suggestions.length === 0 ? (
              <p className="text-xs text-[#434652] bg-[#F8F9FF] rounded-lg p-3">
                No hay guías coincidentes para tu búsqueda actual. Continúa registrando tu ticket.
              </p>
            ) : (
              <div className="space-y-3">
                {suggestions.map((article) => (
                  <div
                    key={article.id}
                    className="rounded-lg border border-[#C4C6D3]/60 bg-[#F8F9FF] p-3.5 space-y-1.5"
                  >
                    <span className="inline-block text-[11px] font-semibold text-[#0B3D91]">
                      {article.categoryName}
                    </span>
                    <h3 className="text-sm font-semibold text-[#0B1C30] leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-[#434652] line-clamp-2">{article.summary}</p>
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3D91] hover:underline pt-1 cursor-pointer"
                    >
                      <span>Leer solución</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <Link
              to="/base-conocimiento"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3D91] hover:underline"
            >
              <BookOpen className="h-4 w-4" />
              <span>Explorar toda la Base de Conocimiento</span>
            </Link>
          </aside>
        </div>
      </div>

      {/* Modal lector rápido de artículo sugerido */}
      {selectedArticle ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#0B3D91]">
                  {selectedArticle.categoryName}
                </span>
                <h3 className="text-lg font-bold text-[#0B1C30] mt-1">{selectedArticle.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="p-1.5 rounded-lg text-[#434652] hover:bg-[#EFF4FF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="text-sm text-[#0B1C30] whitespace-pre-line leading-relaxed bg-[#F8F9FF] rounded-lg p-4 border border-[#C4C6D3]/50">
              {selectedArticle.content}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="rounded-lg bg-[#0B3D91] px-4 py-2 text-sm font-semibold text-white hover:bg-[#002869]"
              >
                Cerrar guía
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
