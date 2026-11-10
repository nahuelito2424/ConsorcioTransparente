import { useEffect, useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { getMyResponse, getResultCounts, isVoteClosed, submitVote, useVotes } from "../../hooks/useVotes";
import type { VoteTopic } from "../../types";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconVote } from "../../components/icons";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

function VoteCard({ vote, buildingId, uid }: { vote: VoteTopic; buildingId: string; uid: string }) {
  const [myOption, setMyOption] = useState<number | null | undefined>(undefined); // undefined = cargando
  const [loadError, setLoadError] = useState<string | null>(null);
  const [counts, setCounts] = useState<number[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closed = isVoteClosed(vote);

  useEffect(() => {
    let cancelled = false;
    getMyResponse(buildingId, vote.id, uid)
      .then((r) => {
        if (!cancelled) setMyOption(r ? r.optionIndex : null);
      })
      .catch(() => {
        // Sin esto, un error acá dejaba la tarjeta en "Cargando…" para siempre.
        if (!cancelled) setLoadError("No se pudo cargar tu voto. Recargá la página.");
      });
    return () => {
      cancelled = true;
    };
  }, [buildingId, vote.id, uid]);

  // Decidir qué mostrar depende sólo de si ya sé si votaste (o si cerró) — nunca de si
  // counts ya llegó. Antes, mientras counts todavía era null, esta condición caía al
  // branch de la papeleta y dejaba votar de nuevo (o votar en una ya cerrada).
  const showResults = myOption !== undefined && (myOption !== null || closed);

  useEffect(() => {
    if (!showResults) return;
    let cancelled = false;
    getResultCounts(buildingId, vote.id, vote.options.length).then((c) => {
      if (!cancelled) setCounts(c);
    });
    return () => {
      cancelled = true;
    };
  }, [showResults, buildingId, vote.id, vote.options.length]);

  async function handleVote() {
    if (selected === null) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitVote(buildingId, vote, uid, selected);
      setMyOption(selected);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo registrar tu voto. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  const total = counts?.reduce((sum, c) => sum + c, 0) ?? 0;

  return (
    <Card as="li" className="p-5">
      <h2 className="font-serif text-lg font-bold text-text-primary mb-1">{vote.title}</h2>
      <p className="text-sm text-text-secondary mb-2">{vote.description}</p>
      <p className="text-xs text-text-secondary mb-3">
        {closed ? "Cerrada" : vote.closesAt ? `Cierra ${dateTime.format(vote.closesAt)}` : "Sin fecha de cierre"}
      </p>

      {loadError ? (
        <p className="text-tag-red-fg text-sm">{loadError}</p>
      ) : myOption === undefined ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : showResults && !counts ? (
        <p className="text-sm text-text-secondary">Cargando resultados…</p>
      ) : showResults && counts ? (
        <ul className="space-y-2">
          {vote.options.map((opt, i) => (
            <li key={i} className="text-sm">
              <div className="flex justify-between">
                <span className={myOption === i ? "font-semibold text-text-primary" : "text-text-primary"}>
                  {opt}
                  {myOption === i && " (tu voto)"}
                </span>
                <span className="text-text-secondary">
                  {counts[i]} {total > 0 ? `(${Math.round((counts[i] / total) * 100)}%)` : ""}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-background overflow-hidden mt-1">
                <div
                  className="h-full rounded-full bg-tag-purple-fg"
                  style={{ width: total > 0 ? `${(counts[i] / total) * 100}%` : "0%" }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div>
          <div className="space-y-1 mb-3">
            {vote.options.map((opt, i) => (
              <label key={i} className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
                <input
                  type="radio"
                  name={`vote-${vote.id}`}
                  checked={selected === i}
                  onChange={() => setSelected(i)}
                  className="accent-navy"
                />
                {opt}
              </label>
            ))}
          </div>
          {error && <p className="text-tag-red-fg text-sm mb-2">{error}</p>}
          <Button variant="primary" onClick={handleVote} disabled={selected === null || submitting}>
            {submitting ? "Votando…" : "Votar"}
          </Button>
        </div>
      )}
    </Card>
  );
}

export function VotarPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { votes, loading, error } = useVotes(buildingId);

  return (
    <div>
      <PageHeader title="Votar" subtitle="Un voto por convocatoria — no se puede cambiar una vez emitido." />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : votes.length === 0 ? (
        <EmptyState icon={<IconVote />}>Todavía no hay votaciones.</EmptyState>
      ) : (
        <ul className="space-y-4 max-w-xl">
          {votes.map((vote) => (
            <VoteCard key={vote.id} vote={vote} buildingId={buildingId} uid={user!.uid} />
          ))}
        </ul>
      )}
    </div>
  );
}
