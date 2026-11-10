import { useEffect, useState, type FormEvent } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../auth/useAuth";
import { updateMyProfile } from "../hooks/useProfile";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import type { UserProfile } from "../types";

function toDateInputValue(d: Date | null | undefined): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * "Mi perfil" — foto, nombre, teléfono y fecha de nacimiento, para los dos roles.
 * No usa el `user` de useAuth.ts directamente para mostrar los datos (ese hook
 * sólo lee el perfil una vez al loguearse, no en vivo — ver su propio comentario)
 * porque si se usara, después de guardar un cambio esta misma pantalla seguiría
 * mostrando los valores viejos hasta recargar. En cambio escucha users/{uid} por
 * su cuenta, igual criterio que useNotifications.ts.
 */
export function PerfilPage() {
  const { user: authUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!authUser?.uid) return;
    const unsubscribe = onSnapshot(doc(db, "users", authUser.uid), (snap) => {
      const data = snap.data();
      if (!data) return;
      const p: UserProfile = {
        ...(data as Omit<UserProfile, "uid" | "birthDate">),
        uid: authUser.uid,
        birthDate: data.birthDate?.toDate() ?? null,
      };
      setProfile(p);
      setFullName(p.fullName);
      setPhone(p.phone ?? "");
      setBirthDate(toDateInputValue(p.birthDate));
    });
    return unsubscribe;
  }, [authUser?.uid]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!authUser?.uid || !fullName.trim()) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateMyProfile({
        uid: authUser.uid,
        buildingId: authUser.buildingId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        birthDate: birthDate ? new Date(`${birthDate}T00:00:00`) : null,
        photo,
        currentPhotoUrl: profile?.photoUrl ?? "",
      });
      setPhoto(null);
      setPhotoPreview(null);
      setSaved(true);
    } catch {
      setError("No se pudo guardar el perfil. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  function handlePickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  const displayedPhoto = photoPreview ?? profile?.photoUrl;

  return (
    <div>
      <PageHeader title="Mi perfil" subtitle="Tus datos básicos y tu foto — los ven tus vecinos en Cumpleaños." />

      <Card as="form" onSubmit={handleSubmit} className="p-6 max-w-md">
        <div className="flex items-center gap-4 mb-6">
          <label className="relative cursor-pointer group shrink-0">
            {displayedPhoto ? (
              <img src={displayedPhoto} alt="" className="w-20 h-20 rounded-full object-cover" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-tag-blue-bg text-tag-blue-fg flex items-center justify-center font-bold text-xl">
                {initials(fullName || "?")}
              </div>
            )}
            <span className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100">
              Cambiar
            </span>
            <input type="file" accept="image/*" onChange={handlePickPhoto} className="hidden" />
          </label>
          <p className="text-sm text-text-secondary">Tocá la foto para cambiarla.</p>
        </div>

        <label htmlFor="perfil-nombre" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Nombre completo
        </label>
        <input
          id="perfil-nombre"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
          required
        />

        <label htmlFor="perfil-telefono" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Teléfono (opcional)
        </label>
        <input
          id="perfil-telefono"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
        />

        <label htmlFor="perfil-nacimiento" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-1">
          Fecha de nacimiento (opcional)
        </label>
        <input
          id="perfil-nacimiento"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2.5 mb-4 outline-hidden focus:border-navy focus:ring-2 focus:ring-navy/20"
        />
        <p className="text-xs text-text-secondary mb-4 -mt-2">
          Sólo se muestra el día y el mes en Cumpleaños — nunca el año.
        </p>

        {error && <p className="text-tag-red-fg text-sm mb-4">{error}</p>}
        {saved && !error && <p className="text-tag-green-fg text-sm mb-4">Perfil guardado.</p>}

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? "Guardando…" : "Guardar perfil"}
        </Button>
      </Card>
    </div>
  );
}
