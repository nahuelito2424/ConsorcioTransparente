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

interface CreateExpenseParams {
  description: string;
  category: ExpenseCategory;
  providerName: string;
  amount: number;
  createdByUid: string;
  file: File | null;
  /** Backlog "Expensas dinámicas": uid del inquilino si este gasto es individual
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

/** Escribe el resultado de calcularExpensasLiquidacion (lib/expensasLiquidacion.ts) en
 * users/{uid}.expensesAmount de cada inquilino, de una sola vez — mismo campo y misma
 * regla de Firestore que ya usa la carga manual de Unidades (UnidadesPage.tsx sigue
 * disponible para corregir un caso puntual a mano después, igual criterio que el
 * fallback manual del IPC de alquiler). */
export async function applyExpensasLiquidacion(perTenant: Record<string, number>) {
  const batch = writeBatch(db);
  for (const [uid, expensesAmount] of Object.entries(perTenant)) {
    batch.update(doc(db, "users", uid), { expensesAmount });
  }
  await batch.commit();
}
