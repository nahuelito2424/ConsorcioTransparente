import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useNotifications, type NotificationCategory } from "../hooks/useNotifications";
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
  IconBell,
} from "./icons";

// Inquilino tiene su propio set de pantallas, que va a ir creciendo a medida que la
// web alcance paridad de funciones con la app Android. `badge` marca qué link lleva
// el contador de notificaciones (ver useNotifications.ts) — sólo las dos colas de
// trabajo del Administrador que tienen un estado "pendiente de revisar" de verdad.
const linksByRole: Record<
  Role,
  { to: string; label: string; icon: typeof IconHome; badge?: NotificationCategory }[]
> = {
  ADMINISTRADOR: [
    { to: "/", label: "Inicio", icon: IconHome },
    { to: "/unidades", label: "Unidades", icon: IconUsers },
    { to: "/gastos", label: "Gastos", icon: IconExpenses },
    { to: "/liquidacion", label: "Liquidación", icon: IconSettlement },
    { to: "/votaciones", label: "Votaciones", icon: IconVote },
    { to: "/muro", label: "Muro", icon: IconWall, badge: "muro" },
    { to: "/tickets", label: "Reclamos", icon: IconTicket, badge: "tickets" },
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

function NotificationBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto min-w-[18px] h-[18px] px-1 rounded-full bg-tag-red-fg text-white text-[10px] font-bold flex items-center justify-center">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export function Layout({ user, children }: { user: UserProfile; children: ReactNode }) {
  // La barra lateral fija no entra en una pantalla angosta (celular/tablet) —
  // en md+ se ve siempre; debajo de eso se convierte en un cajón que se abre
  // con el botón de la barra superior, mismo contenido, sin tocar las rutas.
  const [navOpen, setNavOpen] = useState(false);
  const buildingId = user.buildingId;
  const { muroCount, ticketsCount, total } = useNotifications(
    user.role === "ADMINISTRADOR" ? buildingId : "",
    user.role === "ADMINISTRADOR" ? user.uid : ""
  );
  const countByCategory: Record<NotificationCategory, number> = { muro: muroCount, tickets: ticketsCount };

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
        <div className="flex items-center gap-1">
          {user.role === "ADMINISTRADOR" && <BellButton total={total} />}
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Abrir menú"
            aria-expanded={navOpen}
            aria-controls="mobile-nav"
            className={`p-2 -mr-2 rounded-xl hover:bg-background transition-colors text-navy ${focusRing}`}
          >
            <IconMenu />
          </button>
        </div>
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
        <div className="mb-6 px-1 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-serif text-lg font-bold text-navy leading-tight">Consorcio Transparente</h2>
            <p className="text-xs text-text-secondary mt-1 truncate">{user.fullName}</p>
          </div>
          {user.role === "ADMINISTRADOR" && <BellButton total={total} />}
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
                  {link.badge && <NotificationBadge count={countByCategory[link.badge]} />}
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

/** Campanita con el total de notificaciones pendientes (suma de todas las
 * categorías) — puramente informativa, el lugar para actuar es el link de esa
 * categoría en el menú (que es el que de verdad marca "visto" al entrar). */
function BellButton({ total }: { total: number }) {
  return (
    <div className="relative shrink-0 p-2 text-navy" aria-label={`${total} notificaciones pendientes`}>
      <IconBell width={20} height={20} />
      {total > 0 && (
        <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-0.5 rounded-full bg-tag-red-fg text-white text-[9px] font-bold flex items-center justify-center">
          {total > 9 ? "9+" : total}
        </span>
      )}
    </div>
  );
}
