package com.consorciotransparente.app.ui.votaciones

import android.os.Bundle
import android.view.View
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.RadioButton
import android.widget.TextView
import com.consorciotransparente.app.ui.BaseActivity
import androidx.lifecycle.ViewModelProvider
import com.consorciotransparente.app.databinding.ActivityVoteDetailBinding
import com.consorciotransparente.app.util.Resource

/** HU-02: emitir un voto (Escenario 1) o ver los resultados (Escenario 3) si ya cerró o ya votaste. */
class VoteDetailActivity : BaseActivity() {

    companion object {
        const val EXTRA_BUILDING_ID = "buildingId"
        const val EXTRA_VOTE_ID = "voteId"
    }

    private lateinit var binding: ActivityVoteDetailBinding
    private val viewModel: VoteDetailViewModel by lazy {
        ViewModelProvider(this)[VoteDetailViewModel::class.java]
    }
    private lateinit var buildingId: String
    private lateinit var voteId: String

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityVoteDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)

        buildingId = intent.getStringExtra(EXTRA_BUILDING_ID).orEmpty()
        voteId = intent.getStringExtra(EXTRA_VOTE_ID).orEmpty()

        binding.buttonBack.setOnClickListener { finish() }

        binding.buttonSubmit.setOnClickListener {
            val selectedId = binding.radioGroupOptions.checkedRadioButtonId
            if (selectedId == -1) {
                binding.textError.text = "Elegí una opción antes de votar."
                binding.textError.visibility = View.VISIBLE
                return@setOnClickListener
            }
            val optionIndex = binding.radioGroupOptions.findViewById<RadioButton>(selectedId).tag as Int
            viewModel.submitVote(buildingId, voteId, optionIndex)
        }

        viewModel.state.observe(this) { state ->
            binding.progressBar.visibility = if (state is Resource.Loading) View.VISIBLE else View.GONE
            when (state) {
                is Resource.Success -> render(state.data)
                is Resource.Error -> {
                    binding.textError.text = state.message
                    binding.textError.visibility = View.VISIBLE
                }
                else -> Unit
            }
        }

        viewModel.submitState.observe(this) { state ->
            if (state is Resource.Error) {
                binding.textError.text = state.message
                binding.textError.visibility = View.VISIBLE
            }
        }

        viewModel.load(buildingId, voteId)
    }

    private fun render(data: VoteDetailUiState) {
        binding.textTitle.text = data.vote.title
        binding.textDescription.text = data.vote.description
        binding.textMeta.text = if (data.isClosed) "Esta votación está cerrada." else "Votación activa."

        val showResults = data.tally != null
        val canVote = !showResults && data.cannotVoteReason == null && !data.isClosed
        binding.resultsContainer.visibility = if (showResults) View.VISIBLE else View.GONE
        binding.radioGroupOptions.visibility = if (canVote) View.VISIBLE else View.GONE
        binding.buttonSubmit.visibility = if (canVote) View.VISIBLE else View.GONE

        when {
            showResults -> renderResults(data)
            canVote -> renderOptions(data)
            else -> {
                binding.textError.text = data.cannotVoteReason
                binding.textError.visibility = View.VISIBLE
            }
        }
    }

    private fun renderOptions(data: VoteDetailUiState) {
        binding.radioGroupOptions.removeAllViews()
        data.vote.options.forEachIndexed { index, option ->
            val radioButton = RadioButton(this).apply {
                text = option
                tag = index
                textSize = 14f
                setPadding(0, 16, 0, 16)
            }
            binding.radioGroupOptions.addView(radioButton)
        }
    }

    /** Doble mayoría (art. 2060 CCyC): por opción, unidades y coeficiente sobre el total del
     * edificio, y si alguna opción alcanzó las dos mayorías a la vez (ver VoteResult.kt). */
    private fun renderResults(data: VoteDetailUiState) {
        binding.resultsContainer.removeAllViews()
        val tally = data.tally ?: return

        data.vote.options.forEachIndexed { index, option ->
            val result = tally.options.getOrNull(index) ?: return@forEachIndexed
            val mine = if (data.myOptionIndex == index) " (tu voto)" else ""
            val label = TextView(this).apply {
                text = "$option$mine — ${result.units} UF (${formatPct(result.unitsPct)}) · " +
                    "coef. ${formatPct(result.coefficientPct)}"
                textSize = 13f
                setPadding(0, 12, 0, 4)
            }
            val unitsBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
                max = 100
                progress = result.unitsPct.toInt().coerceIn(0, 100)
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 18)
            }
            val coefBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
                max = 100
                progress = result.coefficientPct.toInt().coerceIn(0, 100)
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 18)
            }
            binding.resultsContainer.addView(label)
            binding.resultsContainer.addView(unitsBar)
            binding.resultsContainer.addView(coefBar)
        }

        val approved = tally.approvedIndex
        val verdict = TextView(this).apply {
            text = if (approved != null) {
                "Aprobada por doble mayoría: «${data.vote.options[approved]}»."
            } else {
                "Ninguna opción alcanzó la doble mayoría (más de la mitad de las unidades y de los coeficientes)."
            }
            textSize = 13f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(0, 16, 0, 0)
        }
        binding.resultsContainer.addView(verdict)

        val base = TextView(this).apply {
            text = if (data.vote.totalUnits > 0) {
                "Votaron ${tally.votedUnits} de ${data.vote.totalUnits} unidades funcionales. " +
                    "Barras: unidades y coeficientes."
            } else {
                "Convocatoria anterior al cómputo por unidad: porcentajes sobre lo emitido."
            }
            textSize = 11f
            setPadding(0, 8, 0, 0)
        }
        binding.resultsContainer.addView(base)
    }

    private fun formatPct(value: Double): String =
        String.format(java.util.Locale.Builder().setLanguage("es").setRegion("AR").build(), "%.2f %%", value)
}
