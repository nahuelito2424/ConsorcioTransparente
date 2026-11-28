import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "../firebase";
import type { RentAdjustment } from "../types";

function fromDoc(id: string, data: Record<string, unknown>): RentAdjustment {
  return {
    ...(data as Omit<RentAdjustment, "id" | "appliedAt">),
    id,
    appliedAt: (data.appliedAt as { toDate?: () => Date })?.toDate?.() ?? null,
  };
}

/** El ajuste de alquiler del propio inquilino para un período puntual — el "de dónde
 * sale el monto" que muestra Facturas. El id del documento es siempre "{uid}_{period}"
 * (ver applyRentIncreaseToBuilding en functions/index.js), así que es una lectura
 * directa, sin query ni índice nuevo. null mientras no haya ajuste ese período (el
 * monto sigue siendo el que cargó el Administrador a mano, sin IPC todavía). */
export function useMyRentAdjustment(buildingId: string, uid: string, period: string) {
  const [adjustment, setAdjustment] = useState<RentAdjustment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!buildingId || !uid || !period) return;
    const unsubscribe = onSnapshot(doc(db, "buildings", buildingId, "rentAdjustments", `${uid}_${period}`), (snap) => {
      setAdjustment(snap.exists() ? fromDoc(snap.id, snap.data()) : null);
      setLoading(false);
    });
    return unsubscribe;
  }, [buildingId, uid, period]);

  return { adjustment, loading };
}

/** Todos los ajustes de alquiler del edificio, más recientes primero — para que el
 * Administrador vea el historial en Unidades (quién recibió aumento, de cuánto y por
 * qué vía). orderBy de un solo campo: no necesita índice compuesto nuevo. */
export function useBuildingRentAdjustments(buildingId: string) {
  const [adjustments, setAdjustments] = useState<RentAdjustment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(collection(db, "buildings", buildingId, "rentAdjustments"), orderBy("period", "desc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setAdjustments(snap.docs.map((d) => fromDoc(d.id, d.data())));
      setLoading(false);
    });
    return unsubscribe;
  }, [buildingId]);

  return { adjustments, loading };
}

/** Fallback manual para cuando applyMonthlyRentIpcIncrease no pudo traer el IPC del
 * INDEC ese mes — ver el callable en functions/index.js. `percent` se manda como
 * número de porcentaje (ej. 2.5 = 2,5%), no como fracción: la conversión la hace el
 * server, igual que el coeficiente de Unidades. */
export async function applyManualRentIpcIncrease(buildingId: string, percent: number): Promise<number> {
  const call = httpsCallable<{ buildingId: string; percent: number }, { applied: number }>(
    functions,
    "applyManualRentIpcIncrease"
  );
  const result = await call({ buildingId, percent });
  return result.data.applied;
}
