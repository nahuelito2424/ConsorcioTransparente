import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { useBuildingOwners } from "../hooks/useBuildingResidents";
import { createVote, deleteVote, getResponses, isVoteClosed, updateVote, useVotes } from "../hooks/useVotes";
import type { VoteResponse, VoteTopic } from "../types";
import { VoteTally } from "../components/VoteTally";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconVote, IconCheck } from "../components/icons";

const MAX_OPTIONS = 6;
const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function toDateInputValue(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

/** Formulario de tema/descripción/opciones/fecha de cierre — compartido entre crear
 * una votación nueva y editar una existente (mismos campos en los dos casos). */
function VoteFormCard({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: { title: string; description: string; options: string[]; closesAt: Date | null };
  submitLabel: string;
  onSubmit: (data: { title: string; description: string; options: string[]; closesAt: Date | null }) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [options, setOptions] = useState<string[]>(initial.options.length >= 2 ? initial.options : ["", ""]);
  const [closesAt, setClosesAt] = useState(toDateInputValue(initial.closesAt));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length === 0) {
      setError("Poné un tema para la votación.");
      return;
    }
    setSubmitting(true);
    try {
      const deadline = closesAt ? new Date(`${closesAt}T23:59:59`) : null;
      await onSubmit({ title: title.trim(), description: description.trim(), options, closesAt: deadline });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la votación.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card as="form" onSubmit={handleSubmit} className="p-6 max-w-lg">
      <label htmlFor="vote-title" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
        Tema a tratar
      </label>
      <input
        id="vote-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
        required
      />

      <label htmlFor="vote-description" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
        Descripción (opcional)
      </label>
      <textarea
        id="vote-description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={2}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
      />

      <label className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">Opciones</label>
      <div className="space-y-2 mb-2">
        {options.map((opt, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={opt}
              onChange={(e) => setOptions((prev) => prev.map((o, idx) => (idx === i ? e.target.value : o)))}
              placeholder={`Opción ${i + 1}`}
              className="flex-1 border border-border rounded-xl px-3 py-2 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-tag-red-fg text-sm px-2"
                aria-label={`Quitar opción ${i + 1}`}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
      {options.length < MAX_OPTIONS && (
        <button
          type="button"
          onClick={() => setOptions((prev) => [...prev, ""])}
          className="text-sm text-navy font-medium mb-4"
        >
          + Agregar opción
        </button>
      )}

      <label htmlFor="vote-closes" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1 mt-2">
        Fecha de cierre (opcional)
      </label>
      <input
        id="vote-closes"
        type="date"
        value={closesAt}
        onChange={(e) => setClosesAt(e.target.value)}
        className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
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

/**
 * Panel de seguimiento de votaciones para Administrador — no existía en la web (sólo
 * CreateVoteActivity.kt en Android, y sin panel de progreso, edición ni borrado en
 * ninguno de los dos clientes). El progreso (quién votó, quién falta) es una vista
 * nueva, sólo web.
 */
function VoteCard({ vote, buildingId, residentUids, residentName }: {
  vote: VoteTopic;
  buildingId: string;
  residentUids: string[];
  residentName: (uid: string) => string;
}) {
  const [responses, setResponses] = useState<VoteResponse[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setResponses(await getResponses(buildingId, vote.id));
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId, vote.id]);

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteVote(buildingId, vote.id);
    } catch {
      setDeleteError("No se pudo borrar la votación. Probá de nuevo.");
      setConfirmingDelete(false);
    }
  }

  if (editing) {
    return (
      <VoteFormCard
        initial={{ title: vote.title, description: vote.description, options: vote.options, closesAt: vote.closesAt }}
        submitLabel="Guardar cambios"
        onCancel={() => setEditing(false)}
        onSubmit={async (data) => {
          await updateVote(buildingId, vote.id, data.title, data.description, data.options, data.closesAt);
          setEditing(false);
        }}
      />
    );
  }

  const closed = isVoteClosed(vote);
  const votedUids = responses?.map((r) => r.uid) ?? null;
  const votedSet = new Set(votedUids ?? []);
  const missing = residentUids.filter((uid) => !votedSet.has(uid));
  const total = residentUids.length;
  const pct = total > 0 && votedUids ? Math.round((votedUids.length / total) * 100) : 0;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <div>
          <h3 className="font-serif font-bold text-text-primary">{vote.title}</h3>
          {vote.description && <p className="text-sm text-text-secondary mt-0.5">{vote.description}</p>}
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-tag-purple-bg text-tag-purple-fg shrink-0">
          {closed ? "Cerrada" : "Abierta"}
        </span>
      </div>
      <p className="text-xs text-text-secondary mb-3">
        {vote.closesAt ? `Cierra ${dateTime.format(vote.closesAt)}` : "Sin fecha de cierre"}
      </p>

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando progreso…</p>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-text-primary font-medium">
              {votedUids?.length ?? 0} de {total} unidades votaron
            </span>
            <span className="text-text-secondary">{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-background overflow-hidden mb-3">
            <div className="h-full rounded-full bg-tag-purple-fg transition-all" style={{ width: `${pct}%` }} />
          </div>

          {missing.length > 0 ? (
            <details className="text-sm mb-3">
              <summary className="cursor-pointer text-navy font-medium">
                Falta votar ({missing.length})
              </summary>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {missing.map((uid) => (
                  <li key={uid} className="px-2 py-0.5 rounded-full bg-tag-yellow-bg text-tag-yellow-fg text-xs">
                    {residentName(uid)}
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <p className="text-sm text-tag-green-fg flex items-center gap-1.5 mb-3">
              <IconCheck width={16} height={16} /> Ya votaron todas las unidades con propietario.
            </p>
          )}

          {responses && responses.length > 0 && (
            <div className="border-t border-border pt-3 mb-3">
              <VoteTally vote={vote} responses={responses} />
            </div>
          )}
        </>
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
        <div className="flex items-center gap-3 text-sm">
          <button type="button" onClick={load} className="text-text-secondary hover:text-navy underline">
            Actualizar
          </button>
          <button type="button" onClick={() => setEditing(true)} className="text-navy font-medium">
            Editar
          </button>
          <button type="button" onClick={() => setConfirmingDelete(true)} className="text-tag-red-fg font-medium">
            Borrar
          </button>
        </div>
      )}
    </Card>
  );
}

export function VotacionesPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { votes, loading, error } = useVotes(buildingId);
  // Sólo votan los propietarios con coeficiente cargado: una unidad, un voto (art.
  // 2060 CCyC). Son la base del cómputo y la lista de "falta votar".
  const residents = useBuildingOwners(buildingId).filter((r) => (r.coefficient ?? 0) > 0);
  const [creating, setCreating] = useState(false);

  function residentName(uid: string) {
    return residents.find((r) => r.uid === uid)?.fullName ?? uid;
  }

  return (
    <div>
      <PageHeader
        title="Votaciones"
        subtitle="Consultas por unidad funcional con doble mayoría (art. 2060 CCyC): seguimiento y nuevas convocatorias"
      />

      <div className="mb-6">
        {creating ? (
          <VoteFormCard
            initial={{ title: "", description: "", options: ["", ""], closesAt: null }}
            submitLabel="Crear votación"
            onCancel={() => setCreating(false)}
            onSubmit={async (data) => {
              await createVote(buildingId, data.title, data.description, data.options, data.closesAt, user?.uid ?? "", {
                totalUnits: residents.length,
                totalCoefficient: residents.reduce((s, r) => s + (r.coefficient ?? 0), 0),
              });
              setCreating(false);
            }}
          />
        ) : (
          <Button variant="primary" onClick={() => setCreating(true)}>
            + Nueva votación
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : votes.length === 0 ? (
        <EmptyState icon={<IconVote />}>Todavía no hay votaciones creadas en este edificio.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {votes.map((vote) => (
            <VoteCard
              key={vote.id}
              vote={vote}
              buildingId={buildingId}
              residentUids={residents.map((r) => r.uid)}
              residentName={residentName}
            />
          ))}
        </div>
      )}
    </div>
  );
}
