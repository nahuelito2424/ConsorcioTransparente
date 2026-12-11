package com.consorciotransparente.app.data.repository.mock

import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.model.User
import com.consorciotransparente.app.data.repository.ResidentRepository

class MockResidentRepository : ResidentRepository {
    override suspend fun listResidents(buildingId: String): List<User> =
        MockDataStore.users.filter {
            it.buildingId == buildingId && it.role != Role.ADMINISTRADOR.name
        }

    override suspend fun updateExpenses(buildingId: String, uid: String, expensesAmount: Double) {
        MockDataStore.updateUser(uid) { it.copy(expensesAmount = expensesAmount) }
    }

    override suspend fun updateRole(buildingId: String, uid: String, role: Role) {
        MockDataStore.updateUser(uid) {
            if (role == Role.PROPIETARIO) it.copy(role = role.name)
            else it.copy(role = role.name, expensesAmount = 0.0, coefficient = 0.0, councilMember = false)
        }
    }
}
