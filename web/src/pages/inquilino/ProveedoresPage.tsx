import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { addReview, useProviderReviews, useProviders } from "../../hooks/useProviders";
import { Card, IconBadge } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconProvider, IconPhone } from "../../components/icons";

function Stars({ value }: { value: number }) {
  return (
    <span className="text-tag-yellow-fg" aria-label={`${value.toFixed(1)} de 5 estrellas`}>
      <span aria-hidden="true">
        {"★".repeat(Math.round(value))}
        {"☆".repeat(5 - Math.round(value))}
      </span>
    </span>
  );
}

export function ProveedoresPage() {
  const { user } = useAuth();
  const { providers, loading, error } = useProviders();
  const [openId, setOpenId] = useState<string | null>(null);
  const reviews = useProviderReviews(openId);
  // provider.averageRating/ratingCount nunca se actualizan (no hay Cloud Function que
  // los recalcule) — igual que ProviderDetailViewModel.kt (Android), el promedio sale
  // de las reseñas ya cargadas, no de esos campos del documento.
  const averageStars = reviews.length === 0 ? 0 : reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length;

  const [comment, setComment] = useState("");
  const [stars, setStars] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  async function handleAddReview() {
    if (!comment.trim() || !openId || !user) return;
    setSubmitting(true);
    setReviewError(null);
    try {
      await addReview(openId, user.uid, comment.trim(), stars);
      setComment("");
      setStars(5);
    } catch {
      setReviewError("No se pudo guardar la reseña. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Directorio de proveedores" subtitle="Plomería, electricidad, gas, albañilería." />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : providers.length === 0 ? (
        <EmptyState icon={<IconProvider width={36} height={36} />}>
          Todavía no hay proveedores cargados.
        </EmptyState>
      ) : (
        <ul className="space-y-3 max-w-xl">
          {providers.map((p) => {
            const open = openId === p.id;
            return (
              <Card key={p.id} as="li" className="p-5">
                <button onClick={() => setOpenId(open ? null : p.id)} className="w-full flex items-center gap-3 text-left">
                  <IconBadge tone="blue">
                    <IconProvider />
                  </IconBadge>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-text-primary">{p.name}</h2>
                    <p className="text-sm text-text-secondary flex items-center gap-1 mt-0.5">
                      <span>{p.category}</span>
                      {p.phone ? (
                        <span className="flex items-center gap-1">
                          <span>·</span>
                          <IconPhone width={14} height={14} />
                          {p.phone}
                        </span>
                      ) : (
                        <span>· sin teléfono</span>
                      )}
                    </p>
                  </div>
                </button>

                {open && (
                  <div className="mt-4 border-t border-border pt-4">
                    {reviews.length === 0 ? (
                      <p className="text-sm text-text-secondary mb-3">Todavía no hay reseñas.</p>
                    ) : (
                      <>
                        <p className="text-sm text-text-primary mb-2">
                          <Stars value={averageStars} /> {averageStars.toFixed(1)} ({reviews.length}{" "}
                          {reviews.length === 1 ? "reseña" : "reseñas"})
                        </p>
                        <ul className="space-y-2 mb-4">
                          {reviews.map((r) => (
                            <li key={r.id} className="text-sm text-text-primary">
                              <Stars value={r.stars} /> {r.comment}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}

                    <div className="flex items-center gap-2 mb-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setStars(n)}
                          className={n <= stars ? "text-tag-yellow-fg" : "text-border"}
                          aria-label={`${n} estrellas`}
                          aria-pressed={n <= stars}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Contá tu experiencia con este proveedor"
                      rows={2}
                      className="w-full border border-border rounded-xl px-3 py-2 mb-2 text-sm"
                    />
                    {reviewError && <p className="text-tag-red-fg text-sm mb-2">{reviewError}</p>}
                    <Button onClick={handleAddReview} disabled={!comment.trim() || submitting}>
                      {submitting ? "Guardando…" : "Dejar reseña"}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </ul>
      )}
    </div>
  );
}
