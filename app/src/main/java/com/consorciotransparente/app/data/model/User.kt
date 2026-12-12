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
    // Heredado: hoy la unidad vive en floor/letter (los carga el residente o el
    // Administrador desde la web); sólo lo usan los datos del flavor mock.
    val unitId: String = "",
    val floor: String = "",
    val letter: String = "",
    val phone: String = "",
    // "Mi perfil": foto y fecha de nacimiento, editables por el propio usuario. Se
    // duplican (sin birthDate con el año, ver ResidentProfile) en
    // "buildings/{buildingId}/residentProfiles/{uid}" para que otros vecinos puedan
    // verlas sin acceso a este documento (acá vive expensesAmount).
    val photoUrl: String = "",
    val birthDate: Date? = null,
    // HU-03: expensas del período que le liquida el Administrador (ver ResidentRepository
    // y firestore.rules) — nunca lo escribe el propio usuario. Sólo vale para un
    // PROPIETARIO: el consorcio no cobra alquiler (rentAmount se eliminó del sistema) y
    // el inquilino no debe expensas al consorcio (art. 2048 CCyC).
    val expensesAmount: Double = 0.0,
    // Coeficiente de copropiedad (porcentual indiviso, ej. 2.35 = 2,35%) de la unidad
    // del PROPIETARIO: prorrateo de expensas y peso de su voto (art. 2060 CCyC). Sólo lo
    // carga el Administrador (desde la web, Unidades).
    val coefficient: Double = 0.0,
    // Integra el consejo de propietarios (art. 2064 CCyC). Sólo lo pone el Administrador.
    val councilMember: Boolean = false
) {
    fun roleEnum(): Role = Role.fromString(role)

    /** Unidad como la muestra la web ("4B"); vacío si nadie cargó piso ni letra. */
    fun unitLabel(): String = "$floor$letter".ifBlank { unitId }
}
