package com.consorciotransparente.app.data.repository

import android.net.Uri
import com.consorciotransparente.app.data.model.ResidentProfile
import com.consorciotransparente.app.data.model.User
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.storage.FirebaseStorage
import kotlinx.coroutines.tasks.await
import java.util.Date
import java.util.UUID

class FirebaseProfileRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance(),
    private val storage: FirebaseStorage = FirebaseStorage.getInstance()
) : ProfileRepository {

    private fun residentProfilesRef(buildingId: String) =
        db.collection("buildings").document(buildingId).collection("residentProfiles")

    override suspend fun updateProfile(
        uid: String,
        buildingId: String,
        fullName: String,
        phone: String,
        birthDate: Date?,
        photoUri: Uri?
    ): String {
        val userRef = db.collection("users").document(uid)
        // Si no se eligió una foto nueva, se mantiene la actual (hay que leerla: el
        // update() de abajo no toca el campo si no se incluye, pero el set() de
        // residentProfiles sí reemplaza el documento entero).
        val photoUrl = photoUri?.let { uploadPhoto(uid, it) }
            ?: userRef.get().await().toObject(User::class.java)?.photoUrl.orEmpty()

        userRef.update(
            mapOf(
                "fullName" to fullName,
                "phone" to phone,
                "birthDate" to birthDate,
                "photoUrl" to photoUrl
            )
        ).await()

        // Sin edificio asignado todavía no existe "buildings/{buildingId}/..." al que escribir.
        if (buildingId.isNotBlank()) {
            residentProfilesRef(buildingId).document(uid).set(
                ResidentProfile(uid = uid, fullName = fullName, photoUrl = photoUrl, birthDate = birthDate)
            ).await()
        }

        return photoUrl
    }

    override suspend fun listResidentProfiles(buildingId: String): List<ResidentProfile> {
        val snapshot = residentProfilesRef(buildingId).get().await()
        return snapshot.documents.mapNotNull { it.toObject(ResidentProfile::class.java) }
    }

    private suspend fun uploadPhoto(uid: String, photo: Uri): String {
        val fileName = "profile_photos/$uid/${UUID.randomUUID()}.jpg"
        val ref = storage.reference.child(fileName)
        ref.putFile(photo).await()
        return ref.downloadUrl.await().toString()
    }
}
