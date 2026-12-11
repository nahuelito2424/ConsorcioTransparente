package com.consorciotransparente.app.data.repository

import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.model.User
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await

class FirebaseResidentRepository(
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
) : ResidentRepository {
    override suspend fun listResidents(buildingId: String): List<User> {
        val snapshot = db.collection("users")
            .whereEqualTo("buildingId", buildingId)
            .whereIn("role", listOf(Role.PROPIETARIO.name, Role.INQUILINO.name))
            .get().await()
        return snapshot.documents.mapNotNull { it.toObject(User::class.java) }
    }

    override suspend fun updateExpenses(buildingId: String, uid: String, expensesAmount: Double) {
        db.collection("users").document(uid).update("expensesAmount", expensesAmount).await()
    }

    override suspend fun updateRole(buildingId: String, uid: String, role: Role) {
        val data: Map<String, Any> = if (role == Role.PROPIETARIO) {
            mapOf("role" to role.name)
        } else {
            mapOf("role" to role.name, "expensesAmount" to 0.0, "coefficient" to 0.0, "councilMember" to false)
        }
        db.collection("users").document(uid).update(data).await()
    }
}
