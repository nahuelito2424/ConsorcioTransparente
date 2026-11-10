package com.consorciotransparente.app.data.repository

import android.net.Uri
import com.consorciotransparente.app.data.model.ResidentProfile
import java.util.Date

/**
 * "Mi perfil": cada usuario edita su nombre, teléfono, fecha de nacimiento y foto.
 * updateProfile escribe en dos lugares (ver FirebaseProfileRepository): el documento
 * privado "users/{uid}" (siempre) y la copia pública "residentProfiles/{uid}" del
 * edificio (sólo si el usuario ya tiene buildingId asignado — sin edificio ese path no
 * tiene sentido). listResidentProfiles alimenta la pantalla de Cumpleaños.
 *
 * Interfaz para permitir la implementación mock (ver RepositoryProvider).
 */
interface ProfileRepository {
    /** Devuelve la URL final de la foto (la existente si [photoUri] es null, o la recién subida). */
    suspend fun updateProfile(
        uid: String,
        buildingId: String,
        fullName: String,
        phone: String,
        birthDate: Date?,
        photoUri: Uri?
    ): String

    suspend fun listResidentProfiles(buildingId: String): List<ResidentProfile>
}
