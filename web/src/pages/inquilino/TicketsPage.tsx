import { useState, type FormEvent } from "react";
import { useAuth } from "../../auth/useAuth";
import { useMyTickets } from "../../hooks/useTickets";
import { useProviders } from "../../hooks/useProviders";
import { ticketCategoryOptions } from "../../lib/categories";
import { Select } from "../../components/Select";
import { Dropzone } from "../../components/Dropzone";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconTicket } from "../../components/icons";
import type { Ticket, TicketStatus } from "../../types";

const currency = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

const statusBadge: Record<TicketStatus, string> = {
  REPORTADO: "Reportado",
  EN_PRESUPUESTO: "Presupuestado",
  A_COBRAR: "A cobrar",
  RESUELTO: "Resuelto",
};

const statusLabel: Record<TicketStatus, string> = {
  REPORTADO: "Reportado — esperando presupuesto",
  EN_PRESUPUESTO: "Presupuestado — esperando la compra",
  A_COBRAR: "Listo para pagar",
  RESUELTO: "Resuelto",
};

// Un color de tag distinto por estado (en vez de un único pill gris) — ayuda a
// escanear la lista de un vistazo, mismo criterio que bg_tag_pill en Android.
const statusTone: Record<TicketStatus, string> = {
  REPORTADO: "bg-tag-yellow-bg text-tag-yellow-fg",
  EN_PRESUPUESTO: "bg-tag-blue-bg text-tag-blue-fg",
  A_COBRAR: "bg-tag-orange-bg text-tag-orange-fg",
  RESUELTO: "bg-tag-green-bg text-tag-green-fg",
};

function TicketStatusPill({ status }: { status: TicketStatus }) {
  return (
    <span
      className={`text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-full inline-block whitespace-nowrap ${statusTone[status]}`}
    >
      {statusBadge[status]}
    </span>
  );
}

