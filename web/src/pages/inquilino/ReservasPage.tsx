import { useEffect, useState } from "react";
import { useAuth } from "../../auth/useAuth";
import { useBuilding } from "../../hooks/useBuilding";
import { useMyReservations, listReservationsForDate } from "../../hooks/useReservations";
import { Select } from "../../components/Select";
import { Card, CardButton } from "../../components/Card";
import { Button } from "../../components/Button";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState } from "../../components/EmptyState";
import { IconReserve } from "../../components/icons";
import type { Reservation } from "../../types";
import { canModifyReservation } from "../../lib/reservas";

// Mismas franjas fijas que ReservasViewModel.kt (Android, TIME_SLOTS) — un horario
// de texto libre en la web rompería la protección contra doble reserva, que depende
// de que los dos clientes generen exactamente el mismo id de documento para la misma
// franja (ver useReservations.ts, slotId()).
const TIME_SLOTS = ["09:00-13:00", "13:00-17:00", "17:00-21:00", "21:00-01:00"];

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ReservasPage() {
  const { user } = useAuth();
  const buildingId = user?.buildingId ?? "";
  const today = todayIso();
  const { building } = useBuilding(buildingId);
  const { reservations, loading, error: loadError, reserve, cancel } = useMyReservations(
    buildingId,
    user?.uid ?? "",
    today
  );

  // Mismo fallback que Android: building.amenities vacío o sin cargar => sólo SUM.
  const spaces = building?.amenities?.length ? building.amenities : ["SUM"];
  const spaceOptions = spaces.map((s) => ({ value: s, label: s }));

  const [spaceName, setSpaceName] = useState(spaces[0]);
  const [date, setDate] = useState(today);
  const [taken, setTaken] = useState<Reservation[]>([]);
  const [submitting, setSubmitting] = useState<string | null>(null); // franja en curso
  const [error, setError] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  // spaces deriva de building.amenities y cambia de referencia en cada render —
  // dispara el efecto por su contenido real (join), no por identidad del array.
  const spacesKey = spaces.join(",");
  useEffect(() => {
    if (!spaces.includes(spaceName)) setSpaceName(spaces[0]);
  }, [spacesKey]);

  useEffect(() => {
    if (!buildingId || !spaceName || !date) return;
    let cancelled = false;
    listReservationsForDate(buildingId, spaceName, date)
      .then((r) => {
        if (!cancelled) setTaken(r);
      })
      .catch(() => {
        if (!cancelled) setTaken([]);
      });
    return () => {
      cancelled = true;
    };
  }, [buildingId, spaceName, date]);

  async function handleReserve(timeSlot: string) {
    if (!user) return;
    setSubmitting(timeSlot);
    setError(null);
    try {
      await reserve(spaceName, date, timeSlot, user.uid, user.fullName);
      setTaken(await listReservationsForDate(buildingId, spaceName, date));
    } catch {
      setError("Ese horario ya está reservado, o no se pudo guardar. Probá con otro.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleCancel(id: string) {
    setCancelError(null);
    try {
      await cancel(id);
    } catch {
      setCancelError("No se pudo cancelar la reserva. Probá de nuevo.");
    }
  }

  return (
    <div>
      <PageHeader title="Reserva de espacios comunes" subtitle="Por fecha y franja horaria." />

      <Card className="p-6 mb-8 max-w-md">
        <label htmlFor="reserva-espacio" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
          Espacio
        </label>
        <div className="mb-3">
          <Select id="reserva-espacio" value={spaceName} onChange={setSpaceName} options={spaceOptions} className="w-full" />
        </div>

        <label htmlFor="reserva-fecha" className="block text-xs uppercase tracking-wide text-text-secondary mb-1">
          Fecha
        </label>
        <input
          id="reserva-fecha"
          type="date"
          value={date}
          min={today}
          onChange={(e) => setDate(e.target.value)}
          className="w-full border border-border rounded-xl px-3 py-2 mb-4"
        />

        <p className="block text-xs uppercase tracking-wide text-text-secondary mb-2">Franja horaria</p>
        <div className="space-y-2 mb-2">
          {TIME_SLOTS.map((slot) => {
            const owner = taken.find((r) => r.timeSlot === slot);
            const busy = Boolean(owner);
            return (
              <CardButton
                key={slot}
                tone={busy ? "neutral" : "green"}
                onClick={() => handleReserve(slot)}
                disabled={busy || submitting !== null}
                className={`w-full flex justify-between items-center px-4 py-3 text-sm ${
                  busy ? "opacity-60" : ""
                } disabled:hover:translate-y-0 disabled:hover:shadow-bento`}
              >
                <span className="font-semibold text-text-primary">{slot}</span>
                <span className={busy ? "text-text-secondary" : "text-tag-green-fg font-semibold"}>
                  {submitting === slot ? "Reservando…" : busy ? "Ocupado" : "Libre"}
                </span>
              </CardButton>
            );
          })}
        </div>

        {error && <p className="text-tag-red-fg text-sm mt-2">{error}</p>}
      </Card>

      <h2 className="font-serif text-lg font-bold text-text-primary mb-3">Mis próximas reservas</h2>
      {cancelError && <p className="text-tag-red-fg text-sm mb-3">{cancelError}</p>}
      {loading ? (
        <p className="text-sm text-text-secondary">Cargando…</p>
      ) : loadError ? (
        <p className="text-tag-red-fg text-sm">{loadError}</p>
      ) : reservations.length === 0 ? (
        <EmptyState icon={<IconReserve width={36} height={36} />}>No tenés reservas próximas.</EmptyState>
      ) : (
        <ul className="space-y-2 max-w-md">
          {reservations.map((r) => (
            <Card key={r.id} as="li" className="p-4 flex justify-between items-center">
              <span className="text-sm text-text-primary">
                {r.spaceName} — {r.date} {r.timeSlot}
              </span>
              {canModifyReservation(r.date, r.timeSlot) ? (
                <Button variant="danger" onClick={() => handleCancel(r.id)}>
                  Cancelar
                </Button>
              ) : (
                <span className="text-xs text-tag-red-fg max-w-[12rem] text-right">
                  Sólo podés cancelar con al menos 24 horas de anticipación.
                </span>
              )}
            </Card>
          ))}
        </ul>
      )}
    </div>
  );
}
