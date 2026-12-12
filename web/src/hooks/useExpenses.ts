import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "../firebase";
import type { Expense, ExpenseCategory } from "../types";
import type { ExpensasLiquidacionResult } from "../lib/expensasLiquidacion";

interface CreateExpenseParams {
  description: string;
  category: ExpenseCategory;
  providerName: string;
  amount: number;
  createdByUid: string;
  file: File | null;
  /** Backlog "Expensas dinámicas": uid del propietario si este gasto es individual
   * (no se prorratea) — "" (default) es un gasto general del edificio, como antes. */
  imputedToUid?: string;
}

interface UpdateExpenseParams {
  description: string;
  category: ExpenseCategory;
  providerName: string;
  amount: number;
  file: File | null; // sólo si se quiere reemplazar/agregar el comprobante
}

/**
 * buildings/{buildingId}/expenses — mismo modelo que HU-01/Facturas (Android).
 * Consumida también por GastosPage.tsx ("Calcular expensas", ver
 * lib/expensasLiquidacion.ts) e Inicio (KPI).
 */
export function useExpenses(buildingId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!buildingId) return;
    const q = query(collection(db, "buildings", buildingId, "expenses"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setExpenses(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as Omit<Expense, "id" | "createdAt">),
              id: d.id,
              createdAt: data.createdAt?.toDate() ?? null,
            };
          })
        );
        setError(null);
        setLoading(false);
      },
      () => {
        setError("No se pudieron cargar los gastos. Recargá la página.");
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [buildingId]);

  async function createExpense(params: CreateExpenseParams) {
    let receiptUrl = "";
    if (params.file) {
      // Mismo path que FirebaseExpenseRepository.kt (Android): receipts/{buildingId}/{uuid}.jpg
      const fileName = `receipts/${buildingId}/${crypto.randomUUID()}.jpg`;
      const storageRef = ref(storage, fileName);
      await uploadBytes(storageRef, params.file);
      receiptUrl = await getDownloadURL(storageRef);
    }

    const expenseRef = doc(collection(db, "buildings", buildingId, "expenses"));
    await setDoc(expenseRef, {
      description: params.description,
      category: params.category,
      providerName: params.providerName,
      amount: params.amount,
      receiptUrl,
      status: receiptUrl ? "VERIFICADO" : "BLOQUEADO",
      createdByUid: params.createdByUid,
      imputedToUid: params.imputedToUid ?? "",
      createdAt: serverTimestamp(),
    });
  }

  // Editar un gasto ya publicado (por si se cargó con un error) — si se adjunta un
  // comprobante nuevo, el gasto pasa a VERIFICADO aunque antes estuviera BLOQUEADO
  // (misma regla que createExpense: sólo VERIFICADO si hay receiptUrl).
  async function updateExpense(expenseId: string, params: UpdateExpenseParams, currentReceiptUrl: string) {
    let receiptUrl = currentReceiptUrl;
    if (params.file) {
      const fileName = `receipts/${buildingId}/${crypto.randomUUID()}.jpg`;
      const storageRef = ref(storage, fileName);
      await uploadBytes(storageRef, params.file);
      receiptUrl = await getDownloadURL(storageRef);
    }
    await updateDoc(doc(db, "buildings", buildingId, "expenses", expenseId), {
      description: params.description,
      category: params.category,
      providerName: params.providerName,
      amount: params.amount,
      receiptUrl,
      status: receiptUrl ? "VERIFICADO" : "BLOQUEADO",
    });
  }

  async function deleteExpense(expenseId: string) {
    await deleteDoc(doc(db, "buildings", buildingId, "expenses", expenseId));
  }

  return { expenses, loading, error, createExpense, updateExpense, deleteExpense };
}

/** Escribe el resultado de calcularExpensasLiquidacion (lib/expensasLiquidacion.ts) de
 * una sola vez y de forma atómica (un batch): users/{uid}.expensesAmount de cada
 * propietario (mismo campo que la carga manual de Unidades), el desglose por propietario
 * en expensasLiquidaciones/{uid}_{period} y el aporte del período al fondo de reserva en
 * reserveFundMovements/{period} — con id = period, así recalcular el mismo mes lo
 * sobreescribe en vez de duplicarlo; si el aporte da 0 se borra (ver diseño del fondo de
 * reserva, decisión 6). */
export async function applyExpensasLiquidacion(params: {
  buildingId: string;
  period: string;
  reserveFundPercent: number;
  result: ExpensasLiquidacionResult;
  createdByUid: string;
}) {
  const { buildingId, period, reserveFundPercent, result, createdByUid } = params;
  const batch = writeBatch(db);
  for (const [uid, t] of Object.entries(result.perTenant)) {
    batch.update(doc(db, "users", uid), { expensesAmount: t.total });
    batch.set(doc(db, "buildings", buildingId, "expensasLiquidaciones", `${uid}_${period}`), {
      uid,
      period,
      ...t,
      reserveFundPercent,
      appliedAt: serverTimestamp(),
    });
  }
  const contributionRef = doc(db, "buildings", buildingId, "reserveFundMovements", period);
  if (result.reserveFundTotal > 0) {
    batch.set(contributionRef, {
      type: "CONTRIBUCION",
      amount: result.reserveFundTotal,
      period,
      description: `Aporte de las expensas de ${period} (${reserveFundPercent} %)`,
      receiptUrl: "",
      createdByUid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(contributionRef);
  }
  await batch.commit();
}
