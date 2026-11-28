import { useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { useAllPosts, setPostStatus } from "../hooks/usePosts";
import { markNotificationSeen } from "../hooks/useNotifications";
import type { Post, PostStatus } from "../types";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconWall } from "../components/icons";
import { PublishPost } from "../components/PublishPost";
import { Lightbox } from "../components/Lightbox";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

const statusLabel: Record<PostStatus, string> = {
  PENDIENTE: "Pendiente de revisión",
  APROBADO: "Aprobada",
  RECHAZADO: "Rechazada",
};

const statusTone: Record<PostStatus, string> = {
  PENDIENTE: "bg-tag-yellow-bg text-tag-yellow-fg",
  APROBADO: "bg-tag-green-bg text-tag-green-fg",
  RECHAZADO: "bg-tag-red-bg text-tag-red-fg",
};

function PostRow({
  post,
  buildingId,
  onOpenImage,
}: {
  post: Post;
  buildingId: string;
  onOpenImage: (url: string) => void;
}) {
  const [updating, setUpdating] = useState(false);

  async function setStatus(status: PostStatus) {
    setUpdating(true);
    try {
      await setPostStatus(buildingId, post.id, status);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h3 className="font-serif font-bold text-text-primary">{post.title}</h3>
          <p className="text-xs text-text-secondary mt-0.5">
            {post.authorName} · {post.createdAt ? dateTime.format(post.createdAt) : ""}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${statusTone[post.status]}`}>
          {statusLabel[post.status]}
        </span>
      </div>
      <p className="text-sm text-text-primary whitespace-pre-wrap mb-3">{post.body}</p>
      {post.imageUrl && (
        <img
          src={post.imageUrl}
          alt=""
          onClick={() => onOpenImage(post.imageUrl)}
          className="rounded-xl max-h-64 object-cover mb-3 cursor-zoom-in"
        />
      )}
      {post.status !== "APROBADO" && (
        <Button variant="primary" disabled={updating} onClick={() => setStatus("APROBADO")} className="mr-2">
          Aprobar
        </Button>
      )}
      {post.status !== "RECHAZADO" && (
        <Button variant="danger" disabled={updating} onClick={() => setStatus("RECHAZADO")}>
          Rechazar
        </Button>
      )}
    </Card>
  );
}

/**
 * Moderación del muro para el Administrador — antes sólo existía en Android (ver
 * comentario viejo de usePosts.ts). Misma regla de Firestore que ya tenía isAdmin()
 * para update/delete en posts (ver firestore.rules). Pendientes primero, para que la
 * cola de revisión sea lo primero que se ve.
 */
export function ModeracionMuroPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { posts, loading, error } = useAllPosts(buildingId);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  // Entrar a esta pantalla es "ya lo vi" — resetea el contador de la campanita y del
  // link "Muro" del menú (ver useNotifications.ts) a 0 para este Administrador.
  useEffect(() => {
    if (user?.uid) markNotificationSeen(user.uid, "muro");
  }, [user?.uid]);

  const pending = posts.filter((p) => p.status === "PENDIENTE");
  const reviewed = posts.filter((p) => p.status !== "PENDIENTE");

  return (
    <div>
      <PageHeader
        title="Muro — moderación"
        subtitle="Revisá las publicaciones de los vecinos antes de que se vean en el muro."
      />

      <PublishPost buildingId={buildingId} uid={user?.uid ?? ""} fullName={user?.fullName ?? ""} />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : posts.length === 0 ? (
        <EmptyState icon={<IconWall />}>Todavía no hay publicaciones en este edificio.</EmptyState>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-bold text-text-primary mb-3">
                Pendientes de revisión ({pending.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pending.map((post) => (
                  <PostRow key={post.id} post={post} buildingId={buildingId} onOpenImage={setLightboxSrc} />
                ))}
              </div>
            </div>
          )}

          {reviewed.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Ya revisadas</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviewed.map((post) => (
                  <PostRow key={post.id} post={post} buildingId={buildingId} onOpenImage={setLightboxSrc} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
}
