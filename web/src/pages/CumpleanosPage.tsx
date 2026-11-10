import { useEffect } from "react";
import { useAuth } from "../auth/useAuth";
import { useResidentProfiles } from "../hooks/useResidentProfiles";
import { markNotificationSeen } from "../hooks/useNotifications";
import { isBirthdayToday, sortByUpcomingBirthday } from "../lib/birthdays";
import { Card } from "../components/Card";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { IconCake } from "../components/icons";

// Sólo día y mes — nunca el año (ver PerfilPage.tsx: la fecha de nacimiento no se
// expone como edad pública a los vecinos).
const dayMonth = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long" });

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function Avatar({ name, photoUrl }: { name: string; photoUrl: string }) {
  if (photoUrl) {
    return <img src={photoUrl} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />;
  }
  return (
    <div className="w-12 h-12 rounded-full bg-tag-purple-bg text-tag-purple-fg flex items-center justify-center font-bold shrink-0">
      {initials(name)}
    </div>
  );
}

/**
 * Cumpleaños de los vecinos — lee buildings/{buildingId}/residentProfiles (no
 * `users`, que un Inquilino no puede leer de otros — ver firestore.rules). Los dos
 * roles ven la misma lista; no hay nada acá que sea sólo de Administrador.
 */
export function CumpleanosPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const { profiles, loading, error } = useResidentProfiles(buildingId);

  useEffect(() => {
    if (user?.uid) markNotificationSeen(user.uid, "cumpleanos");
  }, [user?.uid]);

  const today = new Date();
  const upcoming = sortByUpcomingBirthday(profiles, today);
  const todayBirthdays = upcoming.filter((u) => isBirthdayToday(u.profile.birthDate, today));
  const rest = upcoming.filter((u) => !isBirthdayToday(u.profile.birthDate, today));

  return (
    <div>
      <PageHeader title="Cumpleaños" subtitle="Los próximos cumpleaños de tus vecinos." />

      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : error ? (
        <p className="text-tag-red-fg text-sm">{error}</p>
      ) : upcoming.length === 0 ? (
        <EmptyState icon={<IconCake />}>
          Todavía no hay cumpleaños cargados. Agregá el tuyo desde "Mi perfil".
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {todayBirthdays.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-bold text-text-primary mb-3">🎉 Hoy</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {todayBirthdays.map(({ profile }) => (
                  <Card key={profile.uid} tone="purple" className="p-4 flex items-center gap-3">
                    <Avatar name={profile.fullName} photoUrl={profile.photoUrl} />
                    <div>
                      <p className="font-semibold text-text-primary">{profile.fullName}</p>
                      <p className="text-xs text-tag-purple-fg font-medium">¡Hoy cumple años!</p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {rest.length > 0 && (
            <div>
              <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Próximos</h2>
              <div className="space-y-2 max-w-md">
                {rest.map(({ profile, daysUntil }) => (
                  <Card key={profile.uid} className="p-3 flex items-center gap-3">
                    <Avatar name={profile.fullName} photoUrl={profile.photoUrl} />
                    <div className="flex-1">
                      <p className="font-medium text-text-primary">{profile.fullName}</p>
                      <p className="text-xs text-text-secondary">{dayMonth.format(profile.birthDate)}</p>
                    </div>
                    <span className="text-xs text-text-secondary shrink-0">
                      {daysUntil === 1 ? "mañana" : `en ${daysUntil} días`}
                    </span>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
