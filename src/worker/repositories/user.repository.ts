import type { AuthUser, UserRole } from "../types.ts";

export interface UserRow {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  department: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface UserWithPassword extends AuthUser {
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord extends AuthUser {
  createdAt: string;
  updatedAt: string;
}

function mapUserRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class UserRepository {
  constructor(private readonly db: D1Database) {}

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const row = await this.db
      .prepare(
        `SELECT id, full_name, email, password_hash, role, department, is_active, created_at, updated_at
         FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`,
      )
      .bind(email.trim())
      .first<UserRow>();

    if (!row) return null;
    return {
      ...mapUserRow(row),
      passwordHash: row.password_hash,
    };
  }

  async findById(id: number): Promise<UserWithPassword | null> {
    const row = await this.db
      .prepare(
        `SELECT id, full_name, email, password_hash, role, department, is_active, created_at, updated_at
         FROM users WHERE id = ? LIMIT 1`,
      )
      .bind(id)
      .first<UserRow>();

    if (!row) return null;
    return {
      ...mapUserRow(row),
      passwordHash: row.password_hash,
    };
  }

  async list(filters: {
    role?: UserRole;
    isActive?: boolean;
    q?: string;
    limit: number;
    offset: number;
  }): Promise<{ items: UserRecord[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.role) {
      conditions.push("role = ?");
      params.push(filters.role);
    }
    if (typeof filters.isActive === "boolean") {
      conditions.push("is_active = ?");
      params.push(filters.isActive ? 1 : 0);
    }
    if (filters.q && filters.q.trim() !== "") {
      conditions.push("(LOWER(full_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))");
      const term = `%${filters.q.trim()}%`;
      params.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRow = await this.db
      .prepare(`SELECT COUNT(*) AS total FROM users ${whereClause}`)
      .bind(...params)
      .first<{ total: number }>();

    const rows = await this.db
      .prepare(
        `SELECT id, full_name, email, password_hash, role, department, is_active, created_at, updated_at
         FROM users
         ${whereClause}
         ORDER BY role ASC, full_name ASC
         LIMIT ? OFFSET ?`,
      )
      .bind(...params, filters.limit, filters.offset)
      .all<UserRow>();

    return {
      items: rows.results.map(mapUserRow),
      total: countRow?.total ?? 0,
    };
  }

  async create(input: {
    fullName: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    department: string | null;
  }): Promise<UserRecord> {
    const row = await this.db
      .prepare(
        `INSERT INTO users (full_name, email, password_hash, role, department, is_active)
         VALUES (?, LOWER(?), ?, ?, ?, 1)
         RETURNING id, full_name, email, password_hash, role, department, is_active, created_at, updated_at`,
      )
      .bind(
        input.fullName.trim(),
        input.email.trim(),
        input.passwordHash,
        input.role,
        input.department?.trim() || null,
      )
      .first<UserRow>();

    if (!row) {
      throw new Error("No se pudo crear el usuario.");
    }
    return mapUserRow(row);
  }

  async update(
    id: number,
    input: {
      fullName?: string;
      role?: UserRole;
      department?: string | null;
      isActive?: boolean;
    },
  ): Promise<UserRecord | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.fullName !== undefined) {
      sets.push("full_name = ?");
      params.push(input.fullName.trim());
    }
    if (input.role !== undefined) {
      sets.push("role = ?");
      params.push(input.role);
    }
    if (input.department !== undefined) {
      sets.push("department = ?");
      params.push(input.department ? input.department.trim() : null);
    }
    if (input.isActive !== undefined) {
      sets.push("is_active = ?");
      params.push(input.isActive ? 1 : 0);
    }

    if (sets.length === 0) {
      const existing = await this.findById(id);
      return existing;
    }

    sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");

    const row = await this.db
      .prepare(
        `UPDATE users SET ${sets.join(", ")} WHERE id = ?
         RETURNING id, full_name, email, password_hash, role, department, is_active, created_at, updated_at`,
      )
      .bind(...params, id)
      .first<UserRow>();

    return row ? mapUserRow(row) : null;
  }

  async updatePasswordHash(id: number, passwordHash: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE users
         SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`,
      )
      .bind(passwordHash, id)
      .run();
  }
}
