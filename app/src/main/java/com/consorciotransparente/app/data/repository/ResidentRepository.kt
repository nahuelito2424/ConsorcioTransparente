package com.consorciotransparente.app.data.repository

import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.model.User

/**
 * Implementa la parte de HU-03 donde el Administrador gestiona a los residentes de su
 * edificio: les liquida las expensas a los PROPIETARIOS (el consorcio no cobra alquiler,
 * y el inquilino no debe expensas al consorcio — art. 2048 CCyC) y pasa una cuenta de
 * INQUILINO a PROPIETARIO una vez verificada la titularidad de la unidad (ver
 * docs/superpowers/specs/2026-12-11-dominio-propiedad-horizontal-design.md).
 */
interface ResidentRepository {
    /** Propietarios e inquilinos del edificio. */
    suspend fun listResidents(buildingId: String): List<User>
    suspend fun updateExpenses(buildingId: String, uid: String, expensesAmount: Double)
    /** Al bajar a INQUILINO se limpian expensas, coeficiente y consejo (no aplican). */
    suspend fun updateRole(buildingId: String, uid: String, role: Role)
}
