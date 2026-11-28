import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile } from "../types";

/** El Administrador asigna/corrige piso, letra y monto de un inquilino de su propio
 * edificio (UnidadesPage.tsx) — mismo campo `users/{uid}` que ya usa todo el flujo
 * de pagos y de perfil, nada de un documento de unidad aparte (ver types.ts). */
export async function updateResident(
  uid: string,
  data: Partial<Pick<UserProfile, "floor" | "letter" | "rentAmount" | "expensesAmount" | "coefficient">>
) {
  await updateDoc(doc(db, "users", uid), data);
}

/** Inquilinos del edificio — para el selector de "qué unidad es de quién". */
export function useBuildingResidents(buildingId: string): UserProfile[] {
  const [residents, setResidents] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(
      collection(db, "users"),
      where("buildingId", "==", buildingId),
      where("role", "==", "INQUILINO")
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setResidents(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
    });
    return unsubscribe;
  }, [buildingId]);

  return residents;
}
