import { useState, type FormEvent } from "react";
import { useAuth } from "../../auth/useAuth";
import { deleteOwnPost, updateOwnPost, useMyPosts, usePosts } from "../../hooks/usePosts";
import { Dropzone } from "../../components/Dropzone";
import { Card } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconWall, IconCheck } from "../../components/icons";
import type { Post } from "../../types";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

const myStatusLabel: Record<Post["status"], string> = {
  PENDIENTE: "Pendiente de aprobación",
  APROBADO: "Aprobada",
  RECHAZADO: "Rechazada",
};

const myStatusTone: Record<Post["status"], string> = {
  PENDIENTE: "bg-tag-yellow-bg text-tag-yellow-fg",
  APROBADO: "bg-tag-green-bg text-tag-green-fg",
  RECHAZADO: "bg-tag-red-bg text-tag-red-fg",
};

/** Tus propias publicaciones (cualquier status) — podés editar o borrar la tuya
 * mientras siga PENDIENTE; una vez aprobada o rechazada ya no se puede tocar. */
function MyPostCard({ post, buildingId }: { post: Post; buildingId: string }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(post.title);
  const [body, setBody] = useState(post.body);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await updateOwnPost(buildingId, post.id, title.trim(), body.trim());
      setEditing(false);
    } catch {
      setError("No se pudo guardar el cambio. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setError(null);
    try {
      await deleteOwnPost(buildingId, post.id);
    } catch {
      setError("No se pudo borrar la publicación. Probá de nuevo.");
      setConfirmingDelete(false);
    }
  }

  if (editing) {
    return (
      <Card className="p-5">
        <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Título</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2 mb-3"
        />
        <label className="block text-xs uppercase tracking-wide text-text-secondary mb-1">Mensaje</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="w-full border border-border rounded-xl px-3 py-2 mb-3"
        />
        {error && <p className="text-tag-red-fg text-sm mb-3">{error}</p>}
        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(false)}>
            Cancelar
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h3 className="font-serif text-lg font-bold text-text-primary">{post.title}</h3>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${myStatusTone[post.status]}`}>
          {myStatusLabel[post.status]}
        </span>
      </div>
      <p className="text-sm text-text-primary whitespace-pre-wrap mb-3">{post.body}</p>
      {error && <p className="text-tag-red-fg text-sm mb-2">{error}</p>}
      {post.status === "PENDIENTE" &&
        (confirmingDelete ? (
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
        ))}
    </Card>
  );
}

export function MuroPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { posts, loading, error: loadError, createPost } = usePosts(buildingId);
  const { posts: myPosts } = useMyPosts(buildingId, user?.uid ?? "");
  const myPendingOrRejected = myPosts.filter((p) => p.status !== "APROBADO");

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

      {myPendingOrRejected.length > 0 && (
        <div className="mb-8">
          <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Tus publicaciones</h2>
          <div className="space-y-4 max-w-xl">
            {myPendingOrRejected.map((post) => (
              <MyPostCard key={post.id} post={post} buildingId={buildingId} />
            ))}
          </div>
        </div>
      )}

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
