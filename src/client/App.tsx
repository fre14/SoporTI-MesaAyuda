import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.tsx";
import { AdminCatalogsPage } from "./pages/AdminCatalogsPage.tsx";
import { AdminDashboardPage } from "./pages/AdminDashboardPage.tsx";
import { KnowledgeBasePage } from "./pages/KnowledgeBasePage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { MyTicketsPage } from "./pages/MyTicketsPage.tsx";
import { NewTicketPage } from "./pages/NewTicketPage.tsx";
import { TechQueuePage } from "./pages/TechQueuePage.tsx";
import { TicketDetailPage } from "./pages/TicketDetailPage.tsx";
import type { UserRole } from "./types/index.ts";

function homeForRole(role: UserRole): string {
  if (role === "admin") return "/dashboard";
  if (role === "tecnico") return "/bandeja";
  return "/mis-tickets";
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#434652]">
        Cargando SoporTI...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
}

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#434652]">
        Verificando sesión...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/base-conocimiento" element={<KnowledgeBasePage />} />

          <Route
            path="/mis-tickets"
            element={
              <ProtectedRoute>
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nuevo-ticket"
            element={
              <ProtectedRoute>
                <NewTicketPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tickets/:code"
            element={
              <ProtectedRoute>
                <TicketDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bandeja"
            element={
              <ProtectedRoute roles={["tecnico", "admin"]}>
                <TechQueuePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/catalogos"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminCatalogsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
