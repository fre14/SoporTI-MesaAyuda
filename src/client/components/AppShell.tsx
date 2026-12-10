import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";
import { ROLE_LABELS, type UserRole } from "../types/index.ts";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

function getNavItems(role: UserRole | undefined): NavItem[] {
  if (!role) {
    return [
      { to: "/base-conocimiento", label: "Base de conocimiento", icon: <BookOpen className="h-4 w-4" /> },
      { to: "/login", label: "Iniciar sesión", icon: <ShieldCheck className="h-4 w-4" /> },
    ];
  }
  if (role === "admin") {
    return [
      { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
      { to: "/bandeja", label: "Tickets", icon: <Ticket className="h-4 w-4" /> },
      { to: "/admin/catalogos", label: "Usuarios y Categorías", icon: <Users className="h-4 w-4" /> },
      { to: "/base-conocimiento", label: "Base de conocimiento", icon: <BookOpen className="h-4 w-4" /> },
    ];
  }
  if (role === "tecnico") {
    return [
      { to: "/bandeja", label: "Bandeja técnica", icon: <Wrench className="h-4 w-4" /> },
      { to: "/mis-tickets", label: "Mis reportes", icon: <Ticket className="h-4 w-4" /> },
      { to: "/base-conocimiento", label: "Base de conocimiento", icon: <BookOpen className="h-4 w-4" /> },
    ];
  }
  return [
    { to: "/mis-tickets", label: "Mis tickets", icon: <Ticket className="h-4 w-4" /> },
    { to: "/base-conocimiento", label: "Base de conocimiento", icon: <BookOpen className="h-4 w-4" /> },
  ];
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = getNavItems(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FF] text-[#0B1C30]">
      <header className="sticky top-0 z-30 bg-[#0B3D91] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <NavLink to="/" className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-[#F2A900] text-[#001947] flex items-center justify-center shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block font-extrabold text-base tracking-tight">SoporTI</span>
                <span className="block text-[11px] font-medium text-[#DAE2FF]">OTI – UNSCH</span>
              </div>
            </NavLink>

            <nav className="hidden md:flex items-center gap-1.5" aria-label="Navegación principal">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-white/15 text-white border-b-2 border-[#F2A900] font-semibold"
                        : "text-[#DAE2FF] hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2.5 pr-3 border-r border-white/20">
                  <div className="h-8 w-8 rounded-full bg-[#F2A900] text-[#001947] text-xs font-bold flex items-center justify-center">
                    {initials(user.fullName)}
                  </div>
                  <div className="text-right leading-tight">
                    <span className="block text-xs font-semibold text-white">{user.fullName}</span>
                    <span className="block text-[11px] text-[#DAE2FF]">{ROLE_LABELS[user.role]}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#DAE2FF] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Cerrar sesión</span>
                </button>
              </>
            ) : null}

            <button
              type="button"
              aria-label="Abrir menú"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-[#DAE2FF] hover:bg-white/10 hover:text-white"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="md:hidden border-t border-white/15 bg-[#002869] px-4 py-3 space-y-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? "bg-white/15 text-white border-l-4 border-[#F2A900]" : "text-[#DAE2FF]"
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
            {user ? (
              <div className="pt-2 mt-2 border-t border-white/15 flex items-center justify-between">
                <div className="text-xs">
                  <p className="font-semibold text-white">{user.fullName}</p>
                  <p className="text-[#DAE2FF]">{ROLE_LABELS[user.role]}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar sesión
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
        {children}
      </main>

      <footer className="border-t border-[#C4C6D3]/60 bg-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#434652]">
          <p>© 2026 Oficina de Tecnologías de la Información (OTI) – UNSCH. Sistema Libre SoporTI.</p>
          <div className="flex items-center gap-4">
            <NavLink to="/base-conocimiento" className="hover:text-[#0B3D91] font-medium">
              Base de conocimiento
            </NavLink>
            <span>Ayacucho, Perú</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
