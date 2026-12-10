import type { CategoryDto } from "../types.ts";

interface CategoryRow {
  id: number;
  name: string;
  description: string | null;
  is_active: number;
  created_at: string;
}

function mapCategoryRow(row: CategoryRow): CategoryDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}

export class CategoryRepository {
  constructor(private readonly db: D1Database) {}

  async list(onlyActive: boolean): Promise<CategoryDto[]> {
    const query = onlyActive
      ? "SELECT id, name, description, is_active, created_at FROM categories WHERE is_active = 1 ORDER BY name ASC"
      : "SELECT id, name, description, is_active, created_at FROM categories ORDER BY is_active DESC, name ASC";

    const rows = await this.db.prepare(query).all<CategoryRow>();
    return rows.results.map(mapCategoryRow);
  }

  async findById(id: number): Promise<CategoryDto | null> {
    const row = await this.db
      .prepare("SELECT id, name, description, is_active, created_at FROM categories WHERE id = ? LIMIT 1")
      .bind(id)
      .first<CategoryRow>();
    return row ? mapCategoryRow(row) : null;
  }

  async create(input: { name: string; description: string | null }): Promise<CategoryDto> {
    const row = await this.db
      .prepare(
        `INSERT INTO categories (name, description, is_active)
         VALUES (?, ?, 1)
         RETURNING id, name, description, is_active, created_at`,
      )
      .bind(input.name.trim(), input.description?.trim() || null)
      .first<CategoryRow>();

    if (!row) {
      throw new Error("No se pudo crear la categoría.");
    }
    return mapCategoryRow(row);
  }

  async update(
    id: number,
    input: { name?: string; description?: string | null; isActive?: boolean },
  ): Promise<CategoryDto | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.name !== undefined) {
      sets.push("name = ?");
      params.push(input.name.trim());
    }
    if (input.description !== undefined) {
      sets.push("description = ?");
      params.push(input.description ? input.description.trim() : null);
    }
    if (input.isActive !== undefined) {
      sets.push("is_active = ?");
      params.push(input.isActive ? 1 : 0);
    }

    if (sets.length === 0) {
      return this.findById(id);
    }

    const row = await this.db
      .prepare(
        `UPDATE categories SET ${sets.join(", ")} WHERE id = ?
         RETURNING id, name, description, is_active, created_at`,
      )
      .bind(...params, id)
      .first<CategoryRow>();

    return row ? mapCategoryRow(row) : null;
  }
}
