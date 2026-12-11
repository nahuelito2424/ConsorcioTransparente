package com.consorciotransparente.app.ui.pagos

import android.net.Uri
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.consorciotransparente.app.data.model.ExpensasLiquidacion
import com.consorciotransparente.app.data.model.Payment
import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.repository.AuthRepository
import com.consorciotransparente.app.data.repository.BuildingRepository
import com.consorciotransparente.app.data.repository.PaymentRepository
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.util.Resource
import com.consorciotransparente.app.util.currentPeriod
import kotlinx.coroutines.launch

data class PagoUiState(
    val period: String,
    val breakdown: Map<String, Double>,
    val total: Double,
    val cbu: String,
    val alias: String,
    val payment: Payment?,
    // Desglose del fondo de reserva — sólo si coincide con el monto actual (si el
    // Administrador lo pisó a mano después, mostrarlo sería mentir sobre el origen).
    val liquidacion: ExpensasLiquidacion?
)

/** HU-03: las expensas que un PROPIETARIO debe pagar este mes y cómo pagarlas
 * (transferencia + comprobante, o Mercado Pago). El consorcio no cobra alquiler y el
 * inquilino no debe expensas al consorcio (art. 2048 CCyC): esta pantalla sólo se
 * ofrece al propietario (ver MasFragment). */
class PagarViewModel(
    private val authRepo: AuthRepository = RepositoryProvider.auth,
    private val buildingRepo: BuildingRepository = RepositoryProvider.building,
    private val paymentRepo: PaymentRepository = RepositoryProvider.payment
) : ViewModel() {
    private val _state = MutableLiveData<Resource<PagoUiState>>()
    val state: LiveData<Resource<PagoUiState>> = _state

    private val _uploadState = MutableLiveData<Resource<Unit>>()
    val uploadState: LiveData<Resource<Unit>> = _uploadState

    private val _mercadoPagoUrl = MutableLiveData<Resource<String>>()
    val mercadoPagoUrl: LiveData<Resource<String>> = _mercadoPagoUrl

    private var buildingId = ""
    private var uid = ""
    private val period = currentPeriod()

    fun load() {
        _state.value = Resource.Loading
        viewModelScope.launch {
            try {
                val user = authRepo.fetchCurrentUserProfile() ?: error("No se encontró tu perfil.")
                buildingId = user.buildingId
                uid = user.uid
                if (buildingId.isBlank()) error("Tu usuario todavía no está asignado a un edificio.")

                if (user.roleEnum() != Role.PROPIETARIO) {
                    error("Las expensas las paga el propietario de la unidad.")
                }

                val building = buildingRepo.getBuilding(buildingId)
                val breakdown = buildMap {
                    if (building?.chargesExpenses == true && user.expensesAmount > 0.0) put("expensas", user.expensesAmount)
                }
                val payment = paymentRepo.getCurrentPayment(buildingId, uid, period)
                val liquidacion = paymentRepo.getCurrentExpensasLiquidacion(buildingId, uid, period)
                    ?.takeIf { it.total == user.expensesAmount }

                _state.value = Resource.Success(
                    PagoUiState(
                        period = period,
                        breakdown = breakdown,
                        total = breakdown.values.sum(),
                        cbu = building?.cbu.orEmpty(),
                        alias = building?.alias.orEmpty(),
                        payment = payment,
                        liquidacion = liquidacion
                    )
                )
            } catch (e: Exception) {
                _state.value = Resource.Error(e.message ?: "No se pudo cargar tu pago.")
            }
        }
    }

    fun uploadReceipt(receipt: Uri) {
        val current = (state.value as? Resource.Success)?.data ?: return
        _uploadState.value = Resource.Loading
        viewModelScope.launch {
            try {
                paymentRepo.uploadReceipt(buildingId, uid, period, current.breakdown, receipt)
                _uploadState.value = Resource.Success(Unit)
                load()
            } catch (e: Exception) {
                _uploadState.value = Resource.Error(e.message ?: "No se pudo subir el comprobante.")
            }
        }
    }

    fun payWithMercadoPago() {
        _mercadoPagoUrl.value = Resource.Loading
        viewModelScope.launch {
            try {
                val url = paymentRepo.createMercadoPagoPreference(buildingId, period)
                _mercadoPagoUrl.value = Resource.Success(url)
                load() // refresca el estado (mock: ya quedó PAGADO al volver a cargar)
            } catch (e: Exception) {
                _mercadoPagoUrl.value = Resource.Error(e.message ?: "No se pudo iniciar el pago con Mercado Pago.")
            }
        }
    }
}
