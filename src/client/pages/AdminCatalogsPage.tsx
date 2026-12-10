import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Tag, Users } from "lucide-react";
import { AppShell } from "../components/AppShell.tsx";
import { apiRequest } from "../lib/api.ts";
import {
  ROLE_LABELS,
  type Category,
  type LocationItem,
  type User,
  type UserRole,
} from "../types/index.ts";

export function AdminCatalogsPage() {
  const [tab, setTab] = useState<"users" | "categories" | "locations">("users");
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Formularios
  const [newUser, setNewUser] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "tecnico" as UserRole,
    department: "",
  });
  const [newCat, setNewCat] = useState({ name: "", description: "" });
  const [newLoc, setNewLoc] = useState({ name: "", building: "" });

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [uRes, cRes, lRes] = await Promise.all([
        apiRequest<{ items: User[] }>("/api/users?limit=50"),
        apiRequest<{ items: Category[] }>("/api/categories?all=1"),
        apiRequest<{ items: LocationItem[] }>("/api/locations?all=1"),
      ]);
      setUsers(uRes.items);
      setCategories(cRes.items);
      setLocations(lRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar los catálogos.");
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify(newUser),
      });
      setNewUser({ fullName: "", email: "", password: "", role: "tecnico", department: "" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el usuario.");
    }
  };

  const handleToggleUser = async (u: User) => {
    setError(null);
    try {
      await apiRequest(`/api/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el usuario.");
    }
  };

  const handleChangeRole = async (u: User, role: UserRole) => {
    setError(null);
    try {
      await apiRequest(`/api/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el rol.");
    }
  };

  const handleCreateCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/categories", { method: "POST", body: JSON.stringify(newCat) });
      setNewCat({ name: "", description: "" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la categoría.");
    }
  };

  const handleToggleCat = async (c: Category) => {
    await apiRequest(`/api/categories/${c.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await loadAll();
  };

  const handleCreateLoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/api/locations", { method: "POST", body: JSON.stringify(newLoc) });
      setNewLoc({ name: "", building: "" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la ubicación.");
    }
  };

  const handleToggleLoc = async (l: LocationItem) => {
    await apiRequest(`/api/locations/${l.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !l.isActive }),
    });
    await loadAll();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1C30]">Administración de Usuarios y Catálogos</h1>
          <p className="text-sm text-[#434652] mt-1">
            Gestiona cuentas con roles, categorías de soporte TI y ambientes frecuentes de la UNSCH.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#EFF4FF] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md cursor-pointer ${
              tab === "users" ? "bg-[#0B3D91] text-white" : "text-[#434652]"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Usuarios y Roles ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("categories")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md cursor-pointer ${
              tab === "categories" ? "bg-[#0B3D91] text-white" : "text-[#434652]"
            }`}
          >
            <Tag className="h-4 w-4" />
            <span>Categorías ({categories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("locations")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md cursor-pointer ${
              tab === "locations" ? "bg-[#0B3D91] text-white" : "text-[#434652]"
            }`}
          >
            <MapPin className="h-4 w-4" />
            <span>Ubicaciones UNSCH ({locations.length})</span>
          </button>
        </div>

        {error ? (
          <div className="rounded-lg bg-[#FFDAD6] px-4 py-3 text-xs font-semibold text-[#93000A]">
            {error}
          </div>
        ) : null}

        {tab === "users" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => void handleCreateUser(e)}
              className="lg:col-span-4 rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0B1C30]">Nuevo usuario</h2>
              <input
                type="text"
                required
                placeholder="Nombre completo"
                value={newUser.fullName}
                onChange={(e) => setNewUser((s) => ({ ...s, fullName: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <input
                type="email"
                required
                placeholder="correo@unsch.edu.pe"
                value={newUser.email}
                onChange={(e) => setNewUser((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Contraseña inicial (mín. 8 car.)"
                value={newUser.password}
                onChange={(e) => setNewUser((s) => ({ ...s, password: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser((s) => ({ ...s, role: e.target.value as UserRole }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg bg-white"
              >
                <option value="usuario">Usuario Final</option>
                <option value="tecnico">Técnico OTI</option>
                <option value="admin">Administrador</option>
              </select>
              <input
                type="text"
                placeholder="Dependencia / Escuela (opcional)"
                value={newUser.department}
                onChange={(e) => setNewUser((s) => ({ ...s, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3D91] hover:bg-[#002869] py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Crear usuario</span>
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-[#C4C6D3]/60 bg-white shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EFF4FF] border-b border-[#C4C6D3]/60 text-xs font-semibold uppercase text-[#434652]">
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C4C6D3]/40">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1C30]">{u.fullName}</p>
                        <p className="text-xs text-[#434652]">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Rol de ${u.fullName}`}
                          value={u.role}
                          onChange={(e) => void handleChangeRole(u, e.target.value as UserRole)}
                          className="px-2.5 py-1 text-xs border border-[#C4C6D3] rounded-lg bg-white"
                        >
                          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isActive
                              ? "bg-[#DCFCE7] text-[#166534]"
                              : "bg-[#F1F5F9] text-[#475569]"
                          }`}
                        >
                          {u.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleToggleUser(u)}
                          className="text-xs font-semibold text-[#0B3D91] hover:underline cursor-pointer"
                        >
                          {u.isActive ? "Desactivar" : "Activar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "categories" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => void handleCreateCat(e)}
              className="lg:col-span-4 rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0B1C30]">Nueva categoría</h2>
              <input
                type="text"
                required
                placeholder="Nombre de categoría"
                value={newCat.name}
                onChange={(e) => setNewCat((s) => ({ ...s, name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <textarea
                rows={3}
                placeholder="Descripción (opcional)"
                value={newCat.description}
                onChange={(e) => setNewCat((s) => ({ ...s, description: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#0B3D91] hover:bg-[#002869] py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Agregar categoría
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-[#C4C6D3]/60 bg-white divide-y divide-[#C4C6D3]/40 shadow-sm">
              {categories.map((cat) => (
                <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#0B1C30]">{cat.name}</p>
                    {cat.description ? (
                      <p className="text-xs text-[#434652] mt-0.5">{cat.description}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cat.isActive
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {cat.isActive ? "Activa" : "Inactiva"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleCat(cat)}
                      className="text-xs font-semibold text-[#0B3D91] hover:underline cursor-pointer"
                    >
                      {cat.isActive ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "locations" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={(e) => void handleCreateLoc(e)}
              className="lg:col-span-4 rounded-xl border border-[#C4C6D3]/60 bg-white p-5 shadow-sm space-y-3"
            >
              <h2 className="text-sm font-bold text-[#0B1C30]">Nueva ubicación UNSCH</h2>
              <input
                type="text"
                required
                placeholder="Ambiente / Oficina / Laboratorio"
                value={newLoc.name}
                onChange={(e) => setNewLoc((s) => ({ ...s, name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <input
                type="text"
                placeholder="Pabellón / Sede (ej. Ciudad Universitaria)"
                value={newLoc.building}
                onChange={(e) => setNewLoc((s) => ({ ...s, building: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#C4C6D3] rounded-lg"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#0B3D91] hover:bg-[#002869] py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Agregar ubicación
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-[#C4C6D3]/60 bg-white divide-y divide-[#C4C6D3]/40 shadow-sm">
              {locations.map((loc) => (
                <div key={loc.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#0B1C30]">{loc.name}</p>
                    {loc.building ? (
                      <p className="text-xs text-[#434652] mt-0.5">{loc.building}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        loc.isActive
                          ? "bg-[#DCFCE7] text-[#166534]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {loc.isActive ? "Activa" : "Inactiva"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleLoc(loc)}
                      className="text-xs font-semibold text-[#0B3D91] hover:underline cursor-pointer"
                    >
                      {loc.isActive ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
