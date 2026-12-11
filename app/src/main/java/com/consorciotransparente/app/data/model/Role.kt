package com.consorciotransparente.app.data.model

/**
 * Roles del régimen de propiedad horizontal (CCyC, arts. 2037 a 2072 — ver
 * docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md):
 * - ADMINISTRADOR: representante legal del consorcio (art. 2065).
 * - PROPIETARIO: titular de la unidad funcional. Se le liquidan las expensas según su
 *   coeficiente (art. 2048), las paga y vota (art. 2060). Sólo el Administrador asigna
 *   este rol, después de verificar la titularidad.
 * - INQUILINO: ocupante. Usa el edificio pero no debe expensas al consorcio ni integra
 *   la asamblea. Toda cuenta nueva nace con este rol.
 * El rol Encargado existió en versiones anteriores y se eliminó.
 */
enum class Role {
    ADMINISTRADOR,
    PROPIETARIO,
    INQUILINO;

    companion object {
        fun fromString(value: String?): Role =
            entries.firstOrNull { it.name == value } ?: INQUILINO
    }
}
