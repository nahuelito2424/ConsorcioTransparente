import { useState } from "react";
import { routeTicket, useAllTickets } from "../hooks/useTickets";
import { useProviders } from "../hooks/useProviders";
import { useAuth } from "../auth/useAuth";
import type { Ticket, TicketStatus } from "../types";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconTicket, IconProvider } from "../components/icons";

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

function RoutingControls({ ticket, buildingId }: { ticket: Ticket; buildingId: string }) {
  const { providers } = useProviders();
  const [pickingProvider, setPickingProvider] = useState(false);
  const [providerId, setProviderId] = useState("");
  const [saving, setSaving] = useState(false);

  async function routeToEncargado() {
    setSaving(true);
    try {
      await routeTicket(buildingId, ticket.id, "ENCARGADO");
    } finally {
      setSaving(false);
    }
  }

  async function confirmProvider() {
    const provider = providers.find((p) => p.id === providerId);
    if (!provider) return;
    setSaving(true);
    try {
      await routeTicket(buildingId, ticket.id, "PROVEEDOR", { id: provider.id, name: provider.name });
      setPickingProvider(false);
    } finally {
      setSaving(false);
    }
  }

  if (ticket.routing === "PROVEEDOR") {
    return (
      <p className="text-sm text-tag-blue-fg flex items-center gap-1.5">
        <IconProvider width={16} height={16} /> Derivado a {ticket.routedProviderName || "un proveedor"}
      </p>
    );
  }
  if (ticket.routing === "ENCARGADO") {
    return <p className="text-sm text-tag-teal-fg">Queda con Encargado/Administración.</p>;
  }

  if (pickingProvider) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={providerId}
          onChange={(e) => setProviderId(e.target.value)}
          className="border border-border rounded-xl px-3 py-2 text-sm bg-white"
        >
          <option value="">Elegir proveedor…</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} {p.category ? `— ${p.category}` : ""}
            </option>
          ))}
        </select>
        <Button variant="primary" disabled={!providerId || saving} onClick={confirmProvider}>
          Confirmar
        </Button>
        <Button variant="secondary" onClick={() => setPickingProvider(false)}>
          Cancelar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={saving} onClick={() => setPickingProvider(true)}>
        Derivar a proveedor
      </Button>
      <Button variant="secondary" disabled={saving} onClick={routeToEncargado}>
        Queda con Encargado
      </Button>
    </div>
  );
}

/**
 * Bandeja de reclamos para Administrador/Encargado — foco en la derivación
 * (proveedor vs. Encargado/Administración) que pedía el usuario. No reimplementa el
 * flujo completo de presupuesto/comprobante de Android (eso sigue siendo una tarea
 * aparte si se pide); acá sólo se decide quién se hace cargo del reclamo recién
 * reportado.
 */
export function TicketsAdminPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { tickets, loading, error } = useAllTickets(buildingId);

  return (
    <div>
      <PageHeader
        title="Reclamos"
        subtitle="Derivá cada reclamo a un proveedor del directorio o dejalo con Encargado/Administración."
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
                <img src={ticket.photoUrl} alt="" className="rounded-xl max-h-56 object-cover mb-3" />
              )}
              <RoutingControls ticket={ticket} buildingId={buildingId} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
