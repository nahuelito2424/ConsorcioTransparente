package com.consorciotransparente.app.ui.vecinos

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.model.User
import com.consorciotransparente.app.data.repository.AuthRepository
import com.consorciotransparente.app.data.repository.BuildingRepository
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.data.repository.ResidentRepository
import com.consorciotransparente.app.util.Resource
import kotlinx.coroutines.launch

data class VecinoRow(
    val user: User,
    val showExpenses: Boolean,
    // Si no es null, "expensesAmount" vino de esta liquidación emitida desde la web
    // (ver BuildingRepository.getLatestLiquidacionTenants), no de que el Administrador
    // lo haya tipeado a mano.
    val liquidacionPeriod: String? = null
)

/** HU-03: el Administrador liquida las expensas de cada PROPIETARIO y pasa una cuenta de
 * INQUILINO a PROPIETARIO (o al revés) una vez verificada la titularidad de la unidad. */
class VecinosViewModel(
    private val residentRepo: ResidentRepository = RepositoryProvider.resident,
    private val authRepo: AuthRepository = RepositoryProvider.auth,
    private val buildingRepo: BuildingRepository = RepositoryProvider.building
) : ViewModel() {
    private val _state = MutableLiveData<Resource<List<VecinoRow>>>()
    val state: LiveData<Resource<List<VecinoRow>>> = _state

    private val _saveState = MutableLiveData<Resource<Unit>>()
    val saveState: LiveData<Resource<Unit>> = _saveState

    private var buildingId = ""

    fun load() {
        _state.value = Resource.Loading
        viewModelScope.launch {
            try {
                val user = authRepo.fetchCurrentUserProfile() ?: error("No se encontró tu perfil.")
                buildingId = user.buildingId
                val building = buildingRepo.getBuilding(buildingId)
                val residents = residentRepo.listResidents(buildingId)
                val liquidacionTenants = buildingRepo.getLatestLiquidacionTenants(buildingId)
                val rows = residents.map {
                    // Sólo avisar si el monto ACTUAL del vecino sigue siendo el que
                    // calculó esa liquidación — si el Administrador lo pisó a mano
                    // después, mostrar el aviso sería mentir sobre de dónde salió.
                    val liquidacion = liquidacionTenants[it.uid]
                    val period = liquidacion?.takeIf { info -> info.amount == it.expensesAmount }?.period
                    VecinoRow(
                        it,
                        building?.chargesExpenses ?: false,
                        period
                    )
                }
                _state.value = Resource.Success(rows)
            } catch (e: Exception) {
                _state.value = Resource.Error(e.message ?: "No se pudieron cargar los vecinos.")
            }
        }
    }

    fun changeRole(uid: String, role: Role) {
        _saveState.value = Resource.Loading
        viewModelScope.launch {
            try {
                residentRepo.updateRole(buildingId, uid, role)
                _saveState.value = Resource.Success(Unit)
                load()
            } catch (e: Exception) {
                _saveState.value = Resource.Error(e.message ?: "No se pudo cambiar el rol.")
            }
        }
    }

    fun saveExpenses(uid: String, expensesAmount: Double) {
        _saveState.value = Resource.Loading
        viewModelScope.launch {
            try {
                residentRepo.updateExpenses(buildingId, uid, expensesAmount)
                _saveState.value = Resource.Success(Unit)
            } catch (e: Exception) {
                _saveState.value = Resource.Error(e.message ?: "No se pudo guardar el monto.")
            }
        }
    }
}
