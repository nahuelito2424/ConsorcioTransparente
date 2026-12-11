package com.consorciotransparente.app.ui.votaciones

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.consorciotransparente.app.data.model.Role
import com.consorciotransparente.app.data.model.VoteTally
import com.consorciotransparente.app.data.model.VoteTopic
import com.consorciotransparente.app.data.model.tallyVote
import com.consorciotransparente.app.data.repository.AuthRepository
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.data.repository.VoteRepository
import com.consorciotransparente.app.util.Resource
import kotlinx.coroutines.launch

data class VoteDetailUiState(
    val vote: VoteTopic,
    val isClosed: Boolean,
    val myOptionIndex: Int?,  // null = todavía no votó
    val tally: VoteTally?,    // se completa sólo cuando corresponde mostrar resultados
    // Sólo vota el PROPIETARIO con coeficiente cargado: un voto por unidad funcional
    // (art. 2060 CCyC). null = puede votar; si no, el motivo por el que no.
    val cannotVoteReason: String?
)

class VoteDetailViewModel(
    private val voteRepo: VoteRepository = RepositoryProvider.vote,
    private val authRepo: AuthRepository = RepositoryProvider.auth
) : ViewModel() {

    private val _state = MutableLiveData<Resource<VoteDetailUiState>>()
    val state: LiveData<Resource<VoteDetailUiState>> = _state

    private val _submitState = MutableLiveData<Resource<Unit>>()
    val submitState: LiveData<Resource<Unit>> = _submitState

    fun load(buildingId: String, voteId: String) {
        _state.value = Resource.Loading
        viewModelScope.launch {
            try {
                val uid = authRepo.currentUid ?: error("Tenés que iniciar sesión de nuevo.")
                val user = authRepo.fetchCurrentUserProfile()
                val vote = voteRepo.getVote(buildingId, voteId) ?: error("La votación ya no existe.")
                val myResponse = voteRepo.getMyResponse(buildingId, voteId, uid)
                val isClosed = voteRepo.isClosed(vote)
                val cannotVoteReason = when {
                    user?.roleEnum() != Role.PROPIETARIO ->
                        "Vota el propietario de cada unidad funcional. Podés ver el resultado cuando cierre."
                    user.coefficient <= 0.0 ->
                        "Tu unidad todavía no tiene coeficiente de copropiedad cargado: pedíselo a la administración."
                    else -> null
                }
                val showResults = isClosed || myResponse != null || user?.roleEnum() == Role.ADMINISTRADOR
                val tally = if (showResults) {
                    val responses = voteRepo.getResponses(buildingId, voteId)
                    // Votaciones anteriores al cómputo por unidad no tienen la base: se
                    // usa lo emitido (mismo criterio que la web, VoteTally.tsx).
                    val legacy = vote.totalUnits <= 0 || vote.totalCoefficient <= 0.0
                    tallyVote(
                        responses,
                        vote.options.size,
                        if (legacy) responses.size else vote.totalUnits,
                        if (legacy) responses.sumOf { it.coefficient } else vote.totalCoefficient
                    )
                } else null

                _state.value = Resource.Success(
                    VoteDetailUiState(vote, isClosed, myResponse?.optionIndex, tally, cannotVoteReason)
                )
            } catch (e: Exception) {
                _state.value = Resource.Error(e.message ?: "No se pudo cargar la votación.")
            }
        }
    }

    fun submitVote(buildingId: String, voteId: String, optionIndex: Int) {
        _submitState.value = Resource.Loading
        viewModelScope.launch {
            try {
                val user = authRepo.fetchCurrentUserProfile() ?: error("Tenés que iniciar sesión de nuevo.")
                if (user.roleEnum() != Role.PROPIETARIO) error("Vota el propietario de cada unidad funcional.")
                voteRepo.submitVote(buildingId, voteId, user.uid, optionIndex, user.coefficient)
                _submitState.value = Resource.Success(Unit)
                load(buildingId, voteId)
            } catch (e: Exception) {
                _submitState.value = Resource.Error(e.message ?: "No se pudo emitir el voto.")
            }
        }
    }
}
