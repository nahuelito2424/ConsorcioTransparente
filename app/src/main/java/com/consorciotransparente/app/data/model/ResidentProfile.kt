package com.consorciotransparente.app.data.model

import java.util.Date

/**
 * Documento en "buildings/{buildingId}/residentProfiles/{uid}" (doc id = uid). Copia
 * pública de los datos de "Mi perfil" en users/{uid}, sin ningún campo financiero
 * (rentAmount/expensesAmount): un vecino necesita ver el nombre/foto/cumpleaños de otro
 * vecino (pantalla de Cumpleaños, HU-futuro), pero firestore.rules no permite que un
 * Inquilino lea el users/{uid} de otra persona. Mismo criterio de denormalización que
 * ya usa el Muro con Post.authorName.
 */
data class ResidentProfile(
    val uid: String = "",
    val fullName: String = "",
    val photoUrl: String = "",
    // Sólo se usa para calcular mes/día del cumpleaños (ver util/Birthdays.kt); el año
    // de nacimiento nunca se muestra, es un dato privado.
    val birthDate: Date? = null
)
