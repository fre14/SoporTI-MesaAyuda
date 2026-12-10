import { AppError } from "../middlewares/error-handler.ts";
import { CategoryRepository } from "../repositories/category.repository.ts";
import { LocationRepository } from "../repositories/location.repository.ts";
import { UserRepository, type UserRecord } from "../repositories/user.repository.ts";
import type { CategoryDto, LocationDto, UserRole } from "../types.ts";
import { hashPassword } from "./auth.service.ts";

export class UserService {
  constructor(private readonly userRepo: UserRepository) {}

  async listUsers(filters: {
    role?: UserRole;
    isActive?: boolean;
    q?: string;
    page: number;
    limit: number;
  }): Promise<{ items: UserRecord[]; total: number; page: number; limit: number }> {
    const offset = (filters.page - 1) * filters.limit;
    const result = await this.userRepo.list({
      role: filters.role,
      isActive: filters.isActive,
      q: filters.q,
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

  async createUser(input: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    department?: string | null;
  }): Promise<UserRecord> {
    const existing = await this.userRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, "EMAIL_EXISTS", "Ya existe un usuario con ese correo.");
    }

    const passwordHash = await hashPassword(input.password);
    return this.userRepo.create({
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      role: input.role,
      department: input.department ?? null,
    });
  }

  async updateUser(
    id: number,
    input: {
      fullName?: string;
      role?: UserRole;
      department?: string | null;
      isActive?: boolean;
    },
    currentAdminId: number,
  ): Promise<UserRecord> {
    if (id === currentAdminId && input.isActive === false) {
      throw new AppError(400, "CANNOT_DEACTIVATE_SELF", "No puedes desactivar tu propia cuenta.");
    }
    if (id === currentAdminId && input.role && input.role !== "admin") {
      throw new AppError(400, "CANNOT_DEMOTE_SELF", "No puedes quitar tu propio rol de administrador.");
    }

    const updated = await this.userRepo.update(id, input);
    if (!updated) {
      throw new AppError(404, "USER_NOT_FOUND", "Usuario no encontrado.");
    }
    return updated;
  }
}

export class CategoryService {
  constructor(private readonly categoryRepo: CategoryRepository) {}

  async list(onlyActive: boolean): Promise<CategoryDto[]> {
    return this.categoryRepo.list(onlyActive);
  }

  async create(input: { name: string; description?: string | null }): Promise<CategoryDto> {
    try {
      return await this.categoryRepo.create({
        name: input.name,
        description: input.description ?? null,
      });
    } catch {
      throw new AppError(409, "CATEGORY_EXISTS", "Ya existe una categoría con ese nombre.");
    }
  }

  async update(
    id: number,
    input: { name?: string; description?: string | null; isActive?: boolean },
  ): Promise<CategoryDto> {
    const updated = await this.categoryRepo.update(id, input);
    if (!updated) {
      throw new AppError(404, "CATEGORY_NOT_FOUND", "Categoría no encontrada.");
    }
    return updated;
  }
}

export class LocationService {
  constructor(private readonly locationRepo: LocationRepository) {}

  async list(onlyActive: boolean): Promise<LocationDto[]> {
    return this.locationRepo.list(onlyActive);
  }

  async create(input: { name: string; building?: string | null }): Promise<LocationDto> {
    try {
      return await this.locationRepo.create({
        name: input.name,
        building: input.building ?? null,
      });
    } catch {
      throw new AppError(409, "LOCATION_EXISTS", "Ya existe una ubicación con ese nombre.");
    }
  }

  async update(
    id: number,
    input: { name?: string; building?: string | null; isActive?: boolean },
  ): Promise<LocationDto> {
    const updated = await this.locationRepo.update(id, input);
    if (!updated) {
      throw new AppError(404, "LOCATION_NOT_FOUND", "Ubicación no encontrada.");
    }
    return updated;
  }
}
