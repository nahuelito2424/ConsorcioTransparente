package com.consorciotransparente.app.ui.perfil

import android.net.Uri
import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.consorciotransparente.app.data.model.User
import com.consorciotransparente.app.data.repository.AuthRepository
import com.consorciotransparente.app.data.repository.ProfileRepository
import com.consorciotransparente.app.data.repository.RepositoryProvider
import com.consorciotransparente.app.util.Resource
import kotlinx.coroutines.launch
import java.util.Date

/** "Mi perfil": editable por Administrador e Inquilino por igual, sin distinción de rol. */
class ProfileViewModel(
    private val profileRepo: ProfileRepository = RepositoryProvider.profile,
    private val authRepo: AuthRepository = RepositoryProvider.auth
) : ViewModel() {

    private val _user = MutableLiveData<User>()
    val user: LiveData<User> = _user

    // Success.data = la URL final de la foto (la nueva, o la que ya tenía).
    private val _state = MutableLiveData<Resource<String>>()
    val state: LiveData<Resource<String>> = _state

    fun load() {
        viewModelScope.launch {
            authRepo.fetchCurrentUserProfile()?.let { _user.value = it }
        }
    }

    fun save(fullName: String, phone: String, birthDate: Date?, photoUri: Uri?) {
        if (fullName.isBlank()) {
            _state.value = Resource.Error("Escribí tu nombre completo.")
            return
        }
        val current = _user.value ?: run {
            _state.value = Resource.Error("Tenés que iniciar sesión de nuevo.")
            return
        }
        _state.value = Resource.Loading
        viewModelScope.launch {
            try {
                val photoUrl = profileRepo.updateProfile(
                    uid = current.uid,
                    buildingId = current.buildingId,
                    fullName = fullName.trim(),
                    phone = phone.trim(),
                    birthDate = birthDate,
                    photoUri = photoUri
                )
                _user.value = current.copy(fullName = fullName.trim(), phone = phone.trim(), birthDate = birthDate, photoUrl = photoUrl)
                _state.value = Resource.Success(photoUrl)
            } catch (e: Exception) {
                _state.value = Resource.Error(e.message ?: "No se pudo guardar el perfil.")
            }
        }
    }
}
