package com.consorciotransparente.app.ui.cumpleanos

import android.os.Bundle
import android.view.View
import androidx.lifecycle.ViewModelProvider
import androidx.recyclerview.widget.LinearLayoutManager
import com.consorciotransparente.app.databinding.ActivityCumpleanosBinding
import com.consorciotransparente.app.ui.BaseActivity
import com.consorciotransparente.app.util.Resource

/** Pantalla nueva: cumpleaños de los vecinos del edificio propio (ver CumpleanosViewModel). */
class CumpleanosActivity : BaseActivity() {

    private lateinit var binding: ActivityCumpleanosBinding
    private val viewModel: CumpleanosViewModel by lazy {
        ViewModelProvider(this)[CumpleanosViewModel::class.java]
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCumpleanosBinding.inflate(layoutInflater)
        setContentView(binding.root)

        val adapter = CumpleanosAdapter()
        binding.recyclerCumpleanos.layoutManager = LinearLayoutManager(this)
        binding.recyclerCumpleanos.adapter = adapter

        binding.buttonBack.setOnClickListener { finish() }
        binding.swipeRefresh.setOnRefreshListener { viewModel.load() }

        viewModel.state.observe(this) { state ->
            binding.swipeRefresh.isRefreshing = state is Resource.Loading
            if (state is Resource.Success) {
                adapter.submitList(state.data)
                binding.textEmpty.visibility = if (state.data.isEmpty()) View.VISIBLE else View.GONE
            }
        }

        viewModel.load()
    }
}
