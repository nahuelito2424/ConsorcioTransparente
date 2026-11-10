import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import type { ResidentProfile } from "../types";

/** buildings/{buildingId}/residentProfiles — copia pública del perfil de cada
 * vecino (nombre/foto/cumpleaños), legible por cualquiera del edificio. Usada por
 * CumpleanosPage.tsx; a diferencia de useBuildingResidents.ts (que lee `users` y
 * sólo lo puede ver el Administrador), esta sí la puede leer un Inquilino. */
export function useResidentProfiles(buildingId: string) {
  const [profiles, setProfiles] = useState<ResidentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const unsubscribe = onSnapshot(
      collection(db, "buildings", buildingId, "residentProfiles"),
      (snap) => {
        setProfiles(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<ResidentProfile, "uid" | "birthDate">),
              uid: d.id,
              birthDate: data.birthDate?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudieron cargar los perfiles de los vecinos. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  return { profiles, loading, error };
}
