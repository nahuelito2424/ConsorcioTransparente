package com.consorciotransparente.app.data.model

/**
 * Los dos roles definidos en 1.4 del TP: permisos totales (Administrador) y usuario
 * final (Inquilino/Propietario). El rol Encargado existió en versiones anteriores pero
 * se eliminó: en la práctica siempre tuvo exactamente los mismos permisos que
 * Administrador en todo el código, así que no aportaba una distinción real.
 */
enum class Role {
    ADMINISTRADOR,
    INQUILINO;

    companion object {
        fun fromString(value: String?): Role =
            entries.firstOrNull { it.name == value } ?: INQUILINO
    }
}
