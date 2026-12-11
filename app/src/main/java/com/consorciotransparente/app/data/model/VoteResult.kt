package com.consorciotransparente.app.data.model

import kotlin.math.roundToLong

/**
 * Cómputo de una votación por unidad funcional con doble mayoría (art. 2060 CCyC):
 * mayoría absoluta sobre la TOTALIDAD de las unidades y, a la vez, de las partes
 * proporcionales indivisas (coeficientes). Un voto por unidad, con el peso de su
 * coeficiente. Misma lógica que web/src/lib/votacion.ts (cubierta con tests ahí).
 */
data class OptionResult(
    val units: Int,
    val coefficient: Double,
    val unitsPct: Double,
    val coefficientPct: Double,
    val approved: Boolean
)

data class VoteTally(
    val options: List<OptionResult>,
    val votedUnits: Int,
    val approvedIndex: Int?
)

private fun round2(n: Double): Double = (n * 100).roundToLong() / 100.0

fun tallyVote(
    responses: List<VoteResponse>,
    optionCount: Int,
    totalUnits: Int,
    totalCoefficient: Double
): VoteTally {
    val units = IntArray(optionCount)
    val coef = DoubleArray(optionCount)
    for (r in responses) {
        if (r.optionIndex !in 0 until optionCount) continue
        units[r.optionIndex]++
        coef[r.optionIndex] += r.coefficient
    }
    val options = (0 until optionCount).map { i ->
        val c = round2(coef[i])
        OptionResult(
            units = units[i],
            coefficient = c,
            unitsPct = if (totalUnits > 0) round2(units[i] * 100.0 / totalUnits) else 0.0,
            coefficientPct = if (totalCoefficient > 0) round2(c * 100.0 / totalCoefficient) else 0.0,
            // Estrictamente más de la mitad de cada total.
            approved = totalUnits > 0 && totalCoefficient > 0 &&
                units[i] * 2 > totalUnits && c * 2 > totalCoefficient
        )
    }
    return VoteTally(
        options = options,
        votedUnits = units.sum(),
        approvedIndex = options.indexOfFirst { it.approved }.takeIf { it >= 0 }
    )
}
