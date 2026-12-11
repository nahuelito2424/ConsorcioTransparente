package com.consorciotransparente.app.data.model

/**
 * Documento en "buildings". Cubre HU-09: si el consorcio liquida expensas y su vencimiento.
 * El consorcio no cobra alquiler (es un contrato entre propietario e inquilino), así que
 * chargesRent/rentDueDay se eliminaron del modelo.
 */
data class Building(
    val id: String = "",
    val name: String = "",
    val address: String = "",
    val chargesExpenses: Boolean = true,
    val expensesDueDay: Int = 10,
    val reminderDaysBefore: Int = 5, // HU-09 Escenario 2: anticipación de la notificación de vencimiento
    val hasEncargado: Boolean = false,
    val amenities: List<String> = emptyList(), // ej. "SUM", "Parrilla", "Pileta"
    val adminUid: String = "",
    val cbu: String = "",
    val alias: String = ""
)
