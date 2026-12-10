import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { useAuth } from "../context/AuthContext.tsx";
import { apiRequest } from "../lib/api.ts";
import { formatDateTimeEs, type Category, type KbArticle } from "../types/index.ts";

export function KnowledgeBasePage() {
  const { user } = useAuth();
  const isStaff = user?.role === "tecnico" || user?.role === "admin";

  const [articles, setArticles] = useState<KbArticle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeArticle, setActiveArticle] = useState<KbArticle | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<KbArticle | null>(null);
  const [form, setForm] = useState({
    title: "",
    summary: "",
    content: "",
    categoryId: 1,
    isPublished: true,
  });
  const [feedbackDone, setFeedbackDone] = useState<Record<number, boolean>>({});

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiRequest<{ items: Category[] }>("/api/categories");
        setCategories(res.items);
        if (res.items.length > 0) {
          setForm((prev) => ({ ...prev, categoryId: res.items[0].id }));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "30" });
      if (q.trim()) params.set("q", q.trim());
      if (categoryId) params.set("categoryId", String(categoryId));
      const res = await apiRequest<{ items: KbArticle[] }>(
        `/api/kb/articles?${params.toString()}`,
      );
      setArticles(res.items);
    } finally {
      setLoading(false);
    }
  }, [q, categoryId]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const openNewEditor = () => {
    setEditingArticle(null);
    setForm({
      title: "",
      summary: "",
      content: "",
      categoryId: categories[0]?.id ?? 1,
      isPublished: true,
    });
    setEditorOpen(true);
  };

  const openEditEditor = (article: KbArticle) => {
    setEditingArticle(article);
    setForm({
      title: article.title,
      summary: article.summary,
      content: article.content,
      categoryId: article.categoryId,
      isPublished: article.isPublished,
    });
    setActiveArticle(null);
    setEditorOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingArticle) {
      await apiRequest(`/api/kb/articles/${editingArticle.id}`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
    } else {
      await apiRequest("/api/kb/articles", {
        method: "POST",
        body: JSON.stringify(form),
      });
    }
    setEditorOpen(false);
    await loadArticles();
  };

  const handleFeedback = async (articleId: number, helpful: boolean) => {
    if (!user || feedbackDone[articleId]) return;
    const res = await apiRequest<{ article: KbArticle }>(
      `/api/kb/articles/${articleId}/feedback`,
      {
        method: "POST",
        body: JSON.stringify({ helpful }),
      },
    );
    setFeedbackDone((prev) => ({ ...prev, [articleId]: true }));
    setActiveArticle(res.article);
    await loadArticles();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Hero institucional compacto */}
        <section className="rounded-2xl bg-[#0B3D91] text-white p-6 sm:p-8 shadow-sm border-b-4 border-[#F2A900] space-y-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFBA3B]">
              <BookOpen className="h-4 w-4" />
              Autoatención OTI – UNSCH
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              Base de Conocimiento — Soluciones frecuentes
            </h1>
            <p className="text-sm text-[#DAE2FF] mt-1">
              Encuentra guías paso a paso para resolver fallas comunes antes de registrar un ticket.
            </p>
          </div>

          <div className="relative max-w-2xl">
            <Search className="h-4 w-4 text-[#434652] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar soluciones: WiFi, correo, impresora, sistema académico..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white text-sm text-[#0B1C30] placeholder:text-[#747783] focus:outline-none focus:ring-2 focus:ring-[#F2A900]"
            />
          </div>
        </section>

        {/* Chips de categorías y acción staff */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryId(null)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                categoryId === null
                  ? "bg-[#0B3D91] text-white"
                  : "bg-white border border-[#C4C6D3] text-[#434652] hover:bg-[#EFF4FF]"
              }`}
            >
              Todas
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  categoryId === cat.id
                    ? "bg-[#0B3D91] text-white"
                    : "bg-white border border-[#C4C6D3] text-[#434652] hover:bg-[#EFF4FF]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {isStaff ? (
            <button
              type="button"
              onClick={openNewEditor}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3D91] hover:bg-[#002869] px-4 py-2 text-xs font-semibold text-white shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Nuevo artículo</span>
            </button>
          ) : null}
        </div>

        {/* Grilla de artículos */}
        {loading ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
            Cargando artículos...
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-xl border border-[#C4C6D3]/60 bg-white p-10 text-center text-sm text-[#434652]">
            No se encontraron guías para tu búsqueda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((art) => {
              const totalVotes = art.helpfulYes + art.helpfulNo;
              const helpfulPct =
                totalVotes > 0 ? Math.round((art.helpfulYes / totalVotes) * 100) : null;

              return (
                <article
                  key={art.id}
                  className="rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#0B3D91]/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-full bg-[#EFF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3D91]">
                        {art.categoryName}
                      </span>
                      {!art.isPublished ? (
                        <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                          Borrador
                        </span>
                      ) : null}
                    </div>
                    <h2 className="text-base font-bold text-[#0B1C30] leading-snug">
                      {art.title}
                    </h2>
                    <p className="text-xs text-[#434652] line-clamp-3 leading-relaxed">
                      {art.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#C4C6D3]/40 flex items-center justify-between text-xs">
                    <span className="text-[#747783]">
                      {helpfulPct !== null ? `${helpfulPct}% útil` : "Guía oficial OTI"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveArticle(art)}
                      className="inline-flex items-center gap-1 font-semibold text-[#0B3D91] hover:underline cursor-pointer"
                    >
                      <span>Leer guía completa</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* CTA final */}
        <div className="rounded-xl bg-[#EFF4FF] border border-[#DAE2FF] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-[#0B1C30]">
              ¿No encontraste solución a tu inconveniente?
            </h3>
            <p className="text-xs text-[#434652] mt-0.5">
              Registra un ticket para que un técnico de la OTI atienda tu solicitud con seguimiento SLA.
            </p>
          </div>
          <Link
            to={user ? "/nuevo-ticket" : "/login"}
            className="inline-flex items-center justify-center rounded-lg bg-[#0B3D91] hover:bg-[#002869] px-4 py-2.5 text-xs font-semibold text-white shrink-0"
          >
            Registrar nuevo ticket
          </Link>
        </div>
      </div>

      {/* Modal lectura de artículo */}
      {activeArticle ? (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#0B3D91]">
                  {activeArticle.categoryName}
                </span>
                <h2 className="text-xl font-bold text-[#0B1C30] mt-1">{activeArticle.title}</h2>
                <p className="text-xs text-[#747783] mt-1">
                  Actualizado: {formatDateTimeEs(activeArticle.updatedAt)} · Por {activeArticle.authorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="p-1.5 rounded-lg text-[#434652] hover:bg-[#EFF4FF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-[#F8F9FF] rounded-lg border border-[#C4C6D3]/50 p-4 text-sm text-[#0B1C30] whitespace-pre-line leading-relaxed">
              {activeArticle.content}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C4C6D3]/50">
              {user && activeArticle.isPublished ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#434652] font-medium">¿Te fue útil esta guía?</span>
                  <button
                    type="button"
                    disabled={feedbackDone[activeArticle.id]}
                    onClick={() => void handleFeedback(activeArticle.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6D3] px-2.5 py-1 hover:bg-[#DCFCE7] text-[#166534] cursor-pointer"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Sí ({activeArticle.helpfulYes})</span>
                  </button>
                  <button
                    type="button"
                    disabled={feedbackDone[activeArticle.id]}
                    onClick={() => void handleFeedback(activeArticle.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6D3] px-2.5 py-1 hover:bg-[#FEE2E2] text-[#991B1B] cursor-pointer"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>No ({activeArticle.helpfulNo})</span>
                  </button>
                </div>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                {isStaff ? (
                  <button
                    type="button"
                    onClick={() => openEditEditor(activeArticle)}
                    className="rounded-lg border border-[#C4C6D3] px-3.5 py-2 text-xs font-semibold text-[#0B3D91] hover:bg-[#EFF4FF]"
                  >
                    Editar artículo
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="rounded-lg bg-[#0B3D91] px-4 py-2 text-xs font-semibold text-white"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal creación / edición de artículo */}
      {editorOpen ? (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSaveArticle(e)}
            className="bg-white rounded-xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0B1C30]">
                {editingArticle ? "Editar artículo KB" : "Nuevo artículo de conocimiento"}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg text-[#434652] hover:bg-[#EFF4FF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              required
              minLength={5}
              placeholder="Título de la guía"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border border-[#C4C6D3] rounded-lg"
            />

            <select
              value={form.categoryId}
              onChange={(e) => setForm((s) => ({ ...s, categoryId: Number(e.target.value) }))}
              className="w-full px-3.5 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              minLength={10}
              placeholder="Resumen breve"
              value={form.summary}
              onChange={(e) => setForm((s) => ({ ...s, summary: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border border-[#C4C6D3] rounded-lg"
            />

            <textarea
              rows={6}
              required
              minLength={20}
              placeholder="Contenido paso a paso..."
              value={form.content}
              onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border border-[#C4C6D3] rounded-lg"
            />

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#434652]">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((s) => ({ ...s, isPublished: e.target.checked }))}
              />
              <span>Publicar inmediatamente (visible para usuarios)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg border border-[#C4C6D3] px-4 py-2 text-xs font-semibold text-[#434652]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0B3D91] px-4 py-2 text-xs font-semibold text-white"
              >
                Guardar artículo
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
