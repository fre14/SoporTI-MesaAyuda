import type { KbArticleDto } from "../types.ts";

interface KbArticleRow {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category_id: number;
  category_name: string;
  author_id: number;
  author_name: string;
  is_published: number;
  helpful_yes: number;
  helpful_no: number;
  created_at: string;
  updated_at: string;
}

function mapKbRow(row: KbArticleRow): KbArticleDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    content: row.content,
    categoryId: row.category_id,
    categoryName: row.category_name,
    authorId: row.author_id,
    authorName: row.author_name,
    isPublished: row.is_published === 1,
    helpfulYes: row.helpful_yes,
    helpfulNo: row.helpful_no,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const KB_BASE_SELECT = `
  SELECT
    a.id, a.title, a.slug, a.summary, a.content,
    a.category_id, c.name AS category_name,
    a.author_id, u.full_name AS author_name,
    a.is_published, a.helpful_yes, a.helpful_no,
    a.created_at, a.updated_at
  FROM kb_articles a
  JOIN categories c ON c.id = a.category_id
  JOIN users u ON u.id = a.author_id
`;

export class KbRepository {
  constructor(private readonly db: D1Database) {}

  async list(filters: {
    q?: string;
    categoryId?: number;
    includeDrafts: boolean;
    limit: number;
    offset: number;
  }): Promise<{ items: KbArticleDto[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includeDrafts) {
      conditions.push("a.is_published = 1");
    }
    if (filters.categoryId) {
      conditions.push("a.category_id = ?");
      params.push(filters.categoryId);
    }
    if (filters.q && filters.q.trim() !== "") {
      const words = filters.q
        .trim()
        .split(/\s+/)
        .filter((w) => w.length >= 2)
        .slice(0, 5);
      if (words.length > 0) {
        const wordConditions = words.map(
          () => "(LOWER(a.title) LIKE LOWER(?) OR LOWER(a.summary) LIKE LOWER(?) OR LOWER(a.content) LIKE LOWER(?))",
        );
        conditions.push(`(${wordConditions.join(" OR ")})`);
        for (const word of words) {
          const term = `%${word}%`;
          params.push(term, term, term);
        }
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRow = await this.db
      .prepare(`SELECT COUNT(*) AS total FROM kb_articles a ${whereClause}`)
      .bind(...params)
      .first<{ total: number }>();

    const rows = await this.db
      .prepare(
        `${KB_BASE_SELECT}
         ${whereClause}
         ORDER BY a.is_published DESC, a.updated_at DESC
         LIMIT ? OFFSET ?`,
      )
      .bind(...params, filters.limit, filters.offset)
      .all<KbArticleRow>();

    return {
      items: rows.results.map(mapKbRow),
      total: countRow?.total ?? 0,
    };
  }

  async findBySlug(slug: string, includeDrafts: boolean): Promise<KbArticleDto | null> {
    const publishedClause = includeDrafts ? "" : "AND a.is_published = 1";
    const row = await this.db
      .prepare(`${KB_BASE_SELECT} WHERE a.slug = ? ${publishedClause} LIMIT 1`)
      .bind(slug)
      .first<KbArticleRow>();
    return row ? mapKbRow(row) : null;
  }

  async findById(id: number): Promise<KbArticleDto | null> {
    const row = await this.db
      .prepare(`${KB_BASE_SELECT} WHERE a.id = ? LIMIT 1`)
      .bind(id)
      .first<KbArticleRow>();
    return row ? mapKbRow(row) : null;
  }

  async create(input: {
    title: string;
    slug: string;
    summary: string;
    content: string;
    categoryId: number;
    authorId: number;
    isPublished: boolean;
  }): Promise<KbArticleDto> {
    const result = await this.db
      .prepare(
        `INSERT INTO kb_articles (title, slug, summary, content, category_id, author_id, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        input.title.trim(),
        input.slug,
        input.summary.trim(),
        input.content.trim(),
        input.categoryId,
        input.authorId,
        input.isPublished ? 1 : 0,
      )
      .run();

    const createdId = Number(result.meta.last_row_id);
    const created = await this.findById(createdId);
    if (!created) {
      throw new Error("No se pudo recuperar el artículo creado.");
    }
    return created;
  }

  async update(
    id: number,
    input: {
      title?: string;
      summary?: string;
      content?: string;
      categoryId?: number;
      isPublished?: boolean;
    },
  ): Promise<KbArticleDto | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.title !== undefined) {
      sets.push("title = ?");
      params.push(input.title.trim());
    }
    if (input.summary !== undefined) {
      sets.push("summary = ?");
      params.push(input.summary.trim());
    }
    if (input.content !== undefined) {
      sets.push("content = ?");
      params.push(input.content.trim());
    }
    if (input.categoryId !== undefined) {
      sets.push("category_id = ?");
      params.push(input.categoryId);
    }
    if (input.isPublished !== undefined) {
      sets.push("is_published = ?");
      params.push(input.isPublished ? 1 : 0);
    }

    if (sets.length === 0) {
      return this.findById(id);
    }

    sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");

    await this.db
      .prepare(`UPDATE kb_articles SET ${sets.join(", ")} WHERE id = ?`)
      .bind(...params, id)
      .run();

    return this.findById(id);
  }

  async recordFeedback(id: number, helpful: boolean): Promise<KbArticleDto | null> {
    const column = helpful ? "helpful_yes" : "helpful_no";
    await this.db
      .prepare(`UPDATE kb_articles SET ${column} = ${column} + 1 WHERE id = ? AND is_published = 1`)
      .bind(id)
      .run();
    return this.findById(id);
  }
}
