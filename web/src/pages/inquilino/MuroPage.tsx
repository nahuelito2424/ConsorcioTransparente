import { useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { usePosts } from "../../hooks/usePosts";
import { Card } from "../../components/Card";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconWall } from "../../components/icons";
import { PublishPost } from "../../components/PublishPost";
import { Lightbox } from "../../components/Lightbox";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

export function MuroPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { posts, loading, error: loadError } = usePosts(buildingId);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Muro"
        subtitle="Avisos del edificio. Toda publicación pasa primero por la aprobación del Administrador."
      />

      <PublishPost buildingId={buildingId} uid={user?.uid ?? ""} fullName={user?.fullName ?? ""} />

      {loadError && <p className="text-tag-red-fg text-sm mb-4">{loadError}</p>}

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : posts.length === 0 ? (
        <EmptyState icon={<IconWall />}>Todavía no hay avisos publicados.</EmptyState>
      ) : (
        <ul className="space-y-4 max-w-xl">
          {posts.map((post) => (
            <Card as="li" key={post.id} className="p-5">
              <h2 className="font-serif text-lg font-bold text-text-primary mb-1">{post.title}</h2>
              <p className="text-xs text-text-secondary mb-3">
                {post.authorName}
                {post.createdAt && ` — ${dateTime.format(post.createdAt)}`}
              </p>
              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt=""
                  onClick={() => setLightboxSrc(post.imageUrl)}
                  className="rounded-xl mb-3 max-h-64 object-cover cursor-zoom-in"
                />
              )}
              <p className="text-sm text-text-primary whitespace-pre-wrap">{post.body}</p>
            </Card>
          ))}
        </ul>
      )}

      <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
}
