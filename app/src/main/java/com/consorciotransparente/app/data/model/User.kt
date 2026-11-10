package com.consorciotransparente.app.data.model

import java.util.Date

/**
 * Documento en la colección "users" (doc id = Firebase Auth uid).
 * El constructor sin argumentos es requerido por Firestore para deserializar con toObject().
 */
data class User(
    val uid: String = "",
    val fullName: String = "",
    val email: String = "",
    val role: String = Role.INQUILINO.name,
    val buildingId: String = "",
    val unitId: String = "",
    val phone: String = "",
    // "Mi perfil": foto y fecha de nacimiento, editables por el propio usuario. Se
    // duplican (sin birthDate con el año, ver ResidentProfile) en
    // "buildings/{buildingId}/residentProfiles/{uid}" para que otros vecinos puedan
    // verlas sin acceso a este documento (acá vive rentAmount/expensesAmount).
    val photoUrl: String = "",
    val birthDate: Date? = null,
    // HU-03: monto fijo mensual que le asigna el Administrador (ver ResidentRepository
    // y firestore.rules) — nunca lo escribe el propio usuario.
    val rentAmount: Double = 0.0,
    val expensesAmount: Double = 0.0
) {
    fun roleEnum(): Role = Role.fromString(role)
}
