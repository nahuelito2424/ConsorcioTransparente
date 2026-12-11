package com.consorciotransparente.app.data.model

import com.google.firebase.firestore.ServerTimestamp
import java.util.Date

/**
 * Documento en "buildings/{buildingId}/expensasLiquidaciones/{uid}_{period}": cómo se
 * llegó a la expensa de un propietario en un período — prorrateo (share), aporte al fondo
 * de reserva (art. 2050 CCyC) e imputado individual. share + reserveContribution +
 * individual == total, siempre exacto. Lo escribe el Administrador desde la web ("Calcular
 * y aplicar", en el mismo batch que users/{uid}.expensesAmount): a diferencia del viejo
 * ajuste de alquiler, no hace falta una Cloud Function porque no hay un dato externo
 * detrás, sólo el mismo cálculo que el Administrador ya hace en el cliente.
 */
data class ExpensasLiquidacion(
    val uid: String = "",
    val period: String = "",
    val share: Double = 0.0,
    val reserveContribution: Double = 0.0,
    val individual: Double = 0.0,
    val total: Double = 0.0,
    val reserveFundPercent: Double = 0.0,
    @ServerTimestamp val appliedAt: Date? = null
)
