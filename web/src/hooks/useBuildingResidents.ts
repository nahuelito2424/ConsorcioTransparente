import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile } from "../types";

/** El Administrador asigna/corrige rol (INQUILINO ↔ PROPIETARIO, una vez verificada la
 * titularidad), marca de consejo, piso, letra, expensas y coeficiente de un residente
 * de su propio edificio (UnidadesPage.tsx) — mismo `users/{uid}` que ya usa todo el
 * flujo de pagos y de perfil, sin un documento de unidad aparte (ver types.ts). */
export async function updateResident(
  uid: string,
  data: Partial<
    Pick<UserProfile, "role" | "councilMember" | "floor" | "letter" | "expensesAmount" | "coefficient">
  >
) {
  await updateDoc(doc(db, "users", uid), data);
}

/** Residentes del edificio (PROPIETARIO e INQUILINO) — para Unidades. */
export function useBuildingResidents(buildingId: string): UserProfile[] {
  const [residents, setResidents] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(
      collection(db, "users"),
      where("buildingId", "==", buildingId),
      where("role", "in", ["PROPIETARIO", "INQUILINO"])
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setResidents(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
    });
    return unsubscribe;
  }, [buildingId]);

  return residents;
}

/** Sólo los propietarios: son los que deben expensas (art. 2048 CCyC) y votan por
 * unidad funcional (art. 2060) — para Gastos, Inicio y Votaciones. */
export function useBuildingOwners(buildingId: string): UserProfile[] {
  return useBuildingResidents(buildingId).filter((r) => r.role === "PROPIETARIO");
}
