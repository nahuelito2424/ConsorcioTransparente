package com.consorciotransparente.app.ui.cumpleanos

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.consorciotransparente.app.data.repository.AuthRepository
import com.consorciotransparente.app.data.repository.ProfileRepository
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.util.Resource
import com.consorciotransparente.app.util.daysUntilNextBirthday
import com.consorciotransparente.app.util.isBirthdayToday
import kotlinx.coroutines.launch

/** HU-futuro "Cumpleaños": lee la copia pública de perfiles del edificio propio (ver ProfileRepository). */
class CumpleanosViewModel(
    private val profileRepo: ProfileRepository = RepositoryProvider.profile,
    private val authRepo: AuthRepository = RepositoryProvider.auth
) : ViewModel() {

    private val _state = MutableLiveData<Resource<List<CumpleanosListItem>>>()
    val state: LiveData<Resource<List<CumpleanosListItem>>> = _state

    fun load() {
        _state.value = Resource.Loading
        viewModelScope.launch {
            try {
                val user = authRepo.fetchCurrentUserProfile()
                val buildingId = user?.buildingId.orEmpty()
                if (buildingId.isBlank()) {
                    _state.value = Resource.Success(emptyList())
                    return@launch
                }
                // Sólo los vecinos que cargaron su fecha de nacimiento en "Mi perfil" pueden
                // aparecer en esta lista; el resto no tiene nada que mostrar.
                val profiles = profileRepo.listResidentProfiles(buildingId).filter { it.birthDate != null }

                val today = profiles.filter { isBirthdayToday(it.birthDate!!) }.sortedBy { it.fullName }
                val upcoming = profiles.filterNot { isBirthdayToday(it.birthDate!!) }
                    .sortedBy { daysUntilNextBirthday(it.birthDate!!) }

                val items = mutableListOf<CumpleanosListItem>()
                if (today.isNotEmpty()) {
                    items.add(CumpleanosListItem.Header(CumpleanosListItem.Section.TODAY))
                    items.addAll(today.map { CumpleanosListItem.ProfileItem(it, 0) })
                }
                if (upcoming.isNotEmpty()) {
                    items.add(CumpleanosListItem.Header(CumpleanosListItem.Section.UPCOMING))
                    items.addAll(upcoming.map { CumpleanosListItem.ProfileItem(it, daysUntilNextBirthday(it.birthDate!!)) })
                }
                _state.value = Resource.Success(items)
            } catch (e: Exception) {
                _state.value = Resource.Error(e.message ?: "No se pudieron cargar los cumpleaños.")
            }
        }
    }
}
