package com.consorciotransparente.app.data.repository

import com.consorciotransparente.app.data.model.VoteResponse
import com.consorciotransparente.app.data.model.VoteTopic
import java.util.Date

/**
 * Implementa HU-02 (votaciones por unidad funcional con doble mayoría, art. 2060 CCyC).
 * La unicidad del voto (Escenario 1, un voto por unidad) se garantiza usando el uid del
 * propietario votante como id del documento en "responses": un
 * segundo intento de voto es un create sobre un documento que ya existe y Firestore
 * (+ la regla de seguridad) lo rechaza.
 *
 * El cierre automático (Escenario 2) se resuelve en dos capas: acá, `isEffectivelyClosed`
 * lo calcula el cliente comparando con la fecha; para el cierre "de verdad" del lado del
 * servidor y el envío de la notificación push, ver functions/index.js (Cloud Function
 * programada, a desplegar más adelante).
 *
 * Interfaz para permitir la implementación mock (ver RepositoryProvider).
 */
interface VoteRepository {
    suspend fun listVotes(buildingId: String): List<VoteTopic>

    suspend fun getVote(buildingId: String, voteId: String): VoteTopic?

    suspend fun getMyResponse(buildingId: String, voteId: String, uid: String): VoteResponse?

    /** Total de votos emitidos (conteo agregado del lado del servidor, sin bajar cada documento). */
    suspend fun countVotes(buildingId: String, voteId: String): Int

    /** Lanza una excepción si el usuario ya votó (el doc "uid" ya existe) o si la votación está
     * cerrada. `coefficient` = el de la unidad del propietario (peso del voto). */
    suspend fun submitVote(buildingId: String, voteId: String, uid: String, optionIndex: Int, coefficient: Double)

    /** Todas las respuestas, para el cómputo de la doble mayoría (Escenario 3, ver VoteResult.kt). */
    suspend fun getResponses(buildingId: String, voteId: String): List<VoteResponse>

    /** HU-02 Escenario 4: el Administrador crea el tema con 2 o más opciones. */
    suspend fun createVote(
        buildingId: String,
        title: String,
        description: String,
        options: List<String>,
        closesAt: Date,
        createdByUid: String,
        totalUnits: Int,
        totalCoefficient: Double
    )

    fun isClosed(vote: VoteTopic): Boolean
}
