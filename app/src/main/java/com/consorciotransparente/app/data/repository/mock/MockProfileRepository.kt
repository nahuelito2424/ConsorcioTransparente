package com.consorciotransparente.app.data.repository.mock

import android.net.Uri
import com.consorciotransparente.app.data.model.ResidentProfile
import com.consorciotransparente.app.data.repository.ProfileRepository
import java.util.Date

class MockProfileRepository : ProfileRepository {
    override suspend fun updateProfile(
        uid: String,
        buildingId: String,
        fullName: String,
        phone: String,
        birthDate: Date?,
        photoUri: Uri?
    ): String {
        // Sin Storage real en el flavor mock: si no se eligió una foto nueva, se
        // conserva la URL (o Uri local) que ya tenía cargada.
        val currentPhotoUrl = MockDataStore.users.firstOrNull { it.uid == uid }?.photoUrl.orEmpty()
        val photoUrl = photoUri?.toString() ?: currentPhotoUrl
        MockDataStore.updateUserProfile(uid, buildingId, fullName, phone, birthDate, photoUrl)
        return photoUrl
    }

    override suspend fun listResidentProfiles(buildingId: String): List<ResidentProfile> =
        MockDataStore.residentProfiles.toList()
}
