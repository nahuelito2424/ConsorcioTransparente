import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./auth/LoginPage";
import { RegisterPage } from "./auth/RegisterPage";
import { RequireRole } from "./auth/RequireRole";
import { useAuth } from "./auth/useAuth";
import { homeForRole } from "./auth/homeForRole";
import { LandingPage } from "./pages/LandingPage";
import { LegalPage } from "./pages/LegalPage";

// Una por ruta autenticada: el código de cada pantalla sólo se descarga la primera
// vez que se navega a ella, no en la carga inicial (que hoy es sólo /login).
const InicioPage = lazy(() => import("./pages/InicioPage").then((m) => ({ default: m.InicioPage })));
const UnidadesPage = lazy(() => import("./pages/UnidadesPage").then((m) => ({ default: m.UnidadesPage })));
const GastosPage = lazy(() => import("./pages/GastosPage").then((m) => ({ default: m.GastosPage })));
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

const ConsejoPage = lazy(() => import("./pages/ConsejoPage").then((m) => ({ default: m.ConsejoPage })));

const adminRoles = ["ADMINISTRADOR"] as const;
// Residentes del edificio: el PROPIETARIO (titular de la unidad: paga expensas y
// vota) y el INQUILINO (ocupante: usa el edificio, no debe expensas ni vota) — ver
// docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md.
const residentRoles = ["PROPIETARIO", "INQUILINO"] as const;
const allRoles = [...adminRoles, ...residentRoles];

// /muro, /tickets y /proveedores los ven todos los roles, pero con una pantalla
// distinta para el Administrador (moderación/gestión) y para los residentes — mismo
// criterio que Home() para "/".
function MuroRoute() {
  const { user } = useAuth();
  return user?.role === "ADMINISTRADOR" ? <ModeracionMuroPage /> : <MuroPage />;
}

function TicketsRoute() {
  const { user } = useAuth();
  return user?.role === "ADMINISTRADOR" ? <TicketsAdminPage /> : <TicketsPage />;
}

function ProveedoresRoute() {
  const { user } = useAuth();
  return user?.role === "ADMINISTRADOR" ? <ProveedoresAdminPage /> : <ProveedoresPage />;
}

// "/" no tiene una sola pantalla: para Administrador es el dashboard, para los
// residentes redirige a su pantalla principal (homeForRole). RequireRole ya garantiza
// que acá adentro user no es null.
function Home() {
  const { user } = useAuth();
  if (user && user.role !== "ADMINISTRADOR") return <Navigate to={homeForRole(user.role)} replace />;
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
    <RequireRole roles={allRoles}>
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
        <Route path="/terminos" element={<LegalPage doc="terminos" />} />
        <Route path="/privacidad" element={<LegalPage doc="privacidad" />} />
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
          path="/facturas"
          element={
            <RequireRole roles={["PROPIETARIO"]}>
              <FacturasPage />
            </RequireRole>
          }
        />
        <Route
          path="/muro"
          element={
            <RequireRole roles={allRoles}>
              <MuroRoute />
            </RequireRole>
          }
        />
        <Route
          path="/votar"
          element={
            <RequireRole roles={["PROPIETARIO"]}>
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
            <RequireRole roles={allRoles}>
              <TicketsRoute />
            </RequireRole>
          }
        />
        <Route
          path="/reservas"
          element={
            <RequireRole roles={[...residentRoles]}>
              <ReservasPage />
            </RequireRole>
          }
        />
        <Route
          path="/proveedores"
          element={
            <RequireRole roles={allRoles}>
              <ProveedoresRoute />
            </RequireRole>
          }
        />
        <Route
          path="/protocolos"
          element={
            <RequireRole roles={[...residentRoles]}>
              <ProtocolosPage />
            </RequireRole>
          }
        />
        <Route
          path="/rendicion"
          element={
            <RequireRole roles={allRoles}>
              <RendicionPage />
            </RequireRole>
          }
        />
        <Route
          path="/perfil"
          element={
            <RequireRole roles={allRoles}>
              <PerfilPage />
            </RequireRole>
          }
        />
        <Route
          path="/cumpleanos"
          element={
            <RequireRole roles={allRoles}>
              <CumpleanosPage />
            </RequireRole>
          }
        />
        <Route
          path="/consejo"
          element={
            <RequireRole roles={["PROPIETARIO"]}>
              <ConsejoPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
