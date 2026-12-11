import { toPeriod } from "./period";
import type { Expense, UserProfile } from "../types";

export interface MissingCoefficient {
  uid: string;
  fullName: string;
}

export interface ExpensasLiquidacionResult {
  /** Total de gastos VERIFICADO del período que SÍ se prorratean (excluye los
   * imputados individualmente a un inquilino puntual). */
  gastosComunes: number;
  /** uid -> nuevo expensesAmount, sólo si missingCoefficients está vacío. */
  perTenant: Record<string, number>;
  /** Si no está vacío, no se puede calcular todavía — hay que cargar el coeficiente
   * de estos inquilinos primero (pedido explícito del usuario). */
  missingCoefficients: MissingCoefficient[];
}

/**
 * expensa_unidad = gastos comunes a prorratear × coeficiente de copropiedad de la
 * unidad (fórmula dada por el usuario) + lo que se le imputó individualmente (gastos
 * de buildings/{id}/expenses con imputedToUid == uid, que no entran en gastosComunes
 * ni se prorratean — van completos a esa única cuenta). Sólo gastos VERIFICADO (con
 * comprobante, HU-01) del período pedido. Sólo valida/calcula para residentes con
 * una unidad ya asignada (floor o letter cargado, mismo criterio que
 * InicioPage.tsx/assignedResidents) — a alguien sin unidad asignada todavía no tiene
 * sentido pedirle un coeficiente ni cobrarle nada. Función pura, no toca Firestore.
 */
export function calcularExpensasLiquidacion(
  expenses: Expense[],
  residents: UserProfile[],
  period: string
): ExpensasLiquidacionResult {
  const thisPeriodVerificados = expenses.filter(
    (e) => e.createdAt && toPeriod(e.createdAt) === period && e.status === "VERIFICADO"
  );
  const comunes = thisPeriodVerificados.filter((e) => !e.imputedToUid);
  const individuales = thisPeriodVerificados.filter((e) => e.imputedToUid);

  const gastosComunes = comunes.reduce((sum, e) => sum + e.amount, 0);

  // Sólo el PROPIETARIO debe expensas al consorcio (art. 2048 CCyC); el inquilino es
  // ocupante y no se le liquida nada aunque tenga unidad asignada.
  const assigned = residents.filter((r) => r.role === "PROPIETARIO" && (r.floor || r.letter));
  const missingCoefficients = assigned
    .filter((r) => !r.coefficient)
    .map((r) => ({ uid: r.uid, fullName: r.fullName || r.email }));

  const perTenant: Record<string, number> = {};
  if (missingCoefficients.length === 0) {
    for (const resident of assigned) {
      const share = gastosComunes * ((resident.coefficient ?? 0) / 100);
      const individual = individuales
        .filter((e) => e.imputedToUid === resident.uid)
        .reduce((sum, e) => sum + e.amount, 0);
      perTenant[resident.uid] = Math.round(share + individual);
    }
  }

  return { gastosComunes, perTenant, missingCoefficients };
}
