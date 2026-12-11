import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { Building } from "../types";

/** buildings/{buildingId} — flag chargesExpenses, para armar el breakdown
 * de una factura igual que PagarViewModel.kt (Android). */
export function useBuilding(buildingId: string) {
  const [building, setBuilding] = useState<Building | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const unsubscribe = onSnapshot(
      doc(db, "buildings", buildingId),
      (snap) => {
        setBuilding(snap.exists() ? { ...(snap.data() as Omit<Building, "id">), id: snap.id } : null);
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudo cargar el edificio. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  return { building, loading, error };
}

/** % del fondo de reserva (art. 2050 CCyC) — sólo el Administrador (regla existente de
 * update de buildings/{id}). */
export async function updateReserveFundPercent(buildingId: string, reserveFundPercent: number) {
  await updateDoc(doc(db, "buildings", buildingId), { reserveFundPercent });
}
