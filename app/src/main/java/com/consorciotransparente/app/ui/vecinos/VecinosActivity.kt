package com.consorciotransparente.app.ui.vecinos

import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.lifecycle.ViewModelProvider
import androidx.recyclerview.widget.LinearLayoutManager
import com.consorciotransparente.app.R
import com.consorciotransparente.app.databinding.ActivityVecinosBinding
import com.consorciotransparente.app.ui.BaseActivity
import com.consorciotransparente.app.util.Resource

/** HU-03: el Administrador asigna el rol de cada vecino y el monto de expensas de cada propietario. */
class VecinosActivity : BaseActivity() {
    private lateinit var binding: ActivityVecinosBinding
    private val viewModel: VecinosViewModel by lazy { ViewModelProvider(this)[VecinosViewModel::class.java] }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityVecinosBinding.inflate(layoutInflater)
        setContentView(binding.root)

        binding.buttonBack.setOnClickListener { finish() }

        val adapter = VecinoAdapter(
            onSaveExpenses = { uid, expensesAmount -> viewModel.saveExpenses(uid, expensesAmount) },
            onChangeRole = { uid, role -> viewModel.changeRole(uid, role) }
        )
        binding.recyclerVecinos.layoutManager = LinearLayoutManager(this)
        binding.recyclerVecinos.adapter = adapter

        binding.swipeRefresh.setOnRefreshListener { viewModel.load() }

        viewModel.state.observe(this) { state ->
            binding.swipeRefresh.isRefreshing = state is Resource.Loading
            when (state) {
                is Resource.Success -> {
                    adapter.submitList(state.data)
                    binding.textEmpty.visibility = if (state.data.isEmpty()) View.VISIBLE else View.GONE
                }
                is Resource.Error -> Toast.makeText(this, state.message, Toast.LENGTH_LONG).show()
                else -> Unit
            }
        }
        viewModel.saveState.observe(this) { state ->
            when (state) {
                is Resource.Success -> Toast.makeText(this, R.string.vecinos_saved, Toast.LENGTH_SHORT).show()
                is Resource.Error -> Toast.makeText(this, state.message, Toast.LENGTH_LONG).show()
                else -> Unit
            }
        }

        viewModel.load()
    }
}
