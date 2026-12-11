// Cómputo de una votación por unidad funcional con doble mayoría (art. 2060 CCyC):
// «las decisiones de la asamblea se toman por mayoría absoluta computada sobre la
// totalidad de los propietarios de las unidades funcionales y se forma con la doble
// exigencia del número de unidades y de las partes proporcionales indivisas de éstas
// con relación al conjunto». Un voto por unidad (lo emite su PROPIETARIO), con el peso
// de su coeficiente. La mayoría se mide contra el TOTAL del edificio (totalUnits /
// totalCoefficient, fijados al crear la convocatoria), no contra los votos emitidos.
// Misma lógica que VoteResult.kt (Android). Función pura, no toca Firestore.

export interface OptionResult {
  units: number;
  coefficient: number;
  /** % sobre el total de unidades del edificio. */
  unitsPct: number;
  /** % sobre el total de coeficientes del edificio. */
  coefficientPct: number;
  /** Más del 50 % de las unidades Y más del 50 % de los coeficientes. */
  approved: boolean;
}

export interface VoteTally {
  options: OptionResult[];
  votedUnits: number;
  votedCoefficient: number;
  /** Índice de la opción aprobada por doble mayoría, o null si ninguna la alcanzó. */
  approvedIndex: number | null;
}

/** Redondeo a 2 decimales para no arrastrar error de coma flotante al sumar
 * coeficientes como 2.35 + 4.1. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function tallyVote(
  responses: { optionIndex: number; coefficient?: number }[],
  optionCount: number,
  totalUnits: number,
  totalCoefficient: number
): VoteTally {
  const units = new Array(optionCount).fill(0);
  const coef = new Array(optionCount).fill(0);
  for (const r of responses) {
    if (r.optionIndex < 0 || r.optionIndex >= optionCount) continue;
    units[r.optionIndex] += 1;
    coef[r.optionIndex] += r.coefficient ?? 0;
  }

  const options: OptionResult[] = units.map((u, i) => {
    const c = round2(coef[i]);
    const unitsPct = totalUnits > 0 ? (u / totalUnits) * 100 : 0;
    const coefficientPct = totalCoefficient > 0 ? (c / totalCoefficient) * 100 : 0;
    return {
      units: u,
      coefficient: c,
      unitsPct: round2(unitsPct),
      coefficientPct: round2(coefficientPct),
      // Estrictamente más de la mitad: con 10 unidades hacen falta 6, no 5.
      approved: totalUnits > 0 && totalCoefficient > 0 && u * 2 > totalUnits && c * 2 > totalCoefficient,
    };
  });

  const approvedIndex = options.findIndex((o) => o.approved);
  return {
    options,
    votedUnits: units.reduce((a, b) => a + b, 0),
    votedCoefficient: round2(coef.reduce((a, b) => a + b, 0)),
    approvedIndex: approvedIndex === -1 ? null : approvedIndex,
  };
}
