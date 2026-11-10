package com.consorciotransparente.app.ui.perfil

import android.app.DatePickerDialog
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.ViewModelProvider
import com.bumptech.glide.Glide
import com.consorciotransparente.app.data.model.User
import com.consorciotransparente.app.databinding.ActivityProfileBinding
import com.consorciotransparente.app.ui.BaseActivity
import com.consorciotransparente.app.util.Resource
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * "Mi perfil": nombre, teléfono, fecha de nacimiento y foto, editables por igual para
 * Administrador e Inquilino (sin distinción de rol, a diferencia de otras pantallas de
 * este menú). Se guarda en users/{uid} y, si el usuario ya tiene edificio asignado,
 * también en la copia pública buildings/{buildingId}/residentProfiles/{uid} que lee la
 * pantalla de Cumpleaños (ver ProfileRepository).
 */
class ProfileActivity : BaseActivity() {

    private lateinit var binding: ActivityProfileBinding
    private val viewModel: ProfileViewModel by lazy {
        ViewModelProvider(this)[ProfileViewModel::class.java]
    }
    private var selectedBirthDate: Date? = null
    private var selectedPhotoUri: Uri? = null

    private val pickImage = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            selectedPhotoUri = uri
            showPhoto(uri)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityProfileBinding.inflate(layoutInflater)
        setContentView(binding.root)

        binding.buttonBack.setOnClickListener { finish() }
        binding.textChangePhoto.setOnClickListener { pickImage.launch("image/*") }
        binding.buttonPickBirthDate.setOnClickListener { showDatePicker() }

        binding.buttonSave.setOnClickListener {
            viewModel.save(
                fullName = binding.inputFullName.text?.toString().orEmpty(),
                phone = binding.inputPhone.text?.toString().orEmpty(),
                birthDate = selectedBirthDate,
                photoUri = selectedPhotoUri
            )
        }

        viewModel.user.observe(this) { user -> bindUser(user) }

        viewModel.state.observe(this) { state ->
            binding.progressBar.visibility = if (state is Resource.Loading) View.VISIBLE else View.GONE
            binding.buttonSave.isEnabled = state !is Resource.Loading
            when (state) {
                is Resource.Error -> {
                    binding.textError.text = state.message
                    binding.textError.visibility = View.VISIBLE
                }
                is Resource.Success -> {
                    binding.textError.visibility = View.GONE
                    selectedPhotoUri = null
                    Toast.makeText(this, getString(com.consorciotransparente.app.R.string.profile_saved), Toast.LENGTH_SHORT).show()
                }
                else -> Unit
            }
        }

        viewModel.load()
    }

    private fun bindUser(user: User) {
        // No se pisa lo que el usuario ya esté escribiendo si todavía no guardó (ej.
        // después de un error, el ViewModel vuelve a emitir el mismo User).
        if (binding.inputFullName.text.isNullOrBlank()) binding.inputFullName.setText(user.fullName)
        if (binding.inputPhone.text.isNullOrBlank()) binding.inputPhone.setText(user.phone)

        if (selectedBirthDate == null && user.birthDate != null) {
            selectedBirthDate = user.birthDate
            updateBirthDateLabel(user.birthDate)
        }

        if (selectedPhotoUri == null) {
            binding.textInitial.text = user.fullName.trim().firstOrNull()?.uppercase() ?: "?"
            if (user.photoUrl.isNotBlank()) {
                binding.imagePhoto.visibility = View.VISIBLE
                Glide.with(this).load(user.photoUrl).circleCrop().into(binding.imagePhoto)
            }
        }
    }

    private fun showPhoto(uri: Uri) {
        binding.imagePhoto.visibility = View.VISIBLE
        Glide.with(this).load(uri).circleCrop().into(binding.imagePhoto)
    }

    private fun showDatePicker() {
        val calendar = Calendar.getInstance()
        selectedBirthDate?.let { calendar.time = it }
        DatePickerDialog(
            this,
            { _, year, month, day ->
                val chosen = Calendar.getInstance().apply { set(year, month, day, 0, 0, 0) }.time
                selectedBirthDate = chosen
                updateBirthDateLabel(chosen)
            },
            calendar.get(Calendar.YEAR),
            calendar.get(Calendar.MONTH),
            calendar.get(Calendar.DAY_OF_MONTH)
        ).apply {
            datePicker.maxDate = System.currentTimeMillis()
        }.show()
    }

    private fun updateBirthDateLabel(date: Date) {
        val format = SimpleDateFormat("dd/MM/yyyy", Locale.getDefault())
        binding.textSelectedBirthDate.text = getString(com.consorciotransparente.app.R.string.profile_birthdate_selected, format.format(date))
    }
}
