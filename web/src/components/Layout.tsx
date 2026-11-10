import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import type { Role, UserProfile } from "../types";
import {
  IconHome,
  IconUsers,
  IconExpenses,
  IconSettlement,
  IconReceipt,
  IconWall,
  IconVote,
  IconTicket,
  IconReserve,
  IconProvider,
  IconProtocol,
  IconMenu,
  IconLogout,
} from "./icons";

// Administrador y Encargado comparten el mismo panel (paridad de permisos — ver
// firestore.rules); Inquilino tiene su propio set de pantallas, que va a ir creciendo
// a medida que la web alcance paridad de funciones con la app Android.
const linksByRole: Record<Role, { to: string; label: string; icon: typeof IconHome }[]> = {
  ADMINISTRADOR: [
    { to: "/", label: "Inicio", icon: IconHome },
    { to: "/unidades", label: "Unidades", icon: IconUsers },
    { to: "/gastos", label: "Gastos", icon: IconExpenses },
    { to: "/liquidacion", label: "Liquidación", icon: IconSettlement },
    { to: "/votaciones", label: "Votaciones", icon: IconVote },
    { to: "/muro", label: "Muro", icon: IconWall },
    { to: "/tickets", label: "Reclamos", icon: IconTicket },
    { to: "/proveedores", label: "Proveedores", icon: IconProvider },
    { to: "/rendicion", label: "Rendición de cuentas", icon: IconReceipt },
  ],
  ENCARGADO: [
    { to: "/", label: "Inicio", icon: IconHome },
    { to: "/unidades", label: "Unidades", icon: IconUsers },
    { to: "/gastos", label: "Gastos", icon: IconExpenses },
    { to: "/liquidacion", label: "Liquidación", icon: IconSettlement },
    { to: "/votaciones", label: "Votaciones", icon: IconVote },
    { to: "/muro", label: "Muro", icon: IconWall },
    { to: "/tickets", label: "Reclamos", icon: IconTicket },
    { to: "/proveedores", label: "Proveedores", icon: IconProvider },
    { to: "/rendicion", label: "Rendición de cuentas", icon: IconReceipt },
  ],
  INQUILINO: [
    { to: "/facturas", label: "Mis facturas", icon: IconReceipt },
    { to: "/votar", label: "Votar", icon: IconVote },
    { to: "/muro", label: "Muro", icon: IconWall },
    { to: "/tickets", label: "Reclamar un problema", icon: IconTicket },
    { to: "/reservas", label: "Reservar espacios", icon: IconReserve },
    { to: "/proveedores", label: "Proveedores", icon: IconProvider },
    { to: "/protocolos", label: "Protocolos de emergencia", icon: IconProtocol },
    { to: "/rendicion", label: "Rendición de cuentas", icon: IconReceipt },
  ],
};

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy focus-visible:outline-offset-2";

export function Layout({ user, children }: { user: UserProfile; children: ReactNode }) {
  // La barra lateral fija no entra en una pantalla angosta (celular/tablet) —
  // en md+ se ve siempre; debajo de eso se convierte en un cajón que se abre
  // con el botón de la barra superior, mismo contenido, sin tocar las rutas.
  const [navOpen, setNavOpen] = useState(false);

  // Cerrado en mobile, el cajón quedaba desplazado fuera de pantalla con
  // translate-x pero sus links seguían en el DOM, tabulables e invisibles
  // (WCAG 2.4.3/2.4.7) — Escape también lo cierra, como cualquier menú/diálogo.
  useEffect(() => {
    if (!navOpen) return;
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setNavOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [navOpen]);

  return (
    <div className="min-h-screen flex bg-background">
      <header className="print:hidden md:hidden fixed top-0 inset-x-0 h-14 bg-white border-b border-border flex items-center justify-between px-4 z-30">
        <span className="font-serif font-bold text-lg text-navy">Consorcio Transparente</span>
        <button
          onClick={() => setNavOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={navOpen}
          aria-controls="mobile-nav"
          className={`p-2 -mr-2 rounded-xl hover:bg-background transition-colors text-navy ${focusRing}`}
        >
          <IconMenu />
        </button>
      </header>

      {navOpen && (
        <div
          className="md:hidden fixed inset-0 bg-stone-900/30 z-40"
          onClick={() => setNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-nav"
        className={`print:hidden w-64 shrink-0 flex flex-col p-5 bg-white border-r border-border
          fixed md:static inset-y-0 left-0 z-50 transition-[transform,visibility] duration-200 ease-out
          ${navOpen ? "translate-x-0 visible" : "-translate-x-full invisible"} md:translate-x-0 md:visible`}
      >
        <div className="mb-6 px-1">
          <h2 className="font-serif text-lg font-bold text-navy leading-tight">Consorcio Transparente</h2>
          <p className="text-xs text-text-secondary mt-1 truncate">{user.fullName}</p>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {linksByRole[user.role].map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${focusRing} ${
                  isActive ? "bg-navy text-white" : "text-text-primary hover:bg-background"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <link.icon
                    className={isActive ? "opacity-100" : "opacity-60"}
                    width={19}
                    height={19}
                  />
                  <span>{link.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={() => signOut(auth)}
          className={`flex items-center justify-center gap-2 text-sm font-medium border border-border rounded-xl py-2.5 mt-6 text-text-secondary hover:bg-background hover:text-text-primary transition-colors ${focusRing}`}
        >
          <IconLogout width={18} height={18} />
          Cerrar sesión
        </button>
      </aside>
      <main className="flex-1 p-6 md:p-8 pt-20 md:pt-8 min-w-0">{children}</main>
    </div>
  );
}
