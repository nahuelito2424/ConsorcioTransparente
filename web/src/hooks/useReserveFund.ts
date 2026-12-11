import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../firebase";
import type { ExpensasLiquidacion, ReserveFundMovement } from "../types";

/** Saldo del fondo: suma de aportes menos retiros. Se calcula siempre desde el libro de
 * movimientos (nunca un contador aparte) para que no se desincronice del historial. */
export function reserveFundBalance(movements: ReserveFundMovement[]): number {
  return movements.reduce((sum, m) => sum + (m.type === "CONTRIBUCION" ? m.amount : -m.amount), 0);
}

/** buildings/{buildingId}/reserveFundMovements — fondo de reserva (art. 2050 CCyC). Lo
 * leen todos los del edificio (transparencia); sólo el Administrador escribe. */
export function useReserveFund(buildingId: string) {
  const [movements, setMovements] = useState<ReserveFundMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(
      collection(db, "buildings", buildingId, "reserveFundMovements"),
      orderBy("createdAt", "desc")
    );
    return onSnapshot(
      q,
      (snap) => {
        setMovements(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<ReserveFundMovement, "id" | "createdAt">),
              id: d.id,
              createdAt: data.createdAt?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudo cargar el fondo de reserva.");
        setLoading(false);
      }
    );
  }, [buildingId]);

  const balance = reserveFundBalance(movements);

  /** Retiro con motivo y comprobante obligatorio; no se puede retirar más que el saldo. */
  async function addWithdrawal(params: {
    amount: number;
    description: string;
    file: File;
    period: string;
    createdByUid: string;
  }) {
    if (params.amount <= 0) throw new Error("El monto tiene que ser mayor a 0.");
    if (params.amount > balance) throw new Error("No se puede retirar más que el saldo del fondo.");
    if (!params.description.trim()) throw new Error("Escribí el motivo del retiro.");
    // Mismo path que los comprobantes de gastos (storage.rules ya lo cubre).
    const storageRef = ref(storage, `receipts/${buildingId}/${crypto.randomUUID()}.jpg`);
    await uploadBytes(storageRef, params.file);
    const receiptUrl = await getDownloadURL(storageRef);
    await setDoc(doc(collection(db, "buildings", buildingId, "reserveFundMovements")), {
      type: "RETIRO",
      amount: params.amount,
      period: params.period,
      description: params.description.trim(),
      receiptUrl,
      createdByUid: params.createdByUid,
      createdAt: serverTimestamp(),
    });
  }

  async function deleteMovement(id: string) {
    await deleteDoc(doc(db, "buildings", buildingId, "reserveFundMovements", id));
  }

  return { movements, balance, loading, error, addWithdrawal, deleteMovement };
}

/** El desglose de la propia expensa del período (lectura directa por id) — null si el
 * Administrador todavía no calculó ese período o cargó el monto a mano. */
export function useMyExpensasLiquidacion(buildingId: string, uid: string, period: string) {
  const [liquidacion, setLiquidacion] = useState<ExpensasLiquidacion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!buildingId || !uid) return;
    let cancelled = false;
    getDoc(doc(db, "buildings", buildingId, "expensasLiquidaciones", `${uid}_${period}`))
      .then((snap) => {
        if (cancelled) return;
        const data = snap.data();
        setLiquidacion(
          snap.exists() && data
            ? { ...(data as Omit<ExpensasLiquidacion, "appliedAt">), appliedAt: data.appliedAt?.toDate() ?? null }
            : null
        );
      })
      .catch(() => {
        if (!cancelled) setLiquidacion(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [buildingId, uid, period]);

  return { liquidacion, loading };
}
