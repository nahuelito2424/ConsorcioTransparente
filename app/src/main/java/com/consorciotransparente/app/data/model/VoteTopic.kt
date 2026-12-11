package com.consorciotransparente.app.data.model

import com.google.firebase.firestore.ServerTimestamp
import java.util.Date

/**
 * Documento en "buildings/{buildingId}/votes". Implementa HU-02: el Administrador crea
 * el tema con 2 o más opciones; vota cada unidad funcional una sola vez, por medio de su
 * PROPIETARIO (subcolección "responses", doc id = uid del votante, para que Firestore
 * rechace un segundo voto). totalUnits/totalCoefficient son la base de la doble mayoría
 * (art. 2060 CCyC, ver VoteResult.kt): las unidades con propietario y coeficiente al
 * momento de convocar. En 0 sólo en votaciones creadas antes de esta corrección.
 */
data class VoteTopic(
    val id: String = "",
    val title: String = "",
    val description: String = "",
    val options: List<String> = emptyList(), // mínimo 2, validado antes de publicar
    val closesAt: Date? = null,
    val isClosed: Boolean = false,
    val createdByUid: String = "",
    @ServerTimestamp val createdAt: Date? = null,
    val totalUnits: Int = 0,
    val totalCoefficient: Double = 0.0
)

/** Documento en "buildings/{buildingId}/votes/{voteId}/responses", doc id = uid del votante.
 * `coefficient` es el de la unidad del propietario que vota; la regla exige que coincida
 * con el de su perfil. */
data class VoteResponse(
    val uid: String = "",
    val optionIndex: Int = 0,
    val coefficient: Double = 0.0,
    @ServerTimestamp val votedAt: Date? = null
)
