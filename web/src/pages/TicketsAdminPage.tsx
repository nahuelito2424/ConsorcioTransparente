import { useEffect, useState } from "react";
import { useAllTickets } from "../hooks/useTickets";
import { markNotificationSeen } from "../hooks/useNotifications";
import { useAuth } from "../auth/useAuth";
import type { Ticket, TicketStatus } from "../types";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconTicket, IconProvider } from "../components/icons";
import { Lightbox } from "../components/Lightbox";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

const statusLabel: Record<TicketStatus, string> = {
  REPORTADO: "Reportado",
  EN_PRESUPUESTO: "En presupuesto",
  A_COBRAR: "A cobrar",
  RESUELTO: "Resuelto",
};

const statusTone: Record<TicketStatus, string> = {
  REPORTADO: "bg-tag-yellow-bg text-tag-yellow-fg",
  EN_PRESUPUESTO: "bg-tag-blue-bg text-tag-blue-fg",
  A_COBRAR: "bg-tag-orange-bg text-tag-orange-fg",
  RESUELTO: "bg-tag-green-bg text-tag-green-fg",
};

function RoutingInfo({ ticket }: { ticket: Ticket }) {
  if (ticket.routing === "PROVEEDOR") {
    return (
      <p className="text-sm text-tag-blue-fg flex items-center gap-1.5 font-medium">
        <IconProvider width={16} height={16} /> Le corresponde a {ticket.routedProviderName || "un proveedor"}
      </p>
    );
  }
  if (ticket.routing === "ADMINISTRACION") {
    return <p className="text-sm text-tag-teal-fg font-medium">Le corresponde a Administración.</p>;
  }
  return <p className="text-sm text-text-secondary">Sin derivar todavía.</p>;
}

/**
 * Bandeja de reclamos del Administrador — de sólo lectura por diseño: quién se hace
 * cargo del reclamo (un proveedor del directorio, o Administración) lo elige el
 * propio Inquilino al reportar el problema (ver TicketsPage.tsx), no acá. Esta
 * pantalla sólo muestra la publicación con su foto y a quién le corresponde, igual
 * que pidió el usuario. No reimplementa el flujo completo de presupuesto/comprobante
 * de Android (eso sigue siendo una tarea aparte si se pide).
 */
export function TicketsAdminPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { tickets, loading, error } = useAllTickets(buildingId);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    if (user?.uid) markNotificationSeen(user.uid, "tickets");
  }, [user?.uid]);

  return (
    <div>
      <PageHeader
        title="Reclamos"
        subtitle="Cada reclamo ya viene derivado por el Inquilino que lo reportó (a un proveedor o a Administración)."
      />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : tickets.length === 0 ? (
        <EmptyState icon={<IconTicket />}>Todavía no hay reclamos reportados en este edificio.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tickets.map((ticket) => (
            <Card key={ticket.id} className="p-5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <h3 className="font-semibold text-text-primary">{ticket.category}</h3>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {ticket.createdAt ? dateTime.format(ticket.createdAt) : ""}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${statusTone[ticket.status]}`}>
                  {statusLabel[ticket.status]}
                </span>
              </div>
              <p className="text-sm text-text-primary mb-3">{ticket.description}</p>
              {ticket.photoUrl && (
                <img
                  src={ticket.photoUrl}
                  alt=""
                  onClick={() => setLightboxSrc(ticket.photoUrl)}
                  className="rounded-xl max-h-56 object-cover mb-3 cursor-zoom-in"
                />
              )}
              <RoutingInfo ticket={ticket} />
            </Card>
          ))}
        </div>
      )}

      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
}
