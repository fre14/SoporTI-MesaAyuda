import type { LocationDto } from "../types.ts";

interface LocationRow {
  id: number;
  name: string;
  building: string | null;
  is_active: number;
  created_at: string;
}

function mapLocationRow(row: LocationRow): LocationDto {
  return {
    id: row.id,
    name: row.name,
    building: row.building,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}

export class LocationRepository {
  constructor(private readonly db: D1Database) {}

  async list(onlyActive: boolean): Promise<LocationDto[]> {
    const query = onlyActive
      ? "SELECT id, name, building, is_active, created_at FROM locations WHERE is_active = 1 ORDER BY building ASC, name ASC"
      : "SELECT id, name, building, is_active, created_at FROM locations ORDER BY is_active DESC, building ASC, name ASC";

    const rows = await this.db.prepare(query).all<LocationRow>();
    return rows.results.map(mapLocationRow);
  }

  async findById(id: number): Promise<LocationDto | null> {
    const row = await this.db
      .prepare("SELECT id, name, building, is_active, created_at FROM locations WHERE id = ? LIMIT 1")
      .bind(id)
      .first<LocationRow>();
    return row ? mapLocationRow(row) : null;
  }

  async create(input: { name: string; building: string | null }): Promise<LocationDto> {
    const row = await this.db
      .prepare(
        `INSERT INTO locations (name, building, is_active)
         VALUES (?, ?, 1)
         RETURNING id, name, building, is_active, created_at`,
      )
      .bind(input.name.trim(), input.building?.trim() || null)
      .first<LocationRow>();

    if (!row) {
      throw new Error("No se pudo crear la ubicación.");
    }
    return mapLocationRow(row);
  }

  async update(
    id: number,
    input: { name?: string; building?: string | null; isActive?: boolean },
  ): Promise<LocationDto | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.name !== undefined) {
      sets.push("name = ?");
      params.push(input.name.trim());
    }
    if (input.building !== undefined) {
      sets.push("building = ?");
      params.push(input.building ? input.building.trim() : null);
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
        `UPDATE locations SET ${sets.join(", ")} WHERE id = ?
         RETURNING id, name, building, is_active, created_at`,
      )
      .bind(...params, id)
      .first<LocationRow>();

    return row ? mapLocationRow(row) : null;
  }
}
