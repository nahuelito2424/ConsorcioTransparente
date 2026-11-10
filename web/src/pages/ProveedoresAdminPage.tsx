import { useState, type FormEvent } from "react";
import { createProvider, deleteProvider, updateProvider, useProviders } from "../hooks/useProviders";
import { ticketCategoryOptions } from "../lib/categories";
import { Select } from "../components/Select";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import type { Provider } from "../types";
import { IconProvider, IconPhone } from "../components/icons";

/**
 * Alta, edición y baja de proveedores para el Administrador — antes sólo se podía
 * cargar (y nunca editar ni borrar) desde Android. El directorio es global (no por
 * edificio), igual que ProveedoresPage.tsx del Inquilino. El rubro usa la misma
 * lista fija que la categoría de un reclamo (ver lib/categories.ts), para que el
 * filtro "proveedores de esta categoría" en TicketsPage.tsx matchee por igual.
 */
function ProviderForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial: { name: string; category: string; phone: string };
  onSubmit: (data: { name: string; category: string; phone: string }) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState(initial.category);
  const [phone, setPhone] = useState(initial.phone);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length === 0 || phone.trim().length === 0) {
      setError("Completá al menos el nombre y el teléfono.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), category, phone: phone.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el proveedor.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card as="form" onSubmit={handleSubmit} className="p-6 max-w-md">
      <label htmlFor="prov-name" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
        Nombre / apellido o razón social
      </label>
      <input
        id="prov-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
        required
      />

      <label htmlFor="prov-category" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
        Rubro
      </label>
      <div className="mb-4">
        <Select id="prov-category" value={category} onChange={setCategory} options={ticketCategoryOptions} className="w-full" />
      </div>

      <label htmlFor="prov-phone" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
        Teléfono
      </label>
      <input
        id="prov-phone"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
        required
      />

      {error && <p className="text-tag-red-fg text-sm mb-3">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Guardando…" : submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </Card>
  );
}

function ProviderCard({ provider }: { provider: Provider }) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteProvider(provider.id);
    } catch {
      setDeleteError("No se pudo borrar el proveedor. Probá de nuevo.");
      setConfirmingDelete(false);
    }
  }

  if (editing) {
    return (
      <ProviderForm
        initial={{ name: provider.name, category: provider.category, phone: provider.phone }}
        submitLabel="Guardar cambios"
        onCancel={() => setEditing(false)}
        onSubmit={async (data) => {
          await updateProvider(provider.id, data.name, data.category, data.phone);
          setEditing(false);
        }}
      />
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl bg-tag-blue-bg text-tag-blue-fg flex items-center justify-center">
          <IconProvider width={18} height={18} />
        </div>
        <div>
          <h3 className="font-semibold text-text-primary">{provider.name}</h3>
          {provider.category && <p className="text-xs text-text-secondary">{provider.category}</p>}
        </div>
      </div>
      <p className="text-sm text-text-secondary flex items-center gap-1.5 mb-3">
        <IconPhone width={15} height={15} /> {provider.phone}
      </p>
      {provider.ratingCount > 0 && (
        <p className="text-xs text-tag-yellow-fg mb-3">
          ★ {provider.averageRating.toFixed(1)} ({provider.ratingCount} reseña{provider.ratingCount === 1 ? "" : "s"})
        </p>
      )}
      {deleteError && <p className="text-tag-red-fg text-xs mb-2">{deleteError}</p>}
      {confirmingDelete ? (
        <p className="text-sm">
          ¿Seguro?{" "}
          <button onClick={handleDelete} className="text-tag-red-fg font-semibold underline">
            Sí, borrar
          </button>{" "}
          <button onClick={() => setConfirmingDelete(false)} className="text-text-secondary underline">
            Cancelar
          </button>
        </p>
      ) : (
        <div className="flex gap-3 text-sm">
          <button onClick={() => setEditing(true)} className="text-navy font-medium">
            Editar
          </button>
          <button onClick={() => setConfirmingDelete(true)} className="text-tag-red-fg font-medium">
            Borrar
          </button>
        </div>
      )}
    </Card>
  );
}

export function ProveedoresAdminPage() {
  const { providers, loading, error } = useProviders();
  const [creating, setCreating] = useState(false);

  return (
    <div>
      <PageHeader title="Proveedores" subtitle="Directorio global de proveedores de servicio del consorcio." />

      <div className="mb-6">
        {creating ? (
          <ProviderForm
            initial={{ name: "", category: ticketCategoryOptions[0]?.value ?? "", phone: "" }}
            submitLabel="Guardar proveedor"
            onCancel={() => setCreating(false)}
            onSubmit={async (data) => {
              await createProvider(data.name, data.category, data.phone);
              setCreating(false);
            }}
          />
        ) : (
          <Button variant="primary" onClick={() => setCreating(true)}>
            + Agregar proveedor
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : providers.length === 0 ? (
        <EmptyState icon={<IconProvider />}>Todavía no hay proveedores cargados.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {providers.map((p) => (
            <ProviderCard key={p.id} provider={p} />
          ))}
        </div>
      )}
    </div>
  );
}
