package com.consorciotransparente.app.data.model

import com.google.firebase.firestore.ServerTimestamp
import java.util.Date

enum class RentAdjustmentSource { AUTO, MANUAL }

/**
 * Documento en "buildings/{buildingId}/rentAdjustments", doc id = "{uid}_{period}" —
 * el "de dónde sale el monto" del alquiler (backlog "Gestión de Alquileres con IPC").
 * Sólo lo escribe el servidor (applyMonthlyRentIpcIncrease/applyManualRentIpcIncrease
 * en functions/index.js, con el Admin SDK) — ver firestore.rules, el cliente nunca
 * escribe esta colección. ipcPercent es una fracción (ej. 0.0217 = 2,17%).
 */
data class RentAdjustment(
    val id: String = "",
    val uid: String = "",
    val period: String = "",
    val previousAmount: Double = 0.0,
    val ipcPercent: Double = 0.0,
    val addedAmount: Double = 0.0,
    val newAmount: Double = 0.0,
    val source: String = RentAdjustmentSource.AUTO.name,
    val ipcPeriod: String = "",
    @ServerTimestamp val appliedAt: Date? = null
)
