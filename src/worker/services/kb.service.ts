import { AppError } from "../middlewares/error-handler.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { KbRepository } from "../repositories/kb.repository.ts";
import type { AuthUser, KbArticleDto } from "../types.ts";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export class KbService {
  constructor(
    private readonly kbRepo: KbRepository,
    private readonly categoryRepo: CategoryRepository,
  ) {}

  async listArticles(
    filters: { q?: string; categoryId?: number; page: number; limit: number },
    currentUser: AuthUser | null,
  ): Promise<{ items: KbArticleDto[]; total: number; page: number; limit: number }> {
    const includeDrafts =
      currentUser !== null &&
      (currentUser.role === "tecnico" || currentUser.role === "admin");

    const offset = (filters.page - 1) * filters.limit;
    const result = await this.kbRepo.list({
      q: filters.q,
      categoryId: filters.categoryId,
      includeDrafts,
      limit: filters.limit,
      offset,
    });

    return {
      items: result.items,
      total: result.total,
      page: filters.page,
      limit: filters.limit,
    };
  }

  async getBySlug(slug: string, currentUser: AuthUser | null): Promise<KbArticleDto> {
    const includeDrafts =
      currentUser !== null &&
      (currentUser.role === "tecnico" || currentUser.role === "admin");
    const article = await this.kbRepo.findBySlug(slug, includeDrafts);
    if (!article) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Artículo de base de conocimiento no encontrado.");
    }
    return article;
  }

  async createArticle(
    input: {
      title: string;
      summary: string;
      content: string;
      categoryId: number;
      isPublished: boolean;
    },
    author: AuthUser,
  ): Promise<KbArticleDto> {
    const category = await this.categoryRepo.findById(input.categoryId);
    if (!category || !category.isActive) {
      throw new AppError(400, "INVALID_CATEGORY", "La categoría seleccionada no es válida.");
    }

    const baseSlug = slugify(input.title) || `articulo-${Date.now()}`;
    const existing = await this.kbRepo.findBySlug(baseSlug, true);
    const uniqueSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-5)}` : baseSlug;

    return this.kbRepo.create({
      title: input.title,
      slug: uniqueSlug,
      summary: input.summary,
      content: input.content,
      categoryId: category.id,
      authorId: author.id,
      isPublished: input.isPublished,
    });
  }

  async updateArticle(
    id: number,
    input: {
      title?: string;
      summary?: string;
      content?: string;
      categoryId?: number;
      isPublished?: boolean;
    },
  ): Promise<KbArticleDto> {
    const existing = await this.kbRepo.findById(id);
    if (!existing) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Artículo no encontrado.");
    }

    if (input.categoryId !== undefined) {
      const cat = await this.categoryRepo.findById(input.categoryId);
      if (!cat) {
        throw new AppError(400, "INVALID_CATEGORY", "La categoría indicada no existe.");
      }
    }

    const updated = await this.kbRepo.update(id, input);
    if (!updated) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "No se pudo actualizar el artículo.");
    }
    return updated;
  }

  async recordFeedback(id: number, helpful: boolean): Promise<KbArticleDto> {
    const updated = await this.kbRepo.recordFeedback(id, helpful);
    if (!updated) {
      throw new AppError(404, "ARTICLE_NOT_FOUND", "Artículo publicado no encontrado.");
    }
    return updated;
  }
}
