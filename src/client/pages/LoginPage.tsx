import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";
import type { UserRole } from "../types/index.ts";

function defaultRouteForRole(role: UserRole): string {
  if (role === "admin") return "/dashboard";
  if (role === "tecnico") return "/bandeja";
  return "/mis-tickets";
}

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user =
        mode === "login"
          ? await login(email, password)
          : await register({ fullName, email, password, department });
      navigate(defaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8F9FF] text-[#0B1C30]">
      <main className="flex-1 flex flex-col lg:flex-row w-full">
        {/* Panel institucional izquierdo */}
        <section className="relative w-full lg:w-5/12 xl:w-1/2 bg-[#0B3D91] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-3.5 bg-[#002869]/60 border border-white/20 px-4 py-2.5 rounded-xl">
              <div className="w-10 h-10 rounded-lg bg-[#F2A900] text-[#001947] flex items-center justify-center shadow-sm">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <span className="block font-extrabold text-lg tracking-tight leading-none">
                  SoporTI
                </span>
                <span className="block text-xs font-medium text-[#DAE2FF] mt-0.5">
                  OTI – UNSCH
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 my-10 lg:my-0 max-w-lg">
            <div className="inline-flex items-center gap-2 text-[#FFBA3B] text-xs font-semibold tracking-wide mb-4">
              <span className="w-2 h-2 rounded-full bg-[#F2A900]" />
              <span>Mesa de Ayuda TI Institucional</span>
            </div>
            <h1 className="font-bold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight mb-5">
              Soporte técnico ágil para la comunidad universitaria
            </h1>
            <p className="text-[#DAE2FF] text-base sm:text-lg leading-relaxed">
              Gestiona tus incidencias de conectividad, correo institucional, laboratorios,
              impresoras y sistema académico con seguimiento en tiempo real.
            </p>
          </div>

          <div className="relative z-10 bg-[#002869]/60 border border-white/15 rounded-xl p-5 max-w-lg">
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-[#F2A900]/20 text-[#FFBA3B] flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-sm text-white mb-1">
                  Horarios de atención presencial y remota
                </h2>
                <p className="text-sm text-[#DAE2FF] leading-relaxed">
                  Lunes a Viernes de{" "}
                  <span className="text-white font-medium">8:00 a.m. a 1:00 p.m.</span> y de{" "}
                  <span className="text-white font-medium">2:00 p.m. a 5:00 p.m.</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Panel derecho de formulario */}
        <section className="w-full lg:w-7/12 xl:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-xl shadow-sm border border-[#C4C6D3]/60 p-7 sm:p-9">
              <div className="mb-6">
                <h2 className="font-bold text-2xl text-[#0B1C30] tracking-tight">
                  {mode === "login" ? "Iniciar sesión" : "Crear cuenta de usuario"}
                </h2>
                <p className="text-sm text-[#434652] mt-1.5">
                  {mode === "login"
                    ? "Ingresa con tus credenciales institucionales de la UNSCH."
                    : "Regístrate para reportar incidencias y hacer seguimiento a tus tickets."}
                </p>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                {mode === "register" ? (
                  <>
                    <div>
                      <label htmlFor="fullName" className="block text-sm font-medium mb-1.5">
                        Nombre completo
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. María Quispe Flores"
                        className="block w-full px-3.5 py-2.5 text-sm bg-white border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                      />
                    </div>
                    <div>
                      <label htmlFor="department" className="block text-sm font-medium mb-1.5">
                        Escuela, Facultad u Oficina (opcional)
                      </label>
                      <input
                        id="department"
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="Ej. Ingeniería de Sistemas"
                        className="block w-full px-3.5 py-2.5 text-sm bg-white border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                      />
                    </div>
                  </>
                ) : null}

                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-1.5">
                    Correo institucional
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#747783] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="usuario@unsch.edu.pe"
                      className="block w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#747783] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === "login" ? "Ingresa tu contraseña" : "Mínimo 8 caracteres"
                      }
                      className="block w-full pl-10 pr-11 py-2.5 text-sm bg-white border border-[#C4C6D3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B3D91]/25 focus:border-[#0B3D91]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Mostrar u ocultar contraseña"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#434652] hover:text-[#0B1C30]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error ? (
                  <div className="rounded-lg bg-[#FFDAD6] text-[#93000A] px-3.5 py-2.5 text-xs font-medium">
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#0B3D91] hover:bg-[#002869] disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {mode === "login" ? (
                    <>
                      <span>{submitting ? "Verificando..." : "Iniciar sesión"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>{submitting ? "Creando cuenta..." : "Registrarme"}</span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-[#C4C6D3]/50 text-center">
                <p className="text-sm text-[#434652]">
                  {mode === "login" ? "¿No tienes cuenta?" : "¿Ya tienes una cuenta?"}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode((m) => (m === "login" ? "register" : "login"));
                    }}
                    className="font-semibold text-[#0B3D91] hover:text-[#002869] ml-1.5 cursor-pointer"
                  >
                    {mode === "login" ? "Regístrate" : "Inicia sesión"}
                  </button>
                </p>
              </div>
            </div>

            <Link
              to="/base-conocimiento"
              className="mt-5 group flex items-center justify-between gap-4 bg-[#EFF4FF] hover:bg-[#E5EEFF] border border-[#C4C6D3]/60 rounded-xl p-4 transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F2A900]/25 text-[#7F5700] flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#0B1C30] group-hover:text-[#0B3D91]">
                    Base de Conocimiento (Autoatención)
                  </h3>
                  <p className="text-xs text-[#434652] mt-0.5">
                    Resuelve fallas frecuentes sin esperar atención técnica.
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-[#434652] group-hover:text-[#0B3D91]" />
            </Link>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#434652] text-center">
              <Info className="h-4 w-4 text-[#747783] shrink-0" />
              <span>
                Acceso habilitado según perfil asignado:{" "}
                <strong className="font-semibold text-[#0B1C30]">Usuario</strong>,{" "}
                <strong className="font-semibold text-[#0B1C30]">Técnico</strong> o{" "}
                <strong className="font-semibold text-[#0B1C30]">Administrador</strong>.
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#C4C6D3]/60 bg-white py-4 px-6 text-center text-xs text-[#434652]">
        © 2026 Oficina de Tecnologías de la Información (OTI) – UNSCH. Todos los derechos reservados.
      </footer>
    </div>
  );
}
