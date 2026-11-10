import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./auth/LoginPage";
import { RegisterPage } from "./auth/RegisterPage";
import { RequireRole } from "./auth/RequireRole";
import { useAuth } from "./auth/useAuth";
import { LandingPage } from "./pages/LandingPage";

// Una por ruta autenticada: el código de cada pantalla sólo se descarga la primera
// vez que se navega a ella, no en la carga inicial (que hoy es sólo /login).
const InicioPage = lazy(() => import("./pages/InicioPage").then((m) => ({ default: m.InicioPage })));
const UnidadesPage = lazy(() => import("./pages/UnidadesPage").then((m) => ({ default: m.UnidadesPage })));
const GastosPage = lazy(() => import("./pages/GastosPage").then((m) => ({ default: m.GastosPage })));
const LiquidacionPage = lazy(() =>
  import("./pages/LiquidacionPage").then((m) => ({ default: m.LiquidacionPage }))
);
const FacturasPage = lazy(() =>
  import("./pages/inquilino/FacturasPage").then((m) => ({ default: m.FacturasPage }))
);
const MuroPage = lazy(() => import("./pages/inquilino/MuroPage").then((m) => ({ default: m.MuroPage })));
const VotarPage = lazy(() => import("./pages/inquilino/VotarPage").then((m) => ({ default: m.VotarPage })));
const TicketsPage = lazy(() =>
  import("./pages/inquilino/TicketsPage").then((m) => ({ default: m.TicketsPage }))
);
const ReservasPage = lazy(() =>
  import("./pages/inquilino/ReservasPage").then((m) => ({ default: m.ReservasPage }))
);
const ProveedoresPage = lazy(() =>
  import("./pages/inquilino/ProveedoresPage").then((m) => ({ default: m.ProveedoresPage }))
);
const ProtocolosPage = lazy(() =>
  import("./pages/inquilino/ProtocolosPage").then((m) => ({ default: m.ProtocolosPage }))
);
const RendicionPage = lazy(() =>
  import("./pages/RendicionPage").then((m) => ({ default: m.RendicionPage }))
);
const VotacionesPage = lazy(() =>
  import("./pages/VotacionesPage").then((m) => ({ default: m.VotacionesPage }))
);
const ModeracionMuroPage = lazy(() =>
  import("./pages/ModeracionMuroPage").then((m) => ({ default: m.ModeracionMuroPage }))
);
const TicketsAdminPage = lazy(() =>
  import("./pages/TicketsAdminPage").then((m) => ({ default: m.TicketsAdminPage }))
);
const ProveedoresAdminPage = lazy(() =>
  import("./pages/ProveedoresAdminPage").then((m) => ({ default: m.ProveedoresAdminPage }))
);
const PerfilPage = lazy(() => import("./pages/PerfilPage").then((m) => ({ default: m.PerfilPage })));
const CumpleanosPage = lazy(() =>
  import("./pages/CumpleanosPage").then((m) => ({ default: m.CumpleanosPage }))
);

const adminRoles = ["ADMINISTRADOR"] as const;

// /muro, /tickets y /proveedores los ven los dos roles, pero con una pantalla
// distinta según el rol (moderación/gestión para Administrador, la pantalla de
// siempre para Inquilino) — mismo criterio que Home() para "/".
function MuroRoute() {
  const { user } = useAuth();
  return user?.role === "INQUILINO" ? <MuroPage /> : <ModeracionMuroPage />;
}

function TicketsRoute() {
  const { user } = useAuth();
  return user?.role === "INQUILINO" ? <TicketsPage /> : <TicketsAdminPage />;
}

function ProveedoresRoute() {
  const { user } = useAuth();
  return user?.role === "INQUILINO" ? <ProveedoresPage /> : <ProveedoresAdminPage />;
}

// "/" no tiene una sola pantalla: para Administrador es el dashboard de liquidación,
// para Inquilino es directamente Mis facturas (no hay todavía un hub propio del
// Inquilino — ver FacturasPage). RequireRole ya garantiza que acá adentro user no es null.
function Home() {
  const { user } = useAuth();
  if (user?.role === "INQUILINO") return <Navigate to="/facturas" replace />;
  return <InicioPage />;
}

// Sin sesión iniciada, "/" muestra la landing pública (logo + qué hace cada función)
// en vez de mandar directo a /login — los dos roles entran por el mismo botón
// "Iniciar sesión" de ahí. Con sesión, se comporta exactamente como antes (Home).
function RootRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-background text-text-secondary">Cargando…</div>;
  }
  if (!user) return <LandingPage />;
  return (
    <RequireRole roles={[...adminRoles, "INQUILINO"]}>
      <Home />
    </RequireRole>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/" element={<RootRoute />} />
        <Route
          path="/unidades"
          element={
            <RequireRole roles={[...adminRoles]}>
              <UnidadesPage />
            </RequireRole>
          }
        />
        <Route
          path="/gastos"
          element={
            <RequireRole roles={[...adminRoles]}>
              <GastosPage />
            </RequireRole>
          }
        />
        <Route
          path="/liquidacion"
          element={
            <RequireRole roles={[...adminRoles]}>
              <LiquidacionPage />
            </RequireRole>
          }
        />
        <Route
          path="/facturas"
          element={
            <RequireRole roles={["INQUILINO"]}>
              <FacturasPage />
            </RequireRole>
          }
        />
        <Route
          path="/muro"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <MuroRoute />
            </RequireRole>
          }
        />
        <Route
          path="/votar"
          element={
            <RequireRole roles={["INQUILINO"]}>
              <VotarPage />
            </RequireRole>
          }
        />
        <Route
          path="/votaciones"
          element={
            <RequireRole roles={[...adminRoles]}>
              <VotacionesPage />
            </RequireRole>
          }
        />
        <Route
          path="/tickets"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <TicketsRoute />
            </RequireRole>
          }
        />
        <Route
          path="/reservas"
          element={
            <RequireRole roles={["INQUILINO"]}>
              <ReservasPage />
            </RequireRole>
          }
        />
        <Route
          path="/proveedores"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <ProveedoresRoute />
            </RequireRole>
          }
        />
        <Route
          path="/protocolos"
          element={
            <RequireRole roles={["INQUILINO"]}>
              <ProtocolosPage />
            </RequireRole>
          }
        />
        <Route
          path="/rendicion"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <RendicionPage />
            </RequireRole>
          }
        />
        <Route
          path="/perfil"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <PerfilPage />
            </RequireRole>
          }
        />
        <Route
          path="/cumpleanos"
          element={
            <RequireRole roles={[...adminRoles, "INQUILINO"]}>
              <CumpleanosPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
