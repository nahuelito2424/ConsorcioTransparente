import { useState, type FormEvent } from "react";
import { useAuth } from "../../auth/useAuth";
import { usePosts } from "../../hooks/usePosts";
import { Dropzone } from "../../components/Dropzone";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconWall, IconCheck } from "../../components/icons";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

export function MuroPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { posts, loading, error: loadError, createPost } = usePosts(buildingId);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSent, setJustSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !user) return;
    setSubmitting(true);
    setError(null);
    try {
      await createPost(title.trim(), body.trim(), user.uid, user.fullName, file);
      setTitle("");
      setBody("");
      setFile(null);
      setShowForm(false);
      setJustSent(true);
    } catch {
      setError("No se pudo publicar. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Muro"
        subtitle="Avisos del edificio. Toda publicación pasa primero por la aprobación del Administrador."
        actions={
          <Button
            variant={showForm ? "secondary" : "primary"}
            onClick={() => {
              setShowForm((v) => !v);
              setJustSent(false);
            }}
          >
            {showForm ? "Cancelar" : "Publicar un aviso"}
          </Button>
        }
      />

      {justSent && (
        <Card tone="green" className="p-4 mb-6 flex items-center gap-2 text-tag-green-fg text-sm">
          <IconCheck width={18} height={18} />
          Tu publicación se envió y va a aparecer acá apenas el Administrador la apruebe.
        </Card>
      )}

      {showForm && (
        <Card as="form" onSubmit={handleSubmit} className="p-6 mb-6 max-w-md">
          <label htmlFor="post-titulo" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
            Título
          </label>
          <input
            id="post-titulo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-border rounded-xl px-3 py-2 mb-3"
            required
          />

          <label htmlFor="post-cuerpo" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
            Mensaje
          </label>
          <textarea
            id="post-cuerpo"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            className="w-full border border-border rounded-xl px-3 py-2 mb-3"
            required
          />

          <label htmlFor="post-imagen" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
            Imagen (opcional)
          </label>
          <div className="mb-4">
            <Dropzone id="post-imagen" file={file} onChange={setFile} />
          </div>

          {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}

          <Button type="submit" variant="primary" disabled={submitting} className="w-full">
            {submitting ? "Publicando…" : "Enviar a moderación"}
          </Button>
        </Card>
      )}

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
                <img src={post.imageUrl} alt="" className="rounded-xl mb-3 max-h-64 object-cover" />
              )}
              <p className="text-sm text-text-primary whitespace-pre-wrap">{post.body}</p>
            </Card>
          ))}
        </ul>
      )}
    </div>
  );
}
