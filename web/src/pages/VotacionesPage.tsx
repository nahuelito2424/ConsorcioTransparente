import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { useBuildingResidents } from "../hooks/useBuildingResidents";
import { createVote, getResponseUids, isVoteClosed, useVotes } from "../hooks/useVotes";
import type { VoteTopic } from "../types";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconVote, IconCheck } from "../components/icons";

const MAX_OPTIONS = 6;
const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

/**
 * Panel de seguimiento de votaciones para Administrador/Encargado — no existía en la
 * web (sólo CreateVoteActivity.kt en Android, y sin panel de progreso en ninguno de
 * los dos clientes). Mismo criterio de creación que Android (2+ opciones, fecha de
 * cierre opcional); el progreso (quién votó, quién falta) es una vista nueva, sólo web.
 */
function VoteProgress({ vote, buildingId, residentUids, residentName }: {
  vote: VoteTopic;
  buildingId: string;
  residentUids: string[];
  residentName: (uid: string) => string;
}) {
  const [votedUids, setVotedUids] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const uids = await getResponseUids(buildingId, vote.id);
    setVotedUids(uids);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId, vote.id]);

  const closed = isVoteClosed(vote);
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
              {votedUids?.length ?? 0} de {total} votaron
            </span>
            <span className="text-text-secondary">{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-background overflow-hidden mb-3">
            <div className="h-full rounded-full bg-tag-purple-fg transition-all" style={{ width: `${pct}%` }} />
          </div>

          {missing.length > 0 ? (
            <details className="text-sm">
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
            <p className="text-sm text-tag-green-fg flex items-center gap-1.5">
              <IconCheck width={16} height={16} /> Todos los vecinos con unidad asignada ya votaron.
            </p>
          )}
          <button
            type="button"
            onClick={load}
            className="text-xs text-text-secondary hover:text-navy underline mt-3"
          >
            Actualizar
          </button>
        </>
      )}
    </Card>
  );
}

function CreateVoteForm({ buildingId, createdByUid, onCreated }: {
  buildingId: string;
  createdByUid: string;
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [closesAt, setClosesAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setTitle("");
    setDescription("");
    setOptions(["", ""]);
    setClosesAt("");
    setError(null);
  }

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
      await createVote(buildingId, title.trim(), description.trim(), options, deadline, createdByUid);
      reset();
      setOpen(false);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la votación.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="primary" onClick={() => setOpen(true)}>
        + Nueva votación
      </Button>
    );
  }

  return (
    <Card as="form" onSubmit={handleSubmit} className="p-6 max-w-lg">
      <h3 className="font-serif font-bold text-text-primary mb-4">Nueva votación</h3>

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
          {submitting ? "Creando…" : "Crear votación"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            reset();
            setOpen(false);
          }}
        >
          Cancelar
        </Button>
      </div>
    </Card>
  );
}

export function VotacionesPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { votes, loading, error } = useVotes(buildingId);
  const residents = useBuildingResidents(buildingId);
  const [refreshKey, setRefreshKey] = useState(0);

  function residentName(uid: string) {
    return residents.find((r) => r.uid === uid)?.fullName ?? uid;
  }

  return (
    <div>
      <PageHeader
        title="Votaciones"
        subtitle="Seguimiento de participación y creación de nuevas convocatorias"
      />

      <div className="mb-6">
        <CreateVoteForm
          buildingId={buildingId}
          createdByUid={user?.uid ?? ""}
          onCreated={() => setRefreshKey((k) => k + 1)}
        />
      </div>

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : votes.length === 0 ? (
        <EmptyState icon={<IconVote />}>Todavía no hay votaciones creadas en este edificio.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" key={refreshKey}>
          {votes.map((vote) => (
            <VoteProgress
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
