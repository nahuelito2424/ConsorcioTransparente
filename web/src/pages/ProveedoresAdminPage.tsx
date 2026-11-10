import { useState, type FormEvent } from "react";
import { createProvider, useProviders } from "../hooks/useProviders";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconProvider, IconPhone } from "../components/icons";

/**
 * Alta de proveedores para Administrador/Encargado — antes sólo se podía desde
 * Android (y sólo Administrador; ver isEncargadoOrAdmin() nuevo en firestore.rules
 * para providers.write). El directorio es global (no por edificio), igual que
 * ProveedoresPage.tsx del Inquilino.
 */
function CreateProviderForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [phone, setPhone] = useState("");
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
      await createProvider(name.trim(), category.trim(), phone.trim());
      setName("");
      setCategory("");
      setPhone("");
      setOpen(false);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el proveedor.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="primary" onClick={() => setOpen(true)}>
        + Agregar proveedor
      </Button>
    );
  }

  return (
    <Card as="form" onSubmit={handleSubmit} className="p-6 max-w-md">
      <h3 className="font-serif font-bold text-text-primary mb-4">Nuevo proveedor</h3>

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
      <input
        id="prov-category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        placeholder="Plomería, electricidad, gas, albañilería…"
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
      />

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
          {submitting ? "Guardando…" : "Guardar proveedor"}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </Card>
  );
}

export function ProveedoresAdminPage() {
  const { providers, loading, error } = useProviders();
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div>
      <PageHeader title="Proveedores" subtitle="Directorio global de proveedores de servicio del consorcio." />

      <div className="mb-6">
        <CreateProviderForm onCreated={() => setRefreshKey((k) => k + 1)} />
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : providers.length === 0 ? (
        <EmptyState icon={<IconProvider />}>Todavía no hay proveedores cargados.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" key={refreshKey}>
          {providers.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-tag-blue-bg text-tag-blue-fg flex items-center justify-center">
                  <IconProvider width={18} height={18} />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary">{p.name}</h3>
                  {p.category && <p className="text-xs text-text-secondary">{p.category}</p>}
                </div>
              </div>
              <p className="text-sm text-text-secondary flex items-center gap-1.5">
                <IconPhone width={15} height={15} /> {p.phone}
              </p>
              {p.ratingCount > 0 && (
                <p className="text-xs text-tag-yellow-fg mt-2">
                  ★ {p.averageRating.toFixed(1)} ({p.ratingCount} reseña{p.ratingCount === 1 ? "" : "s"})
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