function TicketCard({
  ticket,
  onPay,
  onPayMercadoPago,
}: {
  ticket: Ticket;
  onPay: (id: string, file: File) => Promise<void>;
  onPayMercadoPago: (id: string) => Promise<string>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);

  async function handlePay() {
    if (!file) return;
    setPaying(true);
    setError(null);
    try {
      await onPay(ticket.id, file);
    } catch {
      setError("No se pudo registrar el pago. Probá de nuevo.");
    } finally {
      setPaying(false);
    }
  }

  async function handlePayMercadoPago() {
    setRedirecting(true);
    setMpError(null);
    // Abrir la pestaña ACÁ (síncrono, todavía dentro del gesto del click) y recién
    // redirigirla cuando llegue la URL — si se llama a window.open() después del
    // await de la Cloud Function, varios navegadores lo tratan como un pop-up no
    // disparado por el usuario y lo bloquean en silencio. Sin "noopener": hace falta
    // la referencia a la pestaña para poder redirigirla después (Mercado Pago es un
    // destino de confianza, no contenido de un tercero cualquiera).
    const tab = window.open("", "_blank");
    try {
      const initPoint = await onPayMercadoPago(ticket.id);
      if (tab) tab.location.href = initPoint;
      else window.location.href = initPoint; // el navegador ya bloqueó la pestaña en blanco
    } catch {
      tab?.close();
      setMpError("No se pudo iniciar el pago con Mercado Pago. Probá de nuevo en un rato.");
    } finally {
      setRedirecting(false);
    }
  }

  return (
    <Card as="li" className="p-5">
      <div className="flex justify-between items-start gap-3 mb-1">
        <h2 className="font-serif text-lg font-bold text-text-primary">{ticket.category}</h2>
        <TicketStatusPill status={ticket.status} />
      </div>
      <p className="text-sm text-text-primary mb-2">{ticket.description}</p>
      <p className="text-xs text-text-secondary mb-1">{statusLabel[ticket.status]}</p>
      <p className="text-xs text-text-secondary mb-3">
        {ticket.routing === "PROVEEDOR"
          ? `Derivado a ${ticket.routedProviderName || "un proveedor"}`
          : "Lo ve Administración"}
      </p>

      {ticket.budgetAmount > 0 && (
        <p className="text-sm text-text-primary mb-2">Presupuesto: {currency.format(ticket.budgetAmount)}</p>
      )}

      {ticket.status === "A_COBRAR" && (
        <div className="mt-3 space-y-4">
          <div>
            <Button onClick={handlePayMercadoPago} disabled={redirecting}>
              {redirecting ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
            </Button>
            {mpError && <p className="text-tag-red-fg text-sm mt-2">{mpError}</p>}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-text-secondary mb-1">
              O subí el comprobante de una transferencia manual
            </p>
            <Dropzone file={file} onChange={setFile} />
            {error && <p className="text-tag-red-fg text-sm mt-2">{error}</p>}
            <Button variant="secondary" onClick={handlePay} disabled={!file || paying} className="mt-3">
              {paying ? "Enviando…" : "Marcar como pagado"}
            </Button>
          </div>
        </div>
      )}

      {ticket.status === "RESUELTO" && ticket.mercadoPagoPaymentId && (
        <p className="text-xs text-tag-green-fg mt-2">Pagado por Mercado Pago.</p>
      )}
    </Card>
  );
}

export function TicketsPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { tickets, loading, error: loadError, createTicket, markPaid, createMercadoPagoPreference } = useMyTickets(
    buildingId,
    user?.uid ?? ""
  );
  const { providers } = useProviders();

  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("Otro");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  // A quién le corresponde el reclamo lo decide el propio Inquilino al reportar, no
  // el Administrador después (ver firestore.rules y useTickets.ts) — por defecto
  // "ADMINISTRACION" porque la mayoría de los edificios no tiene un proveedor fijo
  // para cada categoría.
  const [routing, setRouting] = useState<"ADMINISTRACION" | "PROVEEDOR">("ADMINISTRACION");
  const [providerId, setProviderId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingProviders = providers.filter((p) => p.category === category);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim() || !user) return;
    const provider = matchingProviders.find((p) => p.id === providerId);
    if (routing === "PROVEEDOR" && !provider) {
      setError("Elegí un proveedor de la lista, o dejalo para Administración.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createTicket(
        category,
        description.trim(),
        user.uid,
        photo,
        routing,
        provider ? { id: provider.id, name: provider.name } : undefined
      );
      setCategory("Otro");
      setDescription("");
      setPhoto(null);
      setRouting("ADMINISTRACION");
      setProviderId("");
      setShowForm(false);
    } catch {
      setError("No se pudo reportar el problema. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Reclamar un problema"
        subtitle="Tus reportes de mantenimiento y su estado."
        actions={
          <Button variant={showForm ? "secondary" : "primary"} onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancelar" : "Reportar un problema"}
          </Button>
        }
      />

      {showForm && (
        <Card className="p-6 mb-6 max-w-md">
          <form onSubmit={handleSubmit}>
            <label htmlFor="ticket-categoria" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
              Categoría
            </label>
            <div className="mb-3">
              <Select
                id="ticket-categoria"
                value={category}
                onChange={(v) => {
                  setCategory(v);
                  setProviderId("");
                }}
                options={ticketCategoryOptions}
                className="w-full"
              />
            </div>

            <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
              ¿Quién lo resuelve?
            </label>
            <div className="flex flex-col gap-2 mb-3">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="ticket-routing"
                  checked={routing === "ADMINISTRACION"}
                  onChange={() => {
                    setRouting("ADMINISTRACION");
                    setProviderId("");
                  }}
                  className="accent-navy"
                />
                Lo ve Administración
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="ticket-routing"
                  checked={routing === "PROVEEDOR"}
                  onChange={() => setRouting("PROVEEDOR")}
                  disabled={matchingProviders.length === 0}
                  className="accent-navy"
                />
                Un proveedor de {category} ya registrado
                {matchingProviders.length === 0 && (
                  <span className="text-text-secondary"> (no hay ninguno todavía)</span>
                )}
              </label>
              {routing === "PROVEEDOR" && matchingProviders.length > 0 && (
                <div className="pl-6">
                  <Select
                    value={providerId}
                    onChange={setProviderId}
                    options={matchingProviders.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder="Elegir proveedor…"
                    className="w-full"
                  />
                </div>
              )}
            </div>

            <label htmlFor="ticket-descripcion" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
              Descripción
            </label>
            <textarea
              id="ticket-descripcion"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full border border-border rounded-xl px-3 py-2 mb-3"
              required
            />

            <label htmlFor="ticket-foto" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
              Foto (opcional)
            </label>
            <div className="mb-4">
              <Dropzone id="ticket-foto" file={photo} onChange={setPhoto} />
            </div>

            {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Enviando…" : "Reportar"}
            </Button>
          </form>
        </Card>
      )}

      {loadError && <p className="text-tag-red-fg text-sm mb-4">{loadError}</p>}

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : tickets.length === 0 ? (
        <EmptyState icon={<IconTicket width={36} height={36} />}>
          Todavía no reportaste ningún problema.
        </EmptyState>
      ) : (
        <ul className="space-y-4 max-w-xl">
          {tickets.map((t) => (
            <TicketCard key={t.id} ticket={t} onPay={markPaid} onPayMercadoPago={createMercadoPagoPreference} />
          ))}
        </ul>
      )}
    </div>
  );
}
