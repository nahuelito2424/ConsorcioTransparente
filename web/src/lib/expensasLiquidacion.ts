import { toPeriod } from "./period";
import type { Expense, UserProfile } from "../types";

export interface MissingCoefficient {
  uid: string;
  fullName: string;
}

/** Desglose de la expensa de un propietario — lo que se guarda en
 * buildings/{id}/expensasLiquidaciones/{uid}_{period} para que Facturas pueda mostrar
 * exacto cuánto va al fondo de reserva. `share + reserveContribution + individual`
 * suma SIEMPRE exacto `total` (ver decisión 7 del diseño del fondo de reserva). */
export interface TenantLiquidacion {
  share: number;
  reserveContribution: number;
  individual: number;
  total: number;
}

export interface ExpensasLiquidacionResult {
  /** Total de gastos VERIFICADO del período que SÍ se prorratean (excluye los
   * imputados individualmente a una unidad puntual). */
  gastosComunes: number;
  /** uid -> desglose y nuevo expensesAmount (`total`), sólo si missingCoefficients
   * está vacío. */
  perTenant: Record<string, TenantLiquidacion>;
  /** Aporte total al fondo de reserva del período: la suma de los reserveContribution
   * ya resueltos de cada propietario (no un cálculo aparte), así la planilla del fondo
   * y la pantalla de cada propietario siempre cierran entre sí. */
  reserveFundTotal: number;
  /** Si no está vacío, no se puede calcular todavía — hay que cargar el coeficiente
   * de estos inquilinos primero (pedido explícito del usuario). */
  missingCoefficients: MissingCoefficient[];
  /** Gastos individuales del período que no se le pueden cobrar a nadie (quien reportó
   * no tiene unidad, o su unidad no tiene propietario registrado). No bloquean el
   * cálculo, pero GastosPage los avisa: si no, esa plata se perdería en silencio. */
  gastosSinPropietario: Expense[];
}

/** Piso y letra son texto libre ("4", "b "): se comparan sin espacios ni mayúsculas. */
function unitKey(r: UserProfile): string {
  const clean = (s?: string) => (s ?? "").replace(/\s+/g, "").toUpperCase();
  const floor = clean(r.floor);
  const letter = clean(r.letter);
  return floor || letter ? `${floor}|${letter}` : "";
}

/**
 * expensa_unidad = gastos comunes a prorratear × coeficiente de copropiedad de la
 * unidad (fórmula dada por el usuario) + lo que se le imputó individualmente (gastos
 * de buildings/{id}/expenses con imputedToUid, que no entran en gastosComunes ni se
 * prorratean — van completos a esa única unidad). Si el imputado es un INQUILINO (la app
 * guarda a quien reportó el reclamo), lo paga el PROPIETARIO de su misma unidad: ante el
 * consorcio el obligado es él (art. 2048 CCyC); `residents` tiene que traer a los dos. Sólo gastos VERIFICADO (con
 * comprobante, HU-01) del período pedido. Sólo valida/calcula para residentes con
 * una unidad ya asignada (floor o letter cargado, mismo criterio que
 * InicioPage.tsx/assignedResidents) — a alguien sin unidad asignada todavía no tiene
 * sentido pedirle un coeficiente ni cobrarle nada. Función pura, no toca Firestore.
 */
export function calcularExpensasLiquidacion(
  expenses: Expense[],
  residents: UserProfile[],
  period: string,
  /** % para el fondo de reserva (art. 2050 CCyC), ej. 2.5 = 2,5 %. Se aplica sólo sobre
   * la parte prorrateada, nunca sobre lo imputado individualmente. 0/ausente = fondo
   * inactivo (mismo resultado que antes de esta feature). */
  reserveFundPercent = 0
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

  const ownerToCharge = (imputedToUid: string): string | undefined => {
    if (assigned.some((r) => r.uid === imputedToUid)) return imputedToUid;
    const imputed = residents.find((r) => r.uid === imputedToUid);
    const key = imputed ? unitKey(imputed) : "";
    return key ? assigned.find((r) => unitKey(r) === key)?.uid : undefined;
  };
  const individualByOwner = new Map<string, number>();
  const gastosSinPropietario: Expense[] = [];
  for (const e of individuales) {
    const ownerUid = ownerToCharge(e.imputedToUid!);
    if (ownerUid) individualByOwner.set(ownerUid, (individualByOwner.get(ownerUid) ?? 0) + e.amount);
    else gastosSinPropietario.push(e);
  }

  const perTenant: Record<string, TenantLiquidacion> = {};
  let reserveFundTotal = 0;
  if (missingCoefficients.length === 0) {
    for (const resident of assigned) {
      const rawShare = gastosComunes * ((resident.coefficient ?? 0) / 100);
      const rawReserve = rawShare * (reserveFundPercent / 100);
      const rawIndividual = individualByOwner.get(resident.uid) ?? 0;
      const share = Math.round(rawShare);
      const individual = Math.round(rawIndividual);
      const total = Math.round(rawShare + rawReserve + rawIndividual);
      // El aporte es el resto, nunca redondeado aparte: así las tres partes suman
      // exacto el total que ve el propietario.
      const reserveContribution = total - share - individual;
      perTenant[resident.uid] = { share, reserveContribution, individual, total };
      reserveFundTotal += reserveContribution;
    }
  }

  return { gastosComunes, perTenant, missingCoefficients, reserveFundTotal, gastosSinPropietario };
}
